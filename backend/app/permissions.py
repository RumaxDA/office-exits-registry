from rest_framework.permissions import BasePermission, SAFE_METHODS

SECRETARIAT_GROUP_NAME = "Sekretariat"


def is_in_secretariat(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and user.groups.filter(name=SECRETARIAT_GROUP_NAME).exists()
    )


class IsSecretariatOrAdmin(BasePermission):
    """Pozwala na dostęp administratorom (is_staff) oraz użytkownikom w grupie Sekretariat."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return bool(user.is_staff or is_in_secretariat(user))


class IsAdminOrSecretariatReadOnly(BasePermission):
    """
    Administrator ma pełny dostęp (GET, POST, PATCH, DELETE).
    Sekretariat może tylko odczytywać dane (GET, HEAD, OPTIONS) — np. listę pracowników do formularza wyjść.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_staff:
            return True
        return request.method in SAFE_METHODS and is_in_secretariat(user)