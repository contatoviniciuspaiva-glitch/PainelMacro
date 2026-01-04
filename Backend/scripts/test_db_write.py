
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

try:
    conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
    cur = conn.cursor()
    print("Connected.")
    
    # Try inserting a dummy row
    cur.execute("""
        INSERT INTO economic_data (date, series_code, value) VALUES ('2030-01-01', -999, 0)
        ON CONFLICT (series_code, date) DO UPDATE SET value = EXCLUDED.value
    """)
    print("Executed.")
    conn.commit()
    print("Committed.")
    
    # Cleanup
    cur.execute("DELETE FROM economic_data WHERE series_code = -999")
    conn.commit()
    print("Cleaned up.")
    
except Exception as e:
    print(f"Error: {e}")
finally:
    if conn: conn.close()
