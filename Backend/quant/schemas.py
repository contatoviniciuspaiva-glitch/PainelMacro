from pydantic import BaseModel, field_validator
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
    
    @field_validator('periods')
    @classmethod
    def periods_positive(cls, v):
        if v <= 0:
            raise ValueError('periods deve ser positivo')
        if v > 120:  # Max 10 anos
            raise ValueError('periods não pode exceder 120')
        return v

class BacktestRequest(BaseModel):
    code: int
    model_type: str = "arima"
    test_size: int = 12
    
    @field_validator('test_size')
    @classmethod
    def test_size_positive(cls, v):
        if v <= 0:
            raise ValueError('test_size deve ser positivo')
        return v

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
    
    @field_validator('min_segment')
    @classmethod
    def min_segment_positive(cls, v):
        if v < 12:
            raise ValueError('min_segment deve ser >= 12')
        return v

class DifferencingRequest(BaseModel):
    code: int
    d: int = 1
    
    @field_validator('d')
    @classmethod
    def d_range(cls, v):
        if v < 1 or v > 3:
            raise ValueError('d deve estar entre 1 e 3')
        return v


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
    
    @field_validator('value')
    @classmethod
    def value_must_be_positive(cls, v):
        """SECURITY: Prevent negative/zero value manipulation attacks."""
        if v <= 0:
            raise ValueError('value deve ser positivo (> 0)')
        if v > 1_000_000_000_000:  # 1 trilhão
            raise ValueError('value excede limite máximo permitido')
        return v


class StressTestRequest(BaseModel):
    """Request para executar stress test na carteira."""
    portfolio: List[StressTestItem]
    shocks: dict  # {selic: 2, dolar: 10, pib: -1, inflacao: 0.5}

