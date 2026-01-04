"""
================================================================================
DOMAINS/TERMINAL/SERVICE.PY - Lógica de Negócio da Aba Terminal
================================================================================

RESPONSABILIDADE:
-----------------
Implementa a lógica para dados do FED, notícias e sinais de mercado.
"""

from fastapi import HTTPException
import time


from shared.cache import ttl_cache

class TerminalService:
    """Serviço para operações do terminal de mercado."""
    
    @staticmethod
    @ttl_cache(minutes=60) # Radar FED: Cache de 1 hora
    def get_fed_data() -> dict:
        """Retorna dados do Fed."""
        try:
            from domains.terminal.coletor_diario import get_fed_radar_logic
            data = get_fed_radar_logic()
            if not data:
                raise ValueError("Dados vazios")
            return data
        except Exception as e:
            print(f"[ERROR] Fed data: {e}")
            return None # Retorna None para não cachear erro (ou cachear, depende da logica)
    
    @staticmethod
    @ttl_cache(minutes=5) # Noticias: Cache de 5 minutos
    def get_news() -> list:
        """Retorna notícias de mercado."""
        try:
            from domains.terminal.coletor_diario import get_news_radar_logic
            news = get_news_radar_logic()
            return news if news else []
        except Exception as e:
            print(f"[ERROR] News: {e}")
            return []
    
    @staticmethod
    def get_market_signals() -> dict:
        """Retorna sinais de mercado (Traffic Lights)."""
        try:
            from domains.terminal.sinais_mercado import gerar_sinais_mercado
            return gerar_sinais_mercado()
        except Exception as e:
            print(f"[ERROR] Market signals: {e}")
            return {"error": "Erro ao gerar sinais de mercado. Tente novamente."}

