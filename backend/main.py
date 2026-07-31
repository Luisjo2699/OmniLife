import os
import uvicorn
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Carga el .env desde la raíz
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

# Importaciones limpias
from backend.database import engine, Base
from backend.routers import deporte, actividades, finanzas

# Por esto:
from database import engine, Base
from routers import deporte, actividades, finanzas

# Crear tablas
Base.metadata.create_all(bind=engine)


# Instancia principal de FastAPI
app = FastAPI(
    title="OmniLife / VidaPro API Backend",
    description="Backend modular con FastAPI, SQLAlchemy y PostgreSQL para gestion de deportes, actividades y finanzas.",
    version="1.0.0"
)

# Configuracion de CORS para permitir peticiones desde el Frontend en React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En produccion, reemplaza con el dominio exacto del frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar los APIRouters modulares
app.include_router(deporte.router)
app.include_router(actividades.router)
app.include_router(finanzas.router)


@app.get("/", tags=["Health Check"])
def root_health_check():
    return {
        "status": "online",
        "app": "OmniLife VidaPro API",
        "version": "1.0.0",
        "database": "PostgreSQL (SQLAlchemy Code-First)"
    }


# Bloque de arranque con Uvicorn para ejecutar directamente 'python backend/main.py'
if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
