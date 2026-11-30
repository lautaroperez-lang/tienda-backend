# FrutiMix - E-commerce

Plataforma de comercio electrónico para venta de jugos naturales y licuados artesanales, construida con arquitectura modular en Backend (**FastAPI**, **SQLAlchemy**, **PostgreSQL**) y Frontend (**React**, **Vite**, **Tailwind CSS**, **PWA**), cumpliendo con la **Ley Nº 24.240** de Defensa del Consumidor, la **Ley Nº 25.326** de Protección de Datos Personales y la **Disposición 954/2025**.

---

## Estructura del Proyecto

- `app/`: Código fuente de la API FastAPI (modelos, routers, servicios, esquemas y configuración de base de datos).
- `tienda-frontend/`: Aplicación frontend en React + Vite + Tailwind CSS + PWA.
- `scripts/`: Scripts utilitarios (ej. `seed.py` para carga inicial de productos y usuario admin).
- `tests/`: Suite de tests automatizados unitarios y de integración para el backend.

---

## Tests

El proyecto cuenta con testing automatizado tanto en Backend como en Frontend:

### 1. Backend (FastAPI + Pytest)

Los tests del backend se ejecutan con una base de datos SQLite en memoria (`sqlite:///:memory:` con `StaticPool`), aislando los tests para crear y destruir las tablas en cada caso de prueba sin afectar la base de datos de producción (Neon / PostgreSQL).

Para correr los tests del backend desde la raíz del proyecto:

```bash
# En Windows (PowerShell) con el entorno virtual .venv
& .venv\Scripts\pytest.exe -v

# O activando el entorno virtual previamente:
.venv\Scripts\activate
pytest -v
```

Casos cubiertos en el backend:
- `tests/test_salud.py`: Verificación de salud y conectividad de base de datos (`GET /salud`).
- `tests/test_usuarios.py`: Registro de usuarios, obligatoriedad del consentimiento de datos (Ley 25.326) y control de emails duplicados.
- `tests/test_pedidos.py`: Creación transaccional de pedidos, congelamiento de precios, descuento de stock y rollback ante stock insuficiente (409).
- `tests/test_arrepentimiento.py`: Ejercicio del derecho de arrepentimiento sin sesión (Disposición 954/2025), emisión de código registral y protección contra enumeración de pedidos inexistentes.
- `tests/test_imagen.py`: Subida de imágenes, validación de firmas mágicas binarias (rechazo de archivos trampa con 415), control de roles (403 para clientes) y autenticación (401 sin token).

### 2. Frontend (React + Vitest + Testing Library)

Los tests del frontend se ejecutan con **Vitest** en entorno **jsdom** utilizando `@testing-library/react` y `@testing-library/jest-dom`.

Para correr los tests del frontend:

```bash
# Ejecutar suite completa una vez:
cd tienda-frontend
npm run test:run

# Modo interactivo / vigilancia (watch):
npm test
```

Casos cubiertos en el frontend:
- `src/hooks/useConectado.test.js`: Hook de conectividad que detecta estado online/offline y reacciona a eventos de red.
- `src/pages/Registro.test.jsx`: Formulario de registro legal que verifica el estado inicial del checkbox de consentimiento y la habilitación del botón "Crear cuenta".
- `src/pages/Arrepentimiento.test.jsx`: Formulario público de revocación sin sesión que envía la solicitud sin header de autorización y valida el renderizado del código registral con `role="status"`.
- `src/context/CarritoContext.test.jsx`: Lógica del carrito de compras que comprueba agrupación por producto, cálculo correcto del total y persistencia en `localStorage`.
