"""
EconometricEngine - Triade Macroeconometrica
============================================
Modulo 1: SARIMA (Sazonalidade Inteligente)
Modulo 2: Macro-GARCH (Incerteza/Volatilidade)
Modulo 3: SVAR (Simulador de Choques/IRF)
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List
from statsmodels.tsa.api import VAR, SVAR
from statsmodels.tsa.stattools import adfuller
from arch import arch_model
import pmdarima as pm
from macro_sanitizer import MacroSanitizer

class EconometricEngine:
    
    # --- MODULO 1: SARIMA ---
    def run_sarima(self, series: pd.Series, horizon: int = 12, freq: str = 'M') -> Dict[str, Any]:
        """
        Executa Auto-ARIMA com Sazonalidade (m=12 se mensal).
        Retorna historico + projecao pontilhada.
        """
        try:
            # 1. Sanitizacao Basica
            clean_series = series.dropna()
            
            # 2. Setup Sazonal
            m = 12 if freq == 'M' else 4 if freq == 'Q' else 1
            seasonal = m > 1
            
            # 3. Modelagem (Auto-Arima)
            # stepwise=True para performance
            model = pm.auto_arima(clean_series, 
                                  seasonal=seasonal, 
                                  m=m,
                                  stepwise=True,
                                  suppress_warnings=True,
                                  error_action='ignore')
            
            # 4. Previsao
            preds, conf_int = model.predict(n_periods=horizon, return_conf_int=True)
            
            # Formatar Retorno
            last_date = clean_series.index[-1]
            future_dates = pd.date_range(start=last_date, periods=horizon+1, freq=freq)[1:]
            
            forecast_data = []
            for i, date in enumerate(future_dates):
                forecast_data.append({
                    "date": date.strftime('%Y-%m-%d'),
                    "value": round(preds[i], 2),
                    "lower": round(conf_int[i][0], 2),
                    "upper": round(conf_int[i][1], 2)
                })
                
            return {
                "model_order": str(model.order), # (p,d,q)
                "seasonal_order": str(model.seasonal_order), # (P,D,Q,m)
                "forecast": forecast_data,
                "history": [{"date": d.strftime('%Y-%m-%d'), "value": v} for d, v in clean_series.items()][-24:] # Ultimos 24 meses
            }
            
        except Exception as e:
            return {"error": str(e)}

    # --- MODULO 2: Macro-GARCH ---
    def run_garch(self, series: pd.Series) -> Dict[str, Any]:
        """
        Estima volatilidade condicional (Incerteza).
        Usa GARCH(1,1) padrao.
        """
        try:
            # GARCH roda melhor em retornos (Volatilidade do Retorno)
            # Se for Nivel (ex: PTAX), calcular log-return primeiro?
            # O usuario pediu "Risco Pais atraves da volatilidade".
            # Normalmente GARCH se aplica a retornos.
            
            returns = series.pct_change().dropna() * 100
            if len(returns) < 30:
                # Fallback para rolling std se amostra curta
                vol = returns.rolling(window=21).std()
                conditional_vol = vol
            else:
                # Modelo GARCH(1,1)
                model = arch_model(returns, vol='Garch', p=1, q=1)
                res = model.fit(disp='off')
                conditional_vol = res.conditional_volatility

            # Insight Check
            last_vol = conditional_vol.iloc[-1]
            mean_vol = conditional_vol.mean()
            std_vol = conditional_vol.std()
            z_score = (last_vol - mean_vol) / std_vol
            
            insight_text = "Volatilidade normal."
            if z_score > 2:
                insight_text = f" Alta Incerteza: Volatilidade esta desvia {z_score:.1f} da media historica."
            elif z_score < -1:
                insight_text = "Calmaria: Mercados operando com baixa volatilidade."

            # Formatar dados para grafico
            chart_data = []
            # Alinha datas
            for date, vol in conditional_vol.items():
                chart_data.append({
                    "date": date.strftime('%Y-%m-%d'),
                    "volatility": round(vol, 2)
                })
                
            return {
                "chart": chart_data[-60:], # Ultimos 5 anos
                "current_vol": round(last_vol, 2),
                "z_score": round(z_score, 2),
                "insight": insight_text
            }

        except Exception as e:
            return {"error": str(e)}

    # --- MODULO 3: SVAR (Impulse Response) ---
    def run_svar_irf(self, 
                    data: pd.DataFrame, 
                    shock_var: str = 'selic', 
                    response_vars: List[str] = ['ipca', 'pib'], 
                    horizon: int = 24) -> Dict[str, Any]:
        """
        Calcula IRF (Impulse Response Function).
        Choque Ortogonalizado (Cholesky).
        """
        try:
            # 1. Sanitizacao: Apenas dados comuns e dropna
            df_clean = data.dropna()
            
            # Granger Check (usando MacroSanitizer)
            # Teste: Shock -> Response
            granger_warnings = []
            for resp in response_vars:
                if resp in df_clean.columns and shock_var in df_clean.columns:
                    check = MacroSanitizer.granger_causality_check(df_clean[resp], df_clean[shock_var])
                    if not check['safe']:
                        granger_warnings.append(f"{shock_var} -> {resp}: {check['message']}")

            # 2. VAR Model
            # Selecao automatica de lags (AIC)
            model = VAR(df_clean)
            results = model.fit(maxlags=12, ic='aic')
            
            # 3. IRF
            irf = results.irf(horizon)
            
            # Extrair valores
            # orth_irfs e array (horizon, n_vars, n_vars)
            # Precisamos mapear os indices das colunas
            col_map = {name: i for i, name in enumerate(df_clean.columns)}
            shock_idx = col_map.get(shock_var)
            
            irf_data = {}
            if shock_idx is not None:
                orthogonalized = irf.orth_irfs
                for resp in response_vars:
                    resp_idx = col_map.get(resp)
                    if resp_idx is not None:
                        # Extrai a resposta da variavel 'resp' ao choque em 'shock'
                        series_vals = orthogonalized[:, resp_idx, shock_idx]
                        irf_data[resp] = [round(x, 4) for x in series_vals]
            
            return {
                "lags_used": results.k_ar,
                "irf": irf_data,
                "warnings": granger_warnings,
                "horizon": list(range(1, horizon+1))
            }
            
        except Exception as e:
            return {"error": str(e)}

# Instancia Global
econometric_engine = EconometricEngine()
