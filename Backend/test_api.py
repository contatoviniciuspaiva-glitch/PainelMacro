import requests

url = "http://localhost:8000/api/indicadores?code=433&period=all"
try:
    r = requests.get(url)
    data = r.json()
    # Filter for 2020-01-01
    found = [d for d in data['data'] if d['data'] == '2020-01-01' or d['data'] == '2020-01-31']
    print("Found entries for Jan 2020:")
    for f in found:
        print(f)
except Exception as e:
    print(e)
