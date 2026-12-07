from django.contrib import admin
from .models import WorkLog


@admin.register(WorkLog)
class AdminWorkLog(admin.ModelAdmin):
    list_display = ("worker", "start_time", "end_time", "total_time", "description")