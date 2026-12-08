from rest_framework import serializers
from .models import DepartmentReportRecipient


class DepartmentReportRecipientSerializer(serializers.ModelSerializer):
    class Meta:
        model = DepartmentReportRecipient
        fields = [
            "id",
            "department",
            "email",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_department(self, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise serializers.ValidationError("Nazwa wydziału jest wymagana.")
        return cleaned

    def validate_email(self, value: str) -> str:
        return value.strip().lower()