from pydantic import BaseModel, Field
from typing import Optional, Literal

class ValidationRequest(BaseModel):
    code: int = Field(..., description="SGS Series Code")
    model_type: Literal['arima', 'sarima', 'prophet'] = Field(default='arima')
    test_size: int = Field(default=12, ge=1, le=60)
    transform: Optional[str] = None
