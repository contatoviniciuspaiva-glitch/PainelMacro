import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

conn = psycopg2.connect(os.getenv('SUPABASE_DB_URL'))
cur = conn.cursor()

# Update Novo Caged category
cur.execute("UPDATE series_metadata SET category = 'Trabalho' WHERE series_code = 29033")
conn.commit()
print(f"Updated {cur.rowcount} rows")

# Verify
cur.execute("SELECT series_code, display_name, category FROM series_metadata WHERE series_code = 29033")
print("Result:", cur.fetchone())

conn.close()
