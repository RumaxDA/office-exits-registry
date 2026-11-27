from rest_framework import serializers
from .models import Worker
from django.core.exceptions import ValidationError as DjangoValidationError
from .services import bulk_create_workers

class WorkerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Worker
        fields = [
            "id",
            "first_name",
            "last_name",
            "department",
            "is_active",
        ]

class GetWorkerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Worker
        fields = [
            "first_name",
            "last_name",
            "department",
            "is_active",
        ]

class CreateWorkerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Worker
        fields = [
            'first_name',
            'last_name',
            'department',
        ]

class WorkerBulkCreateSerializer(serializers.Serializer):
    workers = WorkerSerializer(many=True)

    def validate_workers(self, value: list[dict]) -> list[dict]:
        if not value:
            raise serializers.ValidationError("Lista pracowników nie może być pusta.")
        return value

    def create(self, validated_data: dict) -> list[Worker]:
        try:
            return bulk_create_workers(validated_data["workers"])
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict or exc.messages)