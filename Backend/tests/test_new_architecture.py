import sys
import os

# Add Backend to path
sys.path.append(os.path.join(os.getcwd(), 'Backend'))

try:
    print("Attempting to import app.main...")
    from app.main import app
    print("[PASS] app.main imported successfully.")
    print(f"[INFO] New API Title: {app.title}")
    
    # Check if router is included
    routes = [route.path for route in app.routes]
    if "/api/v1/quant/validate" in routes:
        print("[PASS] Quant validation route found.")
    else:
        print("[WARN] Quant route not found in: ", routes)
        
except Exception as e:
    print(f"[FAIL] Import failed: {e}")
    sys.exit(1)
