"""
================================================================================
SHARED/CACHE.PY - Cache Inteligente Diário
================================================================================

RESPONSABILIDADE:
-----------------
Armazenar dados pesados em memória RAM até a próxima atualização do ETL.
Os dados expiram automaticamente às 04:30 AM do dia seguinte.

USO:
----
from shared.cache import daily_cache

@daily_cache
def funcao_pesada():
    return dados_do_banco()
"""

from functools import wraps
from datetime import datetime, timedelta
import threading
import hashlib
import json

# Cache global thread-safe
_cache = {}
_lock = threading.RLock()

def _get_next_expiry():
    """Calcula a próxima expiração (hoje ou amanhã às 04:30)."""
    now = datetime.now()
    # Define horário alvo: 06:00 AM (Margem de segurança para o ETL das 04:00)
    target = now.replace(hour=6, minute=0, second=0, microsecond=0)
    
    # Se já passou das 06:00 de hoje, expira amanhã às 06:00
    if now >= target:
        target += timedelta(days=1)
        
    return target

def _make_key(func_name, args, kwargs):
    """Gera chave única para os argumentos."""
    try:
        key_data = f"{func_name}:{json.dumps(args, default=str)}:{json.dumps(kwargs, sort_keys=True, default=str)}"
    except:
        key_data = f"{func_name}:{str(args)}:{str(kwargs)}"
    return hashlib.md5(key_data.encode()).hexdigest()

def daily_cache(func):
    """
    Decorator: Mantém o resultado em memória até as 04:30 AM.
    Ideal para dados atualizados pelo ETL da madrugada.
    """
    @wraps(func)
    def wrapper(*args, **kwargs):
        key = _make_key(func.__name__, args, kwargs)
        now = datetime.now()
        
        with _lock:
            if key in _cache:
                value, expiry = _cache[key]
                if now < expiry:
                    print(f"[CACHE HIT] {func.__name__} (key={key[:8]}...)")
                    return value
                else:
                    del _cache[key] # Expirou

            # Executa a função real (fora do lock se possível, mas simples aqui)
            result = func(*args, **kwargs)
            
            # Salva com nova data de expiração
            _cache[key] = (result, _get_next_expiry())
            print(f"[CACHE MISS] {func.__name__} (key={key[:8]}...) - Cached until {_cache[key][1]}")
            return result
            
    return wrapper

def ttl_cache(seconds: int = 60, minutes: int = 0):
    """
    Decorator: Cache com tempo de vida definido (TTL).
    Uso: @ttl_cache(minutes=10) ou @ttl_cache(seconds=30)
    """
    duration = timedelta(seconds=seconds, minutes=minutes)
    
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            key = _make_key(func.__name__, args, kwargs)
            now = datetime.now()
            
            with _lock:
                if key in _cache:
                    value, expiry = _cache[key]
                    if now < expiry:
                        return value
                    else:
                        del _cache[key] # Expirou

                result = func(*args, **kwargs)
                _cache[key] = (result, now + duration)
                return result
        return wrapper
    return decorator

def clear_cache():
    """Força limpeza do cache."""
    with _lock:
        _cache.clear()
        print("[CACHE] Memória limpa.")
