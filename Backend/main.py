"""
================================================================================
MAIN.PY - Entry Point do Backend Painel Macro
================================================================================

ARQUITETURA:
------------
Backend organizado por domínio, refletindo as abas do frontend:

    domains/home/       → Aba Início (Morning Call, Dashboard)
    domains/terminal/   → Aba Terminal (Sinais, Notícias, FED)
    domains/calendar/   → Aba Calendário (Eventos Econômicos)
    domains/economy/    → Aba Economia (Indicadores por País)
    quant/              → Quant Lab (Econometria)

EXPANSÃO POR PAÍS:
------------------
Para adicionar um novo país (ex: EUA):
1. Criar pasta domains/economy/usa/
2. Implementar routes.py e service.py
3. Incluir no domains/economy/routes.py

================================================================================
"""

import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler

from config.settings import settings
from config.database import engine, supabase_client

# Importa routers de domínios
from domains.home.routes import router as home_router
from domains.terminal.routes import router as terminal_router
from domains.calendar.routes import router as calendar_router
from domains.economy.routes import router as economy_router

# TODO: Fase 3 - Migrar quant routes
# from quant.routes import router as quant_router


# ==============================================================================
# INICIALIZAÇÃO DO APP
# ==============================================================================
app = FastAPI(
    title=settings.API_TITLE,
    version=settings.API_VERSION,
    description="API do Painel Macro - Arquitetura por Domínio"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================================================================
# REGISTRO DE ROUTERS
# ==============================================================================
app.include_router(home_router)
app.include_router(terminal_router)
app.include_router(calendar_router)
app.include_router(economy_router)
# app.include_router(quant_router)  # TODO: Fase 3


# ==============================================================================
# AGENDADOR
# ==============================================================================
scheduler = BackgroundScheduler()

def keep_alive():
    """Ping para manter o servidor ativo no Render."""
    print("[SCHEDULER] Keep-alive ping")

def scheduled_etl():
    """Executa ETL diário."""
    try:
        from etl_master import run_etl
        run_etl()
    except Exception as e:
        print(f"[ERROR] ETL scheduled: {e}")

def scheduled_calendar():
    """Atualiza calendário econômico."""
    try:
        from domains.calendar.service import CalendarService
        CalendarService.update_calendar()
    except Exception as e:
        print(f"[ERROR] Calendar update: {e}")

# Agenda tarefas
scheduler.add_job(scheduled_etl, 'cron', hour=settings.ETL_HOUR, minute=settings.ETL_MINUTE, timezone='America/Sao_Paulo')
scheduler.add_job(keep_alive, 'interval', minutes=settings.KEEP_ALIVE_MINUTES)
scheduler.add_job(scheduled_calendar, 'interval', minutes=settings.CALENDAR_UPDATE_MINUTES)

scheduler.start()
print("[OK] Agendador iniciado")


# ==============================================================================
# STARTUP
# ==============================================================================
@app.on_event("startup")
async def startup():
    """Executa na inicialização do servidor."""
    settings.validate()
    print(f"[OK] {settings.API_TITLE} v{settings.API_VERSION} iniciado")


# ==============================================================================
# COMPATIBILIDADE: Mantém rotas antigas funcionando enquanto migra
# ==============================================================================
# TODO: Remover após migração completa do frontend para novas rotas

# Redirect para manter compatibilidade com frontend antigo
@app.get("/api/indicadores")
async def compat_indicadores(**kwargs):
    """Compatibilidade: Redireciona para nova rota Brasil."""
    from domains.economy.brazil.service import BrazilEconomyService
    return BrazilEconomyService.get_indicadores(**kwargs)

@app.get("/api/recessoes")
async def compat_recessoes():
    """Compatibilidade: Redireciona para nova rota Brasil."""
    from domains.economy.brazil.service import BrazilEconomyService
    return BrazilEconomyService.get_recessoes()


# ==============================================================================
# EXECUÇÃO DIRETA
# ==============================================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
