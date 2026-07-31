from pydantic import BaseModel, EmailStr
from typing import List, Optional

# --- SCHEMAS DEPORTE ---
class MealBase(BaseModel):
    title: str
    time: str
    tag: str
    calories: int
    protein: float
    image_url: Optional[str] = None

class MealCreate(MealBase):
    date_str: Optional[str] = None # Opcional: Si se envía, permite registro en fecha pasada/específica (YYYY-MM-DD)

class MealUpdate(BaseModel):
    title: Optional[str] = None
    time: Optional[str] = None
    tag: Optional[str] = None
    calories: Optional[int] = None
    protein: Optional[float] = None
    date_str: Optional[str] = None

class MealResponse(MealBase):
    id: str
    date_str: Optional[str] = None

    class Config:
        from_attributes = True

class StepLogBase(BaseModel):
    day: str
    full_day_name: str
    steps: int
    is_today: bool
    date: str

class StepLogResponse(StepLogBase):
    id: str

    class Config:
        from_attributes = True

class AddStepsRequest(BaseModel):
    steps: int
    date_str: Optional[str] = None # Opcional: Permite agregar o editar pasos en fecha pasada o específica (YYYY-MM-DD)
    distance_km: Optional[float] = None # Opcional: Distancia personalizada en km
    mode: Optional[str] = "add" # "add" (sumar) o "set" (establecer cantidad exacta)


# --- SCHEMAS RUTINAS & EJERCICIOS ---
class ExerciseBase(BaseModel):
    name: str
    target: str
    rest_time: Optional[str] = "60s desc"
    icon: Optional[str] = "fitness_center"
    completed: bool = False

class ExerciseCreate(ExerciseBase):
    pass

class ExerciseResponse(ExerciseBase):
    id: str
    routine_id: str

    class Config:
        from_attributes = True

class RoutineBase(BaseModel):
    title: str
    category_tag: str
    description: Optional[str] = None
    assigned_days: List[str] = []

class RoutineCreate(RoutineBase):
    exercises: List[ExerciseCreate] = []

class RoutineResponse(RoutineBase):
    id: str
    status: str
    session_notes: Optional[str] = ""
    performance_days_checked: List[str] = []
    exercises: List[ExerciseResponse] = []

    class Config:
        from_attributes = True

class UpdateNotesRequest(BaseModel):
    notes: str

class ToggleDayRequest(BaseModel):
    day: str

# --- SCHEMAS ACTIVIDADES ---
class ActivityBase(BaseModel):
    title: str
    time: str
    description: Optional[str] = None
    category: str
    date_str: str
    notify_via_email: bool = False
    recipient_email: Optional[str] = None
    notify_via_telegram: bool = False
    telegram_chat_id: Optional[str] = None

class ActivityCreate(ActivityBase):
    pass

class ActivityResponse(ActivityBase):
    id: str
    status: str
    completed: bool

    class Config:
        from_attributes = True

class ActivityStatusUpdate(BaseModel):
    status: str
    new_date_str: Optional[str] = None
    new_time_str: Optional[str] = None

# --- SCHEMAS FINANZAS ---
class TransactionBase(BaseModel):
    category: str
    merchant: str
    date: str
    currency: str # "Bs", "USDT", "USD", "CASH"
    amount: float
    type: str # "income" o "expense"
    icon: Optional[str] = "account_balance_wallet"

class TransactionCreate(TransactionBase):
    pass

class TransactionResponse(TransactionBase):
    id: str

    class Config:
        from_attributes = True

# --- SCHEMAS NOTIFICACIONES ---
class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    time: str
    unread: bool
    type: str

    class Config:
        from_attributes = True

# --- RESÚMENES Y DASHBOARDS ---
class SportSummaryResponse(BaseModel):
    calories_consumed: int
    calorie_target: int
    protein_consumed: float
    protein_target: float
    water_liters: float
    water_target: float
    today_steps: int
    steps_target: int
    daily_step_logs: List[StepLogResponse]
    today_meals: List[MealResponse]
