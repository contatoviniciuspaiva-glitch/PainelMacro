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
    {'code': 23982, 'name': 'Volume de Serviços', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 21637, 'name': 'Volume Nominal de Serviços', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 28503, 'name': 'Produção Industrial (Dessaz)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 28473, 'name': 'Vendas no Varejo (Dessaz)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 28485, 'name': 'Comércio Ampliado (Dessaz)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#008FFB'},
    {'code': 24364, 'name': 'IBC-Br com Ajuste', 'cat': 'Atividade', 'type': 'index', 'def_view': 'mom', 'color': '#00E396'},
    {'code': 24363, 'name': 'IBC-Br Sem Ajuste', 'cat': 'Atividade', 'type': 'index', 'def_view': 'yoy', 'color': '#00E396'},
    {'code': 4393, 'name': 'Confiança Consumidor', 'cat': 'Atividade', 'type': 'index', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 4395, 'name': 'Expectativas Futuras', 'cat': 'Atividade', 'type': 'index', 'def_view': 'value', 'color': '#546E7A'},

    # --- PIB (Trimestral) ---
    {'code': 22108, 'name': 'PIB (Valor Add.)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22109, 'name': 'PIB (Preços Mercado)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22110, 'name': 'Consumo Famílias', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22111, 'name': 'Gastos Governo', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22113, 'name': 'FBCF (Investimento)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22114, 'name': 'Exportações (PIB)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22115, 'name': 'Importações (PIB)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22105, 'name': 'Agropecuária', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22106, 'name': 'Indústria', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},
    {'code': 22107, 'name': 'Serviços (PIB)', 'cat': 'PIB', 'type': 'index', 'def_view': 'yoy', 'color': '#FEB019'},

    # --- INFLAÇÃO ---
    {'code': 433, 'name': 'IPCA (Oficial)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'acum_12m', 'color': '#FF4560'},
    {'code': 7478, 'name': 'IPCA-15', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 21379, 'name': 'Índice de Difusão', 'cat': 'Inflação', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 4466, 'name': 'Núcleo (IPCA-MS)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 11427, 'name': 'Núcleo (IPCA-EX0)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 16122, 'name': 'Núcleo (IPCA-DP)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 27839, 'name': 'Núcleo (IPCA-EX3)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 28750, 'name': 'Núcleo (IPCA-P55)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 10843, 'name': 'IPCA Bens', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 10844, 'name': 'IPCA Serviços', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 1635, 'name': 'IPCA Alimentação', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1636, 'name': 'IPCA Habitação', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1637, 'name': 'IPCA Artigos Residência', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1638, 'name': 'IPCA Vestuário', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1639, 'name': 'IPCA Transportes', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1640, 'name': 'IPCA Comunicação', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1641, 'name': 'IPCA Saúde', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1642, 'name': 'IPCA Desp. Pessoais', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 1643, 'name': 'IPCA Educação', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#FEB019'},
    {'code': 4467, 'name': 'Núcleo IPC-Br (FGV)', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 189, 'name': 'IGP-M', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 13521,'name': 'Meta de Inflação', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 27574, 'name': 'IC-Br (Commodities)', 'cat': 'Inflação', 'type': 'index', 'def_view': 'mom', 'color': '#546E7A'},

    # --- MERCADO DE TRABALHO ---
    {'code': 24369, 'name': 'Taxa de Desemprego', 'cat': 'Trabalho', 'type': 'percent_level', 'def_view': 'value', 'color': '#00E396'},
    {'code': 24379, 'name': 'Pessoas Ocupadas', 'cat': 'Trabalho', 'type': 'value', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 28763, 'name': 'Caged (Saldo)', 'cat': 'Trabalho', 'type': 'value_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 24382, 'name': 'Renda Real (Carteira)', 'cat': 'Trabalho', 'type': 'currency', 'def_view': 'value', 'color': '#00E396'},
    {'code': 24385, 'name': 'Renda Setor Privado', 'cat': 'Trabalho', 'type': 'currency', 'def_view': 'value', 'color': '#00E396'},

    # --- POLÍTICA FISCAL ---
    {'code': 13761, 'name': 'Dívida Bruta (R$)', 'cat': 'Fiscal', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#FF4560'},
    {'code': 13762, 'name': 'Dívida Bruta/PIB', 'cat': 'Fiscal', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 4513, 'name': 'Dívida Líquida/PIB', 'cat': 'Fiscal', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 4144, 'name': 'Resultado Primário (R$)', 'cat': 'Fiscal', 'type': 'brl_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi', 'color': '#FF4560'},
    {'code': 5793, 'name': 'Resultado Primário/PIB', 'cat': 'Fiscal', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},

    # --- CRÉDITO ---
    {'code': 20539, 'name': 'Saldo Crédito Total', 'cat': 'Crédito', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 20540, 'name': 'Saldo Crédito PJ', 'cat': 'Crédito', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 20541, 'name': 'Saldo Crédito PF', 'cat': 'Crédito', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 20631, 'name': 'Concessão de Crédito', 'cat': 'Crédito', 'type': 'brl_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi', 'color': '#775DD0'},
    {'code': 25351, 'name': 'Custo do Crédito (ICC)', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 21082, 'name': 'Inadimplência Total', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 21083, 'name': 'Inadimplência PJ', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 21084, 'name': 'Inadimplência PF', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#FF4560'},
    {'code': 29034, 'name': 'Comprometimento Renda', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 29035, 'name': 'Comprom. Renda (Ex-Hab)', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 29037, 'name': 'Endividamento Famílias', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 29038, 'name': 'Endivid. Fam (Ex-Hab)', 'cat': 'Crédito', 'type': 'percent_level', 'def_view': 'value', 'color': '#775DD0'},

    # --- AGREGADOS MONETÁRIOS ---
    {'code': 1788, 'name': 'Base Monetária', 'cat': 'Monetário', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 27791, 'name': 'M1', 'cat': 'Monetário', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 27810, 'name': 'M2', 'cat': 'Monetário', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mil', 'color': '#00E396'},
    {'code': 4189, 'name': 'Selic Mensal Anualizada', 'cat': 'Monetário', 'type': 'percent_level', 'def_view': 'value', 'color': '#00E396'},

    # --- SETOR EXTERNO ---
    {'code': 22701, 'name': 'Transações Correntes', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 23079, 'name': 'Transações Correntes/PIB', 'cat': 'Externo', 'type': 'percent_level', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 22707, 'name': 'Balança de Bens (Saldo)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22708, 'name': 'Exportações Bens', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22709, 'name': 'Importações Bens', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22719, 'name': 'Balança Serviços (Saldo)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22720, 'name': 'Exportações Serviços', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22721, 'name': 'Importações Serviços', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22800, 'name': 'Renda Primária', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22838, 'name': 'Renda Secundária', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22851, 'name': 'Conta Capital', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22863, 'name': 'Conta Financeira', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 23080, 'name': 'IDP/PIB', 'cat': 'Externo', 'type': 'percent_level', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 22885, 'name': 'IDP (Líquido)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22886, 'name': 'IDP - Ingressos', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22887, 'name': 'IDP - Saídas', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 22865, 'name': 'Inv. Direto no Exterior', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 3546, 'name': 'Reservas Internacionais', 'cat': 'Externo', 'type': 'currency', 'def_view': 'value', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},

    # --- CÂMBIO ---
    {'code': 3696, 'name': 'Dólar (Fechamento)', 'cat': 'Câmbio', 'type': 'currency', 'def_view': 'value', 'color': '#00E396'},
    {'code': 3698, 'name': 'Dólar (Média)', 'cat': 'Câmbio', 'type': 'currency', 'def_view': 'yoy', 'color': '#00E396'},

    # --- INDICADORES CÁLCULADOS POR CÓDIGO ---
    {'code': 43399, 'name': 'Média dos Núcleos IPCA', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#775DD0'},
    {'code': 99003, 'name': 'Transações Correntes + IDP (Gap)', 'cat': 'Externo', 'type': 'usd_flow', 'def_view': 'acum_12m', 'scale': 1, 'suffix': 'Mi US$', 'color': '#546E7A'},
    {'code': 43999, 'name': 'Diferencial de Expectativas (FGV)', 'cat': 'Atividade', 'type': 'index', 'def_view': 'value', 'color': '#546E7A'},
    {'code': 93522, 'name': 'Meta de Inflação - Teto', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#ef5350'},
    {'code': 93523, 'name': 'Meta de Inflação - Piso', 'cat': 'Inflação', 'type': 'percent', 'def_view': 'value', 'color': '#ef5350'},
]

def migrate():
    print("🚚 Migrando configurações (Modo Auto-Cura)...")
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
            print("🆕 Tabela não encontrada. Criando do zero...")
            # Cria a tabela usando o Pandas (método seguro)
            df.to_sql('series_metadata', engine, if_exists='replace', index=False)
            
            # Adiciona Primary Key para performance
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE series_metadata ADD PRIMARY KEY (series_code);"))
        else:
            print("🔄 Tabela existe. Atualizando dados (mantendo a View viva)...")
            with engine.connect() as conn:
                # 2. Limpa os dados sem deletar a tabela (Isso SALVA a View!)
                conn.execute(text("DELETE FROM series_metadata"))
                conn.commit()
                
                # 3. Insere os novos dados
                df.to_sql('series_metadata', conn, if_exists='append', index=False)
                conn.commit()
            
        print(f"✅ Configuração sincronizada: {len(df)} indicadores.")
            
    except Exception as e:
        print(f"❌ Erro crítico na migração: {e}")

if __name__ == "__main__":
    migrate()
