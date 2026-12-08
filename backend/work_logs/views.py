import csv
from django.db import transaction
from django.db.models import F, Sum, Value
from django.db.models.functions import Coalesce, Concat
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font

from workers.models import Worker
from .filters import WorkLogFilter, get_quarter_bounds
from .models import WorkLog
from .pagination import WorkLogPagination
from .serializer import (
    CreateWorkLogSerializer,
    QuarterlySummarySerializer,
    WorkLogSerializer,
    get_current_quarter_str,
)


def _format_minutes_hm(total_minutes: int) -> str:
    safe = max(0, int(total_minutes or 0))
    hours, minutes = divmod(safe, 60)
    return f"{hours} h {minutes} min"


class WorkLogViewSet(ModelViewSet):
    queryset = WorkLog.objects.select_related("worker").all()
    serializer_class = WorkLogSerializer
    pagination_class = WorkLogPagination
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_class = WorkLogFilter
    ordering_fields = ["start_time", "end_time", "total_time", "id"]
    ordering = ["-start_time", "-id"]

    def get_serializer_class(self):
        if self.action in ["create", "bulk_create"]:
            return CreateWorkLogSerializer
        return WorkLogSerializer

    @extend_schema(
        request=CreateWorkLogSerializer(many=True),
        responses={201: WorkLogSerializer(many=True)},
    )
    @action(detail=False, methods=["post"], url_path="bulk-create")
    def bulk_create(self, request):
        if not isinstance(request.data, list) or len(request.data) == 0:
            return Response(
                {"error": "Wymagana niepusta lista wpisów."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            instances = serializer.save()

        output_serializer = WorkLogSerializer(instances, many=True)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)

    @extend_schema(responses={200: WorkLogSerializer(many=True)})
    @action(detail=False, methods=["get"], url_path=r"worker/(?P<worker_id>\d+)")
    def by_worker(self, request, worker_id=None):
        get_object_or_404(Worker, pk=worker_id)

        qs = self.get_queryset().filter(worker_id=worker_id)
        qs = self.filter_queryset(qs)

        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = WorkLogSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = WorkLogSerializer(qs, many=True)
        return Response(serializer.data)

    def _get_quarterly_summary_queryset(self, request):
        quarter_param = request.query_params.get("quarter") or get_current_quarter_str()
        start_dt, end_dt = get_quarter_bounds(quarter_param)

        qs = (
            WorkLog.objects.filter(start_time__gte=start_dt, start_time__lt=end_dt)
            .values(
                "worker_id",
                first_name=F("worker__first_name"),
                last_name=F("worker__last_name"),
                department=F("worker__department"),
            )
            .annotate(
                total_minutes=Coalesce(Sum("total_time"), 0),
                worker_label=Concat(
                    F("worker__last_name"),
                    Value(" "),
                    F("worker__first_name"),
                    Value(" ("),
                    Coalesce(F("worker__department"), Value("brak wydziału")),
                    Value(")"),
                ),
            )
        )

        ordering_param = request.query_params.get("ordering", "last_name")
        allowed_ordering = {
            "last_name",
            "-last_name",
            "first_name",
            "-first_name",
            "department",
            "-department",
            "total_minutes",
            "-total_minutes",
            "worker_label",
            "-worker_label",
        }
        if ordering_param in allowed_ordering:
            qs = qs.order_by(ordering_param, "worker_id")
        else:
            qs = qs.order_by("last_name", "first_name", "worker_id")

        return quarter_param, qs

    @extend_schema(
        parameters=[
            OpenApiParameter(
                "quarter",
                str,
                required=False,
                description="Kwartał w formacie RRRR-Qn, np. 2026-Q4",
            )
        ]
    )
    @action(detail=False, methods=["get"], url_path="quarterly_summary")
    def quarterly_summary(self, request):
        _, qs = self._get_quarterly_summary_queryset(request)

        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = QuarterlySummarySerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = QuarterlySummarySerializer(qs, many=True)
        return Response(serializer.data)

    @extend_schema(
        parameters=[
            OpenApiParameter(
                "quarter",
                str,
                required=False,
                description="Kwartał w formacie RRRR-Qn, np. 2026-Q4",
            )
        ]
    )
    @action(detail=False, methods=["get"], url_path="quarterly_summary/export_xlsx")
    def export_quarterly_summary_xlsx(self, request):
        quarter_param, qs = self._get_quarterly_summary_queryset(request)

        wb = Workbook()
        ws = wb.active
        ws.title = f"Bilans {quarter_param}"[:31]  # Excel ma limit 31 znaków na nazwę arkusza

        headers = [
            "Kwartał",
            "Nazwisko",
            "Imię",
            "Wydział",
            "Czas wyjść (min)",
            "Czas wyjść (h + min)",
        ]
        ws.append(headers)

        for cell in ws[1]:
            cell.font = Font(bold=True)

        for row in qs.iterator(chunk_size=500):
            total_min = int(row["total_minutes"] or 0)
            ws.append([
                quarter_param,
                row["last_name"] or "",
                row["first_name"] or "",
                row["department"] or "brak wydziału",
                total_min,
                _format_minutes_hm(total_min),
            ])

        # Lekka auto-szerokość kolumn
        for column_cells in ws.columns:
            max_len = max(len(str(c.value or "")) for c in column_cells)
            col_letter = column_cells[0].column_letter
            ws.column_dimensions[col_letter].width = min(max_len + 4, 45)

        buffer = BytesIO()
        wb.save(buffer)
        buffer.seek(0)

        response = HttpResponse(
            buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        response["Content-Disposition"] = (
            f'attachment; filename="bilans-kwartalny-{quarter_param}.xlsx"'
        )
        return response