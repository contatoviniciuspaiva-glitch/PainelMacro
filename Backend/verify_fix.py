import os
import psycopg2
from dotenv import load_dotenv
import pandas as pd

load_dotenv()

def verify():
    url = os.getenv("SUPABASE_DB_URL")
    if not url:
        print("❌ URL not found")
        return

    conn = psycopg2.connect(url)
    
    # Check IPCA (433) and CAGED (28763)
    print("\n--- IPCA (433) & CAGED (28763) Last 3 ---")
    try:
        df_ver = pd.read_sql("SELECT series_code, date, value, three_month_annualized, six_month_annualized FROM economic_data WHERE series_code IN (433, 28763) ORDER BY series_code, date DESC", conn)
        
        # Filter for display
        for code in [433, 28763]:
             print(f"\nSeries {code}:")
             print(df_ver[df_ver['series_code'] == code][['date', 'value', 'three_month_annualized', 'six_month_annualized']].head(3).to_string())

    except Exception as e:
        print(f"Error querying: {e}")

    conn.close()

if __name__ == "__main__":
    verify()
