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


class Cache:
    """Cache em memória para dados frequentes."""
    fed_data = None
    fed_last_update = 0
    news_data = None
    news_last_update = 0


cache = Cache()


class TerminalService:
    """Serviço para operações do terminal de mercado."""
    
    @staticmethod
    def get_fed_data() -> dict:
        """Retorna dados do Fed com cache de 5 minutos."""
        if cache.fed_data and (time.time() - cache.fed_last_update < 300):
            return cache.fed_data
        
        try:
            from coletor_diario import get_fed_radar_logic
            data = get_fed_radar_logic()
        except Exception as e:
            print(f"[ERROR] Fed data: {e}")
            data = None
        
        if data:
            cache.fed_data = data
            cache.fed_last_update = time.time()
            return data
        
        if cache.fed_data:
            return cache.fed_data
        
        raise HTTPException(status_code=503, detail="Dados do FED indisponíveis")
    
    @staticmethod
    def get_news() -> list:
        """Retorna notícias de mercado com cache de 2 minutos."""
        if cache.news_data and (time.time() - cache.news_last_update < 120):
            return cache.news_data
        
        try:
            from coletor_diario import get_news_radar_logic
            news = get_news_radar_logic()
        except Exception as e:
            print(f"[ERROR] News: {e}")
            news = None
        
        if news and len(news) > 0:
            cache.news_data = news
            cache.news_last_update = time.time()
            return news
        
        if cache.news_data:
            return cache.news_data
        
        return []
    
    @staticmethod
    def get_market_signals() -> dict:
        """Retorna sinais de mercado (Traffic Lights)."""
        try:
            from sinais_mercado import gerar_sinais_mercado
            return gerar_sinais_mercado()
        except Exception as e:
            print(f"[ERROR] Market signals: {e}")
            return {"error": str(e)}
