import json
from datetime import timedelta
from decimal import Decimal

from django.test import Client, TestCase
from django.utils import timezone

from .models import Order, OrderItem, Product, Reservation


class StorefrontTests(TestCase):
    def setUp(self):
        Product.objects.create(
            slug="verde-vital",
            name="Vital Verde",
            category=Product.Category.JUICE,
            price=Decimal("250.00"),
            description="Jugo fresco",
            image="products/envase-verde-detox.jpg",
        )

    def test_storefront_renders_products_from_database(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Vital Verde")
        self.assertContains(response, "/static/products/envase-verde-detox.jpg")


class OrderTests(TestCase):
    def setUp(self):
        Product.objects.create(
            slug="verde-vital",
            name="Vital Verde",
            category=Product.Category.JUICE,
            price=Decimal("250.00"),
            description="Jugo fresco",
            image="products/envase-verde-detox.jpg",
        )

    def post_order(self, **overrides):
        payload = {
            "customer_name": "Ana Pérez",
            "phone": "+1 (809) 555-0101",
            "delivery": Order.Delivery.PICKUP,
            "payment_method": Order.PaymentMethod.CARDNET,
            "note": "",
            "items": [{"product_id": "verde-vital", "quantity": 2}],
        }
        payload.update(overrides)
        return self.client.post(
            "/api/orders/",
            data=json.dumps(payload),
            content_type="application/json",
        )

    def test_order_uses_server_price_and_is_saved_pending(self):
        response = self.post_order(
            items=[{"product_id": "verde-vital", "quantity": 2, "price": 0.01}]
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["total"], "500.00")
        self.assertEqual(response.json()["payment_status"], Order.PaymentStatus.PENDING)
        order = Order.objects.get()
        self.assertEqual(order.reference, "MMV-000001")
        self.assertEqual(order.payment_method, Order.PaymentMethod.CARDNET)
        self.assertEqual(order.payment_status, Order.PaymentStatus.PENDING)
        self.assertEqual(order.items.get().unit_price, Decimal("250.00"))

    def test_unknown_or_inactive_product_does_not_create_order(self):
        response = self.post_order(
            items=[{"product_id": "no-existe", "quantity": 1}]
        )

        self.assertEqual(response.status_code, 409)
        self.assertEqual(Order.objects.count(), 0)
        self.assertEqual(OrderItem.objects.count(), 0)

    def test_invalid_quantity_is_rejected(self):
        response = self.post_order(
            items=[{"product_id": "verde-vital", "quantity": True}]
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_get_is_not_allowed_for_order_creation(self):
        response = self.client.get("/api/orders/")

        self.assertEqual(response.status_code, 405)

    def test_order_creation_requires_a_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        response = client.post(
            "/api/orders/",
            data=json.dumps(
                {
                    "customer_name": "Ana Pérez",
                    "phone": "8095550101",
                    "delivery": Order.Delivery.PICKUP,
                    "payment_method": Order.PaymentMethod.CARDNET,
                    "items": [{"product_id": "verde-vital", "quantity": 1}],
                }
            ),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(Order.objects.count(), 0)


class ReservationTests(TestCase):
    def test_reservation_is_saved(self):
        response = self.client.post(
            "/api/reservations/",
            data=json.dumps(
                {
                    "customer_name": "Ana Pérez",
                    "phone": "8095550101",
                    "date": (timezone.localdate() + timedelta(days=2)).isoformat(),
                    "guests": 10,
                    "details": "Jugos para una reunión",
                }
            ),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Reservation.objects.count(), 1)
        self.assertTrue(response.json()["reference"])

    def test_past_reservation_date_is_rejected(self):
        response = self.client.post(
            "/api/reservations/",
            data=json.dumps(
                {
                    "customer_name": "Ana Pérez",
                    "phone": "8095550101",
                    "date": (timezone.localdate() - timedelta(days=1)).isoformat(),
                    "guests": 10,
                    "details": "Jugos para una reunión",
                }
            ),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Reservation.objects.count(), 0)
