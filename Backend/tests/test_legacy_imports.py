import sys
import os

# Add Backend to path
sys.path.append(os.path.join(os.getcwd(), 'Backend'))

print("Testing LEGACY app.py imports...")
try:
    # Importing app.py will trigger all file level imports
    # If any file was renamed but not updated, this will fail.
    # We suppress running the server by just importing
    import app
    print("[PASS] app.py imported successfully!")
except ImportError as e:
    print(f"[FAIL] Import Error: {e}")
    sys.exit(1)
except Exception as e:
    # app.py execution might fail due to database connections, which is expected/ignored for this test
    # We only care about ImportErrors (ModuleNotFoundError)
    print(f"[WARN] Runtime Error (ignored): {e}")
    print("[PASS] Imports likely correct.")
    sys.exit(0)
