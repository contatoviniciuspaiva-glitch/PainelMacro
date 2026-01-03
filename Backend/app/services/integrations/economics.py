import pandas as pd
from sqlalchemy import text
from app.db.session import engine

class EconomicsRepository:
    """
    Repository for fetching economic data from the database.
    """
    
    @staticmethod
    def get_series_data(code: int) -> pd.Series:
        """
        Fetches time series from DB and returns as pd.Series.
        """
        if not engine:
             raise Exception("Database engine not connected")
        
        query = text("""
            SELECT date, value 
            FROM economic_data 
            WHERE series_code = :code 
            ORDER BY date ASC
        """)
        
        try:
            with engine.connect() as conn:
                df = pd.read_sql(query, conn, params={"code": code})
            
            if df.empty:
                return pd.Series()
                
            df['date'] = pd.to_datetime(df['date'])
            df.set_index('date', inplace=True)
            return df['value']
            
        except Exception as e:
            print(f"[ERROR] Failed to fetch series {code}: {e}")
            return pd.Series()
