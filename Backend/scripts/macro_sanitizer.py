"""
MacroSanitizer - Pipeline de Tratamento de Dados (BCB Standard)
===============================================================
Regras rigidas para garantir consistencia econometrica.

1. Frequency Blocking: Impede mistura de frequencias incompativeis (ex: PIB Trimestral em modelo Mensal sem desagregacao).
2. Growth over Level: Converte Niveis Absolutos em Taxas de Crescimento (YoY/MoM).
3. Granger Filter: Pre-teste de causalidade estatistica.
"""

import pandas as pd
import numpy as np
from statsmodels.tsa.stattools import grangercausalitytests
from typing import Dict, Any, List, Optional, Tuple

class MacroSanitizer:
    
    @staticmethod
    def check_frequency_compatibility(series_list: List[pd.Series], expected_freq: str) -> bool:
        """
        Verifica se todas as series tem a frequencia esperada.
        expected_freq: 'M' (Mensal), 'Q' (Trimestral), 'A' (Anual)
        """
        # Simplificacao: Verifica inferencia do pandas ou tamanho medio de gaps
        # Retorna True se compativel, False se houver mismatch
        for series in series_list:
            if series.empty: continue
            
            inferred = pd.infer_freq(series.index)
            # Se nao conseguir inferir, tenta heuristica de dias
            if not inferred:
                days_diff = series.index.to_series().diff().median().days
                if 28 <= days_diff <= 31: inferred = 'M'
                elif 88 <= days_diff <= 92: inferred = 'Q'
                elif 360 <= days_diff <= 366: inferred = 'A'
            
            if not inferred: continue # Pula validacao se indeterminado
            
            # Normaliza strings (ex: 'MS' -> 'M')
            inferred_norm = inferred[0].upper()
            expected_norm = expected_freq[0].upper()
            
            if inferred_norm != expected_norm:
                return False
                
        return True

    @staticmethod
    def apply_growth_transform(series: pd.Series, mode: str = 'YoY') -> pd.Series:
        """
        Transforma Nivel em Variacao %.
        mode: 'YoY' (12m/4q) ou 'MoM' (1m).
        """
        # Detectar se ja e taxa (ex: Selic, Desemprego)
        # Heuristica: Valores pequenos (< 20) ou com muitos decimais
        # Se nome da serie indicar "Taxa", manter.
        # Mas aqui recebemos Series pura.
        
        # Assumindo que o input e NIVEL (Indice).
        freq = pd.infer_freq(series.index)
        shift = 1
        
        if mode == 'YoY':
            if freq and freq.startswith('M'): shift = 12
            elif freq and freq.startswith('Q'): shift = 4
        
        # Calcular Variacao %
        return series.pct_change(periods=shift) * 100

    @staticmethod
    def granger_causality_check(
        target: pd.Series, 
        predictor: pd.Series, 
        max_lag: int = 3
    ) -> Dict[str, Any]:
        """
        Roda teste de Granger.
        Retorna p-value e warning se > 0.10.
        """
        # Alinhar dados
        df = pd.concat([target, predictor], axis=1).dropna()
        if len(df) < 20: # Amostra muito pequena
            return {"p_value": 1.0, "safe": False, "msg": "Amostra insuficiente"}
        
        try:
            # Statsmodels grangercausalitytests retorna dict de lags
            # Formato: {lag: ({params}, {ssr_test}, {params_ftest}, {ssr_chi2test})}
            # Pegamos o teste SSR Chi2 (index 3) ou F-Test (index 2) -> pvalue (index 1)
            results = grangercausalitytests(df, max_lag, verbose=False)
            
            # Pega o menor p-value entre os lags testados para ser permissivo
            min_p_value = 1.0
            best_lag = 1
            
            for lag, val in results.items():
                p_val = val[0]['ssr_chi2test'][1] # p-value
                if p_val < min_p_value:
                    min_p_value = p_val
                    best_lag = lag
            
            is_safe = min_p_value < 0.10
            msg = "Relacao Causal Forte (Estatistica)" if is_safe else " Atencao: Sem relacao de causalidade estatistica (Granger)"
            
            return {
                "p_value": min_p_value,
                "best_lag": best_lag,
                "safe": is_safe,
                "message": msg
            }
            
        except Exception as e:
            return {"p_value": 1.0, "safe": False, "msg": f"Erro no teste: {str(e)}"}
