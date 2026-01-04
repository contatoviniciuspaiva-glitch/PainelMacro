"""
================================================================================
QUANT/SERVICE.PY - Lógica do Quant Lab
================================================================================

RESPONSABILIDADE:
-----------------
Implementa a lógica de negócio do Quant Lab, delegando para os motores:
- motor_econometrico.py: HP, Granger, VAR, GARCH
- modelo_quantitativo.py: Pipeline 4 fases
- motor_insights.py: Geração de insights
- sanitizador_dados.py: Saneamento de dados
"""

import pandas as pd
import numpy as np
from typing import List, Optional
from concurrent.futures import ThreadPoolExecutor

from config.database import engine


def get_series_data(code: int) -> pd.Series:
    """Busca série temporal do banco de dados."""
    from sqlalchemy import text
    
    query = text("""
        SELECT date, value FROM economic_data
        WHERE series_code = :code AND value IS NOT NULL
        ORDER BY date ASC
    """)
    
    with engine.connect() as conn:
        df = pd.read_sql(query, conn, params={"code": code})
    
    if df.empty:
        return pd.Series(dtype=float)
    
    df['date'] = pd.to_datetime(df['date'])
    return df.set_index('date')['value']


class QuantService:
    """Serviço para operações do Quant Lab."""
    
    # ==========================================================================
    # ECONOMETRICS
    # ==========================================================================
    @staticmethod
    def hp_filter(code: int, lamb: float = 14400) -> dict:
        """Aplica filtro Hodrick-Prescott."""
        from quant.motor_econometrico import rodar_hp_filter
        series = get_series_data(code)
        return rodar_hp_filter(series, lamb)
    
    @staticmethod
    def granger_test(target_code: int, predictor_code: int, max_lag: int = 6) -> dict:
        """Teste de causalidade de Granger."""
        from quant.motor_econometrico import rodar_granger
        target = get_series_data(target_code)
        predictor = get_series_data(predictor_code)
        return rodar_granger(target, predictor, max_lag)
    
    @staticmethod
    def var_irf(codes: List[int], shock_idx: int, response_idx: int, periods: int = 24) -> dict:
        """VAR Impulse Response Function."""
        from quant.motor_econometrico import rodar_var_irf
        series_list = [get_series_data(c) for c in codes]
        df = pd.concat(series_list, axis=1)
        df.columns = [str(c) for c in codes]
        return rodar_var_irf(df, shock_idx, response_idx, periods)
    
    @staticmethod
    def garch(code: int) -> dict:
        """Modelo GARCH para volatilidade."""
        from quant.motor_econometrico import rodar_garch
        series = get_series_data(code)
        return rodar_garch(series)
    
    @staticmethod
    def pca(codes: List[int]) -> dict:
        """Análise de Componentes Principais."""
        from quant.motor_econometrico import rodar_pca
        series_list = [get_series_data(c) for c in codes]
        df = pd.concat(series_list, axis=1).dropna()
        df.columns = [str(c) for c in codes]
        return rodar_pca(df)
    
    # ==========================================================================
    # FORECASTING
    # ==========================================================================
    @staticmethod
    def forecast_arima(code: int, periods: int = 12) -> dict:
        """Previsão Auto-ARIMA."""
        from quant.motor_econometrico import rodar_arima_forecast
        series = get_series_data(code)
        return rodar_arima_forecast(series, periods)
    
    @staticmethod
    def backtest(code: int, model_type: str = "arima", test_size: int = 12) -> dict:
        """Walk-Forward Validation."""
        from quant.motor_econometrico import rodar_backtest
        series = get_series_data(code)
        return rodar_backtest(series, model_type, test_size)
    
    @staticmethod
    def scenario(code: int, periods: int, shock_factor: float,
                 shock_type: str, scenario_name: str, cumulative_mode: bool) -> dict:
        """Análise de cenário."""
        from quant.motor_econometrico import rodar_scenario
        series = get_series_data(code)
        return rodar_scenario(series, periods, shock_factor, shock_type, scenario_name, cumulative_mode)
    
    # ==========================================================================
    # QUANT PIPELINE PHASE 1: Diagnostics
    # ==========================================================================
    @staticmethod
    async def diagnostics(code: int, view_mode: str = 'original') -> dict:
        """Phase 1: Testes de estacionariedade."""
        from quant.modelo_quantitativo import DiagnosticGuardian
        series = get_series_data(code)
        
        # Aplica transformação se necessário
        if view_mode == 'mom':
            series = series.pct_change().dropna() * 100
        elif view_mode == 'yoy':
            series = series.rolling(12).sum()
        
        result = DiagnosticGuardian.run_all_stationarity_tests(series)
        return result
    
    @staticmethod
    def structural_breaks(code: int, min_segment: int = 24) -> dict:
        """Phase 1: Detecção de quebras estruturais."""
        from quant.modelo_quantitativo import DiagnosticGuardian
        series = get_series_data(code)
        guardian = DiagnosticGuardian()
        return guardian.detect_structural_breaks(series, min_segment)
    
    @staticmethod
    def differencing(code: int, d: int = 1) -> dict:
        """Phase 1: Aplica diferenciação e roda novos diagnósticos."""
        from quant.modelo_quantitativo import DiagnosticGuardian
        series = get_series_data(code)
        
        # Aplica diferenciação
        diff_series = series.copy()
        for _ in range(d):
            diff_series = diff_series.diff()
        diff_series = diff_series.dropna()
        
        # Roda diagnósticos na série diferenciada
        new_diagnostics = DiagnosticGuardian.run_all_stationarity_tests(diff_series)
        
        return {
            "d_applied": d,
            "original_length": len(series),
            "new_length": len(diff_series),
            "new_diagnostics": new_diagnostics
        }
    
    # ==========================================================================
    # QUANT PIPELINE PHASE 2: Cointegration
    # ==========================================================================
    @staticmethod
    def cointegration(codes: List[int], k_ar_diff: int = 1) -> dict:
        """Phase 2: Teste de Johansen."""
        from quant.modelo_quantitativo import CointegrationArchitect
        series_list = [get_series_data(c) for c in codes]
        df = pd.concat(series_list, axis=1).dropna()
        df.columns = [str(c) for c in codes]
        return CointegrationArchitect.test_johansen(df, k_ar_diff=k_ar_diff)
    
    @staticmethod
    def vecm(codes: List[int], k_ar_diff: int = 1, coint_rank: int = 1) -> dict:
        """Phase 2: Modelo VECM."""
        from quant.modelo_quantitativo import CointegrationArchitect
        series_list = [get_series_data(c) for c in codes]
        df = pd.concat(series_list, axis=1).dropna()
        df.columns = [str(c) for c in codes]
        architect = CointegrationArchitect()
        return architect.fit_vecm(df, k_ar_diff, coint_rank)
    
    @staticmethod
    def var_diff(codes: List[int], maxlags: int = 12) -> dict:
        """Phase 2: VAR em diferenças."""
        from quant.modelo_quantitativo import CointegrationArchitect
        series_list = [get_series_data(c) for c in codes]
        df = pd.concat(series_list, axis=1).dropna()
        df.columns = [str(c) for c in codes]
        architect = CointegrationArchitect()
        return architect.fit_var_diff(df, maxlags)
    
    # ==========================================================================
    # QUANT PIPELINE PHASE 3: Impact Engine
    # ==========================================================================
    @staticmethod
    def local_projections(codes: List[int], shock_code: int, response_code: int, horizons: int) -> dict:
        """Phase 3: Local Projections (Jordà)."""
        from quant.modelo_quantitativo import ImpactEngine
        series_list = [get_series_data(c) for c in codes]
        df = pd.concat(series_list, axis=1).dropna()
        df.columns = [str(c) for c in codes]
        return ImpactEngine.compute_local_projections(df, str(shock_code), str(response_code), horizons)
    
    @staticmethod
    def pass_through(base_code: int, response_code: int, shock_pct: float, periods: int) -> dict:
        """Phase 3: Cálculo de Pass-Through."""
        from quant.modelo_quantitativo import ImpactEngine
        base = get_series_data(base_code)
        response = get_series_data(response_code)
        df = pd.concat([base, response], axis=1).dropna()
        df.columns = [str(base_code), str(response_code)]
        return ImpactEngine.compute_pass_through(df, str(base_code), str(response_code), shock_pct, periods)
    
    @staticmethod
    def markov_switching(code: int, k_regimes: int = 2, order: int = 2) -> dict:
        """Phase 3: Markov Switching."""
        from quant.modelo_quantitativo import ImpactEngine
        series = get_series_data(code)
        return ImpactEngine.fit_markov_switching(series, k_regimes, order)
    
    # ==========================================================================
    # QUANT PIPELINE PHASE 4: Validation
    # ==========================================================================
    @staticmethod
    def validate(code: int, model_type: str, test_size: int, view_mode: str) -> dict:
        """Phase 4: Validação completa do modelo."""
        from quant.modelo_quantitativo import ValidationAuditor
        import pmdarima as pm
        
        series = get_series_data(code)
        
        # Aplica transformação
        if view_mode == 'mom':
            series = series.pct_change().dropna() * 100
        elif view_mode == 'yoy':
            series = series.rolling(12).sum()
        
        series = series.dropna()
        
        if len(series) < 30:
            return {"error": "Insufficient data for validation (need >= 30 observations)"}
        
        try:
            # Split into train/test
            if test_size >= len(series):
                test_size = len(series) // 4
            
            train = series[:-test_size] if test_size > 0 else series
            
            # Fit ARIMA model
            model = pm.auto_arima(
                train.values,
                seasonal=False,
                stepwise=True,
                suppress_warnings=True,
                error_action='ignore',
                max_p=3, max_q=3, max_d=2
            )
            
            # Get residuals
            residuals = pd.Series(model.resid())
            
            # Generate validation report
            report = ValidationAuditor.generate_validation_report(residuals)
            
            # Add model info
            report["model_info"] = {
                "model_type": model_type,
                "order": model.order,
                "aic": float(model.aic()),
                "bic": float(model.bic()),
                "n_train": len(train),
                "test_size": test_size
            }
            
            return report
            
        except Exception as e:
            print(f"[ERROR] Quant validation: {e}")
            return {"error": "Erro na validação do modelo. Verifique os dados e tente novamente."}
    
    @staticmethod
    def residual_diagnostics(residuals: List[float]) -> dict:
        """Phase 4: Diagnósticos de resíduos."""
        from quant.modelo_quantitativo import ValidationAuditor
        auditor = ValidationAuditor()
        return auditor.residual_diagnostics(np.array(residuals))
    
    # ==========================================================================
    # CACHE
    # ==========================================================================
    @staticmethod
    def cache_stats() -> dict:
        """Retorna estatísticas do cache."""
        from quant.modelo_quantitativo import pipeline_cache
        return pipeline_cache.get_stats()
    
    @staticmethod
    def cache_clear() -> dict:
        """Limpa o cache."""
        from quant.modelo_quantitativo import pipeline_cache
        pipeline_cache.clear()
        return {"status": "cleared"}
    
    # ==========================================================================
    # INSIGHTS & SANITIZATION
    # ==========================================================================
    @staticmethod
    def generate_insights(code: int, indicator_name: str) -> dict:
        """Gera insights automáticos."""
        from quant.motor_insights import gerar_insights
        series = get_series_data(code)
        return gerar_insights(series, indicator_name)
    
    @staticmethod
    def sanitize_data(code: int, deflate: bool, deseasonalize: bool, treat_covid: bool) -> dict:
        """Aplica protocolo de saneamento."""
        from shared.sanitizador_dados import sanitizar_serie
        series = get_series_data(code)
        return sanitizar_serie(series, deflate, deseasonalize, treat_covid)

    # ==========================================================================
    # STRESS TESTING
    # ==========================================================================
    @staticmethod
    def get_stress_test_assets() -> dict:
        """Retorna ativos disponíveis para stress test, organizados por categoria."""
        from quant.stress_testing import stress_engine
        return stress_engine.get_available_assets()

    @staticmethod
    def run_stress_test(portfolio: list, shocks: dict) -> dict:
        """Executa stress test completo na carteira."""
        from quant.stress_testing import stress_engine
        return stress_engine.run_stress_test(portfolio, shocks)

