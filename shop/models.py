import uuid

from django.db import models


class Collection(models.Model):
    name = models.CharField(max_length=50, unique=True)
    image = models.CharField(max_length=180)
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["position", "name"]
        verbose_name = "colección"
        verbose_name_plural = "colecciones"

    def __str__(self):
        return self.name


class Product(models.Model):
    class Category(models.TextChoices):
        JUICE = "Jugos", "Jugos"
        SHOT = "Shots", "Shots"
        COMBO = "Combos", "Combos"

    slug = models.SlugField(max_length=80, primary_key=True)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=20, choices=Category.choices)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    description = models.CharField(max_length=220)
    image = models.CharField(max_length=180)
    collections = models.ManyToManyField(Collection, related_name="products", blank=True)
    is_active = models.BooleanField(default=True)
    position = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["position", "name"]
        verbose_name = "producto"
        verbose_name_plural = "productos"

    def __str__(self):
        return self.name


class Order(models.Model):
    class Delivery(models.TextChoices):
        PICKUP = "pickup", "Recoger en el local"
        DELIVERY = "delivery", "Coordinar entrega"

    class PaymentMethod(models.TextChoices):
        CARDNET = "cardnet", "Tarjeta con CardNET"
        TRANSFER = "transfer", "Transferencia bancaria"
        DEPOSIT = "deposit", "Depósito"
        OTHER = "other", "Consultar opciones"

    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        CONFIRMED = "confirmed", "Confirmado"
        PREPARING = "preparing", "En preparación"
        COMPLETED = "completed", "Completado"
        CANCELLED = "cancelled", "Cancelado"

    class PaymentStatus(models.TextChoices):
        PENDING = "pending", "Pendiente de pago"
        PAID = "paid", "Pagado"
        REFUNDED = "refunded", "Reembolsado"

    reference = models.CharField(max_length=24, unique=True, blank=True)
    customer_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=30)
    delivery = models.CharField(max_length=20, choices=Delivery.choices)
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices)
    note = models.CharField(max_length=500, blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING
    )
    payment_status = models.CharField(
        max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING
    )
    total = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "pedido"
        verbose_name_plural = "pedidos"

    def __str__(self):
        return self.reference or f"Pedido #{self.pk}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_items",
    )
    product_name = models.CharField(max_length=100)
    quantity = models.PositiveSmallIntegerField()
    unit_price = models.DecimalField(max_digits=8, decimal_places=2)

    class Meta:
        verbose_name = "artículo de pedido"
        verbose_name_plural = "artículos de pedido"

    @property
    def line_total(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f"{self.quantity} x {self.product_name}"


class Reservation(models.Model):
    reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    customer_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=30)
    date = models.DateField()
    guests = models.PositiveSmallIntegerField()
    details = models.CharField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["date", "-created_at"]
        verbose_name = "reserva"
        verbose_name_plural = "reservas"

    def __str__(self):
        return f"{self.customer_name} — {self.date:%d/%m/%Y}"
