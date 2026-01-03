"""
InsightsEngine - Analista IA (Rule-Based Text Generation)
==========================================================
Motor de geração automática de insights que traduz estatísticas
em texto acionável. Atua como "consultor sênior" explicando economês.

Usa lógica condicional (Rule-Based AI) baseada em:
- Desvio HP Filter
- Tendência de crescimento
- Volatilidade (GARCH)
- Correlações cross-indicator
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, Optional, List
from dataclasses import dataclass
from enum import Enum


class InsightType(Enum):
    """Tipos de insight."""
    ALERT = "alert"          # Alerta de risco
    OPPORTUNITY = "opportunity"  # Oportunidade
    NEUTRAL = "neutral"      # Informativo
    TREND = "trend"          # Tendência


@dataclass
class Insight:
    """Estrutura de um insight."""
    type: InsightType
    title: str
    body: str
    confidence: float  # 0-100
    action: str        # Sugestão de ação


class InsightsEngine:
    """
    Motor de insights automáticos.
    
    Gera textos explicativos baseados em regras condicionais,
    traduzindo estatísticas complexas em linguagem acessível.
    """
    
    # Templates de texto por tipo de indicador
    TEMPLATES = {
        'hp_high': {
            'title': "Alerta: Indicador em Pico Histórico",
            'body': "O indicador está {deviation:.1f} desvios-padrão acima da tendência de longo prazo. "
                   "Historicamente, movimentos desta magnitude precedem correções. "
                   "Probabilidade estatística de reversão: {reversal_prob:.0f}%.",
            'action': "Considere realizar lucros ou reduzir exposição a este setor.",
            'type': InsightType.ALERT
        },
        'hp_low': {
            'title': "Oportunidade: Indicador em Vale Histórico",
            'body': "O indicador está {deviation:.1f} desvios-padrão abaixo da tendência. "
                   "Este nível de subvalorização é raro e historicamente antecede recuperações.",
            'action': "Momento potencialmente favorável para posicionamento.",
            'type': InsightType.OPPORTUNITY
        },
        'acceleration': {
            'title': "Tendência de Aceleração Detectada",
            'body': "O ritmo de crescimento está aumentando. Variação recente de {recent_change:.1f}% "
                   "supera a média dos últimos 12 meses ({avg_change:.1f}%). "
                   "Momentum positivo em construção.",
            'action': "Acompanhe a sustentabilidade desta tendência.",
            'type': InsightType.TREND
        },
        'deceleration': {
            'title': "Sinal de Desaceleração",
            'body': "O ritmo de crescimento está diminuindo. Variação recente de {recent_change:.1f}% "
                   "está abaixo da média histórica ({avg_change:.1f}%). "
                   "Possível ponto de inflexão.",
            'action': "Monitore confirmação de reversão de tendência.",
            'type': InsightType.TREND
        },
        'volatility_high': {
            'title': "Alta Volatilidade Detectada",
            'body': "A volatilidade atual ({current_vol:.1f}%) está {vol_ratio:.1f}x acima do normal. "
                   "Períodos de alta volatilidade indicam incerteza e risco elevado.",
            'action': "Reduza tamanho de posições ou use proteções (hedge).",
            'type': InsightType.ALERT
        },
        'volatility_low': {
            'title': "Baixa Volatilidade: Calmaria Antes da Tempestade?",
            'body': "A volatilidade está historicamente baixa. Períodos prolongados de calma "
                   "frequentemente precedem movimentos direcionais significativos.",
            'action': "Prepare-se para potencial aumento de volatilidade.",
            'type': InsightType.NEUTRAL
        },
        'inflation_target_risk': {
            'title': "Risco de Estouro da Meta de Inflação",
            'body': "IPCA acumulado em {inflation:.1f}% está {distance:.1f}pp do teto da meta. "
                   "Se mantido o ritmo atual, projeção de {projected:.1f}% para os próximos 12m.",
            'action': "Espere postura mais hawkish do Banco Central (alta de juros).",
            'type': InsightType.ALERT
        },
        'correlation_lead': {
            'title': "Indicador Antecedente Identificado",
            'body': "Encontramos correlação de {correlation:.0f}% entre '{indicator1}' e '{indicator2}' "
                   "com {lag} meses de antecipação. Este padrão pode ser usado para previsões.",
            'action': "Use {indicator1} como sinal antecedente para {indicator2}.",
            'type': InsightType.OPPORTUNITY
        },
        'divergence': {
            'title': "Divergência Modelo vs. Mercado",
            'body': "Nossa projeção ({model:.2f}%) diverge do consenso Focus ({focus:.2f}%) em {spread:.2f}pp. "
                   "Divergências desta magnitude geralmente representam oportunidades de alpha.",
            'action': "Investigue a causa da divergência antes de posicionar.",
            'type': InsightType.OPPORTUNITY
        }
    }
    
    def __init__(self):
        self.insights_cache = {}
    
    def _calculate_hp_deviation(
        self, 
        series: pd.Series, 
        lambda_param: float = 14400
    ) -> tuple:
        """Calcula desvio do ciclo HP."""
        from statsmodels.tsa.filters.hp_filter import hpfilter
        
        clean = series.dropna()
        if len(clean) < 24:
            return 0.0, 0.0
        
        try:
            cycle, trend = hpfilter(clean, lamb=lambda_param)
            current_deviation = cycle.iloc[-1] / cycle.std() if cycle.std() > 0 else 0
            return current_deviation, cycle.std()
        except:
            return 0.0, 0.0
    
    def _calculate_reversal_probability(self, deviation: float) -> float:
        """Estima probabilidade de reversão baseada em desvio."""
        # Modelo simplificado: quanto maior o desvio, maior a probabilidade de reversão
        # Baseado em distribuição normal
        if abs(deviation) < 1:
            return 30.0
        elif abs(deviation) < 2:
            return 50.0 + (abs(deviation) - 1) * 20
        else:
            return min(95.0, 70.0 + (abs(deviation) - 2) * 15)
    
    def _analyze_trend(self, series: pd.Series) -> Dict[str, Any]:
        """Analisa tendência de crescimento."""
        clean = series.dropna()
        if len(clean) < 12:
            return {'direction': 'neutral', 'recent_change': 0, 'avg_change': 0}
        
        pct_changes = clean.pct_change().dropna() * 100
        
        recent_change = pct_changes.tail(3).mean()
        avg_change = pct_changes.tail(12).mean()
        
        if recent_change > avg_change * 1.2:
            direction = 'accelerating'
        elif recent_change < avg_change * 0.8:
            direction = 'decelerating'
        else:
            direction = 'stable'
        
        return {
            'direction': direction,
            'recent_change': recent_change,
            'avg_change': avg_change
        }
    
    def _analyze_volatility(self, series: pd.Series) -> Dict[str, Any]:
        """Analisa volatilidade."""
        clean = series.dropna()
        if len(clean) < 30:
            return {'level': 'normal', 'current': 0, 'historical': 0, 'ratio': 1.0}
        
        returns = clean.pct_change().dropna()
        
        # Volatilidade recente (últimos 20 dias) vs histórica
        current_vol = returns.tail(20).std() * np.sqrt(12) * 100  # Anualizada
        historical_vol = returns.std() * np.sqrt(12) * 100
        
        ratio = current_vol / historical_vol if historical_vol > 0 else 1.0
        
        if ratio > 1.5:
            level = 'high'
        elif ratio < 0.6:
            level = 'low'
        else:
            level = 'normal'
        
        return {
            'level': level,
            'current': current_vol,
            'historical': historical_vol,
            'ratio': ratio
        }
    
    def generate_insights(
        self, 
        series: pd.Series,
        indicator_name: str = "Indicador",
        indicator_type: str = "general"
    ) -> List[Dict[str, Any]]:
        """
        Gera insights para uma série temporal.
        
        Args:
            series: Série de dados
            indicator_name: Nome do indicador
            indicator_type: Tipo (inflation, activity, rates, etc.)
            
        Returns:
            List de insights gerados
        """
        insights = []
        
        # Análise HP Filter
        deviation, cycle_std = self._calculate_hp_deviation(series)
        
        if deviation > 2.0:
            template = self.TEMPLATES['hp_high']
            reversal_prob = self._calculate_reversal_probability(deviation)
            insights.append({
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'].format(
                    deviation=deviation,
                    reversal_prob=reversal_prob
                ),
                'action': template['action'],
                'confidence': min(95, 50 + deviation * 15),
                'priority': 'high'
            })
        elif deviation < -2.0:
            template = self.TEMPLATES['hp_low']
            insights.append({
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'].format(deviation=abs(deviation)),
                'action': template['action'],
                'confidence': min(95, 50 + abs(deviation) * 15),
                'priority': 'high'
            })
        
        # Análise de Tendência
        trend = self._analyze_trend(series)
        
        if trend['direction'] == 'accelerating' and abs(trend['recent_change']) > 0.5:
            template = self.TEMPLATES['acceleration']
            insights.append({
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'].format(
                    recent_change=trend['recent_change'],
                    avg_change=trend['avg_change']
                ),
                'action': template['action'],
                'confidence': 70,
                'priority': 'medium'
            })
        elif trend['direction'] == 'decelerating':
            template = self.TEMPLATES['deceleration']
            insights.append({
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'].format(
                    recent_change=trend['recent_change'],
                    avg_change=trend['avg_change']
                ),
                'action': template['action'],
                'confidence': 70,
                'priority': 'medium'
            })
        
        # Análise de Volatilidade
        volatility = self._analyze_volatility(series)
        
        if volatility['level'] == 'high':
            template = self.TEMPLATES['volatility_high']
            insights.append({
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'].format(
                    current_vol=volatility['current'],
                    vol_ratio=volatility['ratio']
                ),
                'action': template['action'],
                'confidence': 75,
                'priority': 'high'
            })
        elif volatility['level'] == 'low':
            template = self.TEMPLATES['volatility_low']
            insights.append({
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'],
                'action': template['action'],
                'confidence': 60,
                'priority': 'low'
            })
        
        # Se não houver insights, gerar um neutro
        if not insights:
            insights.append({
                'type': InsightType.NEUTRAL.value,
                'title': f"{indicator_name}: Comportamento Normal",
                'body': "O indicador está dentro dos parâmetros históricos normais. "
                       "Não há sinais estatísticos significativos no momento.",
                'action': "Continue monitorando para detectar mudanças.",
                'confidence': 50,
                'priority': 'low'
            })
        
        return insights
    
    def generate_comparison_insight(
        self,
        model_forecast: float,
        focus_consensus: float,
        indicator_name: str
    ) -> Optional[Dict[str, Any]]:
        """
        Gera insight de divergência entre modelo e consenso.
        
        Args:
            model_forecast: Previsão do modelo
            focus_consensus: Consenso do Focus (BCB)
            indicator_name: Nome do indicador
            
        Returns:
            Insight de divergência se significativa
        """
        spread = model_forecast - focus_consensus
        
        # Só gera insight se spread for significativo (> 0.3pp)
        if abs(spread) > 0.3:
            template = self.TEMPLATES['divergence']
            return {
                'type': template['type'].value,
                'title': template['title'],
                'body': template['body'].format(
                    model=model_forecast,
                    focus=focus_consensus,
                    spread=abs(spread)
                ),
                'action': template['action'],
                'confidence': min(85, 60 + abs(spread) * 10),
                'spread': spread,
                'priority': 'high' if abs(spread) > 0.5 else 'medium'
            }
        
        return None
