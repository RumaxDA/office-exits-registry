from celery import shared_task
from .services import save_quarterly_report_file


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