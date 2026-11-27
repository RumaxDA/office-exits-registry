from datetime import datetime, timedelta

import pytest
from django.core.exceptions import ValidationError

from work_logs.models import WorkLog
from work_logs.services import create_work_log, validate_time_range
from workers.models import Worker


def test_validate_time_range_valid(base_start_time: datetime, valid_end_time: datetime):
    validate_time_range(base_start_time, valid_end_time)


@pytest.mark.parametrize(
    "offset",
    [
        timedelta(minutes=0),
        timedelta(minutes=-1),
        timedelta(hours=-3),
    ],
)
def test_validate_time_range_invalid_raises_validation_error(
    base_start_time: datetime,
    offset: timedelta,
):
    invalid_end_time = base_start_time + offset

    with pytest.raises(ValidationError):
        validate_time_range(base_start_time, invalid_end_time)


def test_create_work_log_success(
    worker: Worker,
    base_start_time: datetime,
    valid_end_time: datetime,
):
    log = create_work_log(
        worker=worker,
        record_type="sluzbowe",
        start_time=base_start_time,
        end_time=valid_end_time,
        description="Wizyta w terenie",
    )

    assert log.pk is not None
    assert log.worker == worker
    assert log.start_time == base_start_time
    assert log.end_time == valid_end_time
    assert WorkLog.objects.count() == 1


@pytest.mark.parametrize("offset", [timedelta(0), timedelta(hours=-1)])
def test_create_work_log_invalid_range_does_not_save(
    worker: Worker,
    base_start_time: datetime,
    offset: timedelta,
):
    invalid_end_time = base_start_time + offset

    with pytest.raises(ValidationError):
        create_work_log(
            worker=worker,
            record_type="prywatne",
            start_time=base_start_time,
            end_time=invalid_end_time,
            description="Wyjście prywatne",
        )

    assert WorkLog.objects.count() == 0