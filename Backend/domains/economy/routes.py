"""
================================================================================
DOMAINS/ECONOMY/ROUTES.PY - Router Agregador de Economia
================================================================================

RESPONSABILIDADE:
-----------------
Agrega rotas de todos os países da aba Economia.
Para adicionar um novo país, basta incluir seu router aqui.

EXEMPLO DE EXPANSÃO:
--------------------
from domains.economy.usa import routes as usa_routes
router.include_router(usa_routes.router)
"""

from fastapi import APIRouter

# Importa routers de países
from domains.economy.brazil import routes as brazil_routes

# Router principal de economia
router = APIRouter(prefix="/economy", tags=["Economy"])

# Inclui sub-routers por país
router.include_router(brazil_routes.router)

# Para adicionar EUA no futuro:
# from domains.economy.usa import routes as usa_routes
# router.include_router(usa_routes.router)
