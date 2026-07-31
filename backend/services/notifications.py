from typing import Optional
import logging
import httpx

from ..config import settings

logger = logging.getLogger("notifications")

async def enviar_telegram(mensaje: str, chat_id: Optional[str] = None) -> bool:
    """
    Envía un mensaje directo a Telegram a través de la API oficial de Bots usando httpx.
    """
    token = settings.TELEGRAM_BOT_TOKEN
    target_chat_id = chat_id or settings.TELEGRAM_DEFAULT_CHAT_ID

    if not token or not target_chat_id:
        logger.warning(
            "[TELEGRAM] No se han configurado TELEGRAM_BOT_TOKEN ni TELEGRAM_DEFAULT_CHAT_ID en .env. "
            "Revisa .env.example para colocar tu token de bot."
        )
        return False

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": target_chat_id,
        "text": mensaje,
        "parse_mode": "HTML"
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            res_data = response.json()
            if res_data.get("ok"):
                logger.info(f"[TELEGRAM] Mensaje enviado con éxito al Chat ID: {target_chat_id}")
                return True
            else:
                logger.error(f"[TELEGRAM] Error de API Telegram: {res_data}")
                return False
    except Exception as e:
        logger.error(f"[TELEGRAM] Error al conectar con la API de Telegram: {str(e)}")
        return False
