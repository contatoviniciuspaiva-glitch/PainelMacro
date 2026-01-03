"""
================================================================================
DOMAINS/HOME/ROUTES.PY - Rotas da Aba Início
================================================================================

RESPONSABILIDADE:
-----------------
Rotas relacionadas à página inicial do dashboard.

ROTAS:
------
- GET /              → Health check
- GET /api/morning-call  → Retorna último Morning Call
- POST /api/morning-call → Recebe novo Morning Call
- GET /painel        → Dados de mercado em tempo real
"""

from fastapi import APIRouter, HTTPException
from datetime import datetime
from pydantic import BaseModel
import time

from domains.home.service import HomeService

router = APIRouter(tags=["Home"])


# --- SCHEMAS ---
class MorningCallItem(BaseModel):
    titulo: str
    data: str
    html_content: str


# --- ROTAS ---
@router.get("/")
def home():
    """Health check da API."""
    return {
        "status": "online", 
        "msg": "API Painel Macro v2.0 - Arquitetura por Domínio"
    }


@router.post("/api/morning-call")
def receive_morning_call(item: MorningCallItem):
    """Recebe novo Morning Call do N8N e salva no banco."""
    return HomeService.save_morning_call(item.dict())


@router.get("/api/morning-call")
def get_morning_call():
    """Retorna último Morning Call disponível."""
    return HomeService.get_morning_call()


@router.get("/painel")
@router.get("/api/market-data")
def get_painel():
    """Retorna dados de mercado em tempo real."""
    return HomeService.get_market_data()
