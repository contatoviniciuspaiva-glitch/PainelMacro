"""
Script para atualizar os códigos de FLUXOS FINANCEIROS ACUMULADOS.
Esses códigos já vem acumulados do BCB e precisam apenas MoM + YoY sobre o acumulado.
"""

import os
import time
import pandas as pd
import numpy as np
import psycopg2
from bcb import sgs
from dotenv import load_dotenv

load_dotenv()

# Importa a função de cálculo
from etl_master import calcular_metricas_corretas

# Lista de códigos FLUXOS FINANCEIROS que já vem ACUMULADOS do BCB
# Esses códigos já mostram o acum_12m como VALOR ABSOLUTO (USD milhões)
CODIGOS_FLUXOS_ACUMULADOS = [
    # Transações Correntes e Subcomponentes
    22701,  # Transações Correntes (já Acum12M)
    22719,  # Balança de Serviços - Saldo (já Acum12M)
    
    # Conta Financeira
    22863,  # Conta Financeira (já Acum12M)
    
    # Renda
    22800,  # Renda Primária (já Acum12M)
    22838,  # Renda Secundária (já Acum12M)
    
    # IDP - Investimento Direto no País
    22885,  # IDP Líquido (já Acum12M)
    22886,  # IDP Ingressos (já Acum12M)
    22887,  # IDP Saídas (já Acum12M)
    
    # Investimento Direto no Exterior
    22865,  # IDE (já Acum12M)
    
    # Resultado Primário
    4144,   # Resultado Primário R$ (mensal - precisa calcular soma)
]

# Código sintético (calculado internamente)
CODIGO_GAP = 99003  # Transações Correntes + IDP

def run_update():
    print(f"[INFO] Atualizando {len(CODIGOS_FLUXOS_ACUMULADOS)} códigos de fluxos financeiros...")
    
    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        print("[ERROR] SUPABASE_DB_URL não encontrada no .env")
        return
    
    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    
    for i, code in enumerate(CODIGOS_FLUXOS_ACUMULADOS, 1):
        print(f"[{i}/{len(CODIGOS_FLUXOS_ACUMULADOS)}] Processando código {code}...")
        
        try:
            # Baixa dados do BCB
            df = sgs.get([code], start='2010-01-01')
            
            if df.empty:
                print(f"   [WARN] Sem dados para {code}")
                continue
            
            # Formata DataFrame
            df = df.reset_index()
            df.columns = ['date', 'value']
            df['value'] = pd.to_numeric(df['value'], errors='coerce')
            
            # Calcula métricas com a função atualizada
            df_calc = calcular_metricas_corretas(df, code, 'number')
            
            # Limpa NaN/Inf
            df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
            df_calc = df_calc.where(pd.notnull(df_calc), None)
            
            # Salva no banco
            count = 0
            for _, row in df_calc.iterrows():
                q = """
                    INSERT INTO economic_data (date, series_code, value, mom, yoy, acum_12m)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (series_code, date) DO UPDATE SET
                    value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, acum_12m=EXCLUDED.acum_12m;
                """
                cur.execute(q, (row['date'], code, row['value'], row.get('mom'), row.get('yoy'), row.get('acum_12m')))
                count += 1
            
            conn.commit()
            print(f"   [OK] {count} registros atualizados")
            time.sleep(0.1)  # Respeita API do BCB
            
        except Exception as e:
            print(f"   [ERROR] {e}")
            conn.rollback()
    
    # Atualiza o código sintético 99003 (TC + IDP)
    print(f"\n[INFO] Atualizando código sintético {CODIGO_GAP} (TC + IDP)...")
    try:
        # Busca os dados já calculados de 22701 (TC) e 22885 (IDP Líquido)
        query = """
            SELECT date, series_code, acum_12m FROM economic_data 
            WHERE series_code IN (22701, 22885) AND acum_12m IS NOT NULL
        """
        df = pd.read_sql(query, conn)
        
        if not df.empty:
            df_pivot = df.pivot(index='date', columns='series_code', values='acum_12m')
            if 22701 in df_pivot.columns and 22885 in df_pivot.columns:
                df_pivot['value'] = df_pivot[22701] + df_pivot[22885]
                df_final = df_pivot[['value']].reset_index()
                
                count = 0
                for _, row in df_final.iterrows():
                    q = """
                        INSERT INTO economic_data (date, series_code, value, acum_12m)
                        VALUES (%s, %s, %s, %s)
                        ON CONFLICT (series_code, date) DO UPDATE SET
                        value=EXCLUDED.value, acum_12m=EXCLUDED.value;
                    """
                    cur.execute(q, (row['date'], CODIGO_GAP, row['value'], row['value']))
                    count += 1
                
                conn.commit()
                print(f"   [OK] {count} registros atualizados para código {CODIGO_GAP}")
            else:
                print(f"   [WARN] Faltam dados de TC ou IDP")
        else:
            print(f"   [WARN] Sem dados para calcular Gap")
            
    except Exception as e:
        print(f"   [ERROR] {e}")
        conn.rollback()
    
    conn.close()
    print("[DONE] Atualização concluída!")

if __name__ == "__main__":
    run_update()
