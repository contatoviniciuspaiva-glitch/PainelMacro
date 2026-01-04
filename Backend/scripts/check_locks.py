
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

try:
    conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
    cur = conn.cursor()
    print("Checking for locks...")
    
    cur.execute("""
        SELECT pid, usename, pg_blocking_pids(pid) as blocked_by, query
        FROM pg_stat_activity
        WHERE cardinality(pg_blocking_pids(pid)) > 0;
    """)
    rows = cur.fetchall()
    if rows:
        print("Locks found:")
        for row in rows:
            print(row)
    else:
        print("No blocking locks found.")
        
    # Also check for active transactions that are old
    print("\nChecking for old active transactions...")
    cur.execute("""
        SELECT pid, usename, state, query, age(clock_timestamp(), query_start) as duration
        FROM pg_stat_activity
        WHERE state != 'idle' AND age(clock_timestamp(), query_start) > interval '1 minute';
    """)
    rows = cur.fetchall()
    for row in rows:
        print(row)

except Exception as e:
    print(f"Error: {e}")
finally:
    if conn: conn.close()
