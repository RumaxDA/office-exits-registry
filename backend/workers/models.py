# workers/models.py
from django.db import models


class Worker(models.Model):
    DEPARTMENT_CHOICES = [
        ("OR", "Wydział Organizacyjny"),
        ("RP", "Biuro Radców Prawnych"),
        ("SPK", "Specjalista ds. Kontroli"),
        ("AW", "Audytor Wewnętrzny"),
        ("IZP", "Wydział Inwestycji i Zamówień Publicznych"),
        ("RDN", "Wydział Zarządzania Ruchem Drogowym i Nieruchomościami"),
        ("FN", "Wydział Finansowy"),
        ("OKP", "Wydział Oświaty, Kultury i Promocji"),
        ("OS", "Wydział Ochrony Środowiska"),
        ("BIA", "Wydział Budownictwa i Architektury"),
        ("KMIT", "Wydział Komunikacji i Transportu"),
        ("GKK", "Wydział Geodezji, Kartografii, Katastru i Gospodarki Nieruchomościami"),
        ("PODGK", "Powiatowy Ośrodek Dokumentacji Geodezyjno-Kartograficznej"),
        ("PINB", "Powiatowy Inspektorat Nadzoru Budowlanego"),
    ]

    first_name = models.CharField(max_length=100, verbose_name="Imię")
    last_name = models.CharField(max_length=100, verbose_name="Nazwisko")
    department = models.CharField(
        max_length=10,
        choices=DEPARTMENT_CHOICES,
        default="OR",
        verbose_name="Wydział / Jednostka",
    )
    is_active = models.BooleanField(default=True, verbose_name="Aktywny")

    class Meta:
        ordering = ["last_name", "first_name"]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.department})"

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)