import json
from decimal import Decimal

from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import render
from django.templatetags.static import static
from django.views.decorators.http import require_POST

from .forms import OrderForm, ReservationForm
from .models import Order, OrderItem, Product, Reservation


def storefront(request):
    products = []
    for product in Product.objects.filter(is_active=True).prefetch_related("collections"):
        products.append(
            {
                "id": product.slug,
                "name": product.name,
                "category": product.category,
                "price": int(product.price) if product.price == product.price.to_integral_value() else float(product.price),
                "description": product.description,
                "image": static(product.image),
                "collections": [collection.name for collection in product.collections.all()],
            }
        )
    return render(request, "shop/index.html", {"products": products})


def _read_json(request):
    if request.content_type != "application/json":
        return None, JsonResponse({"error": "La solicitud debe enviarse en formato JSON."}, status=415)
    try:
        payload = json.loads(request.body)
    except (UnicodeDecodeError, json.JSONDecodeError):
        return None, JsonResponse({"error": "El contenido de la solicitud no es un JSON válido."}, status=400)
    if not isinstance(payload, dict):
        return None, JsonResponse({"error": "La solicitud debe contener un objeto JSON."}, status=400)
    return payload, None


@require_POST
def create_order(request):
    payload, error = _read_json(request)
    if error:
        return error

    form = OrderForm(payload)
    if not form.is_valid():
        return JsonResponse(
            {"error": "Revisa tus datos: " + "; ".join(form.errors.get_json_data()[field][0]["message"] for field in form.errors)},
            status=400,
        )

    requested_items = payload.get("items")
    if not isinstance(requested_items, list) or not requested_items or len(requested_items) > 30:
        return JsonResponse({"error": "Agrega entre 1 y 30 productos para continuar."}, status=400)

    quantities = {}
    for item in requested_items:
        if not isinstance(item, dict):
            return JsonResponse({"error": "Hay un producto no válido en el carrito."}, status=400)
        slug = item.get("product_id")
        quantity = item.get("quantity")
        if (
            not isinstance(slug, str)
            or type(quantity) is not int
            or not 1 <= quantity <= 99
        ):
            return JsonResponse({"error": "Hay un producto o cantidad no válida en el carrito."}, status=400)
        quantities[slug] = quantities.get(slug, 0) + quantity
        if quantities[slug] > 99:
            return JsonResponse({"error": "La cantidad máxima por producto es 99."}, status=400)

    with transaction.atomic():
        products = {
            product.slug: product
            for product in Product.objects.select_for_update().filter(
                slug__in=quantities, is_active=True
            )
        }
        if len(products) != len(quantities):
            return JsonResponse(
                {"error": "Uno o más productos ya no están disponibles. Actualiza la tienda e inténtalo otra vez."},
                status=409,
            )

        total = sum(
            (products[slug].price * quantity for slug, quantity in quantities.items()),
            Decimal("0.00"),
        )
        order = Order.objects.create(
            **form.cleaned_data,
            total=total,
            status=Order.Status.PENDING,
            payment_status=Order.PaymentStatus.PENDING,
        )
        order.reference = f"MMV-{order.pk:06d}"
        order.save(update_fields=["reference"])
        OrderItem.objects.bulk_create(
            [
                OrderItem(
                    order=order,
                    product=products[slug],
                    product_name=products[slug].name,
                    quantity=quantity,
                    unit_price=products[slug].price,
                )
                for slug, quantity in quantities.items()
            ]
        )

    return JsonResponse(
        {
            "reference": order.reference,
            "total": str(order.total),
            "status": order.status,
            "payment_status": order.payment_status,
        },
        status=201,
    )


@require_POST
def create_reservation(request):
    payload, error = _read_json(request)
    if error:
        return error

    form = ReservationForm(payload)
    if not form.is_valid():
        messages = [
            message
            for field_errors in form.errors.get_json_data().values()
            for message in (error["message"] for error in field_errors)
        ]
        return JsonResponse({"error": "Revisa tus datos: " + "; ".join(messages)}, status=400)

    reservation = Reservation.objects.create(**form.cleaned_data)
    return JsonResponse(
        {"reference": str(reservation.reference), "status": "pending"},
        status=201,
    )
