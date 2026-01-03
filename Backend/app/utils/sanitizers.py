import numpy as np
import pandas as pd
from typing import Any

def sanitize_for_json(obj: Any) -> Any:
    """
    Recursively convert numpy/pandas types to Python native types for JSON serialization.
    Handles numpy bools, integers, floats, arrays, and Pandas Series/DataFrames.
    """
    if isinstance(obj, dict):
        return {k: sanitize_for_json(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize_for_json(v) for v in obj]
    
    # Numpy Integers
    elif isinstance(obj, (np.integer, int)): 
        return int(obj)
    
    # Numpy Floats
    elif isinstance(obj, (np.floating, float)):
        return float(obj)
    
    # Numpy Arrays
    elif isinstance(obj, (np.ndarray,)): 
        return sanitize_for_json(obj.tolist())
    
    # Pandas Series
    elif isinstance(obj, pd.Series):
        return sanitize_for_json(obj.tolist())
    
    # Pandas DataFrame
    elif isinstance(obj, pd.DataFrame):
        return sanitize_for_json(obj.to_dict(orient='records'))
    
    # Missing Values
    elif pd.isna(obj):
        return None
        
    # Bulletproof fallback for unknown types (e.g. pd.Timestamp, custom objects)
    # If it's a primitive, return it. If not, stringify it.
    if isinstance(obj, (str, int, float, bool, type(None))):
        return obj
        
    return str(obj)
