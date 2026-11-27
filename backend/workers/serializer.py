from rest_framework import serializers
from .models import Worker
from django.core.exceptions import ValidationError as DjangoValidationError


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
