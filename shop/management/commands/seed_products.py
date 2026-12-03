from django.core.management.base import BaseCommand

from shop.models import Collection, Product


COLLECTIONS = (
    ("Detox", "reference/category-detox.jpg"),
    ("Inmunidad", "reference/category-immunity.jpg"),
    ("Energía", "reference/category-energy.jpg"),
    ("Hidratación", "reference/category-hydration.jpg"),
    ("Proteína", "reference/category-protein.jpg"),
    ("Bienestar", "reference/category-wellness.jpg"),
)

PRODUCTS = (
    {
        "slug": "verde-vital",
        "name": "Vital Verde",
        "category": Product.Category.JUICE,
        "price": "250",
        "description": "Una mezcla verde para tus días activos.",
        "image": "products/envase-verde-detox.jpg",
        "collections": ("Detox", "Hidratación", "Bienestar"),
    },
    {
        "slug": "sol-tropical",
        "name": "Sol Tropical",
        "category": Product.Category.JUICE,
        "price": "250",
        "description": "Un sabor alegre con notas tropicales.",
        "image": "products/envase-sunshine-glow.jpg",
        "collections": ("Inmunidad", "Bienestar"),
    },
    {
        "slug": "frutos-vivos",
        "name": "Frutos del Bosque",
        "category": Product.Category.JUICE,
        "price": "275",
        "description": "Frutas con carácter y mucho color.",
        "image": "products/envase-berry-blast.jpg",
        "collections": ("Energía", "Bienestar"),
    },
    {
        "slug": "citrus-fresh",
        "name": "Cítrico Fresco",
        "category": Product.Category.JUICE,
        "price": "250",
        "description": "Toque cítrico para refrescar tu momento.",
        "image": "products/envase-mango-magic.jpg",
        "collections": ("Energía", "Hidratación"),
    },
    {
        "slug": "shot-ginger",
        "name": "Shot de Jengibre",
        "category": Product.Category.SHOT,
        "price": "150",
        "description": "Pequeño, intenso y lleno de sabor.",
        "image": "products/envase-sunshine-glow.jpg",
        "collections": ("Energía", "Detox"),
    },
    {
        "slug": "shot-verde",
        "name": "Shot Verde",
        "category": Product.Category.SHOT,
        "price": "150",
        "description": "Un shot fresco para disfrutar despacito.",
        "image": "products/envase-verde-detox.jpg",
        "collections": ("Detox", "Hidratación"),
    },
    {
        "slug": "mix-rosado",
        "name": "Mezcla Rosada",
        "category": Product.Category.JUICE,
        "price": "275",
        "description": "Una combinación frutal de tono vibrante.",
        "image": "products/envase-berry-blast.jpg",
        "collections": ("Inmunidad", "Bienestar"),
    },
    {
        "slug": "combo-frescura",
        "name": "Combo Frescura",
        "category": Product.Category.COMBO,
        "price": "650",
        "description": "Tres sabores para compartir o darte gusto.",
        "image": "products/envase-pineapple-mint.jpg",
        "collections": ("Proteína", "Bienestar"),
    },
)


class Command(BaseCommand):
    help = "Carga las categorías y productos de muestra de la tienda."

    def handle(self, *args, **options):
        collection_objects = {}
        for position, (name, image) in enumerate(COLLECTIONS):
            collection, _ = Collection.objects.update_or_create(
                name=name,
                defaults={"image": image, "position": position},
            )
            collection_objects[name] = collection

        for position, data in enumerate(PRODUCTS):
            product_data = {key: value for key, value in data.items() if key != "collections"}
            product, _ = Product.objects.update_or_create(
                slug=data["slug"],
                defaults={**product_data, "position": position, "is_active": True},
            )
            product.collections.set(
                [collection_objects[name] for name in data["collections"]]
            )

        self.stdout.write(self.style.SUCCESS("Catálogo de muestra cargado correctamente."))
