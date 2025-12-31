"""
AlphaHunter - Correlação com Dados do Usuário
==============================================
A "Killer Feature" para encontrar correlações entre dados
do usuário (CSV) e a base do Banco Central (SGS/SIDRA).

Permite que o usuário descubra quais indicadores macroeconômicos
antecedem ou explicam seus próprios dados de negócio.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional, Tuple
from dataclasses import dataclass
from scipy import stats
import io


@dataclass
class CorrelationResult:
    """Resultado de uma correlação encontrada."""
    indicator_code: int
    indicator_name: str
    correlation: float      # -1 a 1
    lag: int                # Meses de antecipação (positivo = indicador lidera)
    p_value: float          # Significância estatística
    confidence: float       # 0-100%
    direction: str          # 'positive', 'negative'
    relationship: str       # Descrição textual


class AlphaHunter:
    """
    Motor de descoberta de correlações.
    
    Cruza dados do usuário contra toda a base do BCB para
    encontrar indicadores que antecipam ou explicam os dados.
    """
    
    # Indicadores prioritários para scan (mais relevantes economicamente)
    PRIORITY_INDICATORS = [
        # Atividade
        (24363, "IBC-Br"),
        (22110, "PIB Mensal"),
        (28473, "Varejo Ampliado"),
        (28485, "Volume de Serviços"),
        (24369, "Desemprego"),
        
        # Inflação
        (433, "IPCA"),
        (189, "IGP-M"),
        (10844, "IPCA Serviços"),
        (27863, "IPCA Núcleo"),
        
        # Juros e Crédito
        (4189, "Selic Meta"),
        (432, "Selic Efetiva"),
        (20631, "Concessões de Crédito"),
        (21082, "Inadimplência PF"),
        (21084, "Inadimplência PJ"),
        
        # Setor Externo
        (1, "Dólar (PTAX)"),
        (22701, "Transações Correntes"),
        (22885, "Investimento Direto"),
        
        # Confiança
        (4393, "Confiança do Consumidor"),
        (7343, "Confiança da Indústria"),
        (17329, "Confiança de Serviços"),
        
        # Fiscal
        (13762, "Dívida Bruta PIB"),
        (5793, "Resultado Primário"),
    ]
    
    # Lags para testar (meses)
    LAG_RANGE = range(-6, 7)  # -6 a +6 meses
    
    def __init__(self, get_series_func):
        """
        Inicializa o hunter com função para obter séries do BCB.
        
        Args:
            get_series_func: Função que retorna pd.Series dado um código
        """
        self.get_series = get_series_func
        self._cache = {}
    
    def parse_csv(
        self, 
        csv_content: str, 
        date_column: str = None,
        value_column: str = None
    ) -> pd.Series:
        """
        Parseia CSV do usuário e retorna série temporal.
        
        Args:
            csv_content: Conteúdo do CSV como string
            date_column: Nome da coluna de data (auto-detecta se None)
            value_column: Nome da coluna de valor (auto-detecta se None)
            
        Returns:
            pd.Series com índice datetime
        """
        # Ler CSV
        df = pd.read_csv(io.StringIO(csv_content), parse_dates=True)
        
        # Auto-detectar coluna de data
        if date_column is None:
            date_cols = [c for c in df.columns if any(
                x in c.lower() for x in ['data', 'date', 'dt', 'mes', 'month', 'periodo']
            )]
            if date_cols:
                date_column = date_cols[0]
            else:
                # Tentar primeira coluna
                date_column = df.columns[0]
        
        # Auto-detectar coluna de valor
        if value_column is None:
            # Pegar primeira coluna numérica que não seja a de data
            numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
            if numeric_cols:
                value_column = numeric_cols[0]
            else:
                # Última coluna
                value_column = df.columns[-1]
        
        # Converter para série
        df[date_column] = pd.to_datetime(df[date_column], errors='coerce')
        df = df.dropna(subset=[date_column])
        df = df.set_index(date_column)
        
        # Converter valor para numérico
        series = pd.to_numeric(df[value_column], errors='coerce')
        series = series.dropna()
        
        # Resample para mensal se necessário
        if len(series) > 0:
            series = series.resample('M').last()
        
        return series
    
    def _calculate_lagged_correlation(
        self, 
        user_series: pd.Series, 
        bcb_series: pd.Series,
        lag: int
    ) -> Tuple[float, float]:
        """
        Calcula correlação com lag específico.
        
        Args:
            user_series: Série do usuário
            bcb_series: Série do BCB
            lag: Meses de defasagem (positivo = BCB lidera)
            
        Returns:
            Tuple[correlation, p_value]
        """
        if lag > 0:
            # BCB lidera: shift BCB para trás
            bcb_shifted = bcb_series.shift(lag)
        elif lag < 0:
            # Usuário lidera: shift user para trás
            bcb_shifted = bcb_series.shift(lag)  # lag negativo já shifta corretamente
        else:
            bcb_shifted = bcb_series
        
        # Alinhar índices
        aligned = pd.concat([user_series, bcb_shifted], axis=1).dropna()
        
        if len(aligned) < 12:
            return 0.0, 1.0
        
        # Calcular correlação de Pearson
        try:
            corr, p_value = stats.pearsonr(aligned.iloc[:, 0], aligned.iloc[:, 1])
            return corr, p_value
        except:
            return 0.0, 1.0
    
    def find_best_correlation(
        self, 
        user_series: pd.Series, 
        indicator_code: int,
        indicator_name: str
    ) -> Optional[CorrelationResult]:
        """
        Encontra o melhor lag de correlação para um indicador.
        
        Returns:
            CorrelationResult ou None se não encontrar correlação significativa
        """
        try:
            bcb_series = self.get_series(indicator_code)
            
            if bcb_series is None or len(bcb_series) < 24:
                return None
            
            best_corr = 0.0
            best_lag = 0
            best_pvalue = 1.0
            
            for lag in self.LAG_RANGE:
                corr, p_value = self._calculate_lagged_correlation(
                    user_series, bcb_series, lag
                )
                
                # Usar correlação absoluta para encontrar melhor
                if abs(corr) > abs(best_corr) and p_value < 0.1:
                    best_corr = corr
                    best_lag = lag
                    best_pvalue = p_value
            
            # Só retornar se correlação for significativa
            if abs(best_corr) < 0.3 or best_pvalue > 0.1:
                return None
            
            # Determinar direção
            direction = 'positive' if best_corr > 0 else 'negative'
            
            # Gerar descrição textual
            if best_lag > 0:
                relationship = f"'{indicator_name}' antecipa seus dados em {best_lag} mês(es)"
            elif best_lag < 0:
                relationship = f"Seus dados antecedem '{indicator_name}' em {abs(best_lag)} mês(es)"
            else:
                relationship = f"'{indicator_name}' se move simultaneamente com seus dados"
            
            # Calcular confiança
            confidence = (1 - best_pvalue) * 100 * min(abs(best_corr) * 1.5, 1)
            
            return CorrelationResult(
                indicator_code=indicator_code,
                indicator_name=indicator_name,
                correlation=best_corr,
                lag=best_lag,
                p_value=best_pvalue,
                confidence=confidence,
                direction=direction,
                relationship=relationship
            )
            
        except Exception as e:
            print(f"⚠️ Error correlating with {indicator_code}: {e}")
            return None
    
    def scan_correlations(
        self, 
        user_series: pd.Series,
        user_series_name: str = "Série do Usuário",
        top_n: int = 10
    ) -> Dict[str, Any]:
        """
        Escaneia todos os indicadores prioritários buscando correlações.
        
        Args:
            user_series: Série temporal do usuário
            user_series_name: Nome descritivo
            top_n: Número máximo de resultados
            
        Returns:
            Dict com resultados do scan
        """
        results = []
        
        for code, name in self.PRIORITY_INDICATORS:
            result = self.find_best_correlation(user_series, code, name)
            
            if result:
                results.append({
                    'code': result.indicator_code,
                    'name': result.indicator_name,
                    'correlation': round(result.correlation, 3),
                    'correlation_pct': round(abs(result.correlation) * 100, 1),
                    'lag': result.lag,
                    'lag_text': f"{result.lag} mês(es)" if result.lag != 0 else "Simultâneo",
                    'p_value': round(result.p_value, 4),
                    'confidence': round(result.confidence, 1),
                    'direction': result.direction,
                    'relationship': result.relationship,
                    'is_leading': result.lag > 0
                })
        
        # Ordenar por correlação absoluta
        results.sort(key=lambda x: abs(x['correlation']), reverse=True)
        
        # Pegar top N
        top_results = results[:top_n]
        
        # Gerar insight principal
        main_insight = None
        if top_results:
            best = top_results[0]
            main_insight = {
                'indicator': best['name'],
                'correlation_pct': best['correlation_pct'],
                'lag': best['lag'],
                'text': f"Descobrimos que '{best['name']}' {best['relationship']} com {best['correlation_pct']:.0f}% de correlação."
            }
        
        return {
            'user_series_name': user_series_name,
            'user_series_length': len(user_series),
            'indicators_scanned': len(self.PRIORITY_INDICATORS),
            'correlations_found': len(results),
            'main_insight': main_insight,
            'results': top_results
        }
    
    def scan_from_csv(
        self, 
        csv_content: str,
        series_name: str = "Minha Série"
    ) -> Dict[str, Any]:
        """
        Método conveniente: parseia CSV e escaneia correlações.
        
        Args:
            csv_content: Conteúdo do CSV
            series_name: Nome descritivo
            
        Returns:
            Dict com resultados do scan
        """
        user_series = self.parse_csv(csv_content)
        
        if len(user_series) < 12:
            return {
                'error': 'Série muito curta. Mínimo de 12 observações necessárias.',
                'user_series_length': len(user_series)
            }
        
        return self.scan_correlations(user_series, series_name)
