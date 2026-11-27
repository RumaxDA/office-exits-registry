from django.contrib import admin
from .models import WorkLog


@admin.register(WorkLog)
class AdminWorkLog(admin.ModelAdmin):
    list_display = ("worker", "record_type", "start_time", "end_time", "description")