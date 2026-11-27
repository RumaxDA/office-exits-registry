from rest_framework.routers import DefaultRouter
from .views import WorkLogViewSet

router = DefaultRouter()
router.register("work_logs", WorkLogViewSet)

urlpatterns = [
    router.urls
]
