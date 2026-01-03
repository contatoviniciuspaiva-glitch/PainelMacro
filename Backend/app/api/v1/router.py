from fastapi import APIRouter
from app.api.v1.endpoints import quant

api_router = APIRouter()
api_router.include_router(quant.router, prefix="/quant", tags=["quant"])
