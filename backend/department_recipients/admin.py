from django.contrib import admin
from .models import DepartmentReportRecipient


@admin.register(DepartmentReportRecipient)
class DepartmentReportRecipientAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "department",
        "email",
        "is_active",
        "created_at",
        "updated_at",
    )
    list_filter = ("department", "is_active")
    search_fields = ("department", "email")
    ordering = ("department", "email")
    list_editable = ("is_active",)
    readonly_fields = ("created_at", "updated_at")