from django.contrib import admin

from .models import Collection, Order, OrderItem, Product, Reservation


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("name", "position")
    ordering = ("position", "name")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "is_active", "position")
    list_filter = ("category", "is_active", "collections")
    search_fields = ("name", "description", "slug")
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ("collections",)
    ordering = ("position", "name")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product", "product_name", "quantity", "unit_price")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "reference",
        "customer_name",
        "phone",
        "total",
        "status",
        "payment_method",
        "payment_status",
        "created_at",
    )
    list_filter = ("status", "payment_method", "payment_status", "created_at")
    search_fields = ("reference", "customer_name", "phone")
    readonly_fields = ("reference", "total", "created_at", "updated_at")
    inlines = (OrderItemInline,)
    ordering = ("-created_at",)


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ("customer_name", "phone", "date", "guests", "created_at")
    list_filter = ("date", "created_at")
    search_fields = ("customer_name", "phone", "details")
    readonly_fields = ("reference", "created_at")
