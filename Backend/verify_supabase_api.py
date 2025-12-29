import os
import sys
from dotenv import load_dotenv
from supabase import create_client

# Force load .env
basedir = os.path.abspath(os.path.dirname('manual_update.py')) # Assuming running in Backend dir
env_path = os.path.join(os.getcwd(), '.env')
load_dotenv(env_path)

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")

print(f"Connecting to Supabase API: {url}")

if not url or not key:
    print("Missing credentials")
    sys.exit(1)

try:
    supabase = create_client(url, key)
    # Query code 433, limit 1 (recent)
    response = supabase.table('economic_data').select('*').eq('series_code', 433).order('date', desc=True).limit(1).execute()
    
    if response.data:
        item = response.data[0]
        print("Latest Item Keys:", item.keys())
        print(f"3M Ann (433): {item.get('three_month_annualized')}")
        print(f"6M Ann (433): {item.get('six_month_annualized')}")
    else:
        print("No data found for 433")

    # Check CAGED (28763)
    response = supabase.table('economic_data').select('*').eq('series_code', 28763).order('date', desc=True).limit(1).execute()
    if response.data:
         print(f"3M Ann (28763): {response.data[0].get('three_month_annualized')}")
    else:
         print("No data for 28763")

except Exception as e:
    print(f"Error: {e}")
