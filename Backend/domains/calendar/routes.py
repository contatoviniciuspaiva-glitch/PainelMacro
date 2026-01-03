"""
================================================================================
DOMAINS/CALENDAR/ROUTES.PY - Rotas da Aba Calendário
================================================================================

RESPONSABILIDADE:
-----------------
Rotas relacionadas ao calendário econômico.

ROTAS:
------
- GET /api/calendar → Retorna eventos do calendário econômico
"""

from fastapi import APIRouter
from domains.calendar.service import CalendarService

router = APIRouter(tags=["Calendar"])


@router.get("/api/calendar")
def get_economic_calendar():
    """Retorna eventos do calendário econômico."""
    return CalendarService.get_calendar()
