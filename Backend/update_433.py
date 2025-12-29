import os
import pandas as pd
from bcb import sgs
from dotenv import load_dotenv
import psycopg2
import numpy as np

load_dotenv()

# Config
DB_URL = os.getenv("SUPABASE_DB_URL")
conn = psycopg2.connect(DB_URL)
cur = conn.cursor()

def calcular_metricas_corretas(df: pd.DataFrame, code: int, tipo: str):
    df = df.copy()
    col_name = df.columns[0]
    df = df.rename(columns={col_name: 'value'})
    df.index = pd.to_datetime(df.index)
    df = df.sort_index()
    
    # Fill gaps
    full_idx = pd.date_range(start=df.index.min(), end=df.index.max(), freq='MS')
    df = df.reindex(full_idx)
    df['date'] = df.index
    
    # Annualized (Geometric for Percent)
    # ((1 + val/100)^3)^(12/3) - 1 => ((1+val/100)^3)^4 - 1
    # Actually, simplistic: ( (1+ m/100) * (1+ m-1/100) * (1+ m-2/100) ) ^ (12/3) - 1
    # Rolling 3 months geometric mean approach
    
    # Let's align with manual_update logic:
    # 3M Annualized: ((1 + monthly)^3)^4 ?? No.
    # It is: Compounded return of last 3 months, raised to power 4.
    # (Product( (1+r/100) for last 3 ) ) ^ (12/3) - 1
    
    # Helper for rolling product
    def rolling_prod_geo(series, window):
        return (1 + series/100).rolling(window).apply(np.prod, raw=True)

    df['roll_3m'] = rolling_prod_geo(df['value'], 3)
    df['three_month_annualized'] = (df['roll_3m'] ** (12/3) - 1) * 100
    
    df['roll_6m'] = rolling_prod_geo(df['value'], 6)
    df['six_month_annualized'] = (df['roll_6m'] ** (12/6) - 1) * 100
    
    return df

print("🚀 Iniciando atualização rápida para Code 433 (IPCA)...")
try:
    start_date = '1980-01-01'
    df = sgs.get([433], start=start_date)
    
    if df.empty:
        print("Vazio.")
    else:
        df_calc = calcular_metricas_corretas(df, 433, 'percent')
        df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
        df_calc = df_calc.where(pd.notnull(df_calc), None)
        
        print(f"Inserindo {len(df_calc)} linhas...")
        
        for idx, row in df_calc.iterrows():
            if pd.isna(row['date']): continue
            
            # Simple update for annualized columns
            query = """
                UPDATE economic_data 
                SET three_month_annualized = %s, six_month_annualized = %s
                WHERE series_code = 433 AND date = %s;
            """
            
            # Also insert if not exists (but we assume it exists mostly, or we upsert)
            # Actually, let's use the robust UPSERT from manual_update if possible, 
            # but here we just want to fix the NULLs mostly.
            # To be safe, let's use UPSERT similar to manual_update
            
            upsert_query = """
                INSERT INTO economic_data (date, series_code, value, three_month_annualized, six_month_annualized)
                VALUES (%s, 433, %s, %s, %s)
                ON CONFLICT (series_code, date) DO UPDATE SET
                value=EXCLUDED.value,
                three_month_annualized=EXCLUDED.three_month_annualized,
                six_month_annualized=EXCLUDED.six_month_annualized;
            """
            
            cur.execute(upsert_query, (
                row['date'], 
                row['value'], 
                row['three_month_annualized'], 
                row['six_month_annualized']
            ))
            
        conn.commit()
        print("✅ 433 Atualizado.")

except Exception as e:
    print(e)
    conn.rollback()
