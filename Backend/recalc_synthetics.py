import os
import psycopg2
import pandas as pd
import numpy as np
from dotenv import load_dotenv
import etl_master

load_dotenv()

def run():
    print("🧪 Recalculando Indicadores Sintéticos (43399, 43999)...")
    try:
        url = os.getenv("SUPABASE_DB_URL")
        conn = psycopg2.connect(url)
        
        # 43399
        etl_master.processar_nucleo_composto(conn)
        
        # 43999
        etl_master.processar_diferencial_fgv(conn)
        
        conn.close()
        print("✅ Sintéticos recalculados com sucesso.")
    except Exception as e:
        print(f"❌ Erro: {e}")

if __name__ == "__main__":
    run()
