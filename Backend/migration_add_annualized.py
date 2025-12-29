import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

def migrate():
    url = os.getenv("SUPABASE_DB_URL")
    if not url:
        print("❌ URL invalid")
        return
        
    conn = psycopg2.connect(url)
    cur = conn.cursor()
    
    print("🛠️ Adding annualized columns...")
    
    commands = [
        "ALTER TABLE economic_data ADD COLUMN IF NOT EXISTS three_month_annualized FLOAT;",
        "ALTER TABLE economic_data ADD COLUMN IF NOT EXISTS six_month_annualized FLOAT;"
    ]
    
    for cmd in commands:
        try:
            cur.execute(cmd)
            print(f"   ✅ Processed: {cmd}")
        except Exception as e:
            print(f"   ⚠️ Error: {e}")
            conn.rollback()
            
    conn.commit()
    print("✅ Migration complete.")
    conn.close()

if __name__ == "__main__":
    migrate()
