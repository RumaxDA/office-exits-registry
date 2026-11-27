from rest_framework import serializers
from .models import WorkLog
from django.core.exceptions import ValidationError as DjangoValidationError


class WorkLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkLog
        fields = [
            "id",
            "user",
            "record_type",
            "start_time",
            "end_type",
            "description",
        ]


class CreateWorkLogSerializer(serializers.ModelSerializer):
    class Meta:
        fields = [
            'user',
            'record_type',
            'start_time',
            'end_time',
            'description',
        ]
