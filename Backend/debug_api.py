import requests
import json

url = "http://localhost:8000/api/indicadores?code=433&periodo=all"

print(f"Fetching from {url}...")
try:
    r = requests.get(url)
    if r.status_code == 200:
        data = r.json()
        print("Status: Success")
        if 'data' in data and len(data['data']) > 0:
            item = data['data'][-1] # Get last item (most recent)
            print("Latest Item Keys:", item.keys())
            print("Latest Item Data:", json.dumps(item, indent=2))
        else:
            print("Data list is empty.")
    else:
        print(f"Error Code: {r.status_code}")
        print(r.text)
except Exception as e:
    print(f"Exception: {e}")
