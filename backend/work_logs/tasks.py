from collections import defaultdict
from pathlib import Path

from celery import shared_task
from django.conf import settings
from django.core.mail import EmailMessage

from department_recipients.models import DepartmentReportRecipient
from .services import cleanup_old_report_files, save_quarterly_report_file


@shared_task(bind=True)
def generate_quarterly_xlsx_task(
    self,
    quarter_param: str | None = None,
    ordering_param: str = "last_name",
) -> dict[str, str]:
    return save_quarterly_report_file(
        task_id=self.request.id,
        quarter_param=quarter_param,
        ordering_param=ordering_param,
    )


@shared_task(bind=True)
def send_department_quarterly_reports_task(
    self,
    quarter_param: str | None = None,
    ordering_param: str = "last_name",
) -> dict[str, object]:
    recipients_qs = DepartmentReportRecipient.objects.filter(is_active=True)

    recipients_by_department: dict[str, list[str]] = defaultdict(list)
    for recipient in recipients_qs:
        department_code = (recipient.department or "").strip()
        recipient_email = (recipient.email or "").strip()
        if department_code and recipient_email:
            recipients_by_department[department_code].append(recipient_email)

    sent_departments: list[str] = []
    skipped_departments: list[str] = []

    for department_code, emails in recipients_by_department.items():
        unique_emails = sorted(set(emails), key=str.lower)
        if not unique_emails:
            continue

        report_info = save_quarterly_report_file(
            task_id=f"{self.request.id}-{department_code}",
            quarter_param=quarter_param,
            ordering_param=ordering_param,
            department=department_code,
        )

        if report_info.get("row_count") == 0:
            skipped_departments.append(department_code)
            continue

        resolved_quarter = report_info.get("quarter") or quarter_param or ""
        filename = report_info.get(
            "filename",
            f"bilans-kwartalny-{resolved_quarter}-{department_code}.xlsx",
        )
        file_path = report_info.get("file_path")

        if not file_path:
            stored_name = Path(report_info.get("stored_name", "")).name
            file_path = str(Path(settings.MEDIA_ROOT) / "reports" / stored_name)

        subject = (
            f"Raport kwartalny wyjść ({resolved_quarter}) – wydział {department_code}"
        )
        body = (
            f"Dzień dobry,\n\n"
            f"W załączniku znajduje się raport kwartalny wyjść dla wydziału "
            f"{department_code} za okres {resolved_quarter}.\n"
        )

        message = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=unique_emails,
        )
        with open(file_path, "rb") as attachment:
            message.attach(
                filename=filename,
                content=attachment.read(),
                mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )

        message.send(fail_silently=False)
        sent_departments.append(department_code)

    return {
        "quarter": quarter_param,
        "sent_departments": sent_departments,
        "skipped_departments": skipped_departments,
    }


@shared_task
def cleanup_quarterly_xlsx_reports_task(max_age_seconds: int = 86400) -> dict[str, int]:
    deleted = cleanup_old_report_files(max_age_seconds=max_age_seconds)
    return {"deleted_files": deleted}