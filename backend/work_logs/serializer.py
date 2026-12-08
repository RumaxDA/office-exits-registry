from django.utils import timezone
from rest_framework import serializers
from .models import WorkLog

class WorkLogSerializer(serializers.ModelSerializer):
    read_only_field = ['total_time']
    class Meta:
        model = WorkLog
        fields = [
            "id",
            "worker",
            "start_time",
            "end_time",
            "total_time",
            "description",
        ]


class CreateWorkLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkLog
        fields = [
            'worker',
            'start_time',
            'end_time',
            'description',
        ]


class QuarterlySummarySerializer(serializers.Serializer):
    worker_id = serializers.IntegerField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    department = serializers.CharField(allow_null=True)
    worker_label = serializers.CharField()
    total_minutes = serializers.IntegerField()


def get_current_quarter_str() -> str:
    now = timezone.localtime(timezone.now())
    quarter = (now.month - 1) // 3 + 1
    return f"{now.year}-Q{quarter}"