"""
================================================================================
DOMAINS/HOME/SERVICE.PY - Lógica de Negócio da Aba Início
================================================================================

RESPONSABILIDADE:
-----------------
Implementa a lógica de negócio para Morning Call e dados de mercado.
"""

from datetime import datetime
from fastapi import HTTPException
import time

from config.database import supabase_client


class Cache:
    """Cache em memória para dados frequentes."""
    morning_call = None
    market_data = None
    market_last_update = 0


cache = Cache()


class HomeService:
    """Serviço para operações da página inicial."""
    
    @staticmethod
    def save_morning_call(data: dict) -> dict:
        """Salva Morning Call no cache e banco."""
        cache.morning_call = data
        
        if supabase_client:
            try:
                data_insert = {
                    "titulo": data["titulo"],
                    "data_resumo": data["data"],
                    "html_content": data["html_content"]
                }
                supabase_client.table("morning_calls").insert(data_insert).execute()
                print(f"[OK] Morning Call salvo: {data['titulo']}")
            except Exception as e:
                print(f"[ERROR] Erro ao salvar Morning Call: {e}")
        
        return {"status": "sucesso", "msg": "Morning Call atualizado e salvo no banco"}
    
    @staticmethod
    def get_morning_call() -> dict:
        """Retorna último Morning Call do cache ou banco."""
        if cache.morning_call:
            return cache.morning_call
        
        if supabase_client:
            try:
                response = supabase_client.table("morning_calls")\
                    .select("*")\
                    .order("created_at", desc=True)\
                    .limit(1)\
                    .execute()
                
                if response.data and len(response.data) > 0:
                    ultimo = response.data[0]
                    dados = {
                        "titulo": ultimo["titulo"],
                        "data": ultimo["data_resumo"],
                        "html_content": ultimo["html_content"]
                    }
                    cache.morning_call = dados
                    return dados
            except Exception as e:
                print(f"[ERROR] Fallback Morning Call: {e}")
        
        return {
            "titulo": "Aguardando Análise da IA",
            "data": datetime.now().strftime("%d/%m/%Y"),
            "html_content": "<p><i>O sistema está aguardando o processamento do Morning Call...</i></p>"
        }
    
    @staticmethod
    def get_market_data() -> dict:
        """Retorna dados de mercado com cache de 30 segundos."""
        # Usa cache se ainda válido
        if cache.market_data and (time.time() - cache.market_last_update < 30):
            return cache.market_data
        
        # Tenta buscar novos dados
        try:
            from coletor_diario import fetch_market_data
            data = fetch_market_data()
        except Exception as e:
            print(f"[ERROR] Fetch market data: {e}")
            data = None
        
        if data:
            cache.market_data = data
            cache.market_last_update = time.time()
            return data
        
        # Fallback para cache antigo
        if cache.market_data:
            return cache.market_data
        
        raise HTTPException(status_code=503, detail="Dados de mercado indisponíveis")
