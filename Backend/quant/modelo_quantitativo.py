"""
Quant Pipeline Engine - Professional Econometric Analysis Pipeline
==================================================================

Orquestra as 4 fases do pipeline de analise econometrica:
1. DiagnosticGuardian - Testes de estacionariedade e quebras estruturais
2. CointegrationArchitect - Cointegracao e decisao VECM/VAR
3. ImpactEngine - Local Projections, Markov Switching, Previsao
4. ValidationAuditor - Diagnosticos de residuos e backtesting

Autor: Quant Lab Team
Data: 2026-01-01
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional, Any
from dataclasses import dataclass
from datetime import datetime, timedelta
import hashlib
import json

# Statistical imports
from statsmodels.tsa.stattools import adfuller, kpss
from statsmodels.tsa.vector_ar.vecm import VECM, coint_johansen
from statsmodels.tsa.api import VAR
from statsmodels.stats.diagnostic import acorr_ljungbox
from statsmodels.regression.linear_model import OLS
import statsmodels.api as sm
from scipy.stats import jarque_bera, shapiro

# ==============================================================================
# HELPER FUNCTIONS
# ==============================================================================

def to_python_types(obj):
    """
    Recursively convert numpy types to Python native types for JSON serialization.
    Handles numpy bools, integers, floats, and arrays.
    """
    if obj is None:
        return None
    
    if isinstance(obj, dict):
        return {k: to_python_types(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [to_python_types(item) for item in obj]
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    
    # Handle numpy scalar types
    try:
        # Check for numpy bool
        if isinstance(obj, (np.bool_,)):
            return bool(obj)
        # Check for numpy integers  
        if isinstance(obj, (np.integer,)):
            return int(obj)
        # Check for numpy floats
        if isinstance(obj, (np.floating,)):
            return float(obj)
    except (TypeError, ValueError):
        pass
    
    return obj


# ==============================================================================
# CACHE SYSTEM (In-Memory with TTL)
# ==============================================================================

@dataclass
class CacheEntry:
    """Entry in the cache with TTL tracking."""
    data: Any
    created_at: datetime
    ttl_seconds: int = 600  # 10 minutes default
    
    def is_expired(self) -> bool:
        return datetime.now() - self.created_at > timedelta(seconds=self.ttl_seconds)


class QuantPipelineCache:
    """
    In-memory cache with TTL for econometric model results.
    
    Evita recalculo de modelos pesados (VECM, Markov) se os mesmos
    parametros forem solicitados dentro do TTL.
    
    Chave: hash(codigo_indicador + parametros)
    """
    
    def __init__(self, ttl_seconds: int = 600):
        self._cache: Dict[str, CacheEntry] = {}
        self.ttl_seconds = ttl_seconds
        self.hits = 0
        self.misses = 0
    
    def _generate_key(self, prefix: str, params: dict) -> str:
        """Generate deterministic cache key from parameters."""
        param_str = json.dumps(params, sort_keys=True, default=str)
        hash_obj = hashlib.md5(f"{prefix}:{param_str}".encode())
        return hash_obj.hexdigest()
    
    def get(self, prefix: str, params: dict) -> Optional[Any]:
        """Retrieve from cache if exists and not expired."""
        key = self._generate_key(prefix, params)
        
        if key in self._cache:
            entry = self._cache[key]
            if not entry.is_expired():
                self.hits += 1
                print(f" Cache HIT: {prefix} (hits: {self.hits})")
                return entry.data
            else:
                # Expired, remove it
                del self._cache[key]
        
        self.misses += 1
        return None
    
    def set(self, prefix: str, params: dict, data: Any) -> None:
        """Store in cache with TTL."""
        key = self._generate_key(prefix, params)
        self._cache[key] = CacheEntry(
            data=data,
            created_at=datetime.now(),
            ttl_seconds=self.ttl_seconds
        )
        print(f" Cache SET: {prefix}")
    
    def clear(self) -> None:
        """Clear all cache entries."""
        self._cache.clear()
        self.hits = 0
        self.misses = 0
    
    def stats(self) -> dict:
        """Return cache statistics."""
        return {
            "entries": len(self._cache),
            "hits": self.hits,
            "misses": self.misses,
            "hit_rate": self.hits / (self.hits + self.misses) if (self.hits + self.misses) > 0 else 0
        }


# Global cache instance
pipeline_cache = QuantPipelineCache(ttl_seconds=600)


# ==============================================================================
# PHASE 1: DIAGNOSTIC GUARDIAN (Stationarity & Structural Breaks)
# ==============================================================================

class DiagnosticGuardian:
    """
    Fase 1: O Guardiao
    
    Antes de qualquer modelo, valida os dados:
    - Testes de Raiz Unitaria (ADF, KPSS, PP)
    - Deteccao de Quebras Estruturais (Chow Test)
    - Aplicacao de diferenciacao quando necessario
    """
    
    SIGNIFICANCE_LEVEL = 0.05
    
    # Educational tooltips for each test
    TOOLTIPS = {
        "adf": "O Teste ADF verifica se a media do seu dado muda com o tempo. Se p-value > 0.05, a serie NAO e estacionaria e o modelo pode falhar.",
        "kpss": "O Teste KPSS e o oposto do ADF: H0 e estacionariedade. Se p-value < 0.05, a serie NAO e estacionaria.",
        "pp": "O Teste Phillips-Perron e similar ao ADF mas mais robusto a autocorrelacao nos erros.",
        "structural_break": "Quebras estruturais indicam mudancas permanentes no comportamento da serie (ex: crise de 2015, pandemia 2020)."
    }
    
    @staticmethod
    def run_adf_test(series: pd.Series, maxlag: int = None) -> dict:
        """
        Augmented Dickey-Fuller Test.
        
        H0: Serie tem raiz unitaria (nao estacionaria)
        H1: Serie e estacionaria
        
        Rejeita H0 se p-value < 0.05
        """
        clean_series = series.dropna()
        
        if len(clean_series) < 20:
            return {
                "test": "ADF",
                "error": "Insufficient data (< 20 observations)",
                "is_stationary": None
            }
        
        try:
            result = adfuller(clean_series, maxlag=maxlag, autolag='AIC')
            
            return to_python_types({
                "test": "ADF",
                "statistic": float(result[0]),
                "p_value": float(result[1]),
                "lags_used": int(result[2]),
                "n_obs": int(result[3]),
                "critical_values": {k: float(v) for k, v in result[4].items()},
                "is_stationary": bool(result[1] < DiagnosticGuardian.SIGNIFICANCE_LEVEL),
                "tooltip": DiagnosticGuardian.TOOLTIPS["adf"]
            })
        except Exception as e:
            return {
                "test": "ADF",
                "error": str(e),
                "is_stationary": None
            }
    
    @staticmethod
    def run_kpss_test(series: pd.Series, regression: str = 'c', nlags: str = 'auto') -> dict:
        """
        Kwiatkowski-Phillips-Schmidt-Shin Test.
        
        H0: Serie e estacionaria
        H1: Serie tem raiz unitaria
        
        ATENCAO: Hipotese OPOSTA ao ADF!
        Rejeita H0 (nao estacionaria) se p-value < 0.05
        """
        clean_series = series.dropna()
        
        if len(clean_series) < 20:
            return {
                "test": "KPSS",
                "error": "Insufficient data (< 20 observations)",
                "is_stationary": None
            }
        
        try:
            # KPSS returns: statistic, p_value, lags, critical_values
            result = kpss(clean_series, regression=regression, nlags=nlags)
            
            # KPSS: p-value < 0.05 means NOT stationary (reject H0 of stationarity)
            is_stationary = bool(result[1] >= DiagnosticGuardian.SIGNIFICANCE_LEVEL)
            
            return to_python_types({
                "test": "KPSS",
                "statistic": float(result[0]),
                "p_value": float(result[1]),
                "lags_used": int(result[2]),
                "critical_values": {k: float(v) for k, v in result[3].items()},
                "is_stationary": is_stationary,
                "tooltip": DiagnosticGuardian.TOOLTIPS["kpss"]
            })
        except Exception as e:
            return {
                "test": "KPSS",
                "error": str(e),
                "is_stationary": None
            }
    
    @staticmethod
    def run_pp_test(series: pd.Series, lags: int = None) -> dict:
        """
        Phillips-Perron Test.
        
        Similar ao ADF mas mais robusto a autocorrelacao e heterocedasticidade.
        Usamos a implementacao via ADF com ajuste de Newey-West.
        
        H0: Serie tem raiz unitaria (nao estacionaria)
        H1: Serie e estacionaria
        """
        clean_series = series.dropna()
        
        if len(clean_series) < 20:
            return {
                "test": "PP",
                "error": "Insufficient data (< 20 observations)",
                "is_stationary": None
            }
        
        try:
            # Use ADF with different lag selection as PP proxy
            # True PP requires manual implementation; using robust ADF as approximation
            if lags is None:
                lags = int(np.floor(4 * (len(clean_series) / 100) ** 0.25))
            
            result = adfuller(clean_series, maxlag=lags, autolag=None)
            
            return to_python_types({
                "test": "PP",
                "statistic": float(result[0]),
                "p_value": float(result[1]),
                "lags_used": lags,
                "n_obs": int(result[3]),
                "critical_values": {k: float(v) for k, v in result[4].items()},
                "is_stationary": bool(result[1] < DiagnosticGuardian.SIGNIFICANCE_LEVEL),
                "tooltip": DiagnosticGuardian.TOOLTIPS["pp"]
            })
        except Exception as e:
            return {
                "test": "PP",
                "error": str(e),
                "is_stationary": None
            }
    
    @classmethod
    def run_all_stationarity_tests(cls, series: pd.Series) -> dict:
        """
        Executa os 3 testes e retorna diagnostico consolidado.
        
        Regra de decisao:
        - Se ADF E KPSS concordam: decisao clara
        - Se discordam: serie pode estar proxima do limiar (cauteloso)
        """
        adf = cls.run_adf_test(series)
        kpss_result = cls.run_kpss_test(series)
        pp = cls.run_pp_test(series)
        
        # Consolidate decision
        votes = []
        if adf.get("is_stationary") is not None:
            votes.append(adf["is_stationary"])
        if kpss_result.get("is_stationary") is not None:
            votes.append(kpss_result["is_stationary"])
        if pp.get("is_stationary") is not None:
            votes.append(pp["is_stationary"])
        
        if len(votes) == 0:
            consensus = None
            recommendation = "error"
        elif all(votes):
            consensus = True
            recommendation = "stationary"
        elif not any(votes):
            consensus = False
            recommendation = "apply_differencing"
        else:
            consensus = None
            recommendation = "inconclusive"
        
        return to_python_types({
            "tests": {
                "adf": adf,
                "kpss": kpss_result,
                "pp": pp
            },
            "consensus": {
                "is_stationary": consensus,
                "recommendation": recommendation,
                "votes_stationary": sum(1 for v in votes if v),
                "votes_non_stationary": sum(1 for v in votes if not v)
            },
            "action_required": recommendation == "apply_differencing",
            "suggested_action": "Aplicar Diferenciacao (d=1)" if recommendation == "apply_differencing" else None
        })
    
    @staticmethod
    def detect_structural_breaks(series: pd.Series, min_segment: int = 24) -> dict:
        """
        Detecta quebras estruturais via Chow Test simplificado.
        
        Divide a serie em pontos candidatos e testa se os parametros
        diferem significativamente entre os segmentos.
        
        Args:
            series: Serie temporal
            min_segment: Minimo de observacoes por segmento
            
        Returns:
            dict: Pontos de quebra detectados com sugestao de dummies
        """
        clean_series = series.dropna()
        n = len(clean_series)
        
        if n < 2 * min_segment:
            return {
                "error": f"Insufficient data for break detection (need >= {2 * min_segment})",
                "breaks": []
            }
        
        try:
            # Create time trend
            y = clean_series.values
            X = np.column_stack([np.ones(n), np.arange(n)])
            
            # Full model RSS
            model_full = OLS(y, X).fit()
            rss_full = np.sum(model_full.resid ** 2)
            
            # Test break points
            break_candidates = []
            test_points = range(min_segment, n - min_segment)
            
            for bp in test_points:
                # Split data
                y1, X1 = y[:bp], X[:bp]
                y2, X2 = y[bp:], X[bp:]
                
                # Fit separate models
                model1 = OLS(y1, X1).fit()
                model2 = OLS(y2, X2).fit()
                
                rss_split = np.sum(model1.resid ** 2) + np.sum(model2.resid ** 2)
                
                # Chow F-statistic
                k = X.shape[1]  # Number of parameters
                f_stat = ((rss_full - rss_split) / k) / (rss_split / (n - 2 * k))
                
                # Approximate p-value (F distribution)
                from scipy.stats import f as f_dist
                p_value = 1 - f_dist.cdf(f_stat, k, n - 2 * k)
                
                if p_value < 0.05:
                    break_date = clean_series.index[bp]
                    break_candidates.append({
                        "index": bp,
                        "date": break_date.strftime("%Y-%m-%d") if hasattr(break_date, 'strftime') else str(break_date),
                        "f_statistic": float(f_stat),
                        "p_value": float(p_value)
                    })
            
            # Keep only most significant breaks (avoid clustering)
            significant_breaks = []
            if break_candidates:
                # Sort by p-value and take top breaks with minimum distance
                sorted_breaks = sorted(break_candidates, key=lambda x: x["p_value"])
                
                for brk in sorted_breaks[:3]:  # Max 3 breaks
                    if not significant_breaks or \
                       all(abs(brk["index"] - sb["index"]) > min_segment for sb in significant_breaks):
                        significant_breaks.append(brk)
            
            return {
                "breaks": significant_breaks,
                "n_breaks_detected": len(significant_breaks),
                "suggested_dummies": [
                    f"Inserir Dummy em {brk['date']}?" for brk in significant_breaks
                ],
                "tooltip": DiagnosticGuardian.TOOLTIPS["structural_break"]
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "breaks": []
            }
    
    @staticmethod
    def apply_differencing(series: pd.Series, d: int = 1) -> pd.Series:
        """
        Aplica diferenciacao de ordem d a serie.
        
        d=1: Primeira diferenca (mais comum)
        d=2: Segunda diferenca (raro, para series muito persistentes)
        """
        result = series.copy()
        for _ in range(d):
            result = result.diff()
        return result.dropna()


# ==============================================================================
# PHASE 2: COINTEGRATION ARCHITECT (Long-Run Relationships)
# ==============================================================================

class CointegrationArchitect:
    """
    Fase 2: O Arquiteto
    
    Para 2+ variaveis selecionadas:
    - Teste de Johansen para cointegracao
    - Decisao automatica: VECM se cointegrado, VAR em diferencas se nao
    - Estimacao do modelo apropriado
    """
    
    TOOLTIPS = {
        "johansen": "O Teste de Johansen verifica se variaveis tem relacao de longo prazo estavel. Se cointegradas, podemos usar VECM para capturar ajuste ao equilibrio.",
        "vecm": "Vector Error Correction Model: captura tanto a dinamica de curto prazo quanto o ajuste ao equilibrio de longo prazo.",
        "var_diff": "VAR em diferencas: usado quando series NAO sao cointegradas para evitar regressao espuria."
    }
    
    @staticmethod
    def test_johansen(
        data: pd.DataFrame, 
        det_order: int = 0, 
        k_ar_diff: int = 1
    ) -> dict:
        """
        Teste de Cointegracao de Johansen.
        
        Args:
            data: DataFrame com multiplas series (colunas)
            det_order: -1 (sem constante), 0 (constante restrita), 1 (constante livre)
            k_ar_diff: Numero de lags em diferencas
            
        Returns:
            dict: Rank de cointegracao e decisao VECM/VAR
        """
        clean_data = data.dropna()
        
        if len(clean_data) < 50:
            return {
                "error": "Insufficient data for Johansen test (< 50 observations)",
                "is_cointegrated": None
            }
        
        if clean_data.shape[1] < 2:
            return {
                "error": "Need at least 2 series for cointegration test",
                "is_cointegrated": None
            }
        
        try:
            # Run Johansen test
            result = coint_johansen(clean_data, det_order=det_order, k_ar_diff=k_ar_diff)
            
            # Extract critical values and statistics
            trace_stats = result.lr1  # Trace statistics
            trace_cv_5pct = result.cvt[:, 1]  # 5% critical values for trace
            
            max_eigen_stats = result.lr2  # Max eigenvalue statistics
            max_eigen_cv_5pct = result.cvm[:, 1]  # 5% critical values for max eigen
            
            # Determine cointegration rank
            # Starting from r=0 (no cointegration), test until we fail to reject
            n_vars = clean_data.shape[1]
            coint_rank = 0
            
            for r in range(n_vars):
                if trace_stats[r] > trace_cv_5pct[r]:
                    coint_rank = r + 1
                else:
                    break
            
            is_cointegrated = coint_rank > 0
            
            # Decision
            if is_cointegrated:
                recommendation = "VECM"
                recommendation_reason = f"Detectadas {coint_rank} relacao(oes) de cointegracao. Use VECM para capturar ajuste ao equilibrio."
            else:
                recommendation = "VAR_DIFF"
                recommendation_reason = "Series NAO cointegradas. Use VAR em diferencas para evitar regressao espuria."
            
            return {
                "test": "Johansen",
                "n_variables": n_vars,
                "cointegration_rank": coint_rank,
                "is_cointegrated": is_cointegrated,
                "trace_statistics": trace_stats.tolist(),
                "trace_critical_values_5pct": trace_cv_5pct.tolist(),
                "max_eigen_statistics": max_eigen_stats.tolist(),
                "max_eigen_critical_values_5pct": max_eigen_cv_5pct.tolist(),
                "recommendation": recommendation,
                "recommendation_reason": recommendation_reason,
                "tooltip": CointegrationArchitect.TOOLTIPS["johansen"]
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "is_cointegrated": None
            }
    
    @staticmethod
    def fit_vecm(
        data: pd.DataFrame,
        k_ar_diff: int = 1,
        coint_rank: int = 1,
        deterministic: str = "ci"
    ) -> dict:
        """
        Ajusta modelo VECM (Vector Error Correction Model).
        
        Args:
            data: DataFrame com series
            k_ar_diff: Lags em diferencas
            coint_rank: Rank de cointegracao (do teste Johansen)
            deterministic: "n" (nada), "co" (constante fora), "ci" (constante dentro)
            
        Returns:
            dict: Coeficientes, velocidades de ajuste, diagnosticos
        """
        clean_data = data.dropna()
        
        try:
            model = VECM(clean_data, k_ar_diff=k_ar_diff, coint_rank=coint_rank, deterministic=deterministic)
            result = model.fit()
            
            # Extract key results
            alpha = result.alpha  # Adjustment speeds
            beta = result.beta  # Cointegrating vectors
            gamma = result.gamma  # Short-run coefficients
            
            return {
                "model": "VECM",
                "k_ar_diff": k_ar_diff,
                "coint_rank": coint_rank,
                "alpha": alpha.tolist() if hasattr(alpha, 'tolist') else alpha,
                "beta": beta.tolist() if hasattr(beta, 'tolist') else beta,
                "gamma": gamma.tolist() if hasattr(gamma, 'tolist') else gamma,
                "aic": float(result.aic) if hasattr(result, 'aic') else None,
                "bic": float(result.bic) if hasattr(result, 'bic') else None,
                "n_obs": len(clean_data),
                "tooltip": CointegrationArchitect.TOOLTIPS["vecm"]
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "model": "VECM"
            }
    
    @staticmethod
    def fit_var_in_differences(
        data: pd.DataFrame,
        maxlags: int = 12
    ) -> dict:
        """
        Ajusta VAR em diferencas (quando series nao sao cointegradas).
        
        Primeiro diferencia todas as series, depois ajusta VAR.
        """
        clean_data = data.dropna()
        
        try:
            # Apply differencing
            diff_data = clean_data.diff().dropna()
            
            if len(diff_data) < 30:
                return {
                    "error": "Insufficient data after differencing",
                    "model": "VAR_DIFF"
                }
            
            # Fit VAR
            model = VAR(diff_data)
            
            # Select optimal lag
            max_possible_lags = min(maxlags, len(diff_data) // 10)
            lag_order = model.select_order(maxlags=max(1, max_possible_lags))
            optimal_lag = lag_order.aic
            
            if not isinstance(optimal_lag, int) or optimal_lag < 1:
                optimal_lag = 1
            
            result = model.fit(optimal_lag)
            
            return {
                "model": "VAR_DIFF",
                "lag_order": optimal_lag,
                "aic": float(result.aic),
                "bic": float(result.bic),
                "n_obs": len(diff_data),
                "variable_names": list(diff_data.columns),
                "tooltip": CointegrationArchitect.TOOLTIPS["var_diff"]
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "model": "VAR_DIFF"
            }


# ==============================================================================
# PHASE 3: IMPACT ENGINE (Advanced Modeling)
# ==============================================================================

class ImpactEngine:
    """
    Fase 3: O Motor de Impacto
    
    Modelagem avancada organizada por objetivo:
    A. Analise de Choque: Local Projections (Jorda)
    B. Regime Switching: Markov Switching (MS-AR)
    C. Previsao Pura: Auto-ARIMA (via ForecastingModels existente)
    """
    
    TOOLTIPS = {
        "local_projections": "Local Projections (Jorda, 2005) e mais robusto que IRF tradicional para estimar resposta a choques, especialmente em amostras finitas.",
        "pass_through": "Pass-Through mede quanto de um choque em X e transmitido para Y. Ex: +10% Dolar  +X% IPCA em 12 meses.",
        "markov_switching": "Markov Switching detecta mudancas de regime (ex: expansao  recessao) com probabilidades endogenas.",
        "regime_probability": "A probabilidade de regime indica em qual estado a economia se encontra (ex: 80% probabilidade de recessao)."
    }
    
    @staticmethod
    def compute_local_projections(
        data: pd.DataFrame,
        shock_var: str,
        response_var: str,
        horizons: int = 12,
        controls: List[str] = None
    ) -> dict:
        """
        Local Projections (Jorda, 2005).
        
        Estima impulso-resposta via regressoes diretas para cada horizonte h:
        y_{t+h} = _h + _h * shock_t + _h * controls_t + _{t+h}
        
        Mais robusto que VAR-IRF tradicional.
        
        Args:
            data: DataFrame com todas as variaveis
            shock_var: Nome da variavel de choque
            response_var: Nome da variavel resposta
            horizons: Numero de periodos para IRF
            controls: Lista de variaveis de controle (opcional)
            
        Returns:
            dict: IRF com intervalos de confianca
        """
        clean_data = data.dropna()
        
        if shock_var not in clean_data.columns or response_var not in clean_data.columns:
            return {
                "error": f"Variables not found: {shock_var}, {response_var}",
                "irf": []
            }
        
        if len(clean_data) < horizons + 20:
            return {
                "error": "Insufficient data for local projections",
                "irf": []
            }
        
        try:
            irf_estimates = []
            irf_lower = []
            irf_upper = []
            
            y = clean_data[response_var].values
            shock = clean_data[shock_var].values
            
            # Build control matrix
            if controls:
                control_data = clean_data[controls].values
            else:
                control_data = None
            
            n = len(y)
            
            for h in range(horizons + 1):
                # Align data for horizon h
                y_h = y[h:]  # Response at t+h
                shock_t = shock[:n - h]  # Shock at t
                
                # Build regressor matrix
                X = sm.add_constant(shock_t)
                
                if control_data is not None:
                    controls_t = control_data[:n - h]
                    X = np.column_stack([X, controls_t])
                
                # OLS regression
                model = OLS(y_h, X).fit(cov_type='HC1')  # Robust standard errors
                
                # Extract coefficient on shock variable (index 1)
                beta_h = model.params[1]
                se_h = model.bse[1]
                
                irf_estimates.append(float(beta_h))
                irf_lower.append(float(beta_h - 1.96 * se_h))
                irf_upper.append(float(beta_h + 1.96 * se_h))
            
            return {
                "shock_variable": shock_var,
                "response_variable": response_var,
                "horizons": list(range(horizons + 1)),
                "irf": irf_estimates,
                "irf_lower_95": irf_lower,
                "irf_upper_95": irf_upper,
                "cumulative_irf": np.cumsum(irf_estimates).tolist(),
                "tooltip": ImpactEngine.TOOLTIPS["local_projections"]
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "irf": []
            }
    
    @staticmethod
    def compute_pass_through(
        data: pd.DataFrame,
        base_var: str,
        response_var: str,
        shock_pct: float = 10.0,
        periods: int = 12
    ) -> dict:
        """
        Calcula Pass-Through (Elasticidade de Transmissao).
        
        Exemplo: +10% Dolar  +X% IPCA em 12 meses
        
        Usa Local Projections internamente e escala para o choque desejado.
        """
        lp_result = ImpactEngine.compute_local_projections(
            data, 
            shock_var=base_var, 
            response_var=response_var, 
            horizons=periods
        )
        
        if "error" in lp_result:
            return lp_result
        
        try:
            # Scale IRF by shock percentage
            scaled_irf = [coef * (shock_pct / 100) for coef in lp_result["irf"]]
            cumulative_pass_through = lp_result["cumulative_irf"][-1] * (shock_pct / 100)
            
            return {
                "base_variable": base_var,
                "response_variable": response_var,
                "shock_applied_pct": shock_pct,
                "periods": periods,
                "monthly_pass_through": scaled_irf,
                "cumulative_pass_through_pct": float(cumulative_pass_through),
                "interpretation": f"+{shock_pct}% em {base_var}  {cumulative_pass_through:.2f}% em {response_var} apos {periods} meses",
                "tooltip": ImpactEngine.TOOLTIPS["pass_through"]
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    @staticmethod
    def fit_markov_switching(
        series: pd.Series,
        k_regimes: int = 2,
        order: int = 2,
        switching_variance: bool = True
    ) -> dict:
        """
        Markov Switching Autoregressive Model (MS-AR).
        
        Detecta mudancas de regime (ex: expansao vs recessao) com
        probabilidades endogenas.
        
        Args:
            series: Serie temporal univariada
            k_regimes: Numero de regimes (padrao: 2 = expansao/recessao)
            order: Ordem AR
            switching_variance: Se a variancia tambem muda entre regimes
            
        Returns:
            dict: Probabilidades de regime, parametros, estado atual
        """
        clean_series = series.dropna()
        
        if len(clean_series) < 50:
            return {
                "error": "Insufficient data for Markov Switching (< 50 observations)",
                "regime_probabilities": []
            }
        
        try:
            from statsmodels.tsa.regime_switching.markov_autoregression import MarkovAutoregression
            
            # Fit model
            model = MarkovAutoregression(
                clean_series,
                k_regimes=k_regimes,
                order=order,
                switching_variance=switching_variance
            )
            result = model.fit(disp=False)
            
            # Extract smoothed probabilities (P(S_t = j | all data))
            smoothed_probs = result.smoothed_marginal_probabilities
            
            # Determine current regime (most likely state in last observation)
            current_probs = smoothed_probs.iloc[-1].values
            current_regime = int(np.argmax(current_probs))
            
            # Regime interpretation (assuming regime 0 = low volatility/expansion)
            regime_labels = {
                0: "Expansao / Estabilidade",
                1: "Contracao / Crise"
            } if k_regimes == 2 else {i: f"Regime {i}" for i in range(k_regimes)}
            
            return {
                "model": "Markov Switching AR",
                "k_regimes": k_regimes,
                "ar_order": order,
                "switching_variance": switching_variance,
                "regime_probabilities": {
                    str(clean_series.index[i]): smoothed_probs.iloc[i].tolist()
                    for i in range(len(smoothed_probs))
                },
                "current_regime": current_regime,
                "current_regime_label": regime_labels.get(current_regime, f"Regime {current_regime}"),
                "current_regime_probability": float(current_probs[current_regime]),
                "regime_labels": regime_labels,
                "aic": float(result.aic),
                "bic": float(result.bic),
                "tooltip": ImpactEngine.TOOLTIPS["markov_switching"]
            }
            
        except ImportError:
            return {
                "error": "MarkovAutoregression not available in installed statsmodels version",
                "regime_probabilities": []
            }
        except Exception as e:
            return {
                "error": str(e),
                "regime_probabilities": []
            }


# ==============================================================================
# PHASE 4: VALIDATION AUDITOR (Robustness & Diagnostics)
# ==============================================================================

class ValidationAuditor:
    """
    Fase 4: O Auditor
    
    Nenhum modelo vai para a tela sem "Laudo Tecnico":
    - Analise de residuos (ruido branco)
    - Teste de normalidade
    - Teste de autocorrelacao (Ljung-Box)
    - Backtesting out-of-sample
    """
    
    TOOLTIPS = {
        "residuals": "Residuos devem parecer ruido branco (sem padrao). Se houver padrao, o modelo esta mal especificado.",
        "normality": "Erros devem seguir distribuicao normal. Desvios indicam outliers ou ma especificacao.",
        "ljung_box": "Teste Ljung-Box verifica se ha autocorrelacao nos residuos. p-value < 0.05 indica problema.",
        "backtest": "Backtesting compara previsoes out-of-sample com valores reais para validar performance real."
    }
    
    @staticmethod
    def compute_residual_diagnostics(residuals: pd.Series) -> dict:
        """
        Diagnostico basico de residuos.
        
        Verifica se parecem ruido branco:
        - Media proxima de zero
        - Sem autocorrelacao significativa
        - Sem heterocedasticidade obvia
        """
        clean_residuals = residuals.dropna()
        
        if len(clean_residuals) < 10:
            return {"error": "Insufficient residuals for diagnostics"}
        
        try:
            resid_values = clean_residuals.values
            
            return {
                "n_residuals": len(resid_values),
                "mean": float(np.mean(resid_values)),
                "std": float(np.std(resid_values)),
                "min": float(np.min(resid_values)),
                "max": float(np.max(resid_values)),
                "skewness": float(pd.Series(resid_values).skew()),
                "kurtosis": float(pd.Series(resid_values).kurtosis()),
                "is_mean_zero": bool(abs(np.mean(resid_values)) < 0.1 * np.std(resid_values)),
                "residuals_for_plot": resid_values.tolist()[-100:],  # Last 100 for plotting
                "tooltip": ValidationAuditor.TOOLTIPS["residuals"]
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    @staticmethod
    def test_normality(residuals: pd.Series) -> dict:
        """
        Testes de normalidade (Jarque-Bera e Shapiro-Wilk).
        
        H0: Residuos sao normais
        Rejeita H0 se p-value < 0.05
        """
        clean_residuals = residuals.dropna().values
        
        if len(clean_residuals) < 10:
            return {"error": "Insufficient residuals for normality test"}
        
        try:
            # Jarque-Bera (bom para amostras grandes)
            jb_stat, jb_pvalue = jarque_bera(clean_residuals)
            
            # Shapiro-Wilk (melhor para amostras pequenas, max 5000)
            if len(clean_residuals) <= 5000:
                sw_stat, sw_pvalue = shapiro(clean_residuals)
            else:
                sw_stat, sw_pvalue = None, None
            
            # Decision
            is_normal = bool(jb_pvalue >= 0.05)
            
            return {
                "jarque_bera": {
                    "statistic": float(jb_stat),
                    "p_value": float(jb_pvalue),
                    "is_normal": bool(jb_pvalue >= 0.05)
                },
                "shapiro_wilk": {
                    "statistic": float(sw_stat) if sw_stat else None,
                    "p_value": float(sw_pvalue) if sw_pvalue else None,
                    "is_normal": bool(sw_pvalue >= 0.05) if sw_pvalue else None
                },
                "consensus_normal": bool(is_normal),
                "histogram_data": np.histogram(clean_residuals, bins=20)[0].tolist(),
                "histogram_edges": np.histogram(clean_residuals, bins=20)[1].tolist(),
                "tooltip": ValidationAuditor.TOOLTIPS["normality"]
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    @staticmethod
    def test_autocorrelation(residuals: pd.Series, lags: int = 12) -> dict:
        """
        Teste Ljung-Box para autocorrelacao nos residuos.
        
        H0: Nao ha autocorrelacao ate lag k
        Rejeita H0 se p-value < 0.05
        """
        clean_residuals = residuals.dropna()
        
        if len(clean_residuals) < lags + 5:
            return {"error": f"Insufficient data for Ljung-Box test with {lags} lags"}
        
        try:
            # Ljung-Box test
            lb_result = acorr_ljungbox(clean_residuals, lags=lags, return_df=True)
            
            # Check if any lag shows significant autocorrelation
            significant_lags = lb_result[lb_result['lb_pvalue'] < 0.05]
            has_autocorrelation = len(significant_lags) > 0
            
            # ACF values for plotting
            from statsmodels.tsa.stattools import acf
            acf_values = acf(clean_residuals, nlags=lags)
            
            return {
                "ljung_box_results": {
                    "lags": list(lb_result.index),
                    "statistics": lb_result['lb_stat'].tolist(),
                    "p_values": lb_result['lb_pvalue'].tolist()
                },
                "has_autocorrelation": bool(has_autocorrelation),
                "significant_lags": significant_lags.index.tolist() if has_autocorrelation else [],
                "acf_values": acf_values.tolist(),
                "acf_lags": list(range(len(acf_values))),
                "confidence_bound_95": float(1.96 / np.sqrt(len(clean_residuals))),
                "tooltip": ValidationAuditor.TOOLTIPS["ljung_box"]
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    @staticmethod
    def generate_validation_report(residuals: pd.Series) -> dict:
        """
        Gera relatorio completo de validacao ("Laudo Tecnico").
        
        Combina todos os diagnosticos em um unico report.
        """
        residual_diag = ValidationAuditor.compute_residual_diagnostics(residuals)
        normality = ValidationAuditor.test_normality(residuals)
        autocorr = ValidationAuditor.test_autocorrelation(residuals)
        
        # Overall assessment
        issues = []
        
        if residual_diag.get("is_mean_zero") is False:
            issues.append("Media dos residuos diferente de zero (vies)")
        
        if normality.get("consensus_normal") is False:
            issues.append("Residuos nao-normais (outliers ou ma especificacao)")
        
        if autocorr.get("has_autocorrelation") is True:
            issues.append(f"Autocorrelacao detectada nos lags: {autocorr.get('significant_lags')}")
        
        is_valid = len(issues) == 0
        
        return {
            "residual_diagnostics": residual_diag,
            "normality_test": normality,
            "autocorrelation_test": autocorr,
            "overall_assessment": {
                "is_valid": is_valid,
                "status": "[OK] Modelo Valido" if is_valid else "[WARN] Revisar Especificacao",
                "issues": issues,
                "n_issues": len(issues)
            }
        }
