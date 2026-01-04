
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

try:
    conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
    cur = conn.cursor()
    print("Connected.")
    
    # Try inserting a dummy row with ALL columns
    query = """
        INSERT INTO economic_data 
        (date, series_code, value, mom, yoy, acum_12m, acum_3m, acum_6m, three_month_annualized, six_month_annualized, gap_hist)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (series_code, date) DO UPDATE SET 
        value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy,
        acum_12m=EXCLUDED.acum_12m, acum_3m=EXCLUDED.acum_3m,
        acum_6m=EXCLUDED.acum_6m,
        three_month_annualized=EXCLUDED.three_month_annualized,
        six_month_annualized=EXCLUDED.six_month_annualized,
        gap_hist=EXCLUDED.gap_hist;
    """
    
    # Dummy values
    val_date = '2030-01-01'
    val_code = -999
    val_value = 10.5
    extras = [None] * 8 # 8 extra columns
    
    cur.execute(query, [val_date, val_code, val_value] + extras)

    print("Executed with all columns.")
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
