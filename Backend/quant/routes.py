"""
================================================================================
QUANT/ROUTES.PY - Rotas do Quant Lab
================================================================================

RESPONSABILIDADE:
-----------------
Rotas relacionadas ao laboratório quantitativo e econométrico.

ORGANIZAÇÃO:
------------
- Econometrics: HP Filter, Granger, VAR, GARCH, PCA
- Forecasting: ARIMA, Backtest, Scenario
- Pipeline Phase 1: Diagnostics, Structural Breaks, Differencing
- Pipeline Phase 2: Cointegration, VECM, VAR-Diff
- Pipeline Phase 3: Local Projections, Pass-Through, Markov
- Pipeline Phase 4: Validation, Residual Diagnostics
"""

from fastapi import APIRouter
import pandas as pd

from quant.schemas import (
    HPFilterRequest, GrangerRequest, VarIrfRequest, GarchRequest, PCARequest,
    ARIMAForecastRequest, BacktestRequest, ScenarioRequest,
    DiagnosticsRequest, StructuralBreaksRequest, DifferencingRequest,
    CointegrationRequest, VECMRequest, VARDiffRequest,
    LocalProjectionsRequest, PassThroughRequest, MarkovSwitchingRequest,
    ValidationRequest, ResidualDiagnosticsRequest,
    InsightRequest, SanitizeRequest, StressTestRequest
)
from quant.service import QuantService

router = APIRouter(prefix="/quant", tags=["Quant Lab"])


# ==============================================================================
# ECONOMETRICS
# ==============================================================================
@router.post("/hp-filter")
def api_hp_filter(req: HPFilterRequest):
    """Aplica filtro Hodrick-Prescott para separar tendência e ciclo."""
    return QuantService.hp_filter(req.code, req.lamb)


@router.post("/granger")
def api_granger(req: GrangerRequest):
    """Teste de causalidade de Granger."""
    return QuantService.granger_test(req.target_code, req.predictor_code, req.max_lag)


@router.post("/var-irf")
def api_var_irf(req: VarIrfRequest):
    """VAR Impulse Response Function."""
    return QuantService.var_irf(req.codes, req.shock_idx, req.response_idx, req.periods)


@router.post("/garch")
def api_garch(req: GarchRequest):
    """Modelo GARCH para volatilidade."""
    return QuantService.garch(req.code)


@router.post("/pca")
def api_pca(req: PCARequest):
    """Análise de Componentes Principais."""
    return QuantService.pca(req.codes)


# ==============================================================================
# FORECASTING
# ==============================================================================
@router.post("/forecast/arima")
def api_forecast_arima(req: ARIMAForecastRequest):
    """Previsão Auto-ARIMA com intervalos de confiança."""
    return QuantService.forecast_arima(req.code, req.periods)


@router.post("/backtest")
def api_backtest(req: BacktestRequest):
    """Walk-Forward Validation do modelo."""
    return QuantService.backtest(req.code, req.model_type, req.test_size)


@router.post("/scenario")
def api_scenario(req: ScenarioRequest):
    """Análise de cenário com choque."""
    return QuantService.scenario(
        req.code, req.periods, req.shock_factor,
        req.shock_type, req.scenario_name, req.cumulative_mode
    )


# ==============================================================================
# PIPELINE PHASE 1: Diagnostic Guardian
# ==============================================================================
@router.post("/diagnostics")
async def api_quant_diagnostics(req: DiagnosticsRequest):
    """Phase 1: Testes de Estacionariedade (ADF, KPSS, PP)."""
    return await QuantService.diagnostics(req.code, req.view_mode)


@router.post("/structural-breaks")
def api_quant_structural_breaks(req: StructuralBreaksRequest):
    """Phase 1: Detecção de Quebras Estruturais."""
    return QuantService.structural_breaks(req.code, req.min_segment)


@router.post("/differencing")
def api_quant_differencing(req: DifferencingRequest):
    """Phase 1: Aplica diferenciação de ordem d."""
    return QuantService.differencing(req.code, req.d)


# ==============================================================================
# PIPELINE PHASE 2: Cointegration Architect
# ==============================================================================
@router.post("/cointegration")
def api_quant_cointegration(req: CointegrationRequest):
    """Phase 2: Teste de Johansen para Cointegração."""
    return QuantService.cointegration(req.codes, req.k_ar_diff)


@router.post("/vecm")
def api_quant_vecm(req: VECMRequest):
    """Phase 2: Ajusta modelo VECM."""
    return QuantService.vecm(req.codes, req.k_ar_diff, req.coint_rank)


@router.post("/var-diff")
def api_quant_var_diff(req: VARDiffRequest):
    """Phase 2: VAR em diferenças."""
    return QuantService.var_diff(req.codes, req.maxlags)


# ==============================================================================
# PIPELINE PHASE 3: Impact Engine
# ==============================================================================
@router.post("/local-projections")
def api_quant_local_projections(req: LocalProjectionsRequest):
    """Phase 3: Local Projections (Jordà)."""
    return QuantService.local_projections(
        req.codes, req.shock_code, req.response_code, req.horizons
    )


@router.post("/pass-through")
def api_quant_pass_through(req: PassThroughRequest):
    """Phase 3: Cálculo de Pass-Through (Elasticidade)."""
    return QuantService.pass_through(
        req.base_code, req.response_code, req.shock_pct, req.periods
    )


@router.post("/markov-switching")
def api_quant_markov_switching(req: MarkovSwitchingRequest):
    """Phase 3: Markov Switching (Detecção de Regime)."""
    return QuantService.markov_switching(req.code, req.k_regimes, req.order)


# ==============================================================================
# PIPELINE PHASE 4: Validation Auditor
# ==============================================================================
@router.post("/validate")
def api_quant_validate(req: ValidationRequest):
    """Phase 4: Validação Completa do Modelo."""
    return QuantService.validate(
        req.code, req.model_type, req.test_size, req.view_mode
    )


@router.post("/residual-diagnostics")
def api_quant_residual_diagnostics(req: ResidualDiagnosticsRequest):
    """Phase 4: Diagnósticos de resíduos."""
    return QuantService.residual_diagnostics(req.residuals)


# ==============================================================================
# CACHE MANAGEMENT
# ==============================================================================
@router.get("/cache/stats")
def api_quant_cache_stats():
    """Retorna estatísticas do cache."""
    return QuantService.cache_stats()


@router.post("/cache/clear")
def api_quant_cache_clear():
    """Limpa o cache do pipeline."""
    return QuantService.cache_clear()


# ==============================================================================
# INSIGHTS & SANITIZATION
# ==============================================================================
@router.post("/insights")
def api_insights(req: InsightRequest):
    """Gera insights automáticos para um indicador."""
    return QuantService.generate_insights(req.code, req.indicator_name)


@router.post("/sanitize")
def api_sanitize(req: SanitizeRequest):
    """Aplica protocolo de saneamento de dados."""
    return QuantService.sanitize_data(
        req.code, req.deflate, req.deseasonalize, req.treat_covid
    )


# ==============================================================================
# STRESS TESTING (Efeito no Bolso)
# ==============================================================================
@router.get("/stress-test/assets")
def api_stress_test_assets():
    """Lista ativos disponíveis para stress test, organizados por categoria."""
    return QuantService.get_stress_test_assets()


@router.post("/stress-test")
def api_stress_test(req: StressTestRequest):
    """Executa stress test completo na carteira. Retorna impacto em R$ por ativo."""
    portfolio = [item.dict() for item in req.portfolio]
    return QuantService.run_stress_test(portfolio, req.shocks)
