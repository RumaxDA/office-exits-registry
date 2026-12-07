from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from .models import WorkLog
from .serializer import WorkLogSerializer, CreateWorkLogSerializer
from django.db import transaction
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

class WorkLogViewSet(ModelViewSet):
    serializer_class = WorkLogSerializer
    queryset = WorkLog.objects.all().order_by('id')

    def get_serializer_class(self):
        if self.action in ['create', 'bulk_create']:
            return CreateWorkLogSerializer
        return WorkLogSerializer

    @extend_schema(
        request=CreateWorkLogSerializer(many=True),
        responses={201: WorkLogSerializer(many=True)},
    )
    @action(detail=False, methods=["post"], url_path="bulk-create")
    def bulk_create(self, request):
        if not isinstance(request.data, list) or len(request.data) == 0:
            return Response(
            {"error": "Wymagana niepusta lista wpisów."},
            status=status.HTTP_400_BAD_REQUEST,
        )

        serializer = self.get_serializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            instances = serializer.save()

        output_serializer = WorkLogSerializer(instances, many=True)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)