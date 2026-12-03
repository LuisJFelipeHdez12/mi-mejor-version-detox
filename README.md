# Mi Mejor Version Detox

Tienda en español para Mi Mejor Version Detox, con catálogo administrable, carrito, pedidos y solicitudes de reserva guardadas en una base de datos Django.

## Requisitos

- Python 3.12 o posterior.
- Una base de datos SQLite para desarrollo. En producción, PostgreSQL.

## Ejecutar localmente en Windows

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_products
python manage.py createsuperuser
python manage.py runserver
```

Abre `http://127.0.0.1:8000/`. El panel administrativo está en `/admin/`; desde allí puedes gestionar productos, pedidos, pagos y reservas. Ajusta los nombres, ingredientes y precios de muestra antes de aceptar pedidos reales.

## Base de datos y despliegue

- SQLite se usa de forma predeterminada en local y el archivo de la base de datos no se sube a Git.
- En producción, configura `DATABASE_URL` con una base PostgreSQL persistente; también configura `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS` y `CSRF_TRUSTED_ORIGINS` en el proveedor de hosting.
- El proyecto incluye un `Procfile` para iniciar Django con Gunicorn. Después de desplegar, ejecuta `python manage.py migrate`, `python manage.py seed_products` y crea una cuenta de administrador.
- GitHub aloja el código, no ejecuta Django por sí mismo. La tienda necesita un hosting compatible con Python/Django.

## Pedidos y pagos

Al enviar una compra, Django vuelve a comprobar los productos y sus precios, guarda el pedido y sus artículos, y devuelve un número de referencia. Los pedidos y pagos quedan pendientes hasta que el negocio confirme la disponibilidad y el pago. Las reservas también se guardan en la base de datos y pueden revisarse desde el panel administrativo.

CardNET es la pasarela elegida, pero **la integración de cobro aún no está habilitada**. Por el momento, seleccionar tarjeta solo registra esa preferencia: no crea un enlace de pago ni cobra. Antes de activar pagos reales, hay que completar y probar la integración oficial de CardNET en un entorno de pruebas. Nunca se solicitan ni almacenan números de tarjeta, códigos de seguridad o claves dentro de esta tienda.

## Imágenes

Las tarjetas muestran recortes de los envases originales de la imagen de referencia, ampliados con un filtro de nitidez moderado. Sus etiquetas originales se conservan; los nombres en español aparecen en las tarjetas del catálogo. La captura original limita la nitidez recuperable: una ampliación no puede recrear detalles que no están en los píxeles de origen.

## Estructura principal

- `config/`: ajustes, rutas y servidores WSGI/ASGI de Django.
- `shop/`: modelos, administración, APIs, formularios, plantilla y pruebas.
- `assets/`: logo e imágenes estáticas de la tienda.
- `shop/static/shop/`: estilos y JavaScript del escaparate.
- `requirements.txt`: dependencias de Django, PostgreSQL y despliegue.
