"""
================================================================================
DOMAINS/ECONOMY/BRAZIL/ROUTES.PY - Rotas de Economia Brasil
================================================================================

RESPONSABILIDADE:
-----------------
Rotas relacionadas aos indicadores econômicos do Brasil.

ROTAS:
------
- GET /api/indicadores → Retorna indicadores econômicos (menu ou gráfico)
- GET /api/recessoes   → Retorna períodos de recessão CODACE
- GET /admin/forcar-atualizacao-bcb → Força atualização do ETL
"""

from fastapi import APIRouter
from typing import Optional

from domains.economy.brazil.service import BrazilEconomyService

router = APIRouter(prefix="/brazil", tags=["Brazil Economy"])


@router.get("/api/indicadores")
def get_indicadores(
    code: int = None,
    periodo: str = "all",      # 1y, 5y, ytd, all
    start_date: str = None,    # Formato YYYY-MM-DD
    end_date: str = None,      # Formato YYYY-MM-DD
    agrupamento: str = None    # M, Q, Y
):
    """
    Retorna indicadores econômicos do Brasil.
    
    - Sem code: Retorna menu de indicadores disponíveis
    - Com code: Retorna série temporal para gráfico
    """
    return BrazilEconomyService.get_indicadores(
        code=code,
        periodo=periodo,
        start_date=start_date,
        end_date=end_date,
        agrupamento=agrupamento
    )


@router.get("/api/recessoes")
def get_recessoes():
    """Retorna períodos de recessão segundo CODACE."""
    return BrazilEconomyService.get_recessoes()


@router.get("/admin/forcar-atualizacao-bcb")
def force_update_bcb():
    """Força execução do ETL para atualizar dados do BCB."""
    return BrazilEconomyService.force_update()
