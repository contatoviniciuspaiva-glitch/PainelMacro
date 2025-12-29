import os
import pandas as pd
from bcb import sgs
from dotenv import load_dotenv
import psycopg2
import numpy as np

load_dotenv()
DB_URL = os.getenv("SUPABASE_DB_URL")
conn = psycopg2.connect(DB_URL)
cur = conn.cursor()

# All relevant codes for 3M/6M Annualized
# Inflacao: 433, 7478, 10843, 10844, 189, 4467, 43399
# Nucleos: 4466, 11427, 16122, 27839, 28750
CODES = [433, 7478, 10843, 10844, 189, 4467, 43399, 4466, 11427, 16122, 27839, 28750]

print(f"🚀 Iniciando Backfill Massivo para {len(CODES)} indicadores...")

def calcular_metricas_inflacao(df_input):
    df = df_input.copy()
    if 'value' not in df.columns:
        df.columns = ['value']
    
    df.index = pd.to_datetime(df.index)
    df = df.sort_index()
    
    full_idx = pd.date_range(start=df.index.min(), end=df.index.max(), freq='MS')
    df = df.reindex(full_idx)
    df['date'] = df.index
    
    # Formula Inflation
    df['fator'] = (df['value'] / 100) + 1
    
    df['acum_3m'] = (df['fator'].rolling(3).apply(np.prod, raw=True) - 1) * 100
    df['three_month_annualized'] = (np.power(1 + (df['acum_3m']/100), 4) - 1) * 100
    
    df['acum_6m'] = (df['fator'].rolling(6).apply(np.prod, raw=True) - 1) * 100
    df['six_month_annualized'] = (np.power(1 + (df['acum_6m']/100), 2) - 1) * 100
    
    return df

try:
    start_date = '1980-01-01'
    for code in CODES:
        print(f"⬇️ {code}...")
        try:
            df = sgs.get([code], start=start_date)
            if df.empty:
                print(f"   ⚠️ Vazio.")
                continue
                
            df_calc = calcular_metricas_inflacao(df)
            df_calc = df_calc.replace([np.inf, -np.inf], np.nan).where(pd.notnull(df_calc), None)
            
            count = 0
            for _, row in df_calc.iterrows():
                if not row['date']: continue
                q = """
                    INSERT INTO economic_data (date, series_code, value, three_month_annualized, six_month_annualized)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (series_code, date) DO UPDATE SET
                    value=EXCLUDED.value,
                    three_month_annualized=EXCLUDED.three_month_annualized,
                    six_month_annualized=EXCLUDED.six_month_annualized;
                """
                cur.execute(q, (row['date'], code, row['value'], row['three_month_annualized'], row['six_month_annualized']))
                count += 1
                
            conn.commit()
            print(f"   ✅ OK ({count} rows)")
        except Exception as e:
            print(f"   ❌ Erro: {e}")

    print("🏁 Backfill Concluído.")

except Exception as e:
    print(f"❌ Erro Fatal: {e}")
    conn.rollback()
finally:
    cur.close()
    conn.close()
