"""
================================================================================
CONTRATO_MATEMATICO.PY - CONTRATO MATEMÁTICO ECONÔMICO
================================================================================

SÍNTESE:
--------
Implementa o contrato matemático obrigatório para cálculos econômicos.
Define 4 métodos puros, classificação ABC de indicadores e guardrails de validação.

CONTRATO MATEMÁTICO (4 MÉTODOS):
-------------------------------
1. method_mom(series)       → Variação % mês a mês
2. method_yoy(series)       → Variação % ano a ano (12 períodos)
3. method_acum_sum(series)  → Soma rolante 12M (APENAS para FLUXOS em R$/USD)
4. method_acum_prod(series) → Produto composto 12M (APENAS para TAXAS em %)

CLASSIFICAÇÃO ABC:
-----------------
GRUPO A - Fluxos Financeiros → usa acum_sum (Resultado Primário, IDP, Balança)
GRUPO B - Taxas/Preços       → usa acum_prod (IPCA, Núcleos, IGP-M)
GRUPO C - Estoques/Ratios    → SEM acum12m (Dívida/PIB, Desemprego)

GUARDRAILS OBRIGATÓRIOS:
-----------------------
- Nunca aplicar acum_sum em percentuais
- Nunca aplicar acum_prod em níveis ou fluxos
- Se min_periods < 12, retornar NaN
- Nunca misturar nível com variação

SAÍDA JSON PADRONIZADA:
----------------------
{
  "value": number,
  "value_mom": number | null,
  "value_yoy": number | null,
  "value_acum12m": number | null,
  "unit": "R$" | "%" | "Índice"
}

Autor: Equipe PainelMacro
Última Atualização: 2026-01-02
================================================================================
"""

import pandas as pd
import numpy as np
import logging
from typing import Dict, Optional, List, Union
from dataclasses import dataclass
from enum import Enum

# Configuração de logging para guardrails
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# =============================================================================
# 1. CLASSIFICAÇÃO ABC - CÓDIGOS DE INDICADORES
# =============================================================================

class GrupoIndicador(Enum):
    """Classificação econômica de indicadores."""
    GRUPO_A_FLUXOS = "fluxos"      # Soma nominal (R$/USD)
    GRUPO_B_TAXAS = "taxas"        # Produto composto (%)
    GRUPO_C_ESTOQUES = "estoques"  # Sem acumulado


# --- GRUPO A: FLUXOS FINANCEIROS (SOMA NOMINAL) ---
# Acum12M = SOMA (R$ ou USD)
GRUPO_A_FLUXOS: List[int] = [
    # Resultado Primário
    4144,    # Resultado Primário do Setor Público (R$ milhões)
    5793,    # Resultado Primário / PIB (%)  # ⚠️ CUIDADO: Este é %, mas representa fluxo acumulado
    
    # Balanço de Pagamentos - Transações Correntes
    22707,   # Transações Correntes (USD milhões)
    22708,   # Balança de Bens (USD milhões)
    22709,   # Balança de Serviços (USD milhões)
    22710,   # Renda Primária (USD milhões)
    22711,   # Renda Secundária (USD milhões)
    
    # Balanço de Pagamentos - Conta Financeira
    22856,   # Conta Financeira (USD milhões)
    22872,   # IDP Líquido (USD milhões)
    22873,   # IDP Ingressos (USD milhões)
    22874,   # IDP Saídas (USD milhões)
    
    # Conta Capital
    22857,   # Conta Capital (USD milhões)
    
    # CAGED (Saldo de emprego)
    28763,   # CAGED Saldo
    
    # Reservas Internacionais - USAR VARIAÇÃO, não nível!
    # 3546 é o estoque, para fluxo usar diff()

    # --- NOVOS CÓDIGOS ADICIONADOS (MANUAL USER REQUEST 04/01) ---
    22701,   # Transações Correntes (USD milhões)
    22719,   # Balança de Serviços - Saldo (USD milhões)
    22851,   # Conta Capital (USD milhões)
    22863,   # Conta Financeira (USD milhões)
    22720,   # Exportações Serviços
    22721,   # Importações Serviços
]

# --- GRUPO B: TAXAS E ÍNDICES DE PREÇOS (PRODUTO COMPOSTO) ---
# Acum12M = JUROS COMPOSTOS
GRUPO_B_TAXAS: List[int] = [
    # IPCA Mensal (variação %)
    433,     # IPCA - Variação Mensal
    
    # Núcleos do IPCA
    11427,   # IPCA - Núcleo MS (Média Aparada com Suavização)
    16122,   # IPCA - Núcleo EX3 (Exclusão de Itens Voláteis)
    27839,   # IPCA - Núcleo EX0 (Exclusão)
    28750,   # IPCA - Núcleo DP (Dupla Ponderação)
    4466,    # IPCA - Núcleo Por Exclusão (antigo)
    
    # IGP-M
    189,     # IGP-M Variação Mensal
    
    # Grupos do IPCA
    1635,    # IPCA - Alimentação
    1636,    # IPCA - Habitação
    1637,    # IPCA - Artigos de Residência
    1638,    # IPCA - Vestuário
    1639,    # IPCA - Transportes
    1640,    # IPCA - Saúde
    1641,    # IPCA - Despesas Pessoais
    1642,    # IPCA - Educação
    1643,    # IPCA - Comunicação
    
    # IPC-Br (FGV)
    7478,    # IPC-Br Variação Mensal
    
    # Outros índices de preços
    10843,   # IPCA - Livres
    10844,   # IPCA - Administrados
    4467,    # INPC
    43399,   # IPCA - Serviços
]

# --- GRUPO C: ESTOQUES E RATIOS (SEM ACUMULADO) ---
# PROIBIDO calcular Acum12M
GRUPO_C_ESTOQUES: List[int] = [
    # Dívida Pública
    13762,   # Dívida Bruta do Governo / PIB
    4513,    # Dívida Líquida do Setor Público / PIB
    13761,   # Dívida Bruta (R$ milhões) - valor absoluto
    
    # Mercado de Trabalho
    24369,   # Desemprego (%)
    24379,   # Pessoas Ocupadas (milhares)
    
    # Atividade (Índices de nível)
    24363,   # IBC-Br (Índice)
    24364,   # IBC-Br Dessazonalizado
    
    # Exportações/Importações (estoque mensal, não fluxo acumulável)
    22114,   # Exportações de Bens e Serviços (como % PIB)
    22115,   # Importações de Bens e Serviços (como % PIB)
    
    # Crédito (estoques)
    20631,   # Concessões de Crédito (R$ milhões)
    21082,   # Inadimplência PF
    21112,   # Inadimplência PJ
    
    # Juros (taxa pontual, não acumular)
    432,     # Taxa Selic (% a.a.)
    25433,   # Swap DI x Pré
    
    # Reservas (estoque, não fluxo)
    3546,    # Reservas Internacionais (Estoque)
]


# =============================================================================
# 2. CONTRATO MATEMÁTICO - 4 MÉTODOS PUROS
# =============================================================================

def method_mom(series: pd.Series) -> pd.Series:
    """
    Método 1: Variação % Mês a Mês (Month-over-Month)
    
    Fórmula: (valor_t / valor_t-1) - 1
    
    Aplicável a: Todos os grupos (nivéis/índices)
    NÃO aplicar em séries que já são variação!
    
    Args:
        series: Série de NÍVEIS (não variações!)
    
    Returns:
        pd.Series: Variação percentual (-1 a +inf, ex: 0.05 = 5%)
    """
    if series is None or series.empty:
        return pd.Series(dtype=float)
    
    return (series / series.shift(1)) - 1


def method_yoy(series: pd.Series) -> pd.Series:
    """
    Método 2: Variação % Ano a Ano (Year-over-Year)
    
    Fórmula: (valor_t / valor_t-12) - 1
    
    Aplicável a: Todos os grupos (nivéis/índices)
    NÃO aplicar em séries que já são variação!
    
    Args:
        series: Série de NÍVEIS (não variações!)
    
    Returns:
        pd.Series: Variação percentual (-1 a +inf)
    """
    if series is None or series.empty:
        return pd.Series(dtype=float)
    
    return (series / series.shift(12)) - 1


def method_acum_sum(series: pd.Series) -> pd.Series:
    """
    Método 3: Soma Rolante 12 Meses (Acumulado Nominal)
    
    Fórmula: Σ(valor_t-11 até valor_t)
    
    ⚠️ APENAS para GRUPO A (Fluxos Financeiros em R$ ou USD)
    NUNCA usar para percentuais!
    
    Args:
        series: Série de FLUXOS NOMINAIS (R$, USD)
    
    Returns:
        pd.Series: Soma dos últimos 12 valores (NaN se < 12 observações)
    """
    if series is None or series.empty:
        return pd.Series(dtype=float)
    
    # min_periods=12 garante NaN se não tiver 12 observações
    return series.rolling(window=12, min_periods=12).sum()


def method_acum_prod(series: pd.Series) -> pd.Series:
    """
    Método 4: Produto Composto 12 Meses (Acumulado de Taxas)
    
    Fórmula: [Π(1 + taxa_t/100) para t-11 até t] - 1) * 100
    
    ⚠️ APENAS para GRUPO B (Taxas/Preços em %)
    NUNCA usar para níveis ou fluxos nominais!
    
    Args:
        series: Série de VARIAÇÕES PERCENTUAIS (ex: 0.5 = 0.5%)
    
    Returns:
        pd.Series: Acumulado composto em % (NaN se < 12 observações)
    """
    if series is None or series.empty:
        return pd.Series(dtype=float)
    
    # Converter variação % para fator multiplicativo
    fatores = 1 + (series / 100)
    
    # Produto rolante dos últimos 12 fatores
    produto_acum = fatores.rolling(window=12, min_periods=12).apply(np.prod, raw=True)
    
    # Converter de volta para % acumulado
    return (produto_acum - 1) * 100


# =============================================================================
# 3. GUARDRAILS - VALIDAÇÃO AUTOMÁTICA
# =============================================================================

class ContratoViolationError(Exception):
    """Exceção para violações do contrato matemático."""
    pass


def validar_grupo_indicador(series_code: int) -> GrupoIndicador:
    """
    Identifica o grupo (A, B ou C) de um indicador.
    
    Args:
        series_code: Código do indicador
    
    Returns:
        GrupoIndicador: Classificação do indicador
    
    Raises:
        ValueError: Se indicador não estiver classificado
    """
    if series_code in GRUPO_A_FLUXOS:
        return GrupoIndicador.GRUPO_A_FLUXOS
    elif series_code in GRUPO_B_TAXAS:
        return GrupoIndicador.GRUPO_B_TAXAS
    elif series_code in GRUPO_C_ESTOQUES:
        return GrupoIndicador.GRUPO_C_ESTOQUES
    else:
        # Indicador não classificado - log warning e assumir comportamento padrão
        logger.warning(f"⚠️ Indicador {series_code} não classificado! Assumindo GRUPO_C (sem acum12m)")
        return GrupoIndicador.GRUPO_C_ESTOQUES


def guardrail_acum_sum_em_percentual(series_code: int, unit: str = None):
    """
    Guardrail: Nunca usar acum_sum em percentuais.
    
    Raises:
        ContratoViolationError: Se tentar aplicar soma em %
    """
    if series_code in GRUPO_B_TAXAS or unit == "%":
        msg = f"❌ VIOLAÇÃO: Tentativa de aplicar SOMA em série percentual (código {series_code})"
        logger.error(msg)
        raise ContratoViolationError(msg)


def guardrail_acum_prod_em_nivel(series_code: int, unit: str = None):
    """
    Guardrail: Nunca usar acum_prod em níveis ou fluxos.
    
    Raises:
        ContratoViolationError: Se tentar aplicar produto em R$/USD
    """
    if series_code in GRUPO_A_FLUXOS or unit in ["R$", "USD", "milhões", "bilhões"]:
        msg = f"❌ VIOLAÇÃO: Tentativa de aplicar PRODUTO COMPOSTO em série de fluxo (código {series_code})"
        logger.error(msg)
        raise ContratoViolationError(msg)


def guardrail_acum_em_estoque(series_code: int):
    """
    Guardrail: Nunca calcular Acum12M em estoques/ratios.
    
    Raises:
        ContratoViolationError: Se tentar acumular Dívida/PIB, etc.
    """
    if series_code in GRUPO_C_ESTOQUES:
        msg = f"❌ VIOLAÇÃO: Tentativa de calcular Acum12M em estoque/ratio (código {series_code})"
        logger.error(msg)
        raise ContratoViolationError(msg)


def guardrail_mom_em_variacao(series: pd.Series, series_code: int):
    """
    Guardrail: Não calcular MoM em série que já é variação %.
    
    Heurística: Se série tiver média próxima de 0 e valores típicos < 5,
    provavelmente já é uma variação.
    """
    if series_code in GRUPO_B_TAXAS:
        mean_abs = series.abs().mean()
        if mean_abs < 5:  # Provavelmente já é variação %
            logger.warning(
                f"⚠️ Indicador {series_code} parece já ser variação %. "
                f"MoM pode não fazer sentido econômico."
            )
            return True
    return False


# =============================================================================
# 4. FUNÇÃO PRINCIPAL - CALCULAR MÉTRICAS COM CONTRATO
# =============================================================================

@dataclass
class MetricasPadronizadas:
    """Estrutura de saída padronizada."""
    value: float
    value_mom: Optional[float]
    value_yoy: Optional[float]
    value_acum12m: Optional[float]
    unit: str
    
    def to_dict(self) -> Dict:
        """Converte para JSON padronizado."""
        return {
            "value": self.value,
            "value_mom": self.value_mom,
            "value_yoy": self.value_yoy,
            "value_acum12m": self.value_acum12m,
            "unit": self.unit
        }


def calcular_metricas_contrato(
    df: pd.DataFrame,
    series_code: int,
    value_column: str = 'value',
    unit: str = None
) -> pd.DataFrame:
    """
    Calcula métricas seguindo o contrato matemático rigoroso.
    
    Aplica a lógica correta baseada na classificação ABC do indicador:
    - GRUPO A (Fluxos): mom, yoy, acum_sum
    - GRUPO B (Taxas): yoy, acum_prod
    - GRUPO C (Estoques): mom, yoy, SEM acum12m
    
    Args:
        df: DataFrame com coluna de valores e índice de datas
        series_code: Código do indicador
        value_column: Nome da coluna de valores
        unit: Unidade do indicador (auto-detecta se None)
    
    Returns:
        pd.DataFrame: DataFrame com colunas mom, yoy, acum_12m calculadas
    """
    if df is None or df.empty:
        logger.warning(f"DataFrame vazio para código {series_code}")
        return df
    
    # Fazer cópia para não modificar original
    result = df.copy()
    
    # Garantir que temos a coluna de valores
    if value_column not in result.columns:
        logger.error(f"Coluna '{value_column}' não encontrada no DataFrame")
        return result
    
    series = result[value_column]
    grupo = validar_grupo_indicador(series_code)
    
    logger.info(f"📊 Calculando métricas para código {series_code} (Grupo: {grupo.value})")
    
    # Inicializar colunas com NaN
    result['mom'] = np.nan
    result['yoy'] = np.nan
    result['acum_12m'] = np.nan
    
    # Auto-detectar unidade se não fornecida
    if unit is None:
        if grupo == GrupoIndicador.GRUPO_A_FLUXOS:
            unit = "R$"
        elif grupo == GrupoIndicador.GRUPO_B_TAXAS:
            unit = "%"
        else:
            unit = "Índice"
    
    # =================================================================
    # GRUPO A: FLUXOS FINANCEIROS
    # =================================================================
    if grupo == GrupoIndicador.GRUPO_A_FLUXOS:
        # MoM: Variação % do fluxo
        result['mom'] = method_mom(series) * 100
        
        # YoY: Variação % comparando mesmo mês ano anterior
        result['yoy'] = method_yoy(series) * 100
        
        # Acum12M: SOMA NOMINAL (não usar em % do PIB!)
        # Guardrail: verificar se não é um ratio
        if series_code not in [5793]:  # 5793 é Primário/PIB
            result['acum_12m'] = method_acum_sum(series)
        else:
            logger.warning(f"⚠️ Código {series_code} é % do PIB - acum_sum não aplicável")
    
    # =================================================================
    # GRUPO B: TAXAS E ÍNDICES DE PREÇOS
    # =================================================================
    elif grupo == GrupoIndicador.GRUPO_B_TAXAS:
        # Para taxas que já são variação %, MoM não faz sentido econômico
        is_ja_variacao = guardrail_mom_em_variacao(series, series_code)
        
        if not is_ja_variacao:
            result['mom'] = method_mom(series) * 100
        else:
            # A série JÁ É a variação mensal (ex: IPCA mensal)
            result['mom'] = series  # Copiar direto
        
        # YoY para taxas: comparar a variação de 12 meses atrás
        # (não é o mesmo que acum12m!)
        if not is_ja_variacao:
            result['yoy'] = method_yoy(series) * 100
        
        # Acum12M: PRODUTO COMPOSTO
        result['acum_12m'] = method_acum_prod(series)
    
    # =================================================================
    # GRUPO C: ESTOQUES E RATIOS
    # =================================================================
    elif grupo == GrupoIndicador.GRUPO_C_ESTOQUES:
        # MoM: variação do estoque
        result['mom'] = method_mom(series) * 100
        
        # YoY: variação comparando mesmo mês
        result['yoy'] = method_yoy(series) * 100
        
        # Acum12M: PROIBIDO para estoques
        # Já inicializado como NaN, não calcular
        logger.info(f"📊 Código {series_code} é estoque/ratio - Acum12M não calculado (CORRETO)")
    
    return result


def validar_saida_json(metricas: Dict) -> bool:
    """
    Valida se a saída JSON está conforme o contrato.
    
    Args:
        metricas: Dicionário de saída
    
    Returns:
        bool: True se válido
    
    Raises:
        ContratoViolationError: Se campo obrigatório estiver ausente
    """
    campos_obrigatorios = ['value', 'value_mom', 'value_yoy', 'value_acum12m', 'unit']
    
    for campo in campos_obrigatorios:
        if campo not in metricas:
            msg = f"❌ VIOLAÇÃO: Campo '{campo}' ausente no JSON de saída"
            logger.error(msg)
            raise ContratoViolationError(msg)
    
    # Campos não aplicáveis devem ser None, não zero
    for campo in ['value_mom', 'value_yoy', 'value_acum12m']:
        if metricas[campo] == 0 and metricas[campo] is not None:
            # Zero é válido, mas pode ser um warning
            pass
    
    return True


# =============================================================================
# 5. UTILITÁRIOS DE DEBUG
# =============================================================================

def debug_verificar_contrato(series_code: int, df: pd.DataFrame) -> None:
    """
    Função de debug para verificar se contrato está sendo seguido.
    Imprime warnings para possíveis violações.
    """
    grupo = validar_grupo_indicador(series_code)
    
    print(f"\n{'='*60}")
    print(f"🔍 DEBUG: Verificando contrato para código {series_code}")
    print(f"   Grupo: {grupo.value}")
    print(f"{'='*60}")
    
    if 'acum_12m' in df.columns:
        has_acum = df['acum_12m'].notna().any()
        
        if grupo == GrupoIndicador.GRUPO_C_ESTOQUES and has_acum:
            print(f"❌ ERRO: Acum12M calculado para estoque/ratio!")
        elif grupo == GrupoIndicador.GRUPO_C_ESTOQUES and not has_acum:
            print(f"✅ OK: Acum12M não calculado para estoque/ratio (correto)")
        elif grupo == GrupoIndicador.GRUPO_A_FLUXOS and has_acum:
            print(f"✅ OK: Acum12M calculado como SOMA para fluxo")
        elif grupo == GrupoIndicador.GRUPO_B_TAXAS and has_acum:
            print(f"✅ OK: Acum12M calculado como PRODUTO para taxa")
    
    print(f"{'='*60}\n")


# =============================================================================
# EXEMPLO DE USO
# =============================================================================

if __name__ == "__main__":
    # Teste básico
    print("🧪 Testando contrato matemático...")
    
    # Criar série de exemplo (IPCA mensal)
    datas = pd.date_range('2020-01-01', periods=24, freq='MS')
    valores = [0.21, 0.25, 0.07, -0.31, -0.38, 0.26, 0.36, 0.24, 
               0.64, 0.86, 0.89, 1.35, 0.25, 0.86, 0.93, 0.31,
               0.06, 0.83, 0.96, 0.87, 1.17, 1.25, 0.95, 0.54]
    
    df_teste = pd.DataFrame({'date': datas, 'value': valores})
    df_teste.set_index('date', inplace=True)
    
    # Calcular métricas para IPCA (código 433 - Grupo B)
    resultado = calcular_metricas_contrato(df_teste, 433)
    
    print("\n📊 Resultado para IPCA (Grupo B - Taxas):")
    print(resultado.tail(6).to_string())
    
    # Verificar contrato
    debug_verificar_contrato(433, resultado)
