"""
================================================================================
CONFIG/DATABASE.PY - Conexões com Banco de Dados
================================================================================

RESPONSABILIDADE:
-----------------
Gerencia conexões com Supabase (SQLAlchemy Engine e Cliente API).

USO:
----
    from config.database import engine, supabase_client
    
    # SQLAlchemy
    with engine.connect() as conn:
        result = conn.execute(query)
    
    # Supabase Client
    data = supabase_client.table('economic_data').select('*').execute()
"""

from sqlalchemy import create_engine
from supabase import create_client
from config.settings import settings

# SQLAlchemy Engine (PostgreSQL via Supabase)
engine = None
if settings.SUPABASE_DB_URL:
    try:
        engine = create_engine(
            settings.SUPABASE_DB_URL,
            pool_pre_ping=True,
            pool_recycle=300,
            connect_args={
                "prepare_threshold": None,
                "options": "-c statement_timeout=60000"
            }
        )
        print("[OK] Engine SQLAlchemy conectada ao Supabase.")
    except Exception as e:
        print(f"[ERROR] Falha ao criar engine: {e}")

# Supabase Client (API REST)
supabase_client = None
if settings.SUPABASE_URL and settings.SUPABASE_KEY:
    try:
        supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
        print("[OK] Cliente Supabase conectado.")
    except Exception as e:
        print(f"[ERROR] Falha ao conectar Supabase: {e}")
