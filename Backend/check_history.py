import os
import psycopg2
from dotenv import load_dotenv
import pandas as pd
import numpy as np

load_dotenv()

try:
    url = os.getenv("SUPABASE_DB_URL")
    conn = psycopg2.connect(url)
    
    # Check 4466 (Core)
    query = "SELECT date, value, three_month_annualized, six_month_annualized FROM economic_data WHERE series_code = 4466 ORDER BY date DESC LIMIT 20"
    df = pd.read_sql(query, conn)
    
    print("--- Core Inflation (4466) Latest ---")
    print(df.to_string())

except Exception as e:
    print(e)
