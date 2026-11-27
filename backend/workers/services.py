from typing import TypedDict

from django.core.exceptions import ValidationError
from django.db import transaction

from .models import Worker


class WorkerInput(TypedDict, total=False):
    first_name: str
    last_name: str
    department: str
    is_active: bool


def bulk_create_workers(workers_data: list[WorkerInput]) -> list[Worker]:
    if not workers_data:
        return []

    workers: list[Worker] = []
    for item in workers_data:
        worker = Worker(
            first_name=item["first_name"].strip(),
            last_name=item["last_name"].strip(),
            department=item.get("department", Worker._meta.get_field("department").default),
            is_active=item.get("is_active", True),
        )
        worker.full_clean()
        workers.append(worker)

    with transaction.atomic():
        return Worker.objects.bulk_create(workers)
