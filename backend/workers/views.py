from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from .models import Worker
from .serializer import WorkerSerializer, CreateWorkerSerializer, GetWorkerSerializer, WorkerBulkCreateSerializer
from rest_framework.permissions import IsAdminUser
from rest_framework.decorators import action
from rest_framework import status
from rest_framework.response import Response

class WorkerViewSet(ModelViewSet):
    serializer_class = WorkerSerializer
    queryset = Worker.objects.all().order_by('id')
    permission_classes = [IsAdminUser]

    def get_serializer_class(self):
        if self.action == 'create':
            return CreateWorkerSerializer
        return GetWorkerSerializer

    @action(detail=False, methods=["post"], url_path="bulk")
    def bulk_create(self, request):
        serializer = WorkerBulkCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        created_workers = serializer.save()
        output_serializer = WorkerSerializer(created_workers, many=True)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)

    
