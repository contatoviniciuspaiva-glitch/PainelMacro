"""
================================================================================
QUANT/SCHEMAS.PY - Schemas do Quant Lab
================================================================================

RESPONSABILIDADE:
-----------------
Define todos os schemas (Pydantic models) usados pelo Quant Lab.
"""

from pydantic import BaseModel
from typing import List, Optional


# --- ECONOMETRICS ---
class HPFilterRequest(BaseModel):
    code: int
    lamb: float = 14400

class GrangerRequest(BaseModel):
    target_code: int
    predictor_code: int
    max_lag: int = 6

class VarIrfRequest(BaseModel):
    codes: List[int]
    shock_idx: int
    response_idx: int
    periods: int = 24

class GarchRequest(BaseModel):
    code: int

class PCARequest(BaseModel):
    codes: List[int]


# --- FORECASTING ---
class ARIMAForecastRequest(BaseModel):
    code: int
    periods: int = 12

class BacktestRequest(BaseModel):
    code: int
    model_type: str = "arima"
    test_size: int = 12

class ScenarioRequest(BaseModel):
    code: int
    periods: int = 12
    shock_factor: float
    shock_type: str = "multiplicative"
    scenario_name: str = "stress"
    cumulative_mode: bool = True


# --- QUANT PIPELINE PHASE 1: Diagnostics ---
class DiagnosticsRequest(BaseModel):
    code: int
    view_mode: str = 'original'

class StructuralBreaksRequest(BaseModel):
    code: int
    min_segment: int = 24

class DifferencingRequest(BaseModel):
    code: int
    d: int = 1


# --- QUANT PIPELINE PHASE 2: Cointegration ---
class CointegrationRequest(BaseModel):
    codes: List[int]
    k_ar_diff: int = 1

class VECMRequest(BaseModel):
    codes: List[int]
    k_ar_diff: int = 1
    coint_rank: int = 1

class VARDiffRequest(BaseModel):
    codes: List[int]
    maxlags: int = 12


# --- QUANT PIPELINE PHASE 3: Impact Engine ---
class LocalProjectionsRequest(BaseModel):
    codes: List[int]
    shock_code: int
    response_code: int
    horizons: int = 12

class PassThroughRequest(BaseModel):
    base_code: int
    response_code: int
    shock_pct: float = 10.0
    periods: int = 12

class MarkovSwitchingRequest(BaseModel):
    code: int
    k_regimes: int = 2
    order: int = 2


# --- QUANT PIPELINE PHASE 4: Validation ---
class ValidationRequest(BaseModel):
    code: int
    model_type: str = "arima"
    test_size: int = 12
    view_mode: str = "original"

class ResidualDiagnosticsRequest(BaseModel):
    residuals: List[float]


# --- OTHER ---
class InsightRequest(BaseModel):
    code: int
    indicator_name: Optional[str] = "Indicador"

class SanitizeRequest(BaseModel):
    code: int
    deflate: bool = True
    deseasonalize: bool = True
    treat_covid: bool = True


# --- STRESS TESTING ---
class StressTestItem(BaseModel):
    """Um ativo no portfolio para stress test."""
    asset_type: str
    value: float
    name: Optional[str] = None


class StressTestRequest(BaseModel):
    """Request para executar stress test na carteira."""
    portfolio: List[StressTestItem]
    shocks: dict  # {selic: 2, dolar: 10, pib: -1, inflacao: 0.5}
