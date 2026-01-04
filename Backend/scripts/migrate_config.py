"""
==============================================================================
MIGRATE_CONFIG.PY
==============================================================================

MODULE:
-------
Part of the SCRIPTS module.

SUMMARY:
--------
[Auto-Generated Summary]
This module handles logic related to migrate_config.

AUTHOR: PainelMacro Team
LAST UPDATE: 2026-01-04
==============================================================================
"""

import os
import pandas as pd
from sqlalchemy import create_engine, text
from sqlalchemy import inspect
from dotenv import load_dotenv

# Load .env file
load_dotenv()

# ==============================================================================
# 1. SUA LISTA COMPLETA DE INDICADORES (A "Matriz")
# ==============================================================================
SERIES_CONFIG = [
    # --- ATIVIDADE ECONOMICA ---
    {'code': 23982, 'name': 'Volume de Servicos', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 21637, 'name': 'Volume Nominal de Servicos', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 28503, 'name': 'Producao Industrial (Dessaz)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 28473, 'name': 'Vendas no Varejo (Dessaz)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 28485, 'name': 'Comercio Ampliado (Dessaz)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 24364, 'name': 'IBC-Br com Ajuste', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#00E396'},
    {'code': 24363, 'name': 'IBC-Br Sem Ajuste', 'cat': 'Atividade', 'type': 'index', 'def_view': 'yoy', 'color': '#00E396'},
    {'code': 4393, 'name': 'Confianca Consumidor', 'cat': 'Atividade', 'type': 'index', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 4395, 'name': 'Expectativas Futuras', 'cat': 'Atividade', 'type': 'index', 'def_view': 'value', 'color': '#546E7A'},

    # --- PIB (Trimestral) ---
    {'code': 22108, 'name': 'PIB (Valor Add.)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22109, 'name': 'PIB (Precos Mercado)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22110, 'name': 'Consumo Familias', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22111, 'name': 'Gastos Governo', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22113, 'name': 'FBCF (Investimento)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22114, 'name': 'Exportacoes (PIB)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22115, 'name': 'Importacoes (PIB)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22105, 'name': 'Agropecuaria', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22106, 'name': 'Industria', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22107, 'name': 'Servicos (PIB)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},

    # --- INFLACAO ---
    {'code': 433, 'name': 'IPCA (Oficial)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'acum_12m', 'color': '#FF4560'},
    {'code': 7478, 'name': 'IPCA-15', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 21379, 'name': 'Indice de Difusao', 'cat': 'Inflacao', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 4466, 'name': 'Nucleo (IPCA-MS)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 11427, 'name': 'Nucleo (IPCA-EX0)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 16122, 'name': 'Nucleo (IPCA-DP)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 27839, 'name': 'Nucleo (IPCA-EX3)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 28750, 'name': 'Nucleo (IPCA-P55)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 10843, 'name': 'IPCA Bens', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 10844, 'name': 'IPCA Servicos', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 1635, 'name': 'IPCA Alimentacao', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1636, 'name': 'IPCA Habitacao', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1637, 'name': 'IPCA Artigos Residencia', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1638, 'name': 'IPCA Vestuario', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1639, 'name': 'IPCA Transportes', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1640, 'name': 'IPCA Comunicacao', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1641, 'name': 'IPCA Saude', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1642, 'name': 'IPCA Desp. Pessoais', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1643, 'name': 'IPCA Educacao', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 4467, 'name': 'Nucleo IPC-Br (FGV)', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 189, 'name': 'IGP-M', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 13521,'name': 'Meta de Inflacao', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 27574, 'name': 'IC-Br (Commodities)', 'cat': 'Inflacao', 'type': 'index', 'def_view': 'mom', 'color': '#546E7A'},

    # --- MERCADO DE TRABALHO ---
    {'code': 24369, 'name': 'Taxa de Desemprego', 'cat': 'Trabalho', 'type': 'percent_level', 'def_view': 'value', 'color': '#00E396'},
    {'code': 24379, 'name': 'Pessoas Ocupadas', 'cat': 'Trabalho', 'type': 'value', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 28763, 'name': 'Caged (Saldo)', 'cat': 'Trabalho', 'type': 'value_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 24382, 'name': 'Renda Real (Carteira)', 'cat': 'Trabalho', 'type': 'currency', 'def_view': 'value', 'color': '#00E396'},
    {'code': 24385, 'name': 'Renda Setor Privado', 'cat': 'Trabalho', 'type': 'currency', 'def_view': 'value', 'color': '#00E396'},

    # --- POLITICA FISCAL ---
    {'code': 13761, 'name': 'Divida Bruta (R$)', 'cat': 'Fiscal', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#FF4560'},
    {'code': 13762, 'name': 'Divida Bruta/PIB', 'cat': 'Fiscal', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 4513, 'name': 'Divida Liquida/PIB', 'cat': 'Fiscal', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 4144, 'name': 'Resultado Primario (R$)', 'cat': 'Fiscal', 'type': 'brl_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi', 'color': '#FF4560'},
    {'code': 5793, 'name': 'Resultado Primario/PIB', 'cat': 'Fiscal', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},

    # --- CREDITO ---
    {'code': 20539, 'name': 'Saldo Credito Total', 'cat': 'Credito', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 20540, 'name': 'Saldo Credito PJ', 'cat': 'Credito', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 20541, 'name': 'Saldo Credito PF', 'cat': 'Credito', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 20631, 'name': 'Concessao de Credito', 'cat': 'Credito', 'type': 'brl_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 25351, 'name': 'Custo do Credito (ICC)', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 21082, 'name': 'Inadimplencia Total', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 21083, 'name': 'Inadimplencia PJ', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 21084, 'name': 'Inadimplencia PF', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 29034, 'name': 'Comprometimento Renda', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 29035, 'name': 'Comprom. Renda (Ex-Hab)', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 29037, 'name': 'Endividamento Familias', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 29038, 'name': 'Endivid. Fam (Ex-Hab)', 'cat': 'Credito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},

    # --- AGREGADOS MONETARIOS ---
    {'code': 1788, 'name': 'Base Monetaria', 'cat': 'Monetario', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 27791, 'name': 'M1', 'cat': 'Monetario', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 27810, 'name': 'M2', 'cat': 'Monetario', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 4189, 'name': 'Selic Mensal Anualizada', 'cat': 'Monetario', 'type': 'percent_level', 'def_view': 'value', 'color': '#00E396'},

    # --- SETOR EXTERNO ---
    {'code': 22701, 'name': 'Transacoes Correntes', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 23079, 'name': 'Transacoes Correntes/PIB', 'cat': 'Externo', 'type': 'percent_level', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 22707, 'name': 'Balanca de Bens (Saldo)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22708, 'name': 'Exportacoes Bens', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22709, 'name': 'Importacoes Bens', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22719, 'name': 'Balanca Servicos (Saldo)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22720, 'name': 'Exportacoes Servicos', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22721, 'name': 'Importacoes Servicos', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22800, 'name': 'Renda Primaria', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22838, 'name': 'Renda Secundaria', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22851, 'name': 'Conta Capital', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22863, 'name': 'Conta Financeira', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 23080, 'name': 'IDP/PIB', 'cat': 'Externo', 'type': 'percent_level', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 22885, 'name': 'IDP (Liquido)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22886, 'name': 'IDP - Ingressos', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22887, 'name': 'IDP - Saidas', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22865, 'name': 'Inv. Direto no Exterior', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 3546, 'name': 'Reservas Internacionais', 'cat': 'Externo', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},

    # --- CAMBIO ---
    {'code': 3696, 'name': 'Dolar (Fechamento)', 'cat': 'Cambio', 'type': 'currency', 'def_view': 'value', 'color': '#00E396'},
    {'code': 3698, 'name': 'Dolar (Media)', 'cat': 'Cambio', 'type': 'currency', 'def_view': 'yoy', 'color': '#00E396'},

    # --- INDICADORES CALCULADOS POR CODIGO ---
    {'code': 43399, 'name': 'Media dos Nucleos IPCA', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 99003, 'name': 'Transacoes Correntes + IDP (Gap)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 43999, 'name': 'Diferencial de Expectativas (FGV)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 93522, 'name': 'Meta de Inflacao - Teto', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#ef5350'},
    {'code': 93523, 'name': 'Meta de Inflacao - Piso', 'cat': 'Inflacao', 'type': 'percent', 'def_view': 'value', 'color': '#ef5350'},
]

def migrate():
    print(" Migrando configuracoes (Modo Auto-Cura)...")
    db_url = os.environ.get("SUPABASE_DB_URL")
    if not db_url: return
    if db_url.startswith("postgres://"): db_url = db_url.replace("postgres://", "postgresql://", 1)
    
    engine = create_engine(db_url)
    
    data = []
    for s in SERIES_CONFIG:
        data.append({
            'series_code': s['code'],
            'display_name': s['name'],
            'category': s['cat'],
            'format_type': s['type'],
            'default_view': s.get('def_view', 'value'),
            'color': s.get('color', '#888888'),
            'data_source': s.get('source', 'SGS'),  # Default to SGS (Bacen) for existing indicators
            'active': True
        })
    
    df = pd.DataFrame(data)
    
    try:
        # 1. Verifica se a tabela existe
        inspector = inspect(engine)
        if not inspector.has_table("series_metadata"):
            print(" Tabela nao encontrada. Criando do zero...")
            # Cria a tabela usando o Pandas (metodo seguro)
            df.to_sql('series_metadata', engine, if_exists='replace', index=False)
            
            # Adiciona Primary Key para performance
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE series_metadata ADD PRIMARY KEY (series_code);"))
        else:
            print(" Tabela existe. Atualizando dados (mantendo a View viva)...")
            with engine.connect() as conn:
                # 2. Limpa os dados sem deletar a tabela (Isso SALVA a View!)
                conn.execute(text("DELETE FROM series_metadata"))
                conn.commit()
                
                # 3. Insere os novos dados
                df.to_sql('series_metadata', conn, if_exists='append', index=False)
                conn.commit()
            
        print(f" Configuracao sincronizada: {len(df)} indicadores.")
            
    except Exception as e:
        print(f" Erro critico na migracao: {e}")

if __name__ == "__main__":
    migrate()
