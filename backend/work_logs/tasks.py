from celery import shared_task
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

@shared_task
def cleanup_quarterly_xlsx_reports_task(max_age_seconds: int = 86400) -> dict[str, int]:
    deleted = cleanup_old_report_files(max_age_seconds=max_age_seconds)
    return {"deleted_files": deleted}