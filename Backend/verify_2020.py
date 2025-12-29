import pandas as pd
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

try:
    url = os.getenv("SUPABASE_DB_URL")
    conn = psycopg2.connect(url)
    
    query = """
        SELECT date, series_code, value, mom, three_month_annualized, six_month_annualized
        FROM economic_data
        WHERE series_code = 433
          AND date = '2020-01-01'
    """
    df = pd.read_sql(query, conn)
    print("DataFrame for 2020-01-01:")
    print(df.to_string())
    print("Values:")
    for col in df.columns:
        print(f"{col}: {df[col].iloc[0] if not df.empty else 'Empty'}")

except Exception as e:
    print(e)
