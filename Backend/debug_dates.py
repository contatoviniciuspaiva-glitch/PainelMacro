import os
import psycopg2
from dotenv import load_dotenv
import pandas as pd

load_dotenv()

try:
    url = os.getenv("SUPABASE_DB_URL")
    conn = psycopg2.connect(url)
    
    # Check IPCA (433)
    print("--- IPCA (433) Last 5 ---")
    query = "SELECT date, value FROM economic_data WHERE series_code = 433 ORDER BY date DESC LIMIT 5"
    with conn.cursor() as cur:
        cur.execute(query)
        rows = cur.fetchall()
        for r in rows:
            print(f"Date: {r[0]} (Type: {type(r[0])}), Value: {r[1]}")

    # Check CAGED (28763)
    print("\n--- CAGED (28763) Last 5 ---")
    query = "SELECT date, value FROM economic_data WHERE series_code = 28763 ORDER BY date DESC LIMIT 5"
    with conn.cursor() as cur:
        cur.execute(query)
        rows = cur.fetchall()
        for r in rows:
             print(f"Date: {r[0]}, Value: {r[1]}")

except Exception as e:
    print(e)
