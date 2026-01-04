"""
================================================================================
QUANT/STRESS_TESTING.PY - Engine de Stress Testing para Carteiras
================================================================================

RESPONSABILIDADE:
-----------------
Motor de cálculo de impacto de choques macroeconômicos em carteiras de investimento.
Utiliza matriz de sensibilidades para estimar impactos em R$ por classe de ativo.

CLASSES DE ATIVOS:
------------------
- Renda Fixa: Tesouro SELIC, Tesouro IPCA, CDB, Debêntures
- Renda Variável: Ações Brasil, Small Caps, FIIs, Dividendos
- Internacional: S&P 500, BDRs, Ouro
- Fundos: Multimercado, Cambial, Renda Fixa

CHOQUES MACRO:
--------------
- selic: Variação da taxa Selic (pp)
- inflacao: Variação do IPCA (pp)
- dolar: Variação do câmbio (%)
- pib: Variação do PIB (pp)
"""

from typing import Dict, List, Any, Optional


# ==============================================================================
# MATRIZ DE SENSIBILIDADES
# ==============================================================================
# Sensibilidade = impacto % no ativo para cada 1pp/1% de variação no fator macro
# Exemplo: tesouro_selic tem sensibilidade 1.0 para selic (1:1 direto)

SENSITIVITY_MATRIX: Dict[str, Dict[str, Any]] = {
    # --- RENDA FIXA ---
    "tesouro_selic": {
        "label": "Tesouro Selic (LFT)",
        "description": "Pós-fixado atrelado à taxa Selic. Baixo risco de mercado.",
        "category": "renda_fixa",
        "sensitivities": {"selic": 1.0, "inflacao": 0.0, "dolar": 0.0, "pib": 0.0}
    },
    "tesouro_ipca": {
        "label": "Tesouro IPCA+ (NTN-B)",
        "description": "Título indexado à inflação. Duration média de 5 anos.",
        "category": "renda_fixa",
        "sensitivities": {"selic": -4.0, "inflacao": 0.8, "dolar": 0.0, "pib": 0.1}
    },
    "tesouro_prefixado": {
        "label": "Tesouro Prefixado (LTN)",
        "description": "Taxa fixa. Alta sensibilidade a juros. Duration ~3 anos.",
        "category": "renda_fixa",
        "sensitivities": {"selic": -3.0, "inflacao": -0.5, "dolar": 0.0, "pib": 0.1}
    },
    "cdb_pos": {
        "label": "CDB Pós-fixado (% CDI)",
        "description": "Crédito privado atrelado ao CDI. Risco de emissor.",
        "category": "renda_fixa",
        "sensitivities": {"selic": 0.95, "inflacao": 0.0, "dolar": 0.0, "pib": 0.0}
    },
    "debentures": {
        "label": "Debêntures Incentivadas",
        "description": "Crédito corporativo. Isenção IR pessoa física.",
        "category": "renda_fixa",
        "sensitivities": {"selic": -2.5, "inflacao": 0.5, "dolar": 0.0, "pib": 0.3}
    },

    # --- RENDA VARIÁVEL ---
    "acoes_brasil": {
        "label": "Ações Brasil (Ibovespa)",
        "description": "Exposição ampla à bolsa brasileira.",
        "category": "renda_variavel",
        "sensitivities": {"selic": -2.0, "inflacao": -0.5, "dolar": -0.8, "pib": 3.0}
    },
    "small_caps": {
        "label": "Small Caps Brasil",
        "description": "Empresas de menor capitalização. Maior volatilidade.",
        "category": "renda_variavel",
        "sensitivities": {"selic": -3.0, "inflacao": -0.7, "dolar": -0.5, "pib": 4.0}
    },
    "fiis": {
        "label": "Fundos Imobiliários (FIIs)",
        "description": "Cotas de fundos imobiliários. Sensíveis a juros.",
        "category": "renda_variavel",
        "sensitivities": {"selic": -4.5, "inflacao": 0.3, "dolar": 0.0, "pib": 1.5}
    },
    "dividendos": {
        "label": "Ações de Dividendos",
        "description": "Empresas maduras, alto yield de dividendos.",
        "category": "renda_variavel",
        "sensitivities": {"selic": -1.5, "inflacao": -0.3, "dolar": -0.5, "pib": 2.0}
    },

    # --- INTERNACIONAL ---
    "sp500": {
        "label": "S&P 500 (ETF)",
        "description": "Índice das 500 maiores empresas dos EUA.",
        "category": "internacional",
        "sensitivities": {"selic": 0.0, "inflacao": 0.0, "dolar": 1.0, "pib": 0.5}
    },
    "bdrs": {
        "label": "BDRs Diversos",
        "description": "Recibos de ações estrangeiras negociados no Brasil.",
        "category": "internacional",
        "sensitivities": {"selic": 0.0, "inflacao": 0.0, "dolar": 1.0, "pib": 0.3}
    },
    "ouro": {
        "label": "Ouro",
        "description": "Proteção patrimonial. Descorrelacionado de bolsa.",
        "category": "internacional",
        "sensitivities": {"selic": -0.5, "inflacao": 0.8, "dolar": 0.9, "pib": -0.3}
    },

    # --- FUNDOS ---
    "fundo_multimercado": {
        "label": "Fundo Multimercado",
        "description": "Estratégia diversificada. Gestão ativa.",
        "category": "fundos",
        "sensitivities": {"selic": -0.5, "inflacao": 0.0, "dolar": 0.3, "pib": 0.8}
    },
    "fundo_cambial": {
        "label": "Fundo Cambial",
        "description": "Exposição direta ao dólar americano.",
        "category": "fundos",
        "sensitivities": {"selic": 0.0, "inflacao": 0.0, "dolar": 1.0, "pib": 0.0}
    },
    "fundo_rf": {
        "label": "Fundo Renda Fixa",
        "description": "Portfólio de títulos públicos e privados.",
        "category": "fundos",
        "sensitivities": {"selic": -1.0, "inflacao": 0.2, "dolar": 0.0, "pib": 0.1}
    },
}

# Labels para categorias
CATEGORY_LABELS = {
    "renda_fixa": "📊 Renda Fixa",
    "renda_variavel": "📈 Renda Variável",
    "internacional": "🌎 Internacional",
    "fundos": "🏦 Fundos de Investimento",
}

# Labels e descrições para choques
SHOCK_DESCRIPTIONS = {
    "selic": {"label": "Taxa Selic", "unit": "pp"},
    "inflacao": {"label": "Inflação (IPCA)", "unit": "pp"},
    "dolar": {"label": "Dólar", "unit": "%"},
    "pib": {"label": "PIB (Crescimento)", "unit": "pp"},
}


# ==============================================================================
# CLASSE PRINCIPAL
# ==============================================================================
class StressTestingEngine:
    """Motor de cálculo de stress testing para carteiras."""

    @staticmethod
    def get_available_assets() -> Dict[str, List[Dict[str, Any]]]:
        """
        Retorna ativos disponíveis organizados por categoria.
        
        Returns:
            Dict com categorias como chaves e listas de ativos como valores.
        """
        result = {}
        
        for asset_key, asset_data in SENSITIVITY_MATRIX.items():
            category = asset_data["category"]
            
            if category not in result:
                result[category] = []
            
            result[category].append({
                "key": asset_key,
                "label": asset_data["label"],
                "description": asset_data["description"],
                "sensitivities": asset_data["sensitivities"]
            })
        
        return result

    @staticmethod
    def run_stress_test(
        portfolio: List[Dict[str, Any]], 
        shocks: Dict[str, float]
    ) -> Dict[str, Any]:
        """
        Executa stress test completo na carteira.
        
        Args:
            portfolio: Lista de ativos [{asset_type, value, name?}]
            shocks: Dict de choques {selic: 2, inflacao: 0.5, ...}
        
        Returns:
            Resultado com impacto por ativo e total consolidado.
        """
        if not portfolio:
            raise ValueError("Portfólio vazio. Adicione ao menos um ativo.")
        
        # SECURITY: Validate portfolio values - prevent negative/zero manipulation
        for item in portfolio:
            value = item.get("value", 0)
            if not isinstance(value, (int, float)):
                raise ValueError(f"Valor inválido: '{value}' não é numérico.")
            if value <= 0:
                raise ValueError(f"Valor deve ser positivo. Recebido: {value}")
            if value > 1_000_000_000_000:  # 1 trilhão - limite razoável
                raise ValueError(f"Valor muito alto: {value}")
        
        assets_results = []
        total_invested = 0.0
        total_impact_brl = 0.0
        
        for item in portfolio:
            asset_type = item.get("asset_type", "")
            value = item.get("value", 0)
            custom_name = item.get("name", "")
            
            if asset_type not in SENSITIVITY_MATRIX:
                continue
            
            asset_config = SENSITIVITY_MATRIX[asset_type]
            sensitivities = asset_config["sensitivities"]
            
            # Calcular impacto % total para este ativo
            impact_pct = 0.0
            contributions = []
            
            for shock_key, shock_value in shocks.items():
                if shock_key in sensitivities and shock_value != 0:
                    sens = sensitivities[shock_key]
                    contribution = sens * shock_value
                    impact_pct += contribution
                    
                    if abs(contribution) > 0.01:
                        shock_desc = SHOCK_DESCRIPTIONS.get(shock_key, {})
                        shock_label = shock_desc.get("label", shock_key)
                        contributions.append(
                            f"{shock_label}: {'+' if contribution >= 0 else ''}{contribution:.1f}%"
                        )
            
            # Calcular impacto em R$
            impact_brl = value * (impact_pct / 100)
            final_value = value + impact_brl
            
            # Construir tooltip explicativo
            if contributions:
                tooltip = f"Composição: {', '.join(contributions)}"
            else:
                tooltip = "Sem impacto significativo dos choques aplicados."
            
            assets_results.append({
                "name": custom_name if custom_name else asset_config["label"],
                "type": asset_type,
                "type_label": asset_config["label"],
                "invested": round(value, 2),
                "impact_pct": round(impact_pct, 2),
                "impact_brl": round(impact_brl, 2),
                "final_value": round(final_value, 2),
                "is_positive": impact_brl >= 0,
                "tooltip": tooltip
            })
            
            total_invested += value
            total_impact_brl += impact_brl
        
        # Calcular impacto percentual total
        total_impact_pct = (total_impact_brl / total_invested * 100) if total_invested > 0 else 0
        
        # Determinar sentimento e interpretação
        if total_impact_pct > 2:
            interpretation = "Cenário FAVORÁVEL para sua carteira"
            sentiment = "positive"
        elif total_impact_pct < -2:
            interpretation = "Cenário DESFAVORÁVEL para sua carteira"
            sentiment = "negative"
        else:
            interpretation = "Impacto MODERADO na carteira"
            sentiment = "neutral"
        
        # Formatar choques aplicados para exibição
        shocks_applied = {}
        for shock_key, shock_value in shocks.items():
            if shock_value != 0:
                shock_desc = SHOCK_DESCRIPTIONS.get(shock_key, {})
                label = shock_desc.get("label", shock_key)
                unit = shock_desc.get("unit", "")
                shocks_applied[label] = f"{'+' if shock_value > 0 else ''}{shock_value}{unit}"
        
        return {
            "portfolio_summary": {
                "total_invested": round(total_invested, 2),
                "total_impact_brl": round(total_impact_brl, 2),
                "total_impact_pct": round(total_impact_pct, 2),
                "final_value": round(total_invested + total_impact_brl, 2),
                "interpretation": interpretation,
                "sentiment": sentiment
            },
            "shocks_applied": shocks_applied,
            "assets": assets_results,
            "tooltip_geral": f"Análise baseada em sensibilidades médias do mercado brasileiro. Duration média de 5 anos para títulos de renda fixa."
        }


# Instância singleton para uso externo
stress_engine = StressTestingEngine()
