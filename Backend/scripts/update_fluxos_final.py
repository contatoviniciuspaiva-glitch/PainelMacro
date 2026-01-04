"""
Script para atualizar TODOS os códigos solicitados (Missões 1 a 4).
Inclui: Fluxos, Ratios, IPCA (Anualizado), etc.
"""

import os
import time
import pandas as pd
import numpy as np
import psycopg2
from bcb import sgs
from dotenv import load_dotenv

load_dotenv()

import sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))
from domains.economy.brazil.etl_master import calcular_metricas_corretas

# Códigos que precisam ser atualizados
CODIGOS_ATUALIZAR = [
    # === MISSION 1 & 2 (Flows) ===
    22707, 22701, 22719, 22800, 22838, 22863, 22865, 22885, 22886, 22887,
    22708, 22709, 22720, 22721,
    
    # === MISSION 3 (Fiscal/Activity/Ratios) ===
    4144,   # Result Prim (BRL)
    5793,   # Result Prim (PIB)
    13762,  # Divida Bruta/PIB
    4513,   # Divida Liquida/PIB
    23080,  # IDP/PIB (or ResPrim/PIB?)
    23079,  # TC/PIB
    24379,  # Pessoas Ocupadas
    
    # === MISSION 4 (IPCA Annualized) ===
    1635, 1637, 1640, 1642, 1643, 1636, 1641, 1639, 1638, # Grupos
    16122, 11427, 27839, 4466, 28750, # Nucleos

    # Reservas (YoY)
    # Reservas (YoY)
    3546,
    
    # Mission 5 (CAGED Saldo)
    28763
]

def run_update():
    print(f"[INFO] Atualizando {len(CODIGOS_ATUALIZAR)} códigos...")
    
    db_url = os.getenv("SUPABASE_DB_URL")
    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    
    for i, code in enumerate(CODIGOS_ATUALIZAR, 1):
        print(f"[{i}/{len(CODIGOS_ATUALIZAR)}] Processando código {code}...")
        try:
            # Baixa dados (histórico longo para garantir cálculos)
            df = sgs.get([code], start='2000-01-01')
            if df.empty:
                print(f"   [WARN] Sem dados para {code}")
                continue
            
            df = df.reset_index()
            df.columns = ['date', 'value']
            df['value'] = pd.to_numeric(df['value'], errors='coerce')
            
            # Calcula!
            df_calc = calcular_metricas_corretas(df, code, 'number')
            
            # Limpa
            df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
            
            # Salva
            count = 0
            for _, row in df_calc.iterrows():
                # Extract all possible metrics
                vals = {
                    'mom': row.get('mom'),
                    'yoy': row.get('yoy'),
                    'acum_12m': row.get('acum_12m'),
                    'three_month_annualized': row.get('three_month_annualized'),
                    'six_month_annualized': row.get('six_month_annualized')
                }
                # Convert NaN to None
                for k in vals:
                    if pd.isna(vals[k]): vals[k] = None
                
                q = """
                    INSERT INTO economic_data 
                    (date, series_code, value, mom, yoy, acum_12m, three_month_annualized, six_month_annualized)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (series_code, date) DO UPDATE SET
                    value=EXCLUDED.value, 
                    mom=EXCLUDED.mom, 
                    yoy=EXCLUDED.yoy, 
                    acum_12m=EXCLUDED.acum_12m,
                    three_month_annualized=EXCLUDED.three_month_annualized,
                    six_month_annualized=EXCLUDED.six_month_annualized;
                """
                cur.execute(q, (
                    row['date'], code, row['value'],
                    vals['mom'], vals['yoy'], vals['acum_12m'],
                    vals['three_month_annualized'], vals['six_month_annualized']
                ))
                count += 1
            
            conn.commit()
            print(f"   [OK] {count} registros atualizados.")
            
        except Exception as e:
            print(f"   [ERROR] Falha em {code}: {e}")
            conn.rollback()

    conn.close()
    print("[DONE] Fim.")

if __name__ == "__main__":
    run_update()
