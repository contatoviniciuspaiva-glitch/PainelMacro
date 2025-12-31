"""
MarketSignals - Head-Up Display (Traffic Lights)
=================================================
Motor de sinais de mercado que roda HP Filter e GARCH em background
para 4 pilares: Atividade, Inflação, Juros e Risco.

Retorna sinais visuais (🟢🟡🔴) com texto explicativo para que o
usuário saiba o "clima" do país em 5 segundos.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, Optional, Tuple
from dataclasses import dataclass
from enum import Enum


class SignalLevel(Enum):
    """Níveis de sinal para traffic lights."""
    GREEN = "green"    # 🟢 Favorável / Baixo Risco
    YELLOW = "yellow"  # 🟡 Neutro / Atenção
    RED = "red"        # 🔴 Desfavorável / Alto Risco


@dataclass
class MarketSignal:
    """Estrutura de um sinal de mercado."""
    pillar: str           # Nome do pilar (ex: "Atividade")
    level: SignalLevel    # Nível do sinal
    title: str            # Título curto (ex: "PIB Aquecido")
    description: str      # Descrição detalhada
    value: float          # Valor numérico de referência
    threshold_info: str   # Explicação dos limiares


class MarketSignalEngine:
    """
    Motor de sinais de mercado.
    
    Calcula automaticamente o "clima" econômico usando:
    - HP Filter para detectar ciclos
    - Desvio padrão para avaliar volatilidade
    - Tendência para direção
    """
    
    # Códigos de indicadores de referência
    INDICATORS = {
        'activity': {
            'code': 24363,  # IBC-Br (Índice de Atividade Econômica)
            'name': 'Atividade',
            'icon': '📈'
        },
        'inflation': {
            'code': 433,    # IPCA - Variação mensal
            'name': 'Inflação',
            'icon': '💰'
        },
        'rates': {
            'code': 432,    # Taxa Selic (meta)
            'name': 'Juros',
            'icon': '🏦'
        },
        'risk': {
            'code': 21619,  # EMBI+ (Risco País)
            'name': 'Risco',
            'icon': '⚠️'
        }
    }
    
    # Limiares para classificação (em desvios padrão)
    THRESHOLDS = {
        'low': -1.0,   # Abaixo de -1σ
        'high': 1.0,   # Acima de +1σ
        'critical': 2.0  # Acima de +2σ
    }
    
    def __init__(self, get_series_func):
        """
        Inicializa o motor com função para obter séries.
        
        Args:
            get_series_func: Função que retorna pd.Series dado um código
        """
        self.get_series = get_series_func
        self._cache = {}
    
    def _calculate_hp_deviation(
        self, 
        series: pd.Series, 
        lambda_param: float = 14400
    ) -> Tuple[float, float, float]:
        """
        Calcula desvio do ciclo HP em relação à tendência.
        
        Returns:
            Tuple: (desvio_atual, tendência_atual, ciclo_atual)
        """
        from statsmodels.tsa.filters.hp_filter import hpfilter
        
        clean = series.dropna()
        if len(clean) < 24:
            return 0.0, clean.iloc[-1] if len(clean) > 0 else 0.0, 0.0
        
        try:
            cycle, trend = hpfilter(clean, lamb=lambda_param)
            
            # Desvio atual em desvios padrão
            current_cycle = cycle.iloc[-1]
            cycle_std = cycle.std()
            
            if cycle_std > 0:
                deviation = current_cycle / cycle_std
            else:
                deviation = 0.0
            
            return deviation, trend.iloc[-1], current_cycle
            
        except Exception as e:
            print(f"⚠️ HP Filter error: {e}")
            return 0.0, clean.iloc[-1], 0.0
    
    def _calculate_trend_direction(self, series: pd.Series, months: int = 6) -> str:
        """
        Calcula direção da tendência (acelerando/desacelerando/estável).
        
        Returns:
            str: 'accelerating', 'decelerating', 'stable'
        """
        clean = series.dropna()
        if len(clean) < months:
            return 'stable'
        
        recent = clean.tail(months)
        
        # Calcular taxa de crescimento média
        pct_change = recent.pct_change().dropna()
        
        if len(pct_change) < 2:
            return 'stable'
        
        # Comparar primeira e segunda metade
        mid = len(pct_change) // 2
        first_half = pct_change.iloc[:mid].mean()
        second_half = pct_change.iloc[mid:].mean()
        
        diff = second_half - first_half
        threshold = 0.01  # 1% de diferença
        
        if diff > threshold:
            return 'accelerating'
        elif diff < -threshold:
            return 'decelerating'
        else:
            return 'stable'
    
    def _generate_activity_signal(self, series: pd.Series) -> MarketSignal:
        """Gera sinal para pilar de Atividade (PIB/IBC-Br)."""
        deviation, trend, cycle = self._calculate_hp_deviation(series)
        direction = self._calculate_trend_direction(series)
        
        # Lógica de classificação
        if deviation > self.THRESHOLDS['high']:
            level = SignalLevel.GREEN if direction != 'decelerating' else SignalLevel.YELLOW
            title = "PIB Aquecido"
            desc = f"Economia {deviation:.1f}σ acima da tendência. "
            desc += "Momento favorável para investimentos cíclicos." if direction == 'accelerating' else "Atenção: sinais de desaceleração."
        elif deviation < self.THRESHOLDS['low']:
            level = SignalLevel.RED
            title = "PIB Desaquecido"
            desc = f"Economia {abs(deviation):.1f}σ abaixo da tendência. Recessão técnica possível."
        else:
            level = SignalLevel.YELLOW
            title = "PIB Neutro"
            desc = "Economia próxima à tendência de longo prazo. Momento de transição."
        
        return MarketSignal(
            pillar="Atividade",
            level=level,
            title=title,
            description=desc,
            value=deviation,
            threshold_info="Verde: >+1σ | Amarelo: -1σ a +1σ | Vermelho: <-1σ"
        )
    
    def _generate_inflation_signal(self, series: pd.Series) -> MarketSignal:
        """Gera sinal para pilar de Inflação (IPCA)."""
        # Para inflação, usar acumulado 12 meses
        if len(series) >= 12:
            inflation_12m = ((1 + series.tail(12) / 100).prod() - 1) * 100
        else:
            inflation_12m = series.iloc[-1] * 12 if len(series) > 0 else 0
        
        direction = self._calculate_trend_direction(series)
        
        # Metas de inflação Brasil (simplificado)
        target_center = 3.0  # Centro da meta
        target_upper = 4.5   # Teto
        target_lower = 1.5   # Piso
        
        if inflation_12m > target_upper:
            level = SignalLevel.RED
            title = "Inflação Alta"
            desc = f"IPCA 12m em {inflation_12m:.1f}%, acima do teto ({target_upper}%). "
            desc += "Pressão para alta de juros." if direction == 'accelerating' else "Possível início de arrefecimento."
        elif inflation_12m < target_lower:
            level = SignalLevel.YELLOW
            title = "Inflação Baixa"
            desc = f"IPCA 12m em {inflation_12m:.1f}%, abaixo do piso. Risco de deflação."
        elif inflation_12m > target_center:
            level = SignalLevel.YELLOW if direction == 'accelerating' else SignalLevel.GREEN
            title = "Inflação Acelerando" if direction == 'accelerating' else "Inflação Controlada"
            desc = f"IPCA 12m em {inflation_12m:.1f}%, dentro da meta mas requer atenção."
        else:
            level = SignalLevel.GREEN
            title = "Inflação Controlada"
            desc = f"IPCA 12m em {inflation_12m:.1f}%, abaixo do centro da meta. Cenário favorável."
        
        return MarketSignal(
            pillar="Inflação",
            level=level,
            title=title,
            description=desc,
            value=inflation_12m,
            threshold_info=f"Meta: {target_center}% (±{target_upper - target_center}%)"
        )
    
    def _generate_rates_signal(self, series: pd.Series) -> MarketSignal:
        """Gera sinal para pilar de Juros (Selic)."""
        current_rate = series.iloc[-1] if len(series) > 0 else 0
        direction = self._calculate_trend_direction(series)
        
        # Juros reais (simplificado: Selic - IPCA projetado)
        # Para simplificar, usar limiares absolutos
        neutral_rate = 10.0  # Taxa neutra aproximada
        
        if current_rate > neutral_rate + 3:
            level = SignalLevel.RED
            title = "Juros Restritivos"
            desc = f"Selic em {current_rate:.1f}%, muito restritiva. Pressão sobre crédito e bolsa."
        elif current_rate > neutral_rate:
            level = SignalLevel.YELLOW
            title = "Juros Elevados" if direction != 'decelerating' else "Juros em Queda"
            desc = f"Selic em {current_rate:.1f}%, acima da neutralidade. "
            desc += "Tendência de alta." if direction == 'accelerating' else "Possível ciclo de corte."
        else:
            level = SignalLevel.GREEN
            title = "Juros Estimulativos"
            desc = f"Selic em {current_rate:.1f}%, abaixo da neutralidade. Cenário favorável para risco."
        
        return MarketSignal(
            pillar="Juros",
            level=level,
            title=title,
            description=desc,
            value=current_rate,
            threshold_info=f"Taxa neutra estimada: {neutral_rate}%"
        )
    
    def _generate_risk_signal(self, series: pd.Series) -> MarketSignal:
        """Gera sinal para pilar de Risco (EMBI+/CDS)."""
        if len(series) == 0:
            return MarketSignal(
                pillar="Risco",
                level=SignalLevel.YELLOW,
                title="Dados Indisponíveis",
                description="Indicador de risco não disponível.",
                value=0,
                threshold_info="N/A"
            )
        
        current = series.iloc[-1]
        deviation, _, _ = self._calculate_hp_deviation(series)
        direction = self._calculate_trend_direction(series)
        
        # Limiares para EMBI+ (em pontos base)
        low_risk = 200
        high_risk = 350
        
        if current > high_risk or deviation > self.THRESHOLDS['critical']:
            level = SignalLevel.RED
            title = "Risco Elevado"
            desc = f"Risco país em {current:.0f} pb, acima da média histórica. Aversão ao Brasil."
        elif current > low_risk or deviation > self.THRESHOLDS['high']:
            level = SignalLevel.YELLOW
            title = "Risco Moderado"
            desc = f"Risco país em {current:.0f} pb. "
            desc += "Tendência de alta." if direction == 'accelerating' else "Estável."
        else:
            level = SignalLevel.GREEN
            title = "Risco Baixo"
            desc = f"Risco país em {current:.0f} pb, apetite por emergentes saudável."
        
        return MarketSignal(
            pillar="Risco",
            level=level,
            title=title,
            description=desc,
            value=current,
            threshold_info=f"Baixo: <{low_risk}pb | Médio: {low_risk}-{high_risk}pb | Alto: >{high_risk}pb"
        )
    
    def get_all_signals(self) -> Dict[str, Dict[str, Any]]:
        """
        Calcula todos os sinais de mercado.
        
        Returns:
            Dict com sinais para cada pilar
        """
        signals = {}
        
        generators = {
            'activity': self._generate_activity_signal,
            'inflation': self._generate_inflation_signal,
            'rates': self._generate_rates_signal,
            'risk': self._generate_risk_signal
        }
        
        for key, config in self.INDICATORS.items():
            try:
                series = self.get_series(config['code'])
                
                if series is None or series.empty:
                    signals[key] = {
                        'pillar': config['name'],
                        'icon': config['icon'],
                        'level': 'yellow',
                        'title': 'Dados Indisponíveis',
                        'description': f"Indicador {config['code']} não encontrado.",
                        'value': None
                    }
                    continue
                
                signal = generators[key](series)
                
                signals[key] = {
                    'pillar': signal.pillar,
                    'icon': config['icon'],
                    'level': signal.level.value,
                    'title': signal.title,
                    'description': signal.description,
                    'value': signal.value,
                    'threshold_info': signal.threshold_info
                }
                
            except Exception as e:
                print(f"⚠️ Error generating {key} signal: {e}")
                signals[key] = {
                    'pillar': config['name'],
                    'icon': config['icon'],
                    'level': 'yellow',
                    'title': 'Erro',
                    'description': str(e),
                    'value': None
                }
        
        return signals
    
    def get_summary(self) -> Dict[str, Any]:
        """
        Retorna resumo executivo do mercado.
        
        Returns:
            Dict com overview geral e contagem de sinais
        """
        signals = self.get_all_signals()
        
        # Contar níveis
        levels = [s['level'] for s in signals.values()]
        green_count = levels.count('green')
        yellow_count = levels.count('yellow')
        red_count = levels.count('red')
        
        # Determinar clima geral
        if red_count >= 2:
            overall = 'cautious'
            overall_text = "Cenário de Cautela - Múltiplos indicadores em alerta"
        elif green_count >= 3:
            overall = 'favorable'
            overall_text = "Cenário Favorável - Maioria dos indicadores positivos"
        else:
            overall = 'mixed'
            overall_text = "Cenário Misto - Indicadores divergentes"
        
        return {
            'signals': signals,
            'summary': {
                'overall': overall,
                'overall_text': overall_text,
                'green_count': green_count,
                'yellow_count': yellow_count,
                'red_count': red_count
            }
        }
