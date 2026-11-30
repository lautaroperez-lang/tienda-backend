import os
from pathlib import Path
from fastapi import FastAPI, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import engine, Base, get_db
from app.routers import auth, pedidos, usuarios, productos

# Autocrear tablas en la base de datos
Base.metadata.create_all(bind=engine)

app = FastAPI(title="ModaMinimal - E-commerce API")

# Compresión GZip para respuestas mayores a 1000 bytes
app.add_middleware(GZipMiddleware, minimum_size=1000)


# Clase personalizada para servir archivos estáticos con cabecera Cache-Control
class StaticConCache(StaticFiles):
    def file_response(self, *args, **kwargs):
        response = super().file_response(*args, **kwargs)
        if response.status_code == 200:
            response.headers["Cache-Control"] = "public, max-age=2592000, immutable"
        return response


# Asegurar directorios para archivos estáticos antes de montar
Path("uploads/productos").mkdir(parents=True, exist_ok=True)
Path("app/static/demo").mkdir(parents=True, exist_ok=True)

# Montar servidor de archivos estáticos con caché de 30 días
app.mount("/static", StaticConCache(directory="uploads"), name="static")
app.mount("/demo", StaticConCache(directory="app/static/demo"), name="demo")

# Configuración CORS con orígenes controlados
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "")
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in allowed_origins_env.split(",")
    if origin.strip()
] or [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir routers
app.include_router(auth.router)
app.include_router(pedidos.router)
app.include_router(usuarios.router)
app.include_router(productos.router)


@app.get("/")
def read_root():
    return {
        "mensaje": "Bienvenido a la API de ModaMinimal",
        "normativa": "Ley Nº 24.240 - Defensa del Consumidor",
    }


@app.get("/salud")
def check_salud(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"estado": "ok", "base": "ok"}
