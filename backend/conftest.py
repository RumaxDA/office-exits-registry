from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from workers.models import Worker

WARSAW_TZ = ZoneInfo("Europe/Warsaw")


@pytest.fixture
def worker(db) -> Worker:
    return Worker.objects.create(
        first_name="Jan",
        last_name="Kowalski",
        department="OR",
        is_active=True,
    )


@pytest.fixture
def base_start_time() -> datetime:
    return datetime(2026, 11, 27, 8, 0, tzinfo=WARSAW_TZ)


@pytest.fixture
def valid_end_time(base_start_time: datetime) -> datetime:
    return base_start_time + timedelta(hours=2)