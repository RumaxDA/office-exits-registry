from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from .models import Worker
from .serializer import WorkerSerializer, CreateWorkerSerializer, GetWorkerSerializer

class WorkerViewSet(ModelViewSet):
    serializer_class = WorkerSerializer
    queryset = Worker.objects.all().order_by('id')

    def get_serializer_class(self):
        if self.action == 'create':
            return CreateWorkerSerializer
        return GetWorkerSerializer

    
