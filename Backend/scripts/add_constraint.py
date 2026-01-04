
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

def add_constraint():
    try:
        db_url = os.getenv("SUPABASE_DB_URL")
        if not db_url:
            print("SUPABASE_DB_URL not found")
            return

        conn = psycopg2.connect(db_url)
        cur = conn.cursor()

        print("Attempting to add UNIQUE constraint on economic_data(series_code, date)...")
        
        # Check if duplicates exist first, just in case
        cur.execute("""
            SELECT series_code, date, COUNT(*)
            FROM economic_data
            GROUP BY series_code, date
            HAVING COUNT(*) > 1
        """)
        duplicates = cur.fetchall()
        
        if duplicates:
            print(f"Found {len(duplicates)} sets of duplicates. Removing duplicates (keeping one)...")
            # Deduplicate: keep the one with max id or something? 
            # Or just delete all and let ETL refill? Deleting all is risky if history is not fully in ETL.
            # Let's keep the one with the latest created_at or just an arbitrary one (ctid).
            
            # Simple deduplication strategy:
            # delete from economic_data a using economic_data b where a.id < b.id and a.series_code = b.series_code and a.date = b.date
            # Assuming there is an 'id' column. most tables do. 
            # If not, use CTID.
            
            cur.execute("""
                DELETE FROM economic_data a USING economic_data b
                WHERE a.ctid < b.ctid 
                  AND a.series_code = b.series_code 
                  AND a.date = b.date;
            """)
            print("Duplicates removed.")
            
        cur.execute("""
            ALTER TABLE economic_data 
            ADD CONSTRAINT unique_series_date UNIQUE (series_code, date);
        """)
        
        conn.commit()
        print("Constraint added successfully.")
        
    except Exception as e:
        print(f"Error: {e}")
        if conn:
            conn.rollback()
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    add_constraint()
