from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import ActivityModel, NotificationModel, get_vet_now
from ..schemas import (
    ActivityCreate,
    ActivityResponse,
    ActivityStatusUpdate,
    NotificationResponse,
)
from ..services.notifications import enviar_telegram

router = APIRouter(
    prefix="/api/actividades",
    tags=["Actividades & Calendario"]
)

# 1. Obtener todas las actividades
@router.get("", response_model=List[ActivityResponse])
def get_activities(db: Session = Depends(get_db)):
    return db.query(ActivityModel).all()

# 2. Crear una nueva actividad con despacho de notificaciones
@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_activity(
    activity_in: ActivityCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    db_activity = ActivityModel(**activity_in.dict())
    db.add(db_activity)
    db.commit()
    db.refresh(db_activity)

    telegram_sent = False

    # --- 1. NOTIFICACIÓN VÍA TELEGRAM (BOT API) ---
    if db_activity.notify_via_telegram:
        telegram_sent = True
        msg_telegram = (
            f"<b>🔔 Recordatorio OmniLife / VidaPro</b>\n\n"
            f"📌 <b>Actividad:</b> {db_activity.title}\n"
            f"📅 <b>Fecha:</b> {db_activity.date_str}\n"
            f"⏰ <b>Hora:</b> {db_activity.time}\n"
            f"🏷️ <b>Categoría:</b> {db_activity.category}\n"
        )
        if db_activity.description:
            msg_telegram += f"\n📝 <i>{db_activity.description}</i>"

        # Envío asíncrono directo a Telegram API
        background_tasks.add_task(
            enviar_telegram,
            mensaje=msg_telegram,
            chat_id=db_activity.telegram_chat_id
        )

        # Registro interno de notificación en la app con Hora Oficial de Venezuela
        notif_tg = NotificationModel(
            title="Alerta enviada por Telegram",
            message=f"Mensaje enviado a Telegram para '{db_activity.title}'.",
            time=get_vet_now().strftime("%I:%M %p"),
            unread=True,
            type="telegram"
        )
        db.add(notif_tg)

    db.commit()
    all_activities = db.query(ActivityModel).all()

    return {
        "activities": [ActivityResponse.from_orm(a) for a in all_activities],
        "telegramAlertSent": telegram_sent,
    }


# 3. Actualizar estado / posponer / cancelar
@router.patch("/{activity_id}/status", response_model=List[ActivityResponse])
def update_activity_status(
    activity_id: str,
    payload: ActivityStatusUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    activity = db.query(ActivityModel).filter(ActivityModel.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Actividad no encontrada")

    activity.status = payload.status
    if payload.new_date_str:
        activity.date_str = payload.new_date_str
    if payload.new_time_str:
        activity.time = payload.new_time_str

    db.commit()

    if getattr(activity, "notify_via_telegram", False):
        msg_telegram = (
            f"<b>✏️ Actualización de Actividad OmniLife</b>\n\n"
            f"📌 <b>Actividad:</b> {activity.title}\n"
            f"🔄 <b>Nuevo Estado:</b> {activity.status}\n"
            f"📅 <b>Fecha:</b> {activity.date_str}\n"
            f"⏰ <b>Hora:</b> {activity.time}\n"
        )
        background_tasks.add_task(
            enviar_telegram,
            mensaje=msg_telegram,
            chat_id=getattr(activity, "telegram_chat_id", None)
        )
        notif_tg = NotificationModel(
            title="Alerta de actualización por Telegram",
            message=f"Actualización enviada a Telegram para '{activity.title}'.",
            time=get_vet_now().strftime("%I:%M %p"),
            unread=True,
            type="telegram"
        )
        db.add(notif_tg)
        db.commit()

    return db.query(ActivityModel).all()

# 4. Conmutar estado de completado (Toggle)
@router.patch("/{activity_id}/toggle", response_model=List[ActivityResponse])
def toggle_activity_completion(activity_id: str, db: Session = Depends(get_db)):
    activity = db.query(ActivityModel).filter(ActivityModel.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Actividad no encontrada")

    activity.completed = not activity.completed
    db.commit()
    return db.query(ActivityModel).all()

# 5. Eliminar una actividad
@router.delete("/{activity_id}", response_model=List[ActivityResponse])
def delete_activity(activity_id: str, db: Session = Depends(get_db)):
    activity = db.query(ActivityModel).filter(ActivityModel.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Actividad no encontrada")

    db.delete(activity)
    db.commit()
    return db.query(ActivityModel).all()

# 6. Obtener notificaciones
@router.get("/notificaciones", response_model=List[NotificationResponse])
def get_notifications(db: Session = Depends(get_db)):
    return db.query(NotificationModel).all()

# 7. Marcar notificaciones como leídas
@router.post("/notificaciones/read", response_model=List[NotificationResponse])
def mark_notifications_read(db: Session = Depends(get_db)):
    notifications = db.query(NotificationModel).all()
    for n in notifications:
        n.unread = False
    db.commit()
    return db.query(NotificationModel).all()
