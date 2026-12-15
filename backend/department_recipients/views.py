from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from rest_framework.permissions import IsAdminUser
from app.permissions import IsSecretariatOrAdmin
from workers.models import Worker
from .models import DepartmentReportRecipient
from .serializer import DepartmentReportRecipientSerializer


class DepartmentReportRecipientViewSet(ModelViewSet):
    queryset = DepartmentReportRecipient.objects.all()
    serializer_class = DepartmentReportRecipientSerializer

    def get_permissions(self):
        if self.action in ['list']:
            return [IsSecretariatOrAdmin()]
        return [IsAdminUser()]

    def get_queryset(self):
        qs = super().get_queryset()
        department = self.request.query_params.get("department")
        if department:
            qs = qs.filter(department=department)
        return qs

    @action(detail=False, methods=["get"], url_path="departments")
    def departments(self, request):
        departments = list(
            Worker.objects.exclude(department__isnull=True)
            .exclude(department__exact="")
            .values_list("department", flat=True)
            .distinct()
            .order_by("department")
        )
        return Response({"departments": departments})