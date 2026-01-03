"""
Script para atualizar TODOS os códigos de fluxos financeiros corrigidos.
Inclui: fluxos já acumulados, exportação/importação e Gap.
"""

import os
import time
import pandas as pd
import numpy as np
import psycopg2
from bcb import sgs
from dotenv import load_dotenv

load_dotenv()

from etl_master import calcular_metricas_corretas

# Códigos que precisam ser atualizados
CODIGOS_ATUALIZAR = [
    # Fluxos já acumulados do BCB (agora com MoM)
    22701,  # Transações Correntes
    22719,  # Balança de Serviços
    22800,  # Renda Primária
    22838,  # Renda Secundária
    22863,  # Conta Financeira
    22865,  # Inv. Direto no Exterior
    22885,  # IDP Líquido
    22886,  # IDP Ingressos
    22887,  # IDP Saídas
    
    # Exportação/Importação (sem Acum12M)
    22708,  # Exportação de Bens
    22709,  # Importação de Bens
    22720,  # Exportação de Serviços
    22721,  # Importação de Serviços
    
    # Reservas (apenas YoY)
    3546,   # Reservas Internacionais
]

def run_update():
    print(f"[INFO] Atualizando {len(CODIGOS_ATUALIZAR)} códigos de fluxos financeiros...")
    
    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        print("[ERROR] SUPABASE_DB_URL não encontrada no .env")
        return
    
    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    
    for i, code in enumerate(CODIGOS_ATUALIZAR, 1):
        print(f"[{i}/{len(CODIGOS_ATUALIZAR)}] Processando código {code}...")
        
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
            time.sleep(0.1)
            
        except Exception as e:
            print(f"   [ERROR] {e}")
            conn.rollback()
    
    # Atualiza o código sintético 99003 (TC + IDP) com MoM e YoY
    print(f"\n[INFO] Atualizando código sintético 99003 (TC + IDP)...")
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
                
                # Calcula MoM e YoY para o Gap
                df_pivot['mom'] = df_pivot['value'].pct_change(1) * 100
                df_pivot['yoy'] = df_pivot['value'].pct_change(12) * 100
                
                df_final = df_pivot[['value', 'mom', 'yoy']].reset_index()
                
                count = 0
                for _, row in df_final.iterrows():
                    q = """
                        INSERT INTO economic_data (date, series_code, value, mom, yoy, acum_12m)
                        VALUES (%s, %s, %s, %s, %s, %s)
                        ON CONFLICT (series_code, date) DO UPDATE SET
                        value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, acum_12m=EXCLUDED.value;
                    """
                    mom_val = row['mom'] if pd.notna(row['mom']) else None
                    yoy_val = row['yoy'] if pd.notna(row['yoy']) else None
                    cur.execute(q, (row['date'], 99003, row['value'], mom_val, yoy_val, row['value']))
                    count += 1
                
                conn.commit()
                print(f"   [OK] {count} registros atualizados para código 99003")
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
