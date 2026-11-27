from django.db import models
from app import settings

class WorkLog(models.Model):
    RECORD_TYPE = [
        ('sluzbowe', "Służbowe"),
        ('prywatne', "Prywatne"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='work_logs')
    record_type = models.CharField(choices=RECORD_TYPE, default='sluzbowe', max_length=25)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    description = models.TextField(verbose_name='Opis')
    