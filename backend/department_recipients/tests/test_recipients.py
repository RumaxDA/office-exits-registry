import pytest
from django.contrib import admin
from django.db import IntegrityError
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from department_recipients.models import DepartmentReportRecipient
from department_recipients.serializer import DepartmentReportRecipientSerializer
from workers.models import Worker


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.mark.django_db
class TestDepartmentReportRecipientModel:
    def test_str_and_defaults(self):
        recipient = DepartmentReportRecipient.objects.create(
            department="Wydział IT",
            email="szef.it@firma.pl",
        )
        assert recipient.is_active is True
        assert str(recipient) == "Wydział IT -> szef.it@firma.pl"

    def test_unique_department_and_email_constraint(self):
        DepartmentReportRecipient.objects.create(
            department="Wydział IT",
            email="szef.it@firma.pl",
        )
        with pytest.raises(IntegrityError):
            DepartmentReportRecipient.objects.create(
                department="Wydział IT",
                email="szef.it@firma.pl",
            )

    def test_same_email_allowed_for_different_departments(self):
        r1 = DepartmentReportRecipient.objects.create(
            department="Wydział A",
            email="naczelnik@firma.pl",
        )
        r2 = DepartmentReportRecipient.objects.create(
            department="Wydział B",
            email="naczelnik@firma.pl",
        )
        assert r1.pk != r2.pk


class TestDepartmentReportRecipientSerializer:
    def test_normalizes_email_and_department_whitespace(self):
        serializer = DepartmentReportRecipientSerializer(
            data={
                "department": "  Wydział   Kadr  ",
                "email": "  KADRY@FIRMA.PL  ",
            }
        )
        assert serializer.is_valid(), serializer.errors
        assert serializer.validated_data["department"] == "Wydział Kadr"
        assert serializer.validated_data["email"] == "kadry@firma.pl"

    def test_rejects_blank_department(self):
        serializer = DepartmentReportRecipientSerializer(
            data={
                "department": "   ",
                "email": "test@firma.pl",
            }
        )
        assert not serializer.is_valid()
        assert "department" in serializer.errors

    def test_rejects_invalid_email(self):
        serializer = DepartmentReportRecipientSerializer(
            data={
                "department": "Wydział IT",
                "email": "nie-adres-email",
            }
        )
        assert not serializer.is_valid()
        assert "email" in serializer.errors


@pytest.mark.django_db
class TestDepartmentReportRecipientAPI:
    def test_create_list_and_delete_recipient(self, api_client: APIClient):
        list_url = reverse("department-report-recipient-list")

        create_resp = api_client.post(
            list_url,
            data={"department": "Wydział IT", "email": "IT@FIRMA.PL"},
            format="json",
        )
        assert create_resp.status_code == status.HTTP_201_CREATED
        recipient_id = create_resp.data["id"]
        assert create_resp.data["department"] == "Wydział IT"
        assert create_resp.data["email"] == "it@firma.pl"
        assert create_resp.data["is_active"] is True

        list_resp = api_client.get(list_url)
        assert list_resp.status_code == status.HTTP_200_OK
        results = (
            list_resp.data["results"]
            if isinstance(list_resp.data, dict) and "results" in list_resp.data
            else list_resp.data
        )
        assert len(results) == 1
        assert results[0]["id"] == recipient_id

        detail_url = reverse(
            "department-report-recipient-detail", args=[recipient_id]
        )
        delete_resp = api_client.delete(detail_url)
        assert delete_resp.status_code == status.HTTP_204_NO_CONTENT
        assert DepartmentReportRecipient.objects.count() == 0

    def test_filter_by_department(self, api_client: APIClient):
        DepartmentReportRecipient.objects.create(
            department="Wydział A", email="a@firma.pl"
        )
        DepartmentReportRecipient.objects.create(
            department="Wydział B", email="b@firma.pl"
        )

        url = reverse("department-report-recipient-list")
        resp = api_client.get(url, {"department": "Wydział A"})
        assert resp.status_code == status.HTTP_200_OK
        results = (
            resp.data["results"]
            if isinstance(resp.data, dict) and "results" in resp.data
            else resp.data
        )
        assert len(results) == 1
        assert results[0]["email"] == "a@firma.pl"

    def test_departments_action_returns_distinct_non_empty_departments(
        self, api_client: APIClient
    ):
        Worker.objects.create(
            first_name="Jan", last_name="Kowalski", department="Wydział B"
        )
        Worker.objects.create(
            first_name="Anna", last_name="Nowak", department="Wydział A"
        )
        Worker.objects.create(
            first_name="Piotr", last_name="Zieliński", department="Wydział A"
        )
        Worker.objects.create(
            first_name="Bez", last_name="Wydziału", department=""
        )

        url = reverse("department-report-recipient-departments")
        resp = api_client.get(url)
        assert resp.status_code == status.HTTP_200_OK
        assert resp.data["departments"] == ["Wydział A", "Wydział B"]


class TestDepartmentReportRecipientAdmin:
    def test_model_registered_in_admin(self):
        assert DepartmentReportRecipient in admin.site._registry