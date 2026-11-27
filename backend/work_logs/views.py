from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from .models import WorkLog
from .serializer import WorkLogSerializer, CreateWorkLogSerializer

class WorkLogViewSet(ModelViewSet):
    serializer_class = WorkLogSerializer
    queryset = WorkLog.objects.all().order_by('id')

    def get_serializer_class(self):
        if self.action == 'create':
            return CreateWorkLogSerializer
        return WorkLogSerializer

    
