"""
Stress Testing Engine - Simulador de Carteira Avançado
=======================================================
Motor de stress testing baseado em SENSITIVITY_MATRIX para calcular
impacto financeiro real (R$) de choques macroeconômicos na carteira.

Regra: Impacto_Ativo = Valor_Investido * Beta_Sensibilidade * Choque_Usuario
"""

from typing import Dict, Any, List, Optional
from dataclasses import dataclass
from enum import Enum


# =============================================================================
# SENSITIVITY_MATRIX - A "Constituição" do Sistema
# Quanto o ativo varia (%) para cada 1% de variação no Fator Macro
# =============================================================================

SENSITIVITY_MATRIX = {
    # ---------------------------------------------------------
    # 1. RENDA FIXA BRASIL
    # ---------------------------------------------------------
    "rf_pos_fixada": {  # LFT, CDB DI
        "selic": 0.1,
        "inflacao": 0.0,
        "dolar": 0.0,
        "pib": 0.0,
        "label": "Renda Fixa Pós-Fixada (CDI)",
        "description": "LFT, CDB DI, Fundos DI. Baixo risco, ganha com juros.",
        "categoria": "renda_fixa"
    },
    "rf_pre_fixada": {  # LTN, Debêntures Pré
        "selic": -2.5,   # CRÍTICO: Selic sobe 1%, Título cai ~2.5% (Duration média)
        "inflacao": -1.0,
        "dolar": -0.2,
        "pib": 0.0,
        "label": "Renda Fixa Pré-Fixada",
        "description": "LTN, Debêntures Pré. Sofrem marcação a mercado.",
        "categoria": "renda_fixa"
    },
    "rf_inflacao": {  # NTN-B, Debêntures IPCA+
        "selic": -1.5,
        "inflacao": 0.5,
        "dolar": -0.2,
        "pib": 0.0,
        "label": "Renda Fixa IPCA+ (Tesouro IPCA)",
        "description": "NTN-B, Debêntures IPCA+. Sofrem com juro real.",
        "categoria": "renda_fixa"
    },

    # ---------------------------------------------------------
    # 2. RENDA VARIÁVEL BRASIL
    # ---------------------------------------------------------
    "acoes_domesticas": {
        "selic": -0.8,
        "pib": 1.2,
        "dolar": 0.2,
        "inflacao": -0.3,
        "label": "Ações Brasil (Ibovespa)",
        "description": "Ações de empresas brasileiras. Alta do PIB = alta da bolsa.",
        "categoria": "renda_variavel"
    },
    "fii_tijolo": {  # Galpões, Shoppings
        "selic": -1.0,
        "pib": 0.8,
        "inflacao": 0.3,
        "dolar": 0.0,
        "label": "FII de Tijolo (Shoppings, Galpões)",
        "description": "Fundos Imobiliários de imóveis físicos.",
        "categoria": "renda_variavel"
    },
    "fii_papel": {  # CRIs
        "selic": 0.2,
        "inflacao": 0.5,
        "pib": 0.0,
        "dolar": 0.0,
        "label": "FII de Papel (CRI/CRA)",
        "description": "Fundos Imobiliários de recebíveis. Proteção inflacionária.",
        "categoria": "renda_variavel"
    },

    # ---------------------------------------------------------
    # 3. INTERNACIONAL
    # ---------------------------------------------------------
    "stocks_usa": {  # S&P500 / Nasdaq
        "selic": 0.0,
        "dolar": 1.0,  # PROTEÇÃO TOTAL
        "pib": 0.3,
        "inflacao": 0.0,
        "label": "Ações EUA (S&P500, Nasdaq)",
        "description": "ETFs americanos. Dólar sobe = ativo em R$ sobe.",
        "categoria": "internacional"
    },
    "bonds_global": {  # Treasuries
        "dolar": 1.0,
        "selic": 0.0,
        "pib": 0.0,
        "inflacao": 0.0,
        "label": "Bonds Globais (Treasuries)",
        "description": "Títulos do governo americano/global.",
        "categoria": "internacional"
    },
    "crypto": {  # Bitcoin
        "dolar": 1.0,
        "selic": 0.0,
        "pib": 0.0,
        "inflacao": 0.0,
        "label": "Criptoativos (Bitcoin, ETH)",
        "description": "Ativos digitais. Alta volatilidade.",
        "categoria": "internacional"
    },

    # ---------------------------------------------------------
    # 4. FUNDOS DE INVESTIMENTO
    # ---------------------------------------------------------
    "fundos_di_rf": {
        "selic": 1.0,
        "inflacao": 0.0,
        "dolar": 0.0,
        "pib": 0.0,
        "label": "Fundos DI / Renda Fixa",
        "description": "Fundos conservadores (Tesouro Selic, Crédito High Grade).",
        "categoria": "fundos"
    },
    "fundos_multimercado": {
        "selic": 0.5,
        "pib": 0.5,
        "dolar": 0.3,
        "inflacao": -0.2,
        "label": "Fundos Multimercado",
        "description": "Fundos Macro/Long&Short. Perfil misto.",
        "categoria": "fundos"
    },
    "fundos_acoes": {
        "selic": -0.9,
        "pib": 1.3,
        "dolar": 0.1,
        "inflacao": -0.3,
        "label": "Fundos de Ações (FIA)",
        "description": "Fundos Long Only. Alta sensibilidade ao PIB.",
        "categoria": "fundos"
    },
    "fundos_cambiais": {
        "dolar": 1.0,
        "selic": 0.0,
        "pib": 0.0,
        "inflacao": 0.0,
        "label": "Fundos Cambiais (Dólar)",
        "description": "Proteção cambial pura. Segue o dólar 1:1.",
        "categoria": "fundos"
    },
    "fundos_imobiliarios_papel": {
        "selic": 0.4,
        "inflacao": 0.8,
        "pib": 0.0,
        "dolar": 0.0,
        "label": "Fundos Imobiliários de Papel",
        "description": "FIIs de CRI/CRA. Proteção contra inflação.",
        "categoria": "fundos"
    }
}

# Mapping user-friendly category selection to asset types
CATEGORY_MAPPING = {
    "Renda Fixa / DI (Conservador)": "fundos_di_rf",
    "Renda Fixa Pré-Fixada": "rf_pre_fixada",
    "Renda Fixa IPCA+": "rf_inflacao",
    "Ações Brasil": "acoes_domesticas",
    "FII Tijolo": "fii_tijolo",
    "FII Papel": "fii_papel",
    "Multimercado (Moderado)": "fundos_multimercado",
    "Ações / FIA (Arrojado)": "fundos_acoes",
    "Cambial (Dólar)": "fundos_cambiais",
    "Internacional (EUA)": "stocks_usa",
    "Criptoativos": "crypto",
}


@dataclass
class AssetImpact:
    """Resultado do impacto em um ativo."""
    asset_name: str
    asset_type: str
    invested_value: float
    impact_pct: float
    impact_brl: float
    final_value: float
    is_positive: bool


class StressTestEngine:
    """
    Motor de Stress Testing.
    
    Calcula impacto financeiro real (R$) baseado em choques macro
    e sensibilidades dos ativos.
    """
    
    FACTOR_LABELS = {
        "selic": "Taxa Selic",
        "inflacao": "Inflação (IPCA)",
        "dolar": "Dólar",
        "pib": "Crescimento PIB"
    }
    
    def __init__(self):
        self.matrix = SENSITIVITY_MATRIX
    
    def get_available_assets(self) -> Dict[str, Any]:
        """Retorna lista de ativos disponíveis organizados por categoria."""
        categories = {}
        
        for asset_key, asset_data in self.matrix.items():
            cat = asset_data.get("categoria", "outros")
            if cat not in categories:
                categories[cat] = []
            
            categories[cat].append({
                "key": asset_key,
                "label": asset_data.get("label", asset_key),
                "description": asset_data.get("description", ""),
                "sensitivities": {
                    k: v for k, v in asset_data.items() 
                    if k not in ["label", "description", "categoria"]
                }
            })
        
        return categories
    
    def calculate_asset_impact(
        self,
        asset_type: str,
        invested_value: float,
        shocks: Dict[str, float]
    ) -> AssetImpact:
        """
        Calcula impacto em um único ativo.
        
        Args:
            asset_type: Chave do ativo na SENSITIVITY_MATRIX
            invested_value: Valor investido em R$
            shocks: Dict de choques {fator: variacao_pct}
            
        Returns:
            AssetImpact com todos os cálculos
        """
        if asset_type not in self.matrix:
            raise ValueError(f"Asset type '{asset_type}' not found in matrix")
        
        sensitivities = self.matrix[asset_type]
        
        # Calcular impacto total = soma(beta * choque)
        total_impact_pct = 0.0
        
        for factor, shock_value in shocks.items():
            beta = sensitivities.get(factor, 0)
            if isinstance(beta, (int, float)):
                total_impact_pct += beta * shock_value
        
        # Calcular valores financeiros
        impact_brl = invested_value * (total_impact_pct / 100)
        final_value = invested_value + impact_brl
        
        return AssetImpact(
            asset_name=sensitivities.get("label", asset_type),
            asset_type=asset_type,
            invested_value=invested_value,
            impact_pct=round(total_impact_pct, 2),
            impact_brl=round(impact_brl, 2),
            final_value=round(final_value, 2),
            is_positive=total_impact_pct >= 0
        )
    
    def run_stress_test(
        self,
        portfolio: List[Dict[str, Any]],
        shocks: Dict[str, float]
    ) -> Dict[str, Any]:
        """
        Executa stress test completo na carteira.
        
        Args:
            portfolio: Lista de {asset_type, value, name?}
            shocks: Dict de choques {selic: 2, dolar: 10, ...}
            
        Returns:
            Dict com resultados completos
        """
        results = []
        total_invested = 0.0
        total_impact = 0.0
        
        for item in portfolio:
            asset_type = item.get("asset_type")
            value = item.get("value", 0)
            custom_name = item.get("name", self.matrix.get(asset_type, {}).get("label", asset_type))
            
            if not asset_type or value <= 0:
                continue
            
            impact = self.calculate_asset_impact(asset_type, value, shocks)
            
            results.append({
                "name": custom_name,
                "type": asset_type,
                "type_label": impact.asset_name,
                "invested": impact.invested_value,
                "impact_pct": impact.impact_pct,
                "impact_brl": impact.impact_brl,
                "final_value": impact.final_value,
                "is_positive": impact.is_positive,
                "tooltip": self._generate_tooltip(asset_type, shocks)
            })
            
            total_invested += impact.invested_value
            total_impact += impact.impact_brl
        
        # Ordenar por impacto (mais negativos primeiro)
        results.sort(key=lambda x: x["impact_brl"])
        
        # Gerar resumo
        pct_total = (total_impact / total_invested * 100) if total_invested > 0 else 0
        
        # Interpretação
        if pct_total > 2:
            interpretation = "Cenário FAVORÁVEL para sua carteira"
            sentiment = "positive"
        elif pct_total < -2:
            interpretation = "Cenário de RISCO para sua carteira"
            sentiment = "negative"
        else:
            interpretation = "Impacto NEUTRO na carteira"
            sentiment = "neutral"
        
        return {
            "portfolio_summary": {
                "total_invested": round(total_invested, 2),
                "total_impact_brl": round(total_impact, 2),
                "total_impact_pct": round(pct_total, 2),
                "final_value": round(total_invested + total_impact, 2),
                "interpretation": interpretation,
                "sentiment": sentiment
            },
            "shocks_applied": {
                self.FACTOR_LABELS.get(k, k): f"{v:+.1f}%"
                for k, v in shocks.items() if v != 0
            },
            "assets": results,
            "tooltip_geral": "Cálculo baseado na Duration média do mercado brasileiro e betas históricos."
        }
    
    def _generate_tooltip(self, asset_type: str, shocks: Dict[str, float]) -> str:
        """Gera tooltip educativo para o ativo."""
        sens = self.matrix.get(asset_type, {})
        
        parts = []
        for factor, shock in shocks.items():
            if shock == 0:
                continue
            beta = sens.get(factor, 0)
            if isinstance(beta, (int, float)) and beta != 0:
                direction = "sobe" if beta > 0 else "cai"
                parts.append(f"{self.FACTOR_LABELS.get(factor, factor)} {shock:+.1f}% → {direction} {abs(beta * shock):.1f}%")
        
        if parts:
            return " | ".join(parts)
        return "Sem sensibilidade aos choques aplicados."


# Instância global
stress_engine = StressTestEngine()
