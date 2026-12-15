from django.db import models
from workers.models import Worker

class DepartmentReportRecipient(models.Model):
    department = models.CharField(
        max_length=10,
        choices=Worker.DEPARTMENT_CHOICES,
        db_index=True,
        verbose_name="Wydział / Jednostka",
    )
    email = models.EmailField(verbose_name="Adres e-mail odbiorcy")
    is_active = models.BooleanField(default=True, verbose_name="Aktywny")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["department", "email"]
        verbose_name = "Odbiorca raportu wydziału"
        verbose_name_plural = "Odbiorcy raportów wydziałów"
        constraints = [
            models.UniqueConstraint(
                fields=["department", "email"],
                name="unique_department_report_recipient",
            )
        ]

    def __str__(self) -> str:
        return f"{self.get_department_display()} ({self.department}) -> {self.email}"