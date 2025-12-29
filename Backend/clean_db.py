import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

def clean():
    url = os.getenv("SUPABASE_DB_URL")
    if not url:
        print("❌ URL invalid")
        return
        
    conn = psycopg2.connect(url)
    cur = conn.cursor()
    
    print("🗑️ Deleting 13521, 93522, 93523...")
    cur.execute("DELETE FROM economic_data WHERE series_code IN (13521, 93522, 93523)")
    rows = cur.rowcount
    conn.commit()
    print(f"✅ Deleted {rows} rows.")
    conn.close()

if __name__ == "__main__":
    clean()
