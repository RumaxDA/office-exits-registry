from datetime import datetime
from django.core.exceptions import ValidationError
from workers.models import Worker
from .models import WorkLog


def validate_time_range(start_time: datetime, end_time: datetime) -> None:
    if end_time <= start_time:
        raise ValidationError("Czas zakończenia musi być późniejszy niż czas rozpoczęcia.")


def create_work_log(
    *,
    worker: Worker,
    record_type: str,
    start_time: datetime,
    end_time: datetime,
    description: str = "",
) -> WorkLog:
    validate_time_range(start_time, end_time)
    work_log = WorkLog(
        worker=worker,
        record_type=record_type,
        start_time=start_time,
        end_time=end_time,
        description=description,
    )
    work_log.full_clean()
    work_log.save()
    return work_log