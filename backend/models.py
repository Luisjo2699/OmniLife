import uuid
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, ForeignKey, JSON, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from zoneinfo import ZoneInfo
from .database import Base

# Zona Horaria Oficial de Venezuela (UTC-4)
VET_TZ = ZoneInfo("America/Caracas")

def get_vet_now():
    return datetime.now(VET_TZ)

def get_vet_date_str():
    return get_vet_now().strftime("%Y-%m-%d")

def generate_uuid():
    return str(uuid.uuid4())

class MealModel(Base):
    __tablename__ = "meals"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    time = Column(String, nullable=False)
    tag = Column(String, nullable=False)
    calories = Column(Integer, default=0)
    protein = Column(Float, default=0.0)
    image_url = Column(Text, nullable=True)
    date_str = Column(String, nullable=False, default=get_vet_date_str) # Fecha (YYYY-MM-DD) en hora de Venezuela
    created_at = Column(DateTime, default=get_vet_now)

class DailyStepModel(Base):
    __tablename__ = "daily_steps"

    id = Column(String, primary_key=True, default=generate_uuid)
    day = Column(String, nullable=False) # ej: "L", "M", "X", "J", "V", "S", "D"
    full_day_name = Column(String, nullable=False) # ej: "Lunes"
    steps = Column(Integer, default=0)
    is_today = Column(Boolean, default=False)
    date = Column(String, nullable=False, default=get_vet_date_str) # YYYY-MM-DD

class RoutineModel(Base):
    __tablename__ = "routines"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    category_tag = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String, default="Pendiente")
    assigned_days = Column(JSON, default=list) # ej: ["Lun", "Mié", "Vie"]
    session_notes = Column(Text, default="")
    performance_days_checked = Column(JSON, default=list) # ej: ["Lun"]

    # Relación uno-a-muchos con Ejercicios
    exercises = relationship("ExerciseModel", back_populates="routine", cascade="all, delete-orphan")

class ExerciseModel(Base):
    __tablename__ = "exercises"

    id = Column(String, primary_key=True, default=generate_uuid)
    routine_id = Column(String, ForeignKey("routines.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    target = Column(String, nullable=False) # ej: "4x10 - 20kg"
    rest_time = Column(String, nullable=True) # ej: "90s desc"
    icon = Column(String, default="fitness_center")
    completed = Column(Boolean, default=False)

    routine = relationship("RoutineModel", back_populates="exercises")

class ActivityModel(Base):
    __tablename__ = "activities"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    time = Column(String, nullable=False) # ej: "09:30 AM"
    description = Column(Text, nullable=True)
    category = Column(String, nullable=False) # ej: "Entrenamiento", "Finanzas", "Salud"
    date_str = Column(String, nullable=False, default=get_vet_date_str) # ej: "2026-07-05"
    status = Column(String, default="Activo") # "Activo", "Pospuesto", "Cancelado"
    completed = Column(Boolean, default=False)
    notify_via_email = Column(Boolean, default=False)
    recipient_email = Column(String, nullable=True)
    notify_via_telegram = Column(Boolean, default=False)
    telegram_chat_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=get_vet_now)

class TransactionModel(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, default=generate_uuid)
    category = Column(String, nullable=False)
    icon = Column(String, default="account_balance_wallet")
    merchant = Column(String, nullable=False)
    date = Column(String, nullable=False, default=get_vet_date_str) # ej: "2026-07-05"
    currency = Column(String, nullable=False) # "Bs", "USDT", "USD", "CASH"
    amount = Column(Float, nullable=False)
    type = Column(String, nullable=False) # "income" o "expense"
    created_at = Column(DateTime, default=get_vet_now)

class NotificationModel(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    time = Column(String, nullable=False)
    unread = Column(Boolean, default=True)
    type = Column(String, default="info")
    created_at = Column(DateTime, default=get_vet_now)

