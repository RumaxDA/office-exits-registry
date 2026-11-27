import pytest
from django.core.exceptions import ValidationError

from workers.models import Worker
from workers.services import bulk_create_workers


@pytest.mark.django_db
def test_bulk_create_workers_success():
    payload = [
        {"first_name": "Jan", "last_name": "Kowalski", "department": "OR"},
        {"first_name": "Anna", "last_name": "Nowak", "department": "FN", "is_active": False},
    ]

    created = bulk_create_workers(payload)

    assert len(created) == 2
    assert all(worker.pk is not None for worker in created)
    assert Worker.objects.count() == 2
    assert Worker.objects.get(last_name="Nowak").is_active is False


@pytest.mark.django_db
def test_bulk_create_workers_invalid_department_rolls_back():
    payload = [
        {"first_name": "Jan", "last_name": "Kowalski", "department": "OR"},
        {"first_name": "Piotr", "last_name": "Zieliński", "department": "NIEISTNIEJACY"},
    ]

    with pytest.raises(ValidationError):
        bulk_create_workers(payload)

    assert Worker.objects.count() == 0