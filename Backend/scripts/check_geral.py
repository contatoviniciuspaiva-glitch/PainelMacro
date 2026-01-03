import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

conn = psycopg2.connect(os.getenv('SUPABASE_DB_URL'))
cur = conn.cursor()

# Busca indicadores na categoria 'Geral' ou relacionados ao CAGED
cur.execute("""
    SELECT series_code, display_name, category 
    FROM series_metadata 
    WHERE category ILIKE '%geral%' OR display_name ILIKE '%caged%'
    ORDER BY category, display_name
""")

results = cur.fetchall()
print('Indicadores com categoria Geral ou relacionados ao CAGED:')
for row in results:
    print(f'  {row[0]} - {row[1]} - Categoria: {row[2]}')

conn.close()
