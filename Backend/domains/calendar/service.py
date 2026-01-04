"""
================================================================================
DOMAINS/CALENDAR/SERVICE.PY - Lógica de Negócio da Aba Calendário
================================================================================

RESPONSABILIDADE:
-----------------
Implementa a lógica para buscar e atualizar o calendário econômico.
"""

import os
import json
from pathlib import Path

from config.settings import settings

CALENDAR_FILE = settings.DATA_DIR / "calendar_cache.json"


class CalendarService:
    """Serviço para operações do calendário econômico."""
    
    @staticmethod
    def get_calendar() -> dict:
        """Retorna eventos do calendário econômico do cache."""
        if CALENDAR_FILE.exists():
            try:
                with open(CALENDAR_FILE, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print(f"[ERROR] Calendar cache read: {e}")
                return {"error": "Erro ao ler calendário. Tente novamente."}
        
        return {"error": "Calendário ainda não disponível. O sistema está baixando os dados..."}
    
    @staticmethod
    def update_calendar() -> None:
        """Atualiza o cache do calendário econômico."""
        try:
            from domains.calendar.coletor_investing import fetch_investing_calendar
            data = fetch_investing_calendar()
            
            if data:
                with open(CALENDAR_FILE, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
                print("[OK] Calendário econômico atualizado")
        except Exception as e:
            print(f"[ERROR] Atualização calendário: {e}")
