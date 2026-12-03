from django.urls import path

from . import views


urlpatterns = [
    path("", views.storefront, name="storefront"),
    path("api/orders/", views.create_order, name="create-order"),
    path("api/reservations/", views.create_reservation, name="create-reservation"),
]
