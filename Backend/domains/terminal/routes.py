"""
================================================================================
DOMAINS/TERMINAL/ROUTES.PY - Rotas da Aba Terminal
================================================================================

RESPONSABILIDADE:
-----------------
Rotas relacionadas ao terminal de mercado e sinais.

ROTAS:
------
- GET /api/radar-fed     → Dados do Fed/juros EUA
- GET /api/news          → Notícias de mercado
- GET /api/market-signals → Sinais técnicos (Traffic Lights)
"""

from fastapi import APIRouter
from domains.terminal.service import TerminalService

router = APIRouter(tags=["Terminal"])


@router.get("/api/radar-fed")
def get_fed():
    """Retorna dados do Fed e probabilidades de decisão."""
    return TerminalService.get_fed_data()


@router.get("/api/news")
def get_news():
    """Retorna últimas notícias de mercado."""
    return TerminalService.get_news()


@router.get("/api/market-signals")
def get_market_signals():
    """
    Head-Up Display: Retorna sinais de mercado (Traffic Lights) para 4 pilares.
    - Verde: Favorável
    - Amarelo: Atenção
    - Vermelho: Risco Alto
    """
    return TerminalService.get_market_signals()
