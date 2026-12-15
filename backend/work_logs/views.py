from pathlib import Path
from celery.result import AsyncResult
from django.conf import settings
from django.db import transaction
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from app.celery import app as celery_app
from workers.models import Worker
from .filters import WorkLogFilter
from .models import WorkLog
from .pagination import WorkLogPagination
from .serializer import (
    CreateWorkLogSerializer,
    QuarterlySummarySerializer,
    WorkLogSerializer,
)
from .services import get_quarterly_summary_queryset
from .tasks import generate_quarterly_xlsx_task, send_department_quarterly_reports_task


class WorkLogViewSet(ModelViewSet):
    queryset = WorkLog.objects.select_related("worker").all()
    serializer_class = WorkLogSerializer
    pagination_class = WorkLogPagination
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_class = WorkLogFilter
    ordering_fields = ["start_time", "end_time", "total_time", "id"]
    ordering = ["-start_time", "-id"]

    def _validate_department(self, department: str | None) -> str | None:
        if not department:
            return None
        valid_codes = dict(Worker.DEPARTMENT_CHOICES)
        if department not in valid_codes:
            raise ValidationError({"department": f"Nieprawidłowy kod wydziału: {department}."})
        return department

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

    @extend_schema(
    parameters=[
        OpenApiParameter(
            "quarter",
            str,
            required=False,
            description="Kwartał w formacie RRRR-Qn, np. 2026-Q4",
        ),
        OpenApiParameter(
            "department",
            str,
            required=False,
            description="Opcjonalny kod wydziału (np. OR, KMIT)",
        ),
    ]
)
    @action(detail=False, methods=["get"], url_path="quarterly_summary")
    def quarterly_summary(self, request):
        quarter_param = request.query_params.get("quarter")
        ordering_param = request.query_params.get("ordering", "last_name")
        department_param = self._validate_department(
            request.query_params.get("department")
        )

        _, qs = get_quarterly_summary_queryset(
            quarter_param=quarter_param,
            ordering_param=ordering_param,
            department=department_param,
        )

        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = QuarterlySummarySerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = QuarterlySummarySerializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["post"], url_path="quarterly_summary/export_xlsx")
    def start_export_quarterly_xlsx(self, request):
        quarter_param = (
            request.data.get("quarter")
            or request.query_params.get("quarter")
        )
        ordering_param = (
            request.data.get("ordering")
            or request.query_params.get("ordering", "last_name")
        )

        task = generate_quarterly_xlsx_task.delay(
            quarter_param=quarter_param,
            ordering_param=ordering_param,
        )
        return Response(
            {"task_id": task.id, "status": task.status},
            status=status.HTTP_202_ACCEPTED,
        )

    @extend_schema(
            parameters=[
                OpenApiParameter(
                    name="task_id",
                    type=str,
                    location=OpenApiParameter.PATH,
                    description="Identyfikator zadania Celery",
                )
            ]
        )
    @action(
        detail=False,
        methods=["get"],
        url_path=r"quarterly_summary/export_xlsx/status/(?P<task_id>[^/.]+)",
    )
    def export_quarterly_xlsx_status(self, request, task_id: str):
        result = AsyncResult(task_id, app=celery_app)
        payload: dict[str, object] = {
            "task_id": task_id,
            "status": result.status,
        }
        if result.successful():
            payload["result"] = result.result
        elif result.failed():
            payload["error"] = str(result.result)

        return Response(payload, status=status.HTTP_200_OK)

    @action(
        detail=False,
        methods=["get"],
        url_path=r"quarterly_summary/export_xlsx/download/(?P<task_id>[^/.]+)",
    )
    def download_quarterly_xlsx(self, request, task_id: str):
        result = AsyncResult(task_id, app=celery_app)
        if not result.successful() or not isinstance(result.result, dict):
            return Response(
                {"error": "Raport nie jest jeszcze gotowy lub zadanie zakończyło się błędem."},
                status=status.HTTP_404_NOT_FOUND,
            )

        stored_name = Path(result.result.get("stored_name", "")).name
        filename = result.result.get("filename", "bilans-kwartalny.xlsx")
        reports_dir = (Path(settings.MEDIA_ROOT) / "reports").resolve()
        file_path = (reports_dir / stored_name).resolve()

        if not file_path.is_file() or file_path.parent != reports_dir:
            return Response(
                {"error": "Nie znaleziono wygenerowanego pliku raportu."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return FileResponse(
            file_path.open("rb"),
            as_attachment=True,
            filename=filename,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    @action(
    detail=False,
    methods=["post"],
    url_path="quarterly_summary/send_departments",
)
    def send_department_quarterly_reports(self, request):
        quarter_param = (
            request.data.get("quarter")
            or request.query_params.get("quarter")
        )
        ordering_param = (
            request.data.get("ordering")
            or request.query_params.get("ordering", "last_name")
        )

        task = send_department_quarterly_reports_task.delay(
            quarter_param=quarter_param,
            ordering_param=ordering_param,
        )
        return Response(
            {"task_id": task.id, "status": task.status},
            status=status.HTTP_202_ACCEPTED,
        )