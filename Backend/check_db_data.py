import os
import psycopg2
from dotenv import load_dotenv
import pandas as pd

load_dotenv()

def check_data():
    conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
    
    codes = [93522, 93523, 13521, 13522] # Teto, Piso, Meta, IPCA
    
    for code in codes:
        print(f"--- Checking Code {code} ---")
        query = f"SELECT * FROM economic_data WHERE series_code = {code} ORDER BY date DESC LIMIT 5"
        df = pd.read_sql(query, conn)
        if df.empty:
            print("❌ No data found!")
        else:
            print(df[['date', 'value', 'series_code']])

    conn.close()

if __name__ == "__main__":
    check_data()
