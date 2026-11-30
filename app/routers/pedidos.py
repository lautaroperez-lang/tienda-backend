from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Pedido, Producto, Usuario
from app.schemas import PedidoCreate, PedidoOut
from app.routers.auth import get_current_user
from app.services import pedido_service, revocacion_service

router = APIRouter(prefix="/pedidos", tags=["Pedidos"])

ESTADOS_VALIDOS = {"pendiente", "aceptado", "en_preparacion", "entregado", "rechazado"}


class EstadoPedidoUpdate(BaseModel):
    estado: str


def verificar_admin(usuario_actual: Usuario = Depends(get_current_user)) -> Usuario:
    if usuario_actual.rol != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acceso denegado: se requiere rol de administrador",
        )
    return usuario_actual


@router.post("/", response_model=PedidoOut, status_code=status.HTTP_201_CREATED)
def crear_pedido_endpoint(
    datos: PedidoCreate,
    db: Session = Depends(get_db),
    usuario_actual: Usuario = Depends(get_current_user),
):
    return pedido_service.crear_pedido(db, usuario_actual, datos)


@router.get("/mios", response_model=list[PedidoOut])
def mis_pedidos(
    db: Session = Depends(get_db),
    usuario_actual: Usuario = Depends(get_current_user),
):
    pedidos = (
        db.query(Pedido)
        .filter(Pedido.usuario_id == usuario_actual.id)
        .order_by(Pedido.creado_en.desc())
        .all()
    )
    return pedidos


@router.get("/admin/todos")
def listar_todos_los_pedidos(
    db: Session = Depends(get_db),
    _: Usuario = Depends(verificar_admin),
):
    pedidos = db.query(Pedido).order_by(Pedido.creado_en.desc()).all()
    resultado = []
    for p in pedidos:
        resultado.append({
            "id": p.id,
            "estado": p.estado,
            "total": float(p.total),
            "creado_en": p.creado_en,
            "cliente": {
                "id": p.usuario.id if p.usuario else None,
                "nombre": p.usuario.nombre if p.usuario else "Usuario eliminado",
                "email": p.usuario.email if p.usuario else "-",
            },
            "items": [
                {
                    "id": item.id,
                    "producto_id": item.producto_id,
                    "nombre_producto": item.nombre_producto or f"Producto #{item.producto_id}",
                    "cantidad": item.cantidad,
                    "precio_unitario": float(item.precio_unitario),
                }
                for item in p.items
            ],
        })
    return resultado


@router.patch("/{pedido_id}/estado")
def cambiar_estado_pedido(
    pedido_id: int,
    datos: EstadoPedidoUpdate,
    db: Session = Depends(get_db),
    _: Usuario = Depends(verificar_admin),
):
    nuevo_estado = datos.estado.strip().lower()
    if nuevo_estado not in ESTADOS_VALIDOS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Estado inválido. Opciones: {', '.join(sorted(ESTADOS_VALIDOS))}",
        )

    pedido = db.query(Pedido).filter(Pedido.id == pedido_id).first()
    if not pedido:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pedido no encontrado",
        )

    estado_anterior = pedido.estado

    # Si se rechaza un pedido que no estaba rechazado/cancelado, devolvemos el stock
    if nuevo_estado == "rechazado" and estado_anterior not in {"rechazado", "cancelado", "revocado"}:
        for item in pedido.items:
            producto = db.query(Producto).filter(Producto.id == item.producto_id).first()
            if producto:
                producto.stock += item.cantidad

    pedido.estado = nuevo_estado
    db.commit()
    db.refresh(pedido)

    return {
        "id": pedido.id,
        "estado": pedido.estado,
        "mensaje": f"Pedido #{pedido.id} actualizado a '{pedido.estado}'",
    }


@router.get("/{pedido_id}", response_model=PedidoOut)
def obtener_pedido(
    pedido_id: int,
    db: Session = Depends(get_db),
    usuario_actual: Usuario = Depends(get_current_user),
):
    pedido = db.query(Pedido).filter(Pedido.id == pedido_id).first()
    if not pedido:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pedido no encontrado",
        )

    if pedido.usuario_id != usuario_actual.id and usuario_actual.rol != "admin":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pedido no encontrado",
        )

    return pedido


@router.post("/{pedido_id}/revocacion", status_code=status.HTTP_201_CREATED)
def solicitar_revocacion(
    pedido_id: int,
    db: Session = Depends(get_db),
    usuario_actual: Usuario = Depends(get_current_user),
):
    solicitud = revocacion_service.revocar(db, usuario_actual, pedido_id)
    return {
        "codigo": solicitud.codigo,
        "pedido_id": solicitud.pedido_id,
        "creada_en": solicitud.creada_en,
    }