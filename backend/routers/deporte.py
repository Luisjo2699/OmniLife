from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from zoneinfo import ZoneInfo

from ..database import get_db
from ..models import (
    MealModel,
    DailyStepModel,
    RoutineModel,
    ExerciseModel,
    VET_TZ,
    get_vet_now,
    get_vet_date_str,
)
from ..schemas import (
    MealCreate,
    MealUpdate,
    MealResponse,
    AddStepsRequest,
    SportSummaryResponse,
    RoutineCreate,
    RoutineResponse,
    ExerciseCreate,
    ExerciseResponse,
    UpdateNotesRequest,
    ToggleDayRequest,
)

router = APIRouter(
    prefix="/api/deporte",
    tags=["Deporte & Rutinas"]
)

# Nombres de días en español para formateo de pasos
SPANISH_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
SPANISH_FULL_DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]

# 1. Obtener resumen de Deporte filtrado por fecha (por defecto hoy en VET)
@router.get("/summary", response_model=SportSummaryResponse)
def get_sport_summary(target_date: Optional[str] = Query(None), db: Session = Depends(get_db)):
    today_vet = get_vet_date_str()
    selected_date = target_date if target_date else today_vet

    # Consultar comidas guardadas en la base de datos PostgreSQL para la fecha seleccionada
    meals = db.query(MealModel).filter(MealModel.date_str == selected_date).all()
    step_logs = db.query(DailyStepModel).all()

    # Actualizar la bandera `is_today` dinámicamente según la fecha actual de Venezuela
    for log in step_logs:
        log.is_today = (log.date == today_vet)

    db.commit()

    # Cálculo de métricas reales desde PostgreSQL
    total_calories = sum(m.calories for m in meals)
    total_protein = sum(m.protein for m in meals)
    
    selected_step_entry = next((s for s in step_logs if s.date == selected_date), None)
    today_steps = selected_step_entry.steps if selected_step_entry else 0

    return {
        "calories_consumed": total_calories,
        "calorie_target": 2500,
        "protein_consumed": total_protein,
        "protein_target": 160.0,
        "water_liters": 2.4,
        "water_target": 3.0,
        "today_steps": today_steps,
        "steps_target": 10000,
        "daily_step_logs": step_logs,
        "today_meals": meals,
    }

# 2. Agregar una comida (Permite registro retroactivo enviando date_str)
@router.post("/meals", response_model=MealResponse, status_code=status.HTTP_201_CREATED)
def add_meal(meal_in: MealCreate, db: Session = Depends(get_db)):
    # Si no especifica fecha, se asigna la fecha oficial actual de Venezuela
    target_date = meal_in.date_str or get_vet_date_str()
    
    meal_dict = meal_in.dict(exclude={"date_str"})
    db_meal = MealModel(**meal_dict, date_str=target_date)
    
    db.add(db_meal)
    db.commit()
    db.refresh(db_meal)
    return db_meal

# 2b. Editar una comida
@router.put("/meals/{meal_id}", response_model=MealResponse)
def update_meal(meal_id: str, meal_in: MealUpdate, db: Session = Depends(get_db)):
    db_meal = db.query(MealModel).filter(MealModel.id == meal_id).first()
    if not db_meal:
        raise HTTPException(status_code=404, detail="Comida no encontrada")
    
    update_data = meal_in.dict(exclude_unset=True)
    if "date_str" in update_data and update_data["date_str"]:
        db_meal.date_str = update_data["date_str"]
    
    for key, value in update_data.items():
        if key != "date_str" and value is not None:
            setattr(db_meal, key, value)
            
    db.commit()
    db.refresh(db_meal)
    return db_meal

# 2c. Eliminar una comida
@router.delete("/meals/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal(meal_id: str, db: Session = Depends(get_db)):
    db_meal = db.query(MealModel).filter(MealModel.id == meal_id).first()
    if not db_meal:
        raise HTTPException(status_code=404, detail="Comida no encontrada")
    
    db.delete(db_meal)
    db.commit()
    return None

# 3. Actualizar o registrar pasos (Permite modo 'add' o 'set', y editar fecha/distancia)
@router.post("/steps", response_model=SportSummaryResponse)
def add_steps(payload: AddStepsRequest, db: Session = Depends(get_db)):
    today_vet = get_vet_date_str()
    target_date = payload.date_str or today_vet

    step_log = db.query(DailyStepModel).filter(DailyStepModel.date == target_date).first()

    if step_log:
        if payload.mode == "set":
            step_log.steps = payload.steps
        else:
            step_log.steps += payload.steps
        step_log.is_today = (target_date == today_vet)
    else:
        # Calcular el día de la semana correspondiente a target_date
        try:
            dt_obj = datetime.strptime(target_date, "%Y-%m-%d").replace(tzinfo=VET_TZ)
            weekday_idx = dt_obj.weekday()
        except ValueError:
            weekday_idx = datetime.now(VET_TZ).weekday()

        step_log = DailyStepModel(
            day=SPANISH_DAYS[weekday_idx],
            full_day_name=SPANISH_FULL_DAYS[weekday_idx],
            steps=payload.steps,
            is_today=(target_date == today_vet),
            date=target_date
        )
        db.add(step_log)

    db.commit()
    return get_sport_summary(target_date=target_date, db=db)

# 4. Obtener todas las rutinas con sus ejercicios directamente de PostgreSQL
@router.get("/routines", response_model=List[RoutineResponse])
def get_routines(db: Session = Depends(get_db)):
    routines = db.query(RoutineModel).all()
    return routines

# 5. Crear una nueva rutina
@router.post("/routines", response_model=RoutineResponse, status_code=status.HTTP_201_CREATED)
def create_routine(routine_in: RoutineCreate, db: Session = Depends(get_db)):
    routine_data = routine_in.dict(exclude={"exercises"})
    db_routine = RoutineModel(**routine_data)
    db.add(db_routine)
    db.commit()
    db.refresh(db_routine)

    for ex in routine_in.exercises:
        db_exercise = ExerciseModel(**ex.dict(), routine_id=db_routine.id)
        db.add(db_exercise)

    db.commit()
    db.refresh(db_routine)
    return db_routine

# 6. Eliminar una rutina directamente
@router.delete("/routines/{routine_id}", response_model=List[RoutineResponse])
def delete_routine(routine_id: str, db: Session = Depends(get_db)):
    routine = db.query(RoutineModel).filter(RoutineModel.id == routine_id).first()
    if not routine:
        raise HTTPException(status_code=404, detail="Rutina no encontrada")
    
    db.delete(routine)
    db.commit()
    return get_routines(db)

# 7. Agregar un ejercicio a una rutina
@router.post("/routines/{routine_id}/exercises", response_model=RoutineResponse)
def add_exercise_to_routine(routine_id: str, exercise_in: ExerciseCreate, db: Session = Depends(get_db)):
    routine = db.query(RoutineModel).filter(RoutineModel.id == routine_id).first()
    if not routine:
        raise HTTPException(status_code=404, detail="Rutina no encontrada")

    db_exercise = ExerciseModel(**exercise_in.dict(), routine_id=routine_id)
    db.add(db_exercise)
    db.commit()
    db.refresh(routine)
    return routine

# 8. Eliminar un ejercicio dentro de una rutina
@router.delete("/routines/{routine_id}/exercises/{exercise_id}", response_model=List[RoutineResponse])
def delete_exercise_from_routine(routine_id: str, exercise_id: str, db: Session = Depends(get_db)):
    exercise = db.query(ExerciseModel).filter(
        ExerciseModel.id == exercise_id,
        ExerciseModel.routine_id == routine_id
    ).first()
    
    if not exercise:
        raise HTTPException(status_code=404, detail="Ejercicio no encontrado en la rutina")

    db.delete(exercise)
    db.commit()
    return get_routines(db)

# 9. Actualizar notas de sesión de una rutina
@router.patch("/routines/{routine_id}/notes", response_model=List[RoutineResponse])
def update_routine_notes(routine_id: str, payload: UpdateNotesRequest, db: Session = Depends(get_db)):
    routine = db.query(RoutineModel).filter(RoutineModel.id == routine_id).first()
    if not routine:
        raise HTTPException(status_code=404, detail="Rutina no encontrada")
    
    routine.session_notes = payload.notes
    db.commit()
    return get_routines(db)

# 10. Marcar / desmarcar día de cumplimiento
@router.patch("/routines/{routine_id}/days", response_model=List[RoutineResponse])
def toggle_routine_day(routine_id: str, payload: ToggleDayRequest, db: Session = Depends(get_db)):
    routine = db.query(RoutineModel).filter(RoutineModel.id == routine_id).first()
    if not routine:
        raise HTTPException(status_code=404, detail="Rutina no encontrada")

    current_days = routine.performance_days_checked or []
    if payload.day in current_days:
        current_days.remove(payload.day)
    else:
        current_days.append(payload.day)

    routine.performance_days_checked = list(current_days)
    db.commit()
    return get_routines(db)

