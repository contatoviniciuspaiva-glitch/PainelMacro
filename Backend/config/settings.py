"""
================================================================================
CONFIG/SETTINGS.PY - Configurações Centralizadas do Backend
================================================================================

RESPONSABILIDADE:
-----------------
Carrega e disponibiliza todas as variáveis de ambiente e configurações do sistema.

USO:
----
    from config.settings import settings
    
    url = settings.SUPABASE_URL
    key = settings.SUPABASE_KEY
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Carrega .env do diretório raiz do backend
BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BASE_DIR / '.env'
load_dotenv(ENV_PATH)


class Settings:
    """Configurações centralizadas do sistema."""
    
    # Supabase
    SUPABASE_URL: str = os.environ.get("SUPABASE_URL", "").strip().strip('"')
    SUPABASE_KEY: str = os.environ.get("SUPABASE_KEY", "").strip().strip('"')
    SUPABASE_DB_URL: str = os.environ.get("SUPABASE_DB_URL", "")
    
    # Paths
    BASE_DIR: Path = BASE_DIR
    DATA_DIR: Path = BASE_DIR / 'data'
    
    # API
    API_TITLE: str = "Painel Macro API"
    API_VERSION: str = "2.0.0"
    
    # CORS - Domínios permitidos (NUNCA use ["*"] em produção!)
    CORS_ORIGINS: list = [
        "https://api-painel-invest.onrender.com",
        "https://painelmacro.vercel.app",
        "https://painelmacro.com",
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ]
    
    # Environment
    ENVIRONMENT: str = os.environ.get("ENVIRONMENT", "development")
    DEBUG: bool = ENVIRONMENT != "production"
    
    # Security
    ADMIN_API_KEY: str = os.environ.get("ADMIN_API_KEY", "")
    RATE_LIMIT_ENABLED: bool = os.environ.get("RATE_LIMIT_ENABLED", "true").lower() == "true"
    
    # Schedule
    ETL_HOUR: int = 5
    ETL_MINUTE: int = 0
    KEEP_ALIVE_MINUTES: int = 14
    CALENDAR_UPDATE_MINUTES: int = 60
    
    def validate(self) -> bool:
        """Verifica se as configurações obrigatórias estão presentes."""
        required = ['SUPABASE_URL', 'SUPABASE_KEY', 'SUPABASE_DB_URL']
        missing = [r for r in required if not getattr(self, r)]
        if missing:
            print(f"[WARN] Configurações faltando: {missing}")
            return False
        
        # Aviso de segurança em produção
        if self.ENVIRONMENT == "production" and not self.ADMIN_API_KEY:
            print("[SECURITY] ⚠️ ADMIN_API_KEY não definida em produção!")
        
        return True


# Singleton
settings = Settings()

