from rest_framework.routers import DefaultRouter
from .views import DepartmentReportRecipientViewSet

router = DefaultRouter()
router.register(
    r"report-recipients",
    DepartmentReportRecipientViewSet,
    basename="department-report-recipient",
)

urlpatterns = router.urls