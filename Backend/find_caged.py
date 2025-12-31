import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

conn = psycopg2.connect(os.getenv('SUPABASE_DB_URL'))
cur = conn.cursor()

# Find all CAGED-related indicators
cur.execute("SELECT series_code, display_name, category FROM series_metadata WHERE LOWER(display_name) LIKE '%caged%'")
print("=== CAGED indicators in series_metadata ===")
for row in cur.fetchall():
    print(row)

# Find all indicators categorized as GERAL
cur.execute("SELECT series_code, display_name, category FROM series_metadata WHERE UPPER(category) = 'GERAL'")
print("\n=== Indicators in GERAL category ===")
for row in cur.fetchall():
    print(row)

conn.close()
