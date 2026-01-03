"""
Script para atualizar os códigos de ÍNDICES (PIB/Atividade).
Esses códigos NÃO devem ter Acum12M - precisa ser NULL.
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

# Códigos de ÍNDICES que não devem ter Acum12M
CODIGOS_INDICES = [
    # PIB Trimestral
    22108, 22109, 22110, 22111, 22113, 22114, 22115, 22105, 22106, 22107,
    
    # Atividade Mensal
    23982,  # Volume de Serviços
    21637,  # Volume de Serviços Nominal
    28503,  # Produção Industrial
    28473,  # Vendas no Varejo
    28485,  # Comércio Ampliado
    24364,  # IBC-Br com Ajuste
    24363,  # IBC-Br sem Ajuste
    4393,   # Confiança Consumidor
    4394,   # Condições Atuais
    4395,   # Expectativas Futuras
]

def run_update():
    print(f"[INFO] Atualizando {len(CODIGOS_INDICES)} códigos de ÍNDICES...")
    print("       Acum12M será definido como NULL para esses indicadores.")
    
    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        print("[ERROR] SUPABASE_DB_URL não encontrada no .env")
        return
    
    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    
    for i, code in enumerate(CODIGOS_INDICES, 1):
        print(f"[{i}/{len(CODIGOS_INDICES)}] Processando código {code}...")
        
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
            
            # Calcula métricas com a função atualizada (acum_12m será None)
            df_calc = calcular_metricas_corretas(df, code, 'number')
            
            # Limpa NaN/Inf
            df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
            df_calc = df_calc.where(pd.notnull(df_calc), None)
            
            # Salva no banco - acum_12m será NULL
            count = 0
            for _, row in df_calc.iterrows():
                q = """
                    INSERT INTO economic_data (date, series_code, value, mom, yoy, acum_12m)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (series_code, date) DO UPDATE SET
                    value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, acum_12m=EXCLUDED.acum_12m;
                """
                cur.execute(q, (row['date'], code, row['value'], row.get('mom'), row.get('yoy'), None))  # Força NULL
                count += 1
            
            conn.commit()
            print(f"   [OK] {count} registros atualizados (acum_12m = NULL)")
            time.sleep(0.1)
            
        except Exception as e:
            print(f"   [ERROR] {e}")
            conn.rollback()
    
    conn.close()
    print("[DONE] Atualização concluída! Acum12M agora é NULL para todos os índices.")

if __name__ == "__main__":
    run_update()
