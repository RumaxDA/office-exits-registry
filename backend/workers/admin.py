from django.contrib import admin
from .models import Worker

@admin.register(Worker)
class AdminWorker(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'department', 'is_active')

    list_editable = ('first_name', 'last_name', 'department', 'is_active')

    list_filter = ('department', 'first_name', 'last_name')

    search_field = ('department', 'first_name', 'last_name')

