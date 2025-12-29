"""
Script leve para importar séries USD usando apenas requests (sem psycopg2)
Usa API REST do Supabase
"""
import os
import json
import requests
from datetime import datetime

# Carrega .env manualmente
def load_env():
    env_path = os.path.join(os.path.dirname(__file__), '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    os.environ[key.strip()] = value.strip().strip('"').strip("'")

load_env()

# Configurações
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip('/')
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_KEY") or os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY")
BCB_API_URL = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{}/dados?formato=json"

USD_SERIES = [
    (3696, 'Dólar (Fechamento)'),
    (3698, 'Dólar (Média)')
]

def fetch_bcb_data(series_code):
    """Busca dados do BCB via API REST"""
    url = BCB_API_URL.format(series_code)
    print(f"📡 Buscando série {series_code} do BCB...")
    
    try:
        response = requests.get(url, timeout=60)
        response.raise_for_status()
        data = response.json()
        print(f"   ✅ {len(data)} registros obtidos do BCB")
        return data
    except Exception as e:
        print(f"   ❌ Erro: {e}")
        return []

def parse_date(date_str):
    """Converte data DD/MM/YYYY para YYYY-MM-DD"""
    try:
        dt = datetime.strptime(date_str, "%d/%m/%Y")
        return dt.strftime("%Y-%m-%d")
    except:
        return None

def calculate_variations(values):
    """Calcula MoM e YoY"""
    for i, item in enumerate(values):
        if i >= 1 and values[i-1]['value'] and values[i-1]['value'] != 0:
            item['mom'] = round(((item['value'] / values[i-1]['value']) - 1) * 100, 4)
        else:
            item['mom'] = None
            
        if i >= 12 and values[i-12]['value'] and values[i-12]['value'] != 0:
            item['yoy'] = round(((item['value'] / values[i-12]['value']) - 1) * 100, 4)
        else:
            item['yoy'] = None
    
    return values

def upsert_supabase(series_code, records):
    """Insere/atualiza dados no Supabase via REST API"""
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("❌ SUPABASE_URL ou SUPABASE_KEY não configurados")
        return 0
    
    url = f"{SUPABASE_URL}/rest/v1/economic_data"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
    }
    
    # Supabase aceita batches de até 1000 registros
    batch_size = 500
    inserted = 0
    
    for i in range(0, len(records), batch_size):
        batch = records[i:i+batch_size]
        
        payload = []
        for r in batch:
            payload.append({
                "date": r['date'],
                "series_code": series_code,
                "value": r['value'],
                "mom": r['mom'],
                "yoy": r['yoy']
            })
        
        try:
            response = requests.post(url, headers=headers, json=payload, timeout=60)
            if response.status_code in [200, 201]:
                inserted += len(batch)
            else:
                print(f"   ⚠️ Erro batch {i//batch_size + 1}: {response.status_code} - {response.text[:200]}")
        except Exception as e:
            print(f"   ❌ Erro no request: {e}")
    
    return inserted

def main():
    print("🚀 Importador USD (BCB → Supabase REST API)")
    print("=" * 50)
    
    if not SUPABASE_URL:
        print("❌ SUPABASE_URL não encontrado no .env")
        print("   Exemplo: SUPABASE_URL=https://xxx.supabase.co")
        return
    
    if not SUPABASE_KEY:
        print("❌ SUPABASE_KEY não encontrado no .env")
        return
    
    print(f"📍 Supabase URL: {SUPABASE_URL[:40]}...")
    
    for series_code, name in USD_SERIES:
        print(f"\n📊 Processando: {name} ({series_code})")
        
        # Busca dados do BCB
        raw_data = fetch_bcb_data(series_code)
        if not raw_data:
            continue
        
        # Processa
        processed = []
        for item in raw_data:
            date = parse_date(item.get('data'))
            value = item.get('valor')
            if date and value:
                try:
                    processed.append({
                        'date': date,
                        'value': float(str(value).replace(',', '.'))
                    })
                except:
                    pass
        
        processed.sort(key=lambda x: x['date'])
        processed = calculate_variations(processed)
        
        # Insere no Supabase
        print(f"   💾 Enviando {len(processed)} registros para Supabase...")
        inserted = upsert_supabase(series_code, processed)
        print(f"   ✅ {inserted} registros inseridos/atualizados")
    
    print("\n" + "=" * 50)
    print("✅ Importação concluída!")
    print("   Atualize a página do frontend (F5) para ver os dados.")

if __name__ == "__main__":
    main()
