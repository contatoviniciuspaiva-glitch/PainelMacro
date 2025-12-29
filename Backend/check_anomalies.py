import os
import psycopg2
from dotenv import load_dotenv
import pandas as pd
import numpy as np

load_dotenv()

try:
    url = os.getenv("SUPABASE_DB_URL")
    conn = psycopg2.connect(url)
    
    # Check 6M data for anomalies
    query = "SELECT date, value, six_month_annualized FROM economic_data WHERE series_code = 433 ORDER BY date"
    df = pd.read_sql(query, conn)
    
    print(f"Total rows: {len(df)}")
    
    # Check for NaN
    nans = df['six_month_annualized'].isna().sum()
    print(f"NaNs in 6M: {nans}")
    
    # Check for Infinity
    infs = np.isinf(df['six_month_annualized']).sum()
    print(f"Infs in 6M: {infs}")
    
    # Check max value
    max_val = df['six_month_annualized'].max()
    print(f"Max 6M: {max_val}")
    
    # Print rows with Inf
    if infs > 0:
        print("Rows with Infinity:")
        print(df[np.isinf(df['six_month_annualized'])])

except Exception as e:
    print(e)
