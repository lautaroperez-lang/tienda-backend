from decimal import Decimal
from app.models import Usuario, Producto, Pedido, ItemPedido
from app.core.security import obtener_password_hash, crear_token_acceso


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def crear_usuario_helper(db, nombre="Test User", email="test@frutimix.com", password="password123", rol="cliente", activo=True):
    user = Usuario(
        nombre=nombre,
        email=email,
        password_hash=obtener_password_hash(password),
        rol=rol,
        activo=activo,
        acepto_tratamiento=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def crear_producto_helper(db, nombre="Jugo Test", precio=1500.0, stock=10):
    prod = Producto(
        nombre=nombre,
        precio_final=precio,
        cuotas_cantidad=3,
        cuotas_valor=round(precio / 3, 2),
        garantia_meses=6,
        stock=stock,
        imagen_url="/demo/naranja.webp",
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    return prod


def crear_pedido_helper(db, usuario_id: int, producto_id: int, cantidad: int = 1, precio_unitario: float = 1500.0):
    total = Decimal(str(precio_unitario * cantidad))
    pedido = Pedido(
        usuario_id=usuario_id,
        total=total,
        estado="pendiente",
    )
    db.add(pedido)
    db.commit()
    db.refresh(pedido)

    item = ItemPedido(
        pedido_id=pedido.id,
        producto_id=producto_id,
        cantidad=cantidad,
        precio_unitario=Decimal(str(precio_unitario)),
    )
    db.add(item)
    db.commit()
    db.refresh(pedido)
    return pedido
