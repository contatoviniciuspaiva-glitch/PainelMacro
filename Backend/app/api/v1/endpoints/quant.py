from fastapi import APIRouter, HTTPException, BackgroundTasks
from app.schemas.quant import ValidationRequest
from app.services.quant.model import ForecastingService
from app.services.integrations.economics import EconomicsRepository
from app.utils.sanitizers import sanitize_for_json
import concurrent.futures
import asyncio

router = APIRouter()
loop = asyncio.get_event_loop()
executor = concurrent.futures.ThreadPoolExecutor(max_workers=5)

def run_validation_sync(req: ValidationRequest):
    """Sync wrapper for CPU-intensive backtest"""
    try:
        # 1. Fetch Data
        series = EconomicsRepository.get_series_data(req.code)
        
        if series.empty:
            return {"error": "Series data not found", "error_code": 404}
            
        # 2. Run Backtest
        result = ForecastingService.run_backtest(
            series, 
            model_type=req.model_type, 
            test_size=req.test_size
        )
        
        return result
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"error": str(e), "error_code": 500}

@router.post("/validate")
async def validate_model(req: ValidationRequest):
    """
    Endpoints for model validation (Backtesting).
    Offloads CPU-intensive work to thread pool.
    """
    try:
        # Run in thread pool to avoid blocking async event loop
        result = await loop.run_in_executor(executor, run_validation_sync, req)
        
        if isinstance(result, dict) and 'error' in result:
             status = result.get('error_code', 500)
             if status == 404:
                 raise HTTPException(status_code=404, detail=result['error'])
             # If it's a generic error but we handled it, we might return 400 or 500
             if 'error_code' in result and result['error_code'] >= 400:
                  raise HTTPException(status_code=result['error_code'], detail=result['error'])
        
        return sanitize_for_json(result)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
