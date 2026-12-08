from django.db import models


class DepartmentReportRecipient(models.Model):
    department = models.CharField(max_length=120, db_index=True)
    email = models.EmailField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["department", "email"]
        constraints = [
            models.UniqueConstraint(
                fields=["department", "email"],
                name="unique_department_report_recipient",
            )
        ]

    def __str__(self) -> str:
        return f"{self.department} -> {self.email}"