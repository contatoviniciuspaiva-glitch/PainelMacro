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
- GET /admin/forcar-atualizacao-bcb → Força atualização do ETL (REQUER AUTH)

SEGURANÇA:
----------
- Validação de inputs em todos os parâmetros
- Endpoint admin protegido por API Key
"""

from fastapi import APIRouter, Depends, Query, Body
from typing import Optional, List

from domains.economy.brazil.service import BrazilEconomyService
from config.security import (
    verify_admin_api_key,
    validate_periodo,
    validate_agrupamento,
    validate_date,
    validate_code
)

router = APIRouter(prefix="/brazil", tags=["Brazil Economy"])


@router.get("/api/indicadores")
def get_indicadores(
    code: Optional[int] = Query(None, ge=1, le=99999, description="Código do indicador"),
    periodo: Optional[str] = Query("all", description="Período: all, 1y, 5y, ytd"),
    start_date: Optional[str] = Query(None, regex=r"^\d{4}-\d{2}-\d{2}$", description="Data início YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, regex=r"^\d{4}-\d{2}-\d{2}$", description="Data fim YYYY-MM-DD"),
    agrupamento: Optional[str] = Query(None, regex=r"^[MQY]$", description="Agrupamento: M, Q ou Y")
):
    """
    Retorna indicadores econômicos do Brasil.
    
    - Sem code: Retorna menu de indicadores disponíveis
    - Com code: Retorna série temporal para gráfico
    """
    # Validação adicional de segurança
    code_safe = validate_code(code)
    periodo_safe = validate_periodo(periodo)
    start_safe = validate_date(start_date)
    end_safe = validate_date(end_date)
    agrupamento_safe = validate_agrupamento(agrupamento)
    
    return BrazilEconomyService.get_indicadores(
        code=code_safe,
        periodo=periodo_safe,
        start_date=start_safe,
        end_date=end_safe,
        agrupamento=agrupamento_safe
    )


@router.post("/api/indicadores/batch")
def get_indicadores_batch(
    codes: List[int] = Body(..., description="Lista de códigos de indicadores"),
    view_type: str = Body("mensal", description="mensal ou anual")
):
    """
    Retorna múltiplos indicadores em uma única requisição.
    Reduz overhead de rede e evita erros de rate limiting.
    
    Exemplo de body:
    {
        "codes": [433, 4189, 24369],
        "view_type": "mensal"
    }
    """
    # Validação de segurança
    codes_safe = [validate_code(c) for c in codes if validate_code(c) is not None]
    
    if not codes_safe:
        return {"status": "error", "message": "Nenhum código válido fornecido"}
    
    return BrazilEconomyService.get_indicadores_batch(
        codes=codes_safe,
        view_type=view_type
    )


@router.get("/api/scatter-annual")
def get_scatter_annual(
    x_column: Optional[str] = Query(None, description="Coluna para eixo X"),
    y_column: Optional[str] = Query(None, description="Coluna para eixo Y")
):
    """
    Retorna dados anuais para gráficos de dispersão (scatter plots).
    
    Colunas disponíveis:
    - ibcbr_crescimento, ipca_anual, igpm_anual
    - desemprego_media, desemprego_variacao, caged_acumulado
    - fiscal_pib, selic_media, commodities_var
    - inadimplencia_pf, varejo_crescimento, usd_variacao
    """
    return BrazilEconomyService.get_scatter_annual(
        x_column=x_column,
        y_column=y_column
    )


@router.get("/api/recessoes")
def get_recessoes():
    """Retorna períodos de recessão segundo CODACE."""
    return BrazilEconomyService.get_recessoes()


@router.get("/admin/forcar-atualizacao-bcb")
def force_update_bcb(authorized: bool = Depends(verify_admin_api_key)):
    """
    Força execução do ETL para atualizar dados do BCB.
    
    REQUER AUTENTICAÇÃO: Header X-API-Key com chave válida.
    """
    return BrazilEconomyService.force_update()

