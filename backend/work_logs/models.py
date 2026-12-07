from datetime import timedelta
from django.core.exceptions import ValidationError
from django.db import models


class WorkLog(models.Model):
    worker = models.ForeignKey(
        "workers.Worker",
        on_delete=models.CASCADE,
        related_name="work_logs",
    )
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    total_time = models.PositiveIntegerField(editable=False) 
    description = models.CharField(max_length=255, blank=True, default="")

    def clean(self):
        super().clean()
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValidationError(
                {"end_time": "Godzina powrotu musi być późniejsza niż godzina wyjścia."}
            )

    def _compute_total_minutes(self) -> int:
        if not self.start_time or not self.end_time:
            raise ValidationError("Wymagane są zarówno godzina wyjścia, jak i powrotu.")
        diff: timedelta = self.end_time - self.start_time
        minutes = int(diff.total_seconds() // 60)
        if minutes <= 0:
            raise ValidationError(
                {"total_time": "Obliczony czas wyjścia musi wynosić co najmniej 1 minutę."}
            )
        return minutes

    def save(self, *args, **kwargs):
        self.total_time = self._compute_total_minutes()
        self.full_clean()
        super().save(*args, **kwargs)