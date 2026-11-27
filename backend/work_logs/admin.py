from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import WorkLog

admin.site.register(WorkLog, UserAdmin)