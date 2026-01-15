"""
================================================================================
ETL_MASTER.PY - PIPELINE DE COLETA E PROCESSAMENTO DE DADOS DO BCB
================================================================================

SÍNTESE:
--------
Este arquivo é o coração do ETL (Extract, Transform, Load) do PainelMacro.
Ele coleta dados do Banco Central do Brasil (SGS) e calcula métricas derivadas
como variação mensal (MoM), acumulado 12 meses (YoY), e outras transformações.

SÉRIES COLETADAS:
-----------------
ATIVIDADE:  IBC-Br (24364), Vendas Varejo (28473), Produção Industrial (28503)
PIB:        PIB trimestral (22108-22115), Consumo, FBCF, Exportações
INFLAÇÃO:   IPCA mensal (433), IPCA Acum 12M (13522), Núcleos (11427, 16122...)
EMPREGO:    Desemprego (24369), CAGED (28763), Ocupados (24379)
FISCAL:     Dívida/PIB (13762), Resultado Primário (4144, 5793)
JUROS:      SELIC (432), Swap DI (25433), Spread (20783)
CRÉDITO:    Concessões (20631), Inadimplência (21082, 21112)
EXTERNO:    Dólar (1), Conta Corrente (22707), IDP (22872)

FUNÇÕES PRINCIPAIS:
------------------
calcular_metricas_corretas(df, code, tipo)  → Aplica fórmulas corretas por tipo
run_etl()                                   → Executa pipeline completo
refresh_analytics_scatter_annual(conn)      → Atualiza tabela de scatter plot

FÓRMULA CRÍTICA - INFLAÇÃO ACUMULADA:
------------------------------------
Para séries de inflação, o acumulado 12M usa PRODUTO COMPOSTO (não soma!):
    fator = (df['value'] / 100) + 1
    acum_12m = (fator.rolling(12).apply(np.prod) - 1) * 100

MANUTENÇÃO:
-----------
1. NOVA SÉRIE BCB: Adicionar código à lista correspondente (CODIGOS_INFLACAO, etc.)
2. NOVA MÉTRICA: Editar função calcular_metricas_corretas()
3. EXECUTAR MANUALMENTE: python etl_master.py
4. MODO SCHEDULER: python etl_master.py --schedule (roda às 3:30 AM)

AGENDAMENTO:
-----------
- ETL automático às 5:00 AM (São Paulo) via scheduler em app.py
- Pode ser executado manualmente a qualquer momento

Autor: Equipe PainelMacro
Última Atualização: 2026-01-02
================================================================================
"""

import os
import time
import warnings
import pandas as pd
import numpy as np
import psycopg2
from psycopg2.extras import execute_values
from bcb import sgs
from dotenv import load_dotenv
from datetime import datetime, timedelta

# Suprimir warnings do pandas sobre conexões DBAPI2
warnings.filterwarnings('ignore', category=UserWarning, module='pandas')

# Contrato Matemático (Classificação ABC de Indicadores)

# Contrato Matemático (Classificação ABC de Indicadores)
try:
    # Tenta import relativo/local primeiro
    try:
        from contrato_matematico import (
            GRUPO_A_FLUXOS, 
            GRUPO_B_TAXAS, 
            GRUPO_C_ESTOQUES,
            method_acum_prod,
            method_acum_sum,
            validar_grupo_indicador,
            GrupoIndicador
        )
    except ImportError:
        # Fallback para import absoluto (se rodar de fora)
        from domains.economy.brazil.contrato_matematico import (
            GRUPO_A_FLUXOS, 
            GRUPO_B_TAXAS, 
            GRUPO_C_ESTOQUES,
            method_acum_prod,
            method_acum_sum,
            validar_grupo_indicador,
            GrupoIndicador
        )
    CONTRATO_DISPONIVEL = True
except ImportError:
    CONTRATO_DISPONIVEL = False
    print("⚠️ contrato_matematico.py não encontrado - usando lógica legada")
    # Define vars dummy para não quebrar o código lá embaixo
    GRUPO_A_FLUXOS = []
    GRUPO_B_TAXAS = []
    GRUPO_C_ESTOQUES = []

# Carrega variáveis de ambiente
load_dotenv()

# =============================================================================
# 1. CONSTANTES E CÓDIGOS
# =============================================================================

# --- ATIVIDADE ECONÔMICA (MENSAL) ---
CODIGOS_ATIVIDADE = [
    23982, # Volume de Serviços
    21637, # Volume de Serviços Nominal
    28503, # Produção Industrial
    28473, # Vendas no Varejo
    28485, # Comércio Ampliado
    24364, # IBC-Br com Ajuste
    24363, # IBC-Br sem Ajuste
    4393,  # Confiança Consumidor
    4394,  # Condições Atuais
    4395   # Expectativas Futuras
]

# --- PIB (TRIMESTRAL) ---
CODIGOS_PIB = [
    22099, # PIB Trimestral (Principal) - YoY compara trimestre atual vs mesmo trimestre ano anterior
    22108, # PIB Valor Adicionado
    22109, # PIB Preços Mercado
    22110, # Consumo Famílias
    22111, # Gastos Governo
    22113, # FBCF
    22114, # Exportações
    22115, # Importações
    22105, # Agro
    22106, # Indústria
    22107, # Serviços
]

# --- INFLAÇÃO ---
CODIGOS_INFLACAO_COMPLETA = [433, 7478, 10843, 10844, 189, 4467, 43399]
CODIGOS_NUCLEOS_BRUTOS = [4466, 11427, 16122, 27839, 28750]
CODIGOS_GRUPOS_IPCA = [1635, 1636, 1637, 1638, 1639, 1640, 1641, 1642, 1643]
CODIGO_DIFUSAO = 21379
CODIGO_META = 13521
CODIGO_ICBR = 27574

# --- MERCADO DE TRABALHO ---
CODIGO_DESEMPREGO = 24369
CODIGO_OCUPADOS = 24379
CODIGO_CAGED = 28763
CODIGOS_RENDA = [24382, 24385]

# --- POLÍTICA FISCAL ---
CODIGO_DIVIDA_BRUTA_BRL = 13761
CODIGOS_DIVIDA_PIB = [13762, 4513]
CODIGO_RES_PRIMARIO_BRL = 4144
CODIGO_RES_PRIMARIO_PIB = 5793

# --- AGREGADOS MONETÁRIOS ---
CODIGOS_AGREGADOS = [1788, 27791, 27810] # Base, M1, M2
CODIGO_SELIC_ANUALIZADA = 4189

# --- CRÉDITO ---
# Grupo 1: Taxas de Juros (já em % a.a.) - MoM e YoY calculados como diferença em p.p.
CODIGOS_TAXAS_JUROS_PP = [25351, 432]  # ICC, Meta Selic

# Grupo 2: Indicadores de Crédito em % - MoM e YoY calculados com juros compostos (igual inflação)
CODIGOS_CREDITO_PERCENTUAL = [29035, 29034, 29038, 29037, 21084, 21083, 21082]

# Legado (mantido para compatibilidade)
CODIGOS_CREDITO_JUROS = [1178]  # Selic Real

# --- SETOR EXTERNO ---
# GRUPO A - FLUXOS FINANCEIROS (MoM + YoY + Acum12M = SOMA NOMINAL)
# Esses indicadores devem ter: MoM, YoY, e Acum12M calculado como SOMA dos últimos 12 meses
CODIGOS_FLUXOS_FINANCEIROS = [
    # Transações Correntes e Subcomponentes
    22707,  # Transações Correntes (USD milhões) - mensal
    22708,  # Balança de Bens - Saldo (USD milhões)
    22709,  # Balança de Serviços - Saldo (USD milhões)
    22710,  # Renda Primária (USD milhões)
    22711,  # Renda Secundária (USD milhões)
    
    # Conta Financeira
    22856,  # Conta Financeira (USD milhões)
    
    # IDP - Investimento Direto no País
    22872,  # IDP Líquido (USD milhões)
    22873,  # IDP Ingressos (USD milhões)
    22874,  # IDP Saídas (USD milhões)
    
    # Investimento Direto no Exterior
    22885,  # Investimento Direto no Exterior (USD milhões)
    
    # Exportações e Importações (Serviços e Bens)
    22720,  # Exportações de Serviços (USD)
    22721,  # Importações de Serviços (USD)
    
    # Fluxos com SOMA 12M
    22701,  # Transações Correntes (Saldo)
    22719,  # Balança de Serviços (Saldo)
    22851,  # Conta Capital
    22863,  # Conta Financeira
    22800,  # Renda Primária - MOVIDO: era JA_ACUMULADO, agora SOMA
    22838,  # Renda Secundária - MOVIDO: era JA_ACUMULADO, agora SOMA
    22865,  # Inv. Direto no Exterior - MOVIDO: era JA_ACUMULADO, agora SOMA
    
    # Resultado Primário (R$ milhões) - já tratado separadamente como CODIGO_RES_PRIMARIO_BRL
]

# Códigos que já vem como Acum12M do BCB (não precisam calcular soma)
# O valor já é o acumulado 12M - apenas calcular YoY sobre ele
CODIGOS_EXTERNO_JA_ACUMULADOS = [
    # 22800, 22838, 22865 REMOVIDOS - agora são fluxos com SOMA
    22886,  # IDP Ingressos (já Acum12M)
    22887,  # IDP Saídas (já Acum12M)
]

# GRUPO C - ESTOQUES/RATIOS (MoM + YoY, SEM Acum12M)
CODIGOS_ESTOQUES_EXTERNO = [
    # 22720 e 22721 movidos para Fluxos Financeiros (12m Accum)
    23079,  # Transações Correntes / PIB (%)
    23080,  # Resultado Primário / PIB (%)
]

CODIGO_RESERVAS = 3546  # Reservas Internacionais (apenas YoY)
CODIGO_TC_IDP_SINTETICO = 99003
CODIGO_DIFERENCIAL_FGV = 43999  # Novo Código Sintético

# --- CÂMBIO (DÓLAR) ---
CODIGO_USD_MEDIA = 3698      # Dólar Comercial - Média Mensal
CODIGO_USD_FECHAMENTO = 3696  # Dólar Comercial - Fim de Período
CODIGO_USD_24M_FORWARD = 99024  # USDBRL 24M Forward (Sintético) - Look-ahead 24 meses


# =============================================================================
# 2. CALCULADORA UNIVERSAL
# =============================================================================

def calcular_metricas_corretas(df_input, series_code, tipo_dado):
    """
    AUDITORIA MATEMÁTICA: Aplica a fórmula exata dependendo do tópico.
    """
    df = df_input.copy().sort_values('date')
    df['value'] = pd.to_numeric(df['value'], errors='coerce')
    
    if len(df) < 4: return df

    # -------------------------------------------------------------------------
    # A0. IBC-Br BRUTO (24363) - TRATAMENTO ESPECIAL
    # Série Bruta (Sem Ajuste Sazonal): Apenas YoY e Acum12M (Soma contra Soma)
    # NÃO calcular MoM nem 3M/6M nesta série para evitar ruído sazonal
    # -------------------------------------------------------------------------
    CODIGO_IBC_BR_BRUTO = 24363
    if series_code == CODIGO_IBC_BR_BRUTO:
        # YoY: Comparação do mês atual com o mesmo mês do ano anterior
        df['yoy'] = df['value'].pct_change(periods=12) * 100
        
        # Acum 12M: Soma móvel 12 meses vs soma dos 12 meses anteriores (Soma contra Soma)
        # Atenção: Não soma porcentagens. Soma os índices brutos.
        rolling_sum = df['value'].rolling(window=12).sum()
        df['acum_12m'] = ((rolling_sum / rolling_sum.shift(12)) - 1) * 100
        
        # MoM: Variação mês contra mês anterior
        df['mom'] = df['value'].pct_change(1) * 100
        
        # SEM 3M/6M anualizados para esta série
        df['three_month_annualized'] = None
        df['six_month_annualized'] = None
    
    # -------------------------------------------------------------------------
    # A. PIB E ATIVIDADE (Números Índice / Series Reais)
    # -------------------------------------------------------------------------
    elif (series_code in CODIGOS_PIB) or (series_code in CODIGOS_ATIVIDADE) or (series_code == CODIGO_DIFERENCIAL_FGV):
        media_dias = df['date'].diff().dt.days.mean()
        janela_yoy = 12 
        if media_dias > 80: 
            janela_yoy = 4

        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(janela_yoy) * 100
        
        # ÍNDICES NÃO TÊM ACUM12M - não faz sentido acumular um nível/estoque
        df['acum_12m'] = None
        
        # IBC-Br (24364): Cálculo de 3M e 6M Anualizados com Média Móvel Suavizada
        # Metodologia: Comparação de médias móveis para suavizar volatilidade mensal
        CODIGO_IBC_BR = 24364
        if series_code == CODIGO_IBC_BR:
            # 3M Anualizado: Trimestre móvel vs trimestre anterior (anualized ^4)
            rolling_3m = df['value'].rolling(window=3).mean()
            df['three_month_annualized'] = ((rolling_3m / rolling_3m.shift(3)) ** 4 - 1) * 100
            
            # 6M Anualizado: Semestre vs semestre anterior (anualized ^2)
            rolling_6m = df['value'].rolling(window=6).mean()
            df['six_month_annualized'] = ((rolling_6m / rolling_6m.shift(6)) ** 2 - 1) * 100

    # -------------------------------------------------------------------------
    # B. INFLAÇÃO
    # -------------------------------------------------------------------------
    elif (series_code in CODIGOS_INFLACAO_COMPLETA) or (series_code in CODIGOS_NUCLEOS_BRUTOS):
        df['mom'] = df['value']
        df['fator'] = (df['value'] / 100) + 1
        
        df['acum_12m'] = (df['fator'].rolling(12).apply(np.prod, raw=True) - 1) * 100
        df['yoy'] = df['acum_12m']
        
        df['acum_3m'] = (df['fator'].rolling(3).apply(np.prod, raw=True) - 1) * 100
        df['saar_3m'] = (np.power(1 + (df['acum_3m']/100), 4) - 1) * 100
        
        df['acum_6m'] = (df['fator'].rolling(6).apply(np.prod, raw=True) - 1) * 100
        
        # Mapeamento para nomes esperados no banco
        df['three_month_annualized'] = df['saar_3m']
        df['six_month_annualized'] = (np.power(1 + (df['acum_6m']/100), 2) - 1) * 100
        df.drop(columns=['fator'], inplace=True)

    elif series_code == CODIGO_DIFUSAO:
        # Difusão: apenas MoM e YoY (sem Acumulado 12M)
        df['mom'] = df['value']
        df['acum_12m'] = None  # Removido conforme solicitação
        df['gap_hist'] = df['value'].expanding().mean()
        df['yoy'] = df['value'].pct_change(12) * 100  # YoY: comparação mesmo mês ano anterior

    elif series_code == CODIGO_ICBR:
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None

    elif series_code == CODIGO_META:
        df['mom'] = df['value']; df['yoy'] = None

    elif series_code in CODIGOS_GRUPOS_IPCA:
        # GRUPOS IPCA: variação mensal % → acum12m usa PRODUTO COMPOSTO
        df['mom'] = df['value']
        df['fator'] = (df['value'] / 100) + 1
        df['acum_12m'] = (df['fator'].rolling(12, min_periods=12).apply(np.prod, raw=True) - 1) * 100
        df['yoy'] = df['acum_12m']  # Para taxas, YoY = Acum12M
        df.drop(columns=['fator'], inplace=True)

    # -------------------------------------------------------------------------
    # C. MERCADO DE TRABALHO
    # -------------------------------------------------------------------------
    elif series_code == CODIGO_DESEMPREGO:
        # DESEMPREGO: Estoque/Ratio → SEM acum12m (GRUPO C)
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None  # PROIBIDO para estoques/ratios!

    elif series_code == CODIGO_OCUPADOS:
        # PESSOAS OCUPADAS: Estoque/Nível → MoM + YoY (SEM Acum12M)
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None  # PROIBIDO para estoques!

    elif series_code == CODIGO_CAGED:
        # CAGED (28763) = ESTOQUE TOTAL DE EMPREGOS (NÍVEL, ~49 milhões)
        # Série é o nível/estoque, não o fluxo mensal!
        
        # MoM: Variação percentual mensal do estoque
        # Ex: ((49.1M / 49.0M) - 1) * 100 = +0.20%
        df['mom'] = df['value'].pct_change(1) * 100
        
        # YoY: Crescimento percentual do estoque vs mesmo mês ano anterior
        # Ex: ((49.5M / 48M) - 1) * 100 = +3.12%
        df['yoy'] = df['value'].pct_change(12) * 100
        
        # Acum12M: DESATIVADO - não faz sentido somar estoque
        df['acum_12m'] = None
        
        # 3M Annualized: Taxa de crescimento anualizada (compound growth rate)
        # Fórmula: ((Estoque_Atual / Estoque_T-3)^4 - 1) * 100
        df['three_month_annualized'] = ((df['value'] / df['value'].shift(3)) ** 4 - 1) * 100
        
        # 6M Annualized: Taxa de crescimento anualizada semestral
        # Fórmula: ((Estoque_Atual / Estoque_T-6)^2 - 1) * 100
        df['six_month_annualized'] = ((df['value'] / df['value'].shift(6)) ** 2 - 1) * 100

    elif series_code in CODIGOS_RENDA:
        # RENDA: MoM e YoY em percentual
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None

    # -------------------------------------------------------------------------
    # D. POLÍTICA FISCAL
    # -------------------------------------------------------------------------
    elif series_code == CODIGO_DIVIDA_BRUTA_BRL:
        df['mom'] = df['value'].pct_change(1) * 100  # Corrigido: multiplicar por 100
        df['yoy'] = df['value'].pct_change(12) * 100  # Corrigido: multiplicar por 100
        df['acum_12m'] = None

    elif series_code in CODIGOS_DIVIDA_PIB:
        # DÍVIDA/PIB: Ratio → MoM + YoY + 3M/6M Ann. (SEM Acum12M)
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None  # PROIBIDO para ratios!
        
        # 3M Anualizado: ((Valor_Atual / Valor_3m_atrás)^4 - 1) * 100
        df['three_month_annualized'] = ((df['value'] / df['value'].shift(3)) ** 4 - 1) * 100
        
        # 6M Anualizado: ((Valor_Atual / Valor_6m_atrás)^2 - 1) * 100
        df['six_month_annualized'] = ((df['value'] / df['value'].shift(6)) ** 2 - 1) * 100

    elif series_code == CODIGO_RES_PRIMARIO_BRL:
        # RESULTADO PRIMÁRIO (R$): Fluxo Financeiro → MoM + YoY + Acum12M (SOMA)
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = df['value'].rolling(window=12, min_periods=12).sum()

    elif series_code == CODIGO_RES_PRIMARIO_PIB:
        # Resultado Primário/PIB: MoM + YoY + 3M/6M Ann.
        df['value'] = df['value'] * -1  # Inversão existente
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None
        
        # 3M Anualizado: ((Valor_Atual / Valor_3m_atrás)^4 - 1) * 100
        df['three_month_annualized'] = ((df['value'] / df['value'].shift(3)) ** 4 - 1) * 100
        
        # 6M Anualizado: ((Valor_Atual / Valor_6m_atrás)^2 - 1) * 100
        df['six_month_annualized'] = ((df['value'] / df['value'].shift(6)) ** 2 - 1) * 100

    # -------------------------------------------------------------------------
    # E. AGREGADOS MONETÁRIOS
    # -------------------------------------------------------------------------
    elif series_code in CODIGOS_AGREGADOS:
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None

    elif series_code == CODIGO_SELIC_ANUALIZADA:
        df['mom'] = None; df['yoy'] = None; df['acum_12m'] = None

    # Grupo 1: Taxas de Juros (já em % a.a.) - MoM e YoY como diferença em p.p.
    elif series_code in CODIGOS_TAXAS_JUROS_PP:
        # MoM: Valor_Atual - Valor_Mês_Anterior (em p.p.)
        df['mom'] = df['value'].diff(1)
        # YoY: Valor_Atual - Valor_Ano_Anterior (em p.p.)
        df['yoy'] = df['value'].diff(12)
        df['acum_12m'] = None
    
    # Grupo 2: Indicadores de Crédito em % - Variação percentual simples
    elif series_code in CODIGOS_CREDITO_PERCENTUAL:
        # MoM: ((Valor Atual / Valor Anterior) - 1) * 100
        df['mom'] = df['value'].pct_change(1) * 100
        # YoY: ((Valor Atual / Valor 12 meses atrás) - 1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None

    elif series_code in CODIGOS_CREDITO_JUROS:
        df['mom'] = None; df['yoy'] = None; df['acum_12m'] = None

    # -------------------------------------------------------------------------
    # F. SETOR EXTERNO
    # -------------------------------------------------------------------------
    
    # GRUPO A: FLUXOS FINANCEIROS - MoM + YoY + Acum12M (SOMA NOMINAL)
    elif series_code in CODIGOS_FLUXOS_FINANCEIROS:
        # MoM: variação % do fluxo mensal
        df['mom'] = df['value'].pct_change(1) * 100
        # YoY: variação % comparando mesmo mês ano anterior
        df['yoy'] = df['value'].pct_change(12) * 100
        # Acum12M: SOMA NOMINAL dos últimos 12 meses (em R$ ou USD)
        df['acum_12m'] = df['value'].rolling(window=12, min_periods=12).sum()
    
    # Séries que já vem acumuladas do BCB - MoM + YoY sobre o acumulado
    elif series_code in CODIGOS_EXTERNO_JA_ACUMULADOS:
        # MoM: variação % do acumulado mês a mês
        df['mom'] = df['value'].pct_change(1) * 100
        # YoY: variação % comparando mesmo mês ano anterior
        df['yoy'] = df['value'].pct_change(12) * 100
        # Acum12M: já é o valor (série já vem acumulada)
        df['acum_12m'] = df['value']
    
    # GRUPO C: ESTOQUES/RATIOS - MoM + YoY (SEM Acum12M)
    elif series_code in CODIGOS_ESTOQUES_EXTERNO:
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None  # PROIBIDO para estoques!
    
    # RESERVAS INTERNACIONAIS - Agora com MoM e YoY
    elif series_code == CODIGO_RESERVAS:
        df['mom'] = df['value'].pct_change(1) * 100  # MoM ativado
        df['yoy'] = df['value'].pct_change(12) * 100
        df['gap_hist'] = df['value'].diff(1)
        df['acum_12m'] = None  # Não acumular estoque

    # -------------------------------------------------------------------------
    # G. CÂMBIO (DÓLAR)
    # -------------------------------------------------------------------------
    elif series_code in [CODIGO_USD_MEDIA, CODIGO_USD_FECHAMENTO]:
        # Variação mensal e 12 meses
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None

    else:
        df['mom'] = df['value'].pct_change(1) * 100
        df['yoy'] = df['value'].pct_change(12) * 100
        df['acum_12m'] = None
            
    # --- CÁLCULO DE RITMO ANUALIZADO (3M / 6M) ---
    # Inicializa colunas se não existirem
    if 'three_month_annualized' not in df.columns: df['three_month_annualized'] = None
    if 'six_month_annualized' not in df.columns: df['six_month_annualized'] = None

    # GRUPO A: INFLAÇÃO e JUROS (Produtório Geométrico)
    # IDs: IPCA e seus grupos (13522, 1084xxx), IBC-Br (24363), etc.
    # EXCLUIR 13522 (IPCA 12m) pois já é anualizado/acumulado e não taxa mensal
    if ((series_code in CODIGOS_INFLACAO_COMPLETA and series_code != 13522) or \
       (series_code in CODIGOS_NUCLEOS_BRUTOS) or \
       (series_code in CODIGOS_GRUPOS_IPCA) or \
       (series_code == 24363)): # IBC-Br Sem Ajuste (exemplo)
       
        # Transforma taxa percent para fator (ex: 0.5% -> 1.005)
        # Assumindo que 'value' é taxa mensal em %. Se já foi convertido, ajuste.
        # Nos blocos acima, 'value' geralmente é mantido em % ou já tratado.
        # Para segurança, recalculamos o fator base:
        
        # IBC-Br (24363) e outros podem ser índices. Se for índice, calculamos a variação mensal primeiro.
        
        # Caso 1: Se series_code for Índice (IBC-Br, etc), precisamos da variação mensal (mom)
        series_tipo_indice = (series_code == 24363)
        
        col_para_calculo = 'value'
        if series_tipo_indice:
             # Garante que temos MoM
             if 'mom' not in df.columns or df['mom'].isnull().all():
                 df['mom'] = df['value'].pct_change(1) * 100
             col_para_calculo = 'mom'

        # Cria série de fatores (1 + taxa/100)
        fator = (df[col_para_calculo] / 100) + 1
        
        # 3M Anualizado: ((Prod_3m)^4 - 1) * 100
        prod_3m = fator.rolling(3).apply(np.prod, raw=True)
        df['three_month_annualized'] = (np.power(prod_3m, 4) - 1) * 100

        # 6M Anualizado: ((Prod_6m)^2 - 1) * 100
        prod_6m = fator.rolling(6).apply(np.prod, raw=True)
        df['six_month_annualized'] = (np.power(prod_6m, 2) - 1) * 100

    # GRUPO B: VOLUME / FLUXO (Média Aritmética)
    # IDs: CAGED (28763)
    return df


# =============================================================================
# 3. FUNÇÕES AUXILIARES (PÓS-PROCESSAMENTO)
# =============================================================================

def calcular_limites_meta(df_meta_centro):
    """
    RECEBE A META (13521) E GERA TETO E PISO HISTÓRICOS.
    Usa códigos virtuais 93xxx para não conflitar com o IPCA 12m.
    """
    df = df_meta_centro.copy()
    
    # Garante que é data
    if not pd.api.types.is_datetime64_any_dtype(df['date']):
        df['date'] = pd.to_datetime(df['date'])

    # Cria coluna de tolerância padrão (1.5% para >= 2017 e outros casos não cobertos)
    df['tolerancia'] = 1.5 
    
    # Regras Históricas Precisas
    # Se 2006 <= ano <= 2016: tolerancia = 2.0
    mask_2006_2016 = (df['date'].dt.year >= 2006) & (df['date'].dt.year <= 2016)
    df.loc[mask_2006_2016, 'tolerancia'] = 2.0
    
    # Se 2003 <= ano <= 2005: tolerancia = 2.5
    mask_2003_2005 = (df['date'].dt.year >= 2003) & (df['date'].dt.year <= 2005)
    df.loc[mask_2003_2005, 'tolerancia'] = 2.5

    # Se ano <= 2002: tolerancia = 2.0
    mask_lte_2002 = (df['date'].dt.year <= 2002)
    df.loc[mask_lte_2002, 'tolerancia'] = 2.0

    # Gera os DataFrames de Teto e Piso
    df_teto = df.copy()
    df_teto['value'] = df['value'] + df['tolerancia']
    df_teto['series_code'] = 93522 # <--- CÓDIGO NOVO (TETO)

    df_piso = df.copy()
    df_piso['value'] = df['value'] - df['tolerancia']
    df_piso['series_code'] = 93523 # <--- CÓDIGO NOVO (PISO)

    return df_teto[['date', 'value', 'series_code']], df_piso[['date', 'value', 'series_code']]


def processar_nucleo_composto(conn):
    print("[INFO] Calculando Media dos Nucleos (43399)...")
    try:
        codigos_str = ','.join(map(str, CODIGOS_NUCLEOS_BRUTOS))
        query = f"SELECT date, value FROM economic_data WHERE series_code IN ({codigos_str})"
        df = pd.read_sql(query, conn)
        if df.empty: return

        df_media = df.groupby('date')['value'].mean().reset_index()
        df_calc = calcular_metricas_corretas(df_media, 43399, 'percent')
        
        df_calc = df_calc.replace({np.nan: None}).where(pd.notnull(df_calc), None)
        cur = conn.cursor()
        
        for _, row in df_calc.iterrows():
            q = """
                INSERT INTO economic_data 
                (date, series_code, value, mom, yoy, acum_12m, three_month_annualized, six_month_annualized)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (series_code, date) DO UPDATE SET
                value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy,
                acum_12m=EXCLUDED.acum_12m, 
                three_month_annualized=EXCLUDED.three_month_annualized,
                six_month_annualized=EXCLUDED.six_month_annualized;
            """
            cur.execute(q, (
                row['date'], 43399, row['value'], row['mom'], row['yoy'], 
                row['acum_12m'], row.get('three_month_annualized'), row.get('six_month_annualized')
            ))
        conn.commit()
        print("   [OK] Media dos Nucleos salva.")
    except Exception as e:
        print(f"   [ERROR] Erro Nucleos: {e}")

def processar_externo_composto(conn):
    print("[INFO] Calculando TC + IDP (99003)...")
    try:
        query = """
            SELECT date, series_code, acum_12m FROM economic_data 
            WHERE series_code IN (22701, 22885) AND acum_12m IS NOT NULL
        """
        df = pd.read_sql(query, conn)
        if df.empty: return

        df_pivot = df.pivot(index='date', columns='series_code', values='acum_12m')
        if 22701 in df_pivot.columns and 22885 in df_pivot.columns:
            df_pivot['value'] = df_pivot[22701] + df_pivot[22885]
            df_final = df_pivot[['value']].reset_index()
            
            # FILTRAR VALORES NaT (Not a Time) - corrige erro PostgreSQL
            df_final = df_final.dropna(subset=['date', 'value'])
            df_final['date'] = pd.to_datetime(df_final['date'])
            
            if df_final.empty:
                print("   [WARN] Sem dados válidos após filtrar NaT.")
                return
            
            cur = conn.cursor()
            for _, row in df_final.iterrows():
                q = """
                    INSERT INTO economic_data (date, series_code, value, acum_12m)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (series_code, date) DO UPDATE SET
                    value = EXCLUDED.value, acum_12m = EXCLUDED.value;
                """
                cur.execute(q, (row['date'], CODIGO_TC_IDP_SINTETICO, row['value'], row['value']))
            conn.commit()
            print("   [OK] TC + IDP salvo.")
    except Exception as e:
        print(f"   [ERROR] Erro TC+IDP: {e}")
        conn.rollback()  # Rollback para evitar transação abortada

def processar_diferencial_fgv(conn):
    print("[INFO] Calculando Diferencial de Expectativas (43999)...")
    try:
        query = """
            SELECT date, series_code, value 
            FROM economic_data 
            WHERE series_code IN (4394, 4395)
        """
        df = pd.read_sql(query, conn)
        
        if df.empty: return

        df_pivot = df.pivot(index='date', columns='series_code', values='value')
        
        if 4394 in df_pivot.columns and 4395 in df_pivot.columns:
            df_pivot['value'] = df_pivot[4395] - df_pivot[4394]
            
            df_final = df_pivot[['value']].reset_index()
            
            df_calc = calcular_metricas_corretas(df_final, CODIGO_DIFERENCIAL_FGV, 'number')
            df_calc = df_calc.replace({np.nan: None}).where(pd.notnull(df_calc), None)

            cur = conn.cursor()
            for _, row in df_calc.iterrows():
                q = """
                    INSERT INTO economic_data 
                    (date, series_code, value, mom, yoy, acum_12m, three_month_annualized, six_month_annualized)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (series_code, date) DO UPDATE SET
                    value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, acum_12m=EXCLUDED.acum_12m,
                    three_month_annualized=EXCLUDED.three_month_annualized,
                    six_month_annualized=EXCLUDED.six_month_annualized;
                """
                cur.execute(q, (
                    row['date'], CODIGO_DIFERENCIAL_FGV, row['value'], 
                    row['mom'], row['yoy'], row['acum_12m'],
                    row.get('three_month_annualized'), row.get('six_month_annualized')
                ))
            
            conn.commit()
            print("   [OK] Diferencial FGV calculado.")
        else:
            print("   [WARN] Faltam dados da FGV (4394 ou 4395).")

    except Exception as e:
        print(f"   [ERROR] Erro Diferencial FGV: {e}")
        conn.rollback()  # Rollback para evitar transação abortada


def processar_usdbrl_24m_forward(conn):
    """
    Calcula USDBRL 24M Forward: Variação % entre cotação atual e 24 meses à frente.
    
    Fórmula: ((Preço_Futuro / Preço_Atual) - 1) * 100
    
    Usa shift(-24) para trazer o valor do futuro para a linha atual.
    As últimas 24 linhas resultarão em NaN (esperado).
    """
    print("[INFO] Calculando USDBRL 24M Forward (99024)...")
    try:
        # Busca dados do USD (usando fechamento - 3696)
        query = """
            SELECT date, value FROM economic_data 
            WHERE series_code = 3696
            ORDER BY date
        """
        df = pd.read_sql(query, conn)
        
        if df.empty:
            print("   [WARN] Sem dados de USD (3698).")
            return
        
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values('date')
        
        # Calcular o valor 24 meses à frente (shift negativo = look-ahead)
        future_price = df['value'].shift(-24)
        
        # Calcular variação % ((Futuro / Atual) - 1) * 100
        df['usdbrl_24m_fwd'] = ((future_price / df['value']) - 1) * 100
        
        # Preparar para inserção - APENAS registros válidos (não NaN)
        df_final = df[['date', 'usdbrl_24m_fwd']].copy()
        df_final = df_final.rename(columns={'usdbrl_24m_fwd': 'value'})
        # Filtra apenas onde temos cálculo válido
        df_final = df_final.dropna(subset=['value'])
        df_final = df_final.replace({np.inf: None, -np.inf: None})
        
        cur = conn.cursor()
        
        # Limpa dados antigos primeiro
        cur.execute("DELETE FROM economic_data WHERE series_code = %s", (CODIGO_USD_24M_FORWARD,))
        
        count = 0
        for _, row in df_final.iterrows():
            if row['value'] is not None:
                q = """
                    INSERT INTO economic_data (date, series_code, value)
                    VALUES (%s, %s, %s);
                """
                cur.execute(q, (row['date'], CODIGO_USD_24M_FORWARD, row['value']))
                count += 1
        
        conn.commit()
        print(f"   [OK] USDBRL 24M Forward calculado ({count} registros válidos).")
        
    except Exception as e:
        print(f"   [ERROR] Erro USDBRL 24M Forward: {e}")
        conn.rollback()  # Rollback para evitar transação abortada


# =============================================================================
# 4. EXECUÇÃO PRINCIPAL
# =============================================================================

def refresh_analytics_scatter_annual(conn):
    """
    Atualiza a tabela analytics_scatter_annual com dados mais recentes.
    Inclui dados YTD do ano corrente.
    """
    print("[INFO] Atualizando analytics_scatter_annual...")
    try:
        cur = conn.cursor()
        
        # Delete dados existentes para recalcular
        cur.execute("DELETE FROM analytics_scatter_annual WHERE ano IS NOT NULL")
        
        # Reinsere todos os dados calculados
        sql = """
        INSERT INTO analytics_scatter_annual (
            ano, ibcbr_crescimento, ipca_anual, igpm_anual, 
            desemprego_media, desemprego_variacao, caged_acumulado, fiscal_pib,
            selic_media, commodities_var, inadimplencia_pf, varejo_crescimento, usd_variacao
        )
        WITH crescimento AS (
            SELECT 
                EXTRACT(YEAR FROM date)::INTEGER AS ano,
                series_code,
                AVG(value) AS media_anual
            FROM economic_data
            WHERE series_code IN (24364, 27574, 28485)
            GROUP BY EXTRACT(YEAR FROM date), series_code
        ),
        crescimento_yoy AS (
            SELECT 
                c1.ano,
                c1.series_code,
                CASE 
                    WHEN c2.media_anual IS NOT NULL AND c2.media_anual != 0 
                    THEN ((c1.media_anual / c2.media_anual) - 1) * 100
                    ELSE NULL
                END AS valor_anual
            FROM crescimento c1
            LEFT JOIN crescimento c2 ON c1.series_code = c2.series_code AND c1.ano = c2.ano + 1
        ),
        inflacao AS (
            SELECT 
                EXTRACT(YEAR FROM date)::INTEGER AS ano,
                series_code,
                (EXP(SUM(LN(1 + GREATEST(value, -99)/100))) - 1) * 100 AS valor_anual
            FROM economic_data
            WHERE series_code IN (433, 189)
              AND value IS NOT NULL
            GROUP BY EXTRACT(YEAR FROM date), series_code
        ),
        nivel_medio AS (
            SELECT 
                EXTRACT(YEAR FROM date)::INTEGER AS ano,
                series_code,
                AVG(value) AS valor_anual
            FROM economic_data
            WHERE series_code IN (24369, 4189, 21084)
            GROUP BY EXTRACT(YEAR FROM date), series_code
        ),
        -- Variação do Desemprego (Okun's Law) - p.p. ano a ano
        desemprego_var AS (
            SELECT 
                n1.ano,
                99369 AS series_code,  -- Código virtual para variação
                n1.valor_anual - COALESCE(n2.valor_anual, n1.valor_anual) AS valor_anual
            FROM nivel_medio n1
            LEFT JOIN nivel_medio n2 ON n1.series_code = n2.series_code AND n1.ano = n2.ano + 1
            WHERE n1.series_code = 24369
        ),
        fluxo AS (
            SELECT 
                EXTRACT(YEAR FROM date)::INTEGER AS ano,
                series_code,
                SUM(value) AS valor_anual
            FROM economic_data
            WHERE series_code = 28763
            GROUP BY EXTRACT(YEAR FROM date), series_code
        ),
        fiscal AS (
            -- Dezembro para anos completos, último mês disponível para ano corrente (YTD)
            SELECT DISTINCT ON (EXTRACT(YEAR FROM date))
                EXTRACT(YEAR FROM date)::INTEGER AS ano,
                series_code,
                value AS valor_anual
            FROM economic_data
            WHERE series_code = 5793
            ORDER BY EXTRACT(YEAR FROM date), date DESC
        ),
        -- USD Variação Anual (Média anual YoY)
        usd_media AS (
            SELECT 
                EXTRACT(YEAR FROM date)::INTEGER AS ano,
                AVG(value) AS media_anual
            FROM economic_data
            WHERE series_code = 3698
            GROUP BY EXTRACT(YEAR FROM date)
        ),
        usd_var AS (
            SELECT 
                u1.ano,
                99698 AS series_code,  -- Código virtual USD variação
                CASE 
                    WHEN u2.media_anual IS NOT NULL AND u2.media_anual != 0 
                    THEN ((u1.media_anual / u2.media_anual) - 1) * 100
                    ELSE NULL
                END AS valor_anual
            FROM usd_media u1
            LEFT JOIN usd_media u2 ON u1.ano = u2.ano + 1
        ),
        uniao AS (
            SELECT ano, series_code, valor_anual FROM crescimento_yoy WHERE valor_anual IS NOT NULL
            UNION ALL
            SELECT ano, series_code, valor_anual FROM inflacao
            UNION ALL
            SELECT ano, series_code, valor_anual FROM nivel_medio
            UNION ALL
            SELECT ano, series_code, valor_anual FROM desemprego_var
            UNION ALL
            SELECT ano, series_code, valor_anual FROM fluxo
            UNION ALL
            SELECT ano, series_code, valor_anual FROM fiscal
            UNION ALL
            SELECT ano, series_code, valor_anual FROM usd_var
        )
        SELECT 
            ano,
            MAX(CASE WHEN series_code = 24364 THEN valor_anual END),
            MAX(CASE WHEN series_code = 433 THEN valor_anual END),
            MAX(CASE WHEN series_code = 189 THEN valor_anual END),
            MAX(CASE WHEN series_code = 24369 THEN valor_anual END),
            MAX(CASE WHEN series_code = 99369 THEN valor_anual END),
            MAX(CASE WHEN series_code = 28763 THEN valor_anual END),
            MAX(CASE WHEN series_code = 5793 THEN valor_anual END),
            MAX(CASE WHEN series_code = 4189 THEN valor_anual END),
            MAX(CASE WHEN series_code = 27574 THEN valor_anual END),
            MAX(CASE WHEN series_code = 21084 THEN valor_anual END),
            MAX(CASE WHEN series_code = 28485 THEN valor_anual END),
            MAX(CASE WHEN series_code = 99698 THEN valor_anual END)
        FROM uniao
        GROUP BY ano
        ORDER BY ano
        ON CONFLICT (ano) DO UPDATE SET
            ibcbr_crescimento = EXCLUDED.ibcbr_crescimento,
            ipca_anual = EXCLUDED.ipca_anual,
            igpm_anual = EXCLUDED.igpm_anual,
            desemprego_media = EXCLUDED.desemprego_media,
            desemprego_variacao = EXCLUDED.desemprego_variacao,
            caged_acumulado = EXCLUDED.caged_acumulado,
            fiscal_pib = EXCLUDED.fiscal_pib,
            selic_media = EXCLUDED.selic_media,
            commodities_var = EXCLUDED.commodities_var,
            inadimplencia_pf = EXCLUDED.inadimplencia_pf,
            varejo_crescimento = EXCLUDED.varejo_crescimento,
            usd_variacao = EXCLUDED.usd_variacao;
        """
        cur.execute(sql)
        conn.commit()
        
        # Conta registros inseridos
        cur.execute("SELECT COUNT(*) FROM analytics_scatter_annual")
        count = cur.fetchone()[0]
        print(f"   [OK] analytics_scatter_annual atualizada: {count} anos.")
        
    except Exception as e:
        print(f"   [ERROR] Erro ao atualizar analytics_scatter_annual: {e}")
        conn.rollback()


def run_etl():
    print("[INFO] [1] Iniciando ETL Master (Completo)...")
    conn = None
    try:
        conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
        cur = conn.cursor()
        
        cur.execute("SELECT series_code, display_name, format_type FROM series_metadata WHERE active = true")
        rows = cur.fetchall()
        
        # --- NOVIDADE: FORÇAR INCLUSÃO DE CRÍTICOS (SELIC 432, 1178) SE FALTAR ---
        existing_codes = [r[0] for r in rows]
        if 432 not in existing_codes: rows.append((432, 'Meta Selic', 'percent'))
        if 1178 not in existing_codes: rows.append((1178, 'Selic Real', 'percent'))

        print(f"[INFO] [2] Lista de tarefas: {len(rows)} indicadores.")

        # Datas de corte
        data_curta = (datetime.now() - timedelta(days=365*10)).strftime('%Y-%m-%d')
        data_longa = '1995-01-01'

        for i, row in enumerate(rows):
            codigo, nome, tipo = row
            
            # Pula os calculados (Sintéticos)
            if codigo in [43399, CODIGO_TC_IDP_SINTETICO, CODIGO_DIFERENCIAL_FGV, 93522, 93523]: continue 

            print(f"[INFO] [{i+1}/{len(rows)}] {nome} ({codigo})...")


            try:
                # --- DOWNLOAD ---
                print("   [DEBUG] Downloading...")
                df = None
                
                # ========================================
                # BCB/SGS INDICATORS (Standard)
                # ========================================
                # Tratamento Meta de Inflação (Anual -> Mensal)
                if codigo == CODIGO_META:
                    df = sgs.get([codigo], start='2000-01-01')
                    if not df.empty:
                        df = df.resample('MS').ffill()
                
                # Tratamento Padrão com Fallback (10 anos)
                else:
                    try:
                        df = sgs.get([codigo], start=data_longa)
                    except:
                        # Se der erro de limite, tenta curto
                        df = sgs.get([codigo], start=data_curta)

                print("   [DEBUG] Download done.")

                if df is None or df.empty:
                    print(f"   [WARN] Sem dados.")
                    continue

                # --- PROCESSAMENTO ---
                print("   [DEBUG] Processing...")
                df = df.reset_index()
                df.columns = ['date', 'value']
                
                # Chama a Calculadora Universal
                df_calc = calcular_metricas_corretas(df, codigo, tipo)
                
                # Limpeza
                df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
                df_calc = df_calc.where(pd.notnull(df_calc), None)
                print("   [DEBUG] Processing done.")


                # --- INSERT ROBUSTO (DADOS ORIGINAIS) ---
                print("   [DEBUG] Inserting...")
                # --- INSERT ROBUSTO (DADOS ORIGINAIS) ---
                cols_possiveis = ['mom', 'yoy', 'acum_12m', 'acum_3m', 'acum_6m', 'three_month_annualized', 'six_month_annualized', 'gap_hist']
                
                data_tuples = []
                for _, dados in df_calc.iterrows():
                    vals = [dados['date'], codigo, dados['value']]
                    # Use get to avoid errors if column missing in df
                    extras = [dados.get(c) for c in cols_possiveis]
                    data_tuples.append(vals + extras)
                
                if data_tuples:
                    query = """
                        INSERT INTO economic_data 
                        (date, series_code, value, mom, yoy, acum_12m, acum_3m, acum_6m, three_month_annualized, six_month_annualized, gap_hist)
                        VALUES %s
                        ON CONFLICT (series_code, date) DO UPDATE SET 
                        value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, 
                        acum_12m=EXCLUDED.acum_12m, acum_3m=EXCLUDED.acum_3m, 
                        acum_6m=EXCLUDED.acum_6m, 
                        three_month_annualized=EXCLUDED.three_month_annualized,
                        six_month_annualized=EXCLUDED.six_month_annualized,
                        gap_hist=EXCLUDED.gap_hist;
                    """
                    execute_values(cur, query, data_tuples)
                print("   [DEBUG] Insert done.")

                
                conn.commit()

                # ---------------------------------------------------------------------
                # --- NOVIDADE: CÁLCULO E INSERT DO TETO E PISO DA META (13521) ---
                # ---------------------------------------------------------------------
                if codigo == CODIGO_META:
                    print("   [INFO] Calculando Teto e Piso da Meta...")
                    df_teto, df_piso = calcular_limites_meta(df)
                    
                    # Salva Teto e Piso
                    for df_limite in [df_teto, df_piso]:
                        df_limite = df_limite.where(pd.notnull(df_limite), None)
                        
                        for _, row_lim in df_limite.iterrows():
                             # Insert Simples (Limites são apenas valores)
                             q_lim = """
                                INSERT INTO economic_data (date, series_code, value)
                                VALUES (%s, %s, %s)
                                ON CONFLICT (series_code, date) DO UPDATE SET value=EXCLUDED.value;
                             """
                             cur.execute(q_lim, (row_lim['date'], row_lim['series_code'], row_lim['value']))
                    conn.commit()
                    print("   [OK] Teto e Piso salvos.")
                # ---------------------------------------------------------------------

                time.sleep(0.1) # Respeita a API do BC

            except Exception as e:
                conn.rollback()
                print(f"   [ERROR] Erro em {nome}: {e}")

        # --- CÁLCULOS PÓS-LOOP (INDICADORES SINTÉTICOS) ---
        processar_nucleo_composto(conn)
        processar_externo_composto(conn)
        processar_diferencial_fgv(conn)
        processar_usdbrl_24m_forward(conn)
        
        # --- ATUALIZA TABELA CONSOLIDADA ANUAL ---
        refresh_analytics_scatter_annual(conn)

    except Exception as e_crit:
        print(f"[ERROR] Falha Geral: {e_crit}")
    finally:
        if conn: conn.close()
        print("[DONE] Fim.")


def run_scheduler():
    """
    Modo scheduler: Executa ETL diariamente às 3:30 AM.
    Para rodar: python etl_master.py --schedule
    """
    try:
        from apscheduler.schedulers.blocking import BlockingScheduler
        from apscheduler.triggers.cron import CronTrigger
    except ImportError:
        print("[ERROR] APScheduler nao instalado. Execute: pip install apscheduler")
        return
    
    print("[INFO] Iniciando Scheduler ETL...")
    print("   [INFO] Agendado para: 03:30 AM (diariamente)")
    print("   Pressione Ctrl+C para parar.\n")
    
    scheduler = BlockingScheduler()
    
    # Agenda para 3:30 AM todo dia
    scheduler.add_job(
        run_etl,
        CronTrigger(hour=3, minute=30),
        id='etl_daily',
        name='ETL Master Diário',
        misfire_grace_time=3600  # 1 hora de tolerância
    )
    
    try:
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        print("\n[STOP] Scheduler encerrado.")


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == '--schedule':
        run_scheduler()
    else:
        run_etl()
