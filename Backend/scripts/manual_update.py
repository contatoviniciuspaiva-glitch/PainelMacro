"""
================================================================================
MANUAL_UPDATE.PY - ATUALIZAÇÃO MANUAL DE SÉRIES ESPECÍFICAS DO BCB
================================================================================

SÍNTESE:
--------
Script utilitário para atualização manual de séries específicas que não fazem
parte do ETL automático diário. Usado para:
- Dados de Meta de Inflação (13521) e seus derivados (Teto/Piso)
- CAGED com cálculo de saldo (diferença mensal)
- Outras séries sob demanda

SÉRIES ATUALIZADAS:
------------------
13521 - Meta de Inflação (centro)
93522 - Teto da Meta de Inflação (derivado)
93523 - Piso da Meta de Inflação (derivado)
13522 - IPCA Acumulado 12 meses
433   - IPCA Mensal
28763 - CAGED (Saldo de emprego)

FUNÇÃO PRINCIPAL:
-----------------
run_manual_update() → Executa atualização completa

FLUXO:
------
1. Conecta ao Supabase via SUPABASE_DB_URL
2. Verifica/cria metadados na tabela series_metadata
3. Baixa dados do BCB/SGS para cada código
4. Aplica calcular_metricas_corretas() do etl_master
5. Insere/atualiza na tabela economic_data

MANUTENÇÃO:
-----------
1. ADICIONAR SÉRIE: Incluir código em TARGET_CODES e REAL_SOURCE_MAP
2. SÉRIES DERIVADAS: Adicionar lógica especial (como Teto/Piso da Meta)
3. EXECUTAR: python manual_update.py

⚠️ CUIDADO: Este script modifica o banco de dados diretamente.
   Sempre verifique os códigos em TARGET_CODES antes de rodar.

Autor: Equipe PainelMacro
Última Atualização: 2026-01-02
================================================================================
"""

import os
import time
import pandas as pd
import numpy as np
import psycopg2
from bcb import sgs
from dotenv import load_dotenv
from etl_master import calcular_metricas_corretas, calcular_limites_meta

# Carrega variaveis
load_dotenv()

# Codigos solicitados (Meta, Teto, Piso, IPCA 12m, IPCA Mes, CAGED Saldo)
TARGET_CODES = [13521, 93522, 93523, 13522, 433, 28763]

# Mapping para saber qual codigo "real" baixar do SGS
# 93522 e 93523 sao derivados de 13521 (Meta de Inflacao)
REAL_SOURCE_MAP = {
    93522: 13521,
    93523: 13521,
    24369: 24369,
    5793: 5793,
    13521: 13521,
    13522: 13522,
    433: 433,
    28763: 28763
}

def run_manual_update():
    print(f" Iniciando atualizacao manual para: {TARGET_CODES}")
    
    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        print(" SUPABASE_DB_URL nao encontrada .env")
        return

    conn = psycopg2.connect(db_url)
    cur = conn.cursor()

    # Filtra codigos unicos para baixar (evita baixar 13521 duas vezes)
    codes_to_download = list(set([REAL_SOURCE_MAP[c] for c in TARGET_CODES]))

    # --- NOVO: Garante que os codigos existem na tabela metadata antes de inserir dados ---
    # Isso evita erro de Foreign Key (Key (series_code)=(93522) is not present in table "series_metadata")
    print(" Verificando/Criando metadados...")
    new_metadata = [
        (93522, "Teto da Meta de Inflacao", "percent"),
        (93523, "Piso da Meta de Inflacao", "percent"),
        (13522, "IPCA (Acum. 12m)", "percent"),
        (13521, "Meta de Inflacao", "percent"),
        (433, "IPCA Mensal", "percent"),
        (28763, "Caged (Saldo)", "integer")
    ]
    
    for meta in new_metadata:
        try:
            # Tenta inserir se nao existir, usando o mnimo de colunas possivel
            q_meta = """
                INSERT INTO series_metadata (series_code, display_name, format_type)
                VALUES (%s, %s, %s)
                ON CONFLICT (series_code) DO NOTHING;
            """
            cur.execute(q_meta, meta)
            print(f"   MetaData ok: {meta[0]}")
        except Exception as e_meta:
            print(f" Erro metadata {meta[0]}: {e_meta}")
            conn.rollback() 
    
    conn.commit()
    
    conn.commit()
    print(" Metadados verificados.")
    # -------------------------------------------------------------------------------------

    for code in codes_to_download:
        print(f"  Baixando codigo {code} do BCB...")
        
        try:
            # Download
            # Pega desde 1980 para garantir historico completo (PIB, IPCA, etc)
            start_date = '1980-01-01'
            df = sgs.get([code], start=start_date)

            if df.empty:
                print(f"  Sem dados para {code}")
                continue

            # --- TRATAMENTO ESPECIAL CAGED (28763) ---
            # O codigo 28763 e ESTOQUE. Para obter o SALDO, tiramos a diferenca (Diff).
            if code == 28763:
                print(f"    Colunas encontradas: {df.columns.tolist()}")
                # Usa a primeira coluna, independente do nome
                col_name = df.columns[0]
                print(f"    Calculando Saldo (Diff) para Caged (28763) usando coluna '{col_name}'...")
                df[col_name] = df[col_name].diff()
                # Remove a primeira linha que virou NaN
                df = df.dropna()
                # Garante que a coluna tenha o nome esperado (para o resto do script) se necessario?
                # O script usa df.reset_index() e df.columns = ['date', 'value'] DEPOIS.
                # Entao o nome da coluna aqui nao importa tanto para o SAVE, 
                # DESDE QUE o reset_index + rename la embaixo funcione.
                # O rename la embaixo assume 2 colunas: index(date) e value.
                # Como df tem index(date) e 1 coluna de valor, ao resetar vira 2 colunas.
                # Entao esta ok.

            # Tratamentos especificos
            if code == 13521:
                # Expande para cobrir ate Dezembro do ultimo ano disponivel
                if not df.empty:
                    last_date = df.index.max()
                    # Garante que vai ate Dezembro do mesmo ano
                    end_date = pd.Timestamp(f"{last_date.year}-12-01")
                    # Cria indice completo
                    full_idx = pd.date_range(start=df.index.min(), end=end_date, freq='MS')
                    # Reindexa e preenche
                    df = df.reindex(full_idx, method='ffill')

            # Padronizacao
            df = df.reset_index()
            df.columns = ['date', 'value']

            # --- PROCESSAMENTO CONDICIONAL ---
            
            # CASO 1: E A META (Gera 93522 e 93523)
            if code == 13521:
                print("   Found Meta (13521). Processing...")
                
                # 1. Salva a Meta (13521) se solicitado
                if 13521 in TARGET_CODES:
                     print("    Salvando Meta (13521) original...")
                     # Reusa a logica de insert do 'else' mas para 13521
                     # Precisamos garantir formato correto (df ja esta resetado e com colunas date/value)
                     df_meta_save = df.copy()
                     df_meta_calc = calcular_metricas_corretas(df_meta_save, 13521, 'percent')
                     if 'acum_12m' not in df_meta_calc.columns:
                        df_meta_calc['acum_12m'] = None
                     
                     df_meta_calc = df_meta_calc.replace([np.inf, -np.inf], np.nan).where(pd.notnull(df_meta_calc), None)
                     
                     for _, row in df_meta_calc.iterrows():
                        q_ins = """
                            INSERT INTO economic_data (date, series_code, value, mom, yoy, acum_12m)
                            VALUES (%s, %s, %s, %s, %s, %s)
                            ON CONFLICT (series_code, date) DO UPDATE SET value=EXCLUDED.value;
                        """
                        cur.execute(q_ins, (row['date'], 13521, row['value'], row['mom'], row['yoy'], row['acum_12m']))
                     conn.commit()
                     print("    Meta (13521) salva.")

                # 2. Calcula Teto e Piso
                if 93522 in TARGET_CODES or 93523 in TARGET_CODES:
                    print("    Calculando Teto/Piso...")
                    df_teto, df_piso = calcular_limites_meta(df)

                    to_save = []
                    if 93522 in TARGET_CODES: to_save.append(df_teto)
                    if 93523 in TARGET_CODES: to_save.append(df_piso)

                    for df_limite in to_save:
                        series_code_lim = df_limite['series_code'].iloc[0]
                        print(f"      Saving limits for {series_code_lim} ({len(df_limite)} rows)...")
                        
                        df_limite = df_limite.where(pd.notnull(df_limite), None)
                        
                        count = 0
                        for _, row in df_limite.iterrows():
                             q = """
                                INSERT INTO economic_data (date, series_code, value)
                                VALUES (%s, %s, %s)
                                ON CONFLICT (series_code, date) DO UPDATE SET value=EXCLUDED.value;
                             """
                             cur.execute(q, (row['date'], row['series_code'], row['value']))
                             count += 1
                        print(f"      -> {count} rows saved.")
                    
                    conn.commit()
                    print("    Limites da Meta salvos.")

    
            # CASO 2: OUTROS (24369, 5793, 13522)
            else:
                if code in TARGET_CODES: # So pra garantir
                    print(f" Calculando metricas para {code}...")
                    # Determina o "tipo" baseado no codigo (hardcoded rapido pois nao temos metadata do banco aqui facil)
                    # 24369 = Desemprego (%) -> standard percent logic
                    # 5793 = Primario/PIB (%) -> standard percent logic
                    # A funcao calcular_metricas_corretas usa o CODE para decidir a logica, entao o 'tipo' string importa menos, 
                    # mas vamos passar 'percent' para garantir.
                    
                    df_calc = calcular_metricas_corretas(df, code, 'percent')
                    
                    # Limpeza
                    df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
                    df_calc = df_calc.where(pd.notnull(df_calc), None)

                    # Insert
                    for _, dados in df_calc.iterrows():
                        three_m = dados.get('three_month_annualized')
                        six_m = dados.get('six_month_annualized')

                        query = """
                            INSERT INTO economic_data 
                            (date, series_code, value, mom, yoy, acum_12m, acum_3m, acum_6m, saar_3m, gap_hist, three_month_annualized, six_month_annualized)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            ON CONFLICT (series_code, date) DO UPDATE SET 
                            value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, 
                            acum_12m=EXCLUDED.acum_12m, acum_3m=EXCLUDED.acum_3m, 
                            acum_6m=EXCLUDED.acum_6m, saar_3m=EXCLUDED.saar_3m, gap_hist=EXCLUDED.gap_hist,
                            three_month_annualized=EXCLUDED.three_month_annualized, six_month_annualized=EXCLUDED.six_month_annualized;
                        """
                        # Colunas opcionais
                        vals = [
                            dados['date'], code, dados['value'],
                            dados.get('mom'), dados.get('yoy'), dados.get('acum_12m'),
                            dados.get('acum_3m'), dados.get('acum_6m'), dados.get('saar_3m'), dados.get('gap_hist'),
                            three_m, six_m
                        ]
                        cur.execute(query, vals)
                    print(f" {code} atualizado.")

            conn.commit()

        except Exception as e:
            print(f" Erro ao processar {code}: {e}")
            conn.rollback()

    conn.close()
    print(" Atualizacao manual concluida.")

if __name__ == "__main__":
    run_manual_update()
