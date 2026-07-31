from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from .config import settings

# Motor de SQLAlchemy con URL cargada desde config.py / .env
engine = create_engine(settings.DATABASE_URL, echo=True, connect_args={"application_name": "omnilife"})

# Sesión local para interactuar con la base de datos
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Clase Base para definir los modelos ORM
Base = declarative_base()

# Dependencia para obtener la sesión de base de datos en los endpoints de FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
