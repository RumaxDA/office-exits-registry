from rest_framework import serializers
from .models import WorkLog
from django.core.exceptions import ValidationError as DjangoValidationError


class WorkLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkLog
        fields = [
            "id",
            "worker",
            "record_type",
            "start_time",
            "end_time",
            "description",
        ]


class CreateWorkLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkLog
        fields = [
            'worker',
            'record_type',
            'start_time',
            'end_time',
            'description',
        ]
