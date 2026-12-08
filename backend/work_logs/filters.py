from datetime import datetime
from django.utils import timezone
import django_filters
from rest_framework.exceptions import ValidationError
from .models import WorkLog

QUARTER_MONTHS = {
    1: (1, 3),
    2: (4, 6),
    3: (7, 9),
    4: (10, 12),
}


def get_quarter_bounds(quarter_str: str):
    """Zamienia 'YYYY-QN' na (start_dt, end_dt) w aktywnej strefie czasowej."""
    try:
        year_part, q_part = quarter_str.strip().upper().split("-")
        year = int(year_part)
        if not q_part.startswith("Q"):
            raise ValueError
        quarter = int(q_part[1:])
        if quarter not in QUARTER_MONTHS:
            raise ValueError
    except ValueError:
        raise ValidationError(
            {"quarter": "Nieprawidłowy format kwartału. Użyj formatu RRRR-Qn, np. 2026-Q4."}
        )

    start_month, end_month = QUARTER_MONTHS[quarter]
    tz = timezone.get_current_timezone()

    start_dt = timezone.make_aware(datetime(year, start_month, 1, 0, 0, 0), tz)

    if end_month == 12:
        next_year, next_month = year + 1, 1
    else:
        next_year, next_month = year, end_month + 1

    end_dt = timezone.make_aware(datetime(next_year, next_month, 1, 0, 0, 0), tz)
    return start_dt, end_dt


class WorkLogFilter(django_filters.FilterSet):
    worker = django_filters.NumberFilter(field_name="worker_id")
    quarter = django_filters.CharFilter(method="filter_quarter")

    class Meta:
        model = WorkLog
        fields = ["worker", "quarter"]

    def filter_quarter(self, queryset, name, value):
        if not value:
            return queryset
        start_dt, end_dt = get_quarter_bounds(value)
        return queryset.filter(start_time__gte=start_dt, start_time__lt=end_dt)