from datetime import datetime
import time
from django.core.exceptions import ValidationError
from workers.models import Worker
from .models import WorkLog
from io import BytesIO
from pathlib import Path
from django.conf import settings
from django.db.models import F, Sum, Value
from django.db.models.functions import Coalesce, Concat
from openpyxl import Workbook
from openpyxl.styles import Font

from .filters import get_quarter_bounds
from .models import WorkLog
from .serializer import get_current_quarter_str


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


ALLOWED_QUARTERLY_ORDERING = {
    "last_name",
    "-last_name",
    "first_name",
    "-first_name",
    "department",
    "-department",
    "total_minutes",
    "-total_minutes",
    "worker_label",
    "-worker_label",
}


def format_minutes_hm(total_minutes: int) -> str:
    safe = max(0, int(total_minutes or 0))
    hours, minutes = divmod(safe, 60)
    return f"{hours} h {minutes} min"


def get_quarterly_summary_queryset(
    quarter_param: str | None = None,
    ordering_param: str = "last_name",
):
    resolved_quarter = quarter_param or get_current_quarter_str()
    start_dt, end_dt = get_quarter_bounds(resolved_quarter)

    qs = (
        WorkLog.objects.filter(start_time__gte=start_dt, start_time__lt=end_dt)
        .values(
            "worker_id",
            first_name=F("worker__first_name"),
            last_name=F("worker__last_name"),
            department=F("worker__department"),
        )
        .annotate(
            total_minutes=Coalesce(Sum("total_time"), 0),
            worker_label=Concat(
                F("worker__last_name"),
                Value(" "),
                F("worker__first_name"),
                Value(" ("),
                Coalesce(F("worker__department"), Value("brak wydziału")),
                Value(")"),
            ),
        )
    )

    if ordering_param in ALLOWED_QUARTERLY_ORDERING:
        qs = qs.order_by(ordering_param, "worker_id")
    else:
        qs = qs.order_by("last_name", "first_name", "worker_id")

    return resolved_quarter, qs


def build_quarterly_summary_xlsx_bytes(
    quarter_param: str | None = None,
    ordering_param: str = "last_name",
) -> tuple[str, bytes]:
    resolved_quarter, qs = get_quarterly_summary_queryset(
        quarter_param=quarter_param,
        ordering_param=ordering_param,
    )

    wb = Workbook()
    ws = wb.active
    ws.title = f"Bilans {resolved_quarter}"[:31]

    headers = [
        "Kwartał",
        "Nazwisko",
        "Imię",
        "Wydział",
        "Czas wyjść (min)",
        "Czas wyjść (h + min)",
    ]
    ws.append(headers)

    for cell in ws[1]:
        cell.font = Font(bold=True)

    for row in qs.iterator(chunk_size=500):
        total_min = int(row["total_minutes"] or 0)
        ws.append([
            resolved_quarter,
            row["last_name"] or "",
            row["first_name"] or "",
            row["department"] or "brak wydziału",
            total_min,
            format_minutes_hm(total_min),
        ])

    for column_cells in ws.columns:
        max_len = max(len(str(c.value or "")) for c in column_cells)
        col_letter = column_cells[0].column_letter
        ws.column_dimensions[col_letter].width = min(max_len + 4, 45)

    buffer = BytesIO()
    wb.save(buffer)
    return resolved_quarter, buffer.getvalue()


def save_quarterly_report_file(
    task_id: str,
    quarter_param: str | None = None,
    ordering_param: str = "last_name",
) -> dict[str, str]:
    resolved_quarter, xlsx_bytes = build_quarterly_summary_xlsx_bytes(
        quarter_param=quarter_param,
        ordering_param=ordering_param,
    )

    reports_dir = Path(settings.MEDIA_ROOT) / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)

    filename = f"bilans-kwartalny-{resolved_quarter}.xlsx"
    stored_name = f"{task_id}_{filename}"
    file_path = reports_dir / stored_name
    file_path.write_bytes(xlsx_bytes)

    return {
        "quarter": resolved_quarter,
        "filename": filename,
        "stored_name": stored_name,
    }

def cleanup_old_report_files(max_age_seconds: int = 86400) -> int:
    reports_dir = Path(settings.MEDIA_ROOT) / "reports"
    if not reports_dir.is_dir():
        return 0

    cutoff = time.time() - max_age_seconds
    deleted_count = 0

    for file_path in reports_dir.iterdir():
        if not file_path.is_file():
            continue
        try:
            if file_path.stat().st_mtime < cutoff:
                file_path.unlink()
                deleted_count += 1
        except OSError:
            continue

    return deleted_count