from django import forms
from django.core.validators import RegexValidator
from django.utils import timezone

from .models import Order


phone_validator = RegexValidator(
    regex=r"^[0-9+().\-\s]{7,30}$",
    message="Escribe un número de teléfono válido.",
)


class OrderForm(forms.Form):
    customer_name = forms.CharField(max_length=100)
    phone = forms.CharField(max_length=30, validators=[phone_validator])
    delivery = forms.ChoiceField(choices=Order.Delivery.choices)
    payment_method = forms.ChoiceField(choices=Order.PaymentMethod.choices)
    note = forms.CharField(max_length=500, required=False)

    def clean_customer_name(self):
        return self.cleaned_data["customer_name"].strip()

    def clean_phone(self):
        return self.cleaned_data["phone"].strip()

    def clean_note(self):
        return self.cleaned_data["note"].strip()


class ReservationForm(forms.Form):
    customer_name = forms.CharField(max_length=100)
    phone = forms.CharField(max_length=30, validators=[phone_validator])
    date = forms.DateField()
    guests = forms.IntegerField(min_value=1, max_value=500)
    details = forms.CharField(max_length=1000)

    def clean_customer_name(self):
        return self.cleaned_data["customer_name"].strip()

    def clean_phone(self):
        return self.cleaned_data["phone"].strip()

    def clean_details(self):
        return self.cleaned_data["details"].strip()

    def clean_date(self):
        date = self.cleaned_data["date"]
        if date < timezone.localdate():
            raise forms.ValidationError("La fecha de reserva no puede estar en el pasado.")
        return date
