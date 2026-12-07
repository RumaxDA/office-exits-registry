from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from .models import Worker
from .serializer import WorkerSerializer, CreateWorkerSerializer, GetWorkerSerializer
from rest_framework.permissions import IsAdminUser
from rest_framework.decorators import action
from rest_framework import status
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from app.permissions import IsSecretariatOrAdmin

class WorkerViewSet(ModelViewSet):
    serializer_class = WorkerSerializer
    queryset = Worker.objects.all().order_by('id')
    permission_classes = [IsAdminUser]

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'create', 'bulk_create_workers']:
            return [IsSecretariatOrAdmin()]
        return [IsAdminUser()]

    def get_serializer_class(self):
        if self.action in ['create', 'bulk_create_workers']:
            return CreateWorkerSerializer
        return GetWorkerSerializer


    @extend_schema(
    request=CreateWorkerSerializer(many=True),
    responses={201: GetWorkerSerializer(many=True)},
    )
    @action(detail=False, methods=["post"], url_path="bulk-create")
    def bulk_create_workers(self, request):
        if not isinstance(request.data, list):
            return Response(
                {"error": "List of objects required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data=request.data, many=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
