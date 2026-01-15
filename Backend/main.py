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

SEGURANÇA:
----------
- CORS restrito a domínios autorizados
- Rate Limiting por IP
- Security Headers (X-Frame-Options, etc)
- Logging de requisições suspeitas

================================================================================
"""

import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from pydantic import BaseModel
from typing import List

from config.settings import settings
from config.database import engine, supabase_client
from config.security import (
    RateLimitMiddleware,
    SecurityHeadersMiddleware,
    RequestLoggingMiddleware,
    APIProtectionMiddleware
)

# Importa routers de domínios
from domains.home.routes import router as home_router
from domains.terminal.routes import router as terminal_router
from domains.calendar.routes import router as calendar_router
from domains.economy.routes import router as economy_router
from quant.routes import router as quant_router


# ==============================================================================
# MODELS PYDANTIC (para compatibilidade)
# ==============================================================================
class BatchIndicadoresRequest(BaseModel):
    codes: List[int]
    view_type: str = "mensal"



# ==============================================================================
# INICIALIZAÇÃO DO APP
# ==============================================================================
app = FastAPI(
    title=settings.API_TITLE,
    version=settings.API_VERSION,
    description="API do Painel Macro - Arquitetura por Domínio",
    docs_url="/docs" if settings.DEBUG else None,  # Desabilita Swagger em prod
    redoc_url="/redoc" if settings.DEBUG else None
)

# CORS - Restrito a domínios autorizados
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],  # Restringe métodos
    allow_headers=["Content-Type", "Authorization", "X-API-Key", "X-Requested-With"],
)

# Security Middlewares (ordem importa: primeiro a entrar, último a sair)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(APIProtectionMiddleware)
print("[SECURITY] API Protection ATIVADO (Origin + X-Requested-With)")

# Rate Limiting (pode ser desabilitado via env para testes)
if settings.RATE_LIMIT_ENABLED:
    app.add_middleware(RateLimitMiddleware)
    print("[SECURITY] Rate Limiting ATIVADO")


# ==============================================================================
# REGISTRO DE ROUTERS
# ==============================================================================
app.include_router(home_router)
app.include_router(terminal_router)
app.include_router(calendar_router)
app.include_router(economy_router)
app.include_router(quant_router)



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
        from domains.economy.brazil.etl_master import run_etl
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

def warmup_cache():
    """Roda consultas pesadas para aquecer o cache (Thread-safe)."""
    import threading
    
    def _run_warmup():
        try:
            print("[CACHE] 0/3 - Iniciando aquecimento em background...")
            
            # 1. Sinais de Mercado
            print("[CACHE] 1/3 - Aquecendo Sinais de Mercado (Pode demorar ~20s)...")
            from domains.terminal.sinais_mercado import gerar_sinais_mercado
            gerar_sinais_mercado()
            print("[CACHE] 2/3 - Sinais OK.")
            
            # 2. TODAS as Séries Econômicas (Cache Total)
            print("[CACHE] 2.5/3 - Carregando TODO o Banco de Dados de Economia (Background)...")
            from domains.economy.brazil.service import BrazilEconomyService
            from config.database import engine
            from sqlalchemy import text
            from concurrent.futures import ThreadPoolExecutor
            
            # Verifica se engine está disponível
            if engine is None:
                print("[CACHE] AVISO: Engine não disponível, pulando aquecimento de séries.")
                print("[CACHE] 3/3 - Aquecimento parcial concluído (apenas sinais).")
                return
            
            # 1. Busca lista de todos os códigos disponíveis
            with engine.connect() as conn:
                # Busca codes que realmente têm dados
                codes = conn.execute(text("SELECT DISTINCT series_code FROM economic_data")).scalars().all()
            
            total_series = len(codes)
            print(f"[CACHE] Encontradas {total_series} séries para cachear.")
            
            # 2. Carrega em paralelo (IO-bound, então Threading ajuda muito)
            # Usa 5 workers para não saturar o banco, mas acelerar 5x
            # CORREÇÃO: Usa get_indicadores que é a função real da API
            def load_series(code):
                try:
                    BrazilEconomyService.get_indicadores(code=code)
                    return 1
                except:
                    return 0

            with ThreadPoolExecutor(max_workers=5) as executor:
                list(executor.map(load_series, codes))
            
            print(f"[CACHE] 3/3 - Aquecimento TOTAL Concluído! ({total_series} indicadores na memória RAM)")
        except Exception as e:
            print(f"[CACHE] Falha no aquecimento: {e}")

    # Roda em thread separada para não travar o boot
    threading.Thread(target=_run_warmup, daemon=True).start()


# ==============================================================================
# STARTUP
# ==============================================================================
# ==============================================================================
# STARTUP
# ==============================================================================
@app.on_event("startup")
async def startup():
    """Executa na inicialização do servidor."""
    settings.validate()
    print(f"[OK] {settings.API_TITLE} v{settings.API_VERSION} iniciado")
    
    # Inicia Scheduler
    try:
        from datetime import datetime, timedelta
        
        # Jobs recorrentes
        scheduler.add_job(scheduled_etl, 'cron', hour=settings.ETL_HOUR, minute=settings.ETL_MINUTE, timezone='America/Sao_Paulo')
        scheduler.add_job(keep_alive, 'interval', minutes=settings.KEEP_ALIVE_MINUTES)
        scheduler.add_job(scheduled_calendar, 'interval', minutes=settings.CALENDAR_UPDATE_MINUTES)
        
        # Aquecimento de Cache (Diário após expiração + Na partida)
        scheduler.add_job(warmup_cache, 'cron', hour=6, minute=5, timezone='America/Sao_Paulo')
        scheduler.add_job(warmup_cache, 'date', run_date=datetime.now() + timedelta(seconds=10))
        
        scheduler.start()
        print("[SCHEDULER] Agendador iniciado com Jobs de Aquecimento")
        
        # Inicia Coletor de Mercado (Terminal/YFinance/News)
        # Roda em scheduler próprio dentro do módulo
        from domains.terminal.coletor_diario import initialize_updater
        initialize_updater()
        print("[TERMINAL] Coletor de Mercado iniciado (30s intervalo)")
        
    except Exception as e:
        print(f"[ERROR] Scheduler start: {e}")


# ==============================================================================
# COMPATIBILIDADE: Mantém rotas antigas funcionando enquanto migra
# ==============================================================================
# TODO: Remover após migração completa do frontend para novas rotas

# Redirect para manter compatibilidade com frontend antigo
@app.get("/api/indicadores")
async def compat_indicadores(
    code: int = None,
    periodo: str = "all",
    start_date: str = None,
    end_date: str = None,
    agrupamento: str = None
):
    """Compatibilidade: Redireciona para nova rota Brasil."""
    from domains.economy.brazil.service import BrazilEconomyService
    return BrazilEconomyService.get_indicadores(
        code=code,
        periodo=periodo,
        start_date=start_date,
        end_date=end_date,
        agrupamento=agrupamento
    )

@app.get("/api/recessoes")
async def compat_recessoes():
    """Compatibilidade: Redireciona para nova rota Brasil."""
    from domains.economy.brazil.service import BrazilEconomyService
    return BrazilEconomyService.get_recessoes()

@app.post("/api/indicadores/batch")
async def compat_indicadores_batch(request: BatchIndicadoresRequest):
    """Compatibilidade: Batch request para múltiplos indicadores."""
    from domains.economy.brazil.service import BrazilEconomyService
    from config.security import validate_code
    
    # Validação de segurança
    codes_safe = [validate_code(c) for c in request.codes if validate_code(c) is not None]
    
    if not codes_safe:
        return {"status": "error", "message": "Nenhum código válido furnecido"}
    
    return BrazilEconomyService.get_indicadores_batch(
        codes=codes_safe,
        view_type=request.view_type
    )

@app.get("/api/scatter-annual")
async def compat_scatter_annual(
    x_column: str = None,
    y_column: str = None
):
    """Compatibilidade: Redireciona para nova rota Brasil - Dados de Dispersão."""
    from domains.economy.brazil.service import BrazilEconomyService
    return BrazilEconomyService.get_scatter_annual(
        x_column=x_column,
        y_column=y_column
    )

@app.get("/api/scatter-monthly")
async def compat_scatter_monthly(
    x_code: int = None,
    y_code: int = None
):
    """Compatibilidade: Dados de dispersão mensal - cruza dois indicadores."""
    from domains.economy.brazil.service import BrazilEconomyService
    if x_code is None or y_code is None:
        return {"status": "error", "message": "x_code e y_code são obrigatórios"}
    return BrazilEconomyService.get_scatter_monthly(
        x_code=x_code,
        y_code=y_code
    )





# ==============================================================================
# COMPATIBILIDADE: Rotas Econometrics (Lab Econométrico)
# ==============================================================================
# Frontend chama /api/econometrics/* mas backend usa /quant/*

from quant.schemas import (
    HPFilterRequest, GrangerRequest, GarchRequest, VarIrfRequest, PCARequest
)
from quant.service import QuantService

@app.post("/api/econometrics/hp_filter")
async def compat_hp_filter(req: HPFilterRequest):
    """Compatibilidade: HP Filter."""
    return QuantService.hp_filter(req.code, req.lamb)

@app.post("/api/econometrics/granger")
async def compat_granger(req: GrangerRequest):
    """Compatibilidade: Granger Causality."""
    return QuantService.granger_test(req.target_code, req.predictor_code, req.max_lag)

@app.post("/api/econometrics/garch")
async def compat_garch(req: GarchRequest):
    """Compatibilidade: GARCH Volatility."""
    return QuantService.garch(req.code)

@app.post("/api/econometrics/var_irf")
async def compat_var_irf(req: VarIrfRequest):
    """Compatibilidade: VAR Impulse Response."""
    return QuantService.var_irf(req.codes, req.shock_idx, req.response_idx, req.periods)

@app.post("/api/econometrics/pca")
async def compat_pca(req: PCARequest):
    """Compatibilidade: PCA Analysis."""
    return QuantService.pca(req.codes)


# ==============================================================================
# COMPATIBILIDADE: Rotas Quant Pipeline (/api/quant/*)
# ==============================================================================
# Frontend chama /api/quant/* mas router usa /quant/*

from quant.schemas import (
    DiagnosticsRequest, StructuralBreaksRequest, DifferencingRequest,
    CointegrationRequest, VECMRequest, VARDiffRequest,
    LocalProjectionsRequest, PassThroughRequest, MarkovSwitchingRequest,
    ValidationRequest, ResidualDiagnosticsRequest
)

@app.post("/api/quant/diagnostics")
async def compat_diagnostics(req: DiagnosticsRequest):
    """Compatibilidade: Phase 1 - Diagnostics."""
    return await QuantService.diagnostics(req.code, req.view_mode)

@app.post("/api/quant/structural-breaks")
async def compat_structural_breaks(req: StructuralBreaksRequest):
    """Compatibilidade: Phase 1 - Structural Breaks."""
    return QuantService.structural_breaks(req.code, req.min_segment)

@app.post("/api/quant/differencing")
async def compat_differencing(req: DifferencingRequest):
    """Compatibilidade: Phase 1 - Differencing."""
    return QuantService.differencing(req.code, req.d)

@app.post("/api/quant/cointegration")
async def compat_cointegration(req: CointegrationRequest):
    """Compatibilidade: Phase 2 - Cointegration."""
    return QuantService.cointegration(req.codes, req.k_ar_diff)

@app.post("/api/quant/vecm")
async def compat_vecm(req: VECMRequest):
    """Compatibilidade: Phase 2 - VECM."""
    return QuantService.vecm(req.codes, req.k_ar_diff, req.coint_rank)

@app.post("/api/quant/var-diff")
async def compat_var_diff(req: VARDiffRequest):
    """Compatibilidade: Phase 2 - VAR Diff."""
    return QuantService.var_diff(req.codes, req.maxlags)

@app.post("/api/quant/local-projections")
async def compat_local_projections(req: LocalProjectionsRequest):
    """Compatibilidade: Phase 3 - Local Projections."""
    return QuantService.local_projections(req.codes, req.shock_code, req.response_code, req.horizons)

@app.post("/api/quant/pass-through")
async def compat_pass_through(req: PassThroughRequest):
    """Compatibilidade: Phase 3 - Pass Through."""
    return QuantService.pass_through(req.base_code, req.response_code, req.shock_pct, req.periods)

@app.post("/api/quant/markov-switching")
async def compat_markov_switching(req: MarkovSwitchingRequest):
    """Compatibilidade: Phase 3 - Markov Switching."""
    return QuantService.markov_switching(req.code, req.k_regimes, req.order)

@app.post("/api/quant/validate")
async def compat_validate(req: ValidationRequest):
    """Compatibilidade: Phase 4 - Validation."""
    return QuantService.validate(req.code, req.model_type, req.test_size, req.view_mode)

@app.post("/api/quant/residual-diagnostics")
async def compat_residual_diagnostics(req: ResidualDiagnosticsRequest):
    """Compatibilidade: Phase 4 - Residual Diagnostics."""
    return QuantService.residual_diagnostics(req.residuals)


# ==============================================================================
# EXECUÇÃO DIRETA
# ==============================================================================
if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 10000))
    print(f"[INFO] Iniciando servidor na porta {port}")
    uvicorn.run(app, host="0.0.0.0", port=port)

