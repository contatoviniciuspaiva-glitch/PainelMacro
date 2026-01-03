"""
================================================================================
DOMAINS/ECONOMY/BRAZIL/SERVICE.PY - Lógica de Economia Brasil
================================================================================

RESPONSABILIDADE:
-----------------
Implementa a lógica de negócio para indicadores econômicos do Brasil.
"""

import pandas as pd
from sqlalchemy import text
from fastapi import HTTPException

from config.database import engine


class BrazilEconomyService:
    """Serviço para operações de economia do Brasil."""
    
    @staticmethod
    def get_indicadores(
        code: int = None,
        periodo: str = "all",
        start_date: str = None,
        end_date: str = None,
        agrupamento: str = None
    ) -> dict:
        """Retorna indicadores econômicos do Brasil."""
        
        if not engine:
            return {"status": "error", "message": "Conexão SQL não configurada."}
        
        try:
            # --- MODO MENU ---
            if code is None:
                query = text("""
                    SELECT DISTINCT series_code, display_name, category, unit 
                    FROM series_metadata 
                    ORDER BY category, display_name
                """)
                with engine.connect() as conn:
                    result = conn.execute(query).fetchall()
                return {
                    "status": "success", 
                    "data": [
                        {"codigo": r.series_code, "nome": r.display_name, "categoria": r.category} 
                        for r in result
                    ]
                }
            
            # --- MODO GRÁFICO ---
            query = text("""
                SELECT e.date, e.value, e.mom, e.yoy, e.acum_12m, e.ytd, 
                       e.three_month_annualized, e.six_month_annualized,
                       m.unit, m.display_name, m.category
                FROM economic_data e
                JOIN series_metadata m ON e.series_code = m.series_code
                WHERE e.series_code = :code 
                ORDER BY e.date ASC
            """)
            
            with engine.connect() as conn:
                df = pd.read_sql(query, conn, params={"code": code})
            
            if df.empty:
                return {"status": "success", "data": []}
            
            df['date'] = pd.to_datetime(df['date'])
            
            # --- FILTRO DE DATA ---
            if start_date:
                df = df[df['date'] >= pd.to_datetime(start_date)]
            
            if end_date:
                df = df[df['date'] <= pd.to_datetime(end_date)]
            elif periodo != "all":
                data_fim = df['date'].max()
                if pd.notna(data_fim):
                    if periodo == "1y":
                        data_inicio = data_fim - pd.DateOffset(years=1)
                    elif periodo == "5y":
                        data_inicio = data_fim - pd.DateOffset(years=5)
                    elif periodo == "ytd":
                        data_inicio = pd.Timestamp(f"{data_fim.year}-01-01")
                    else:
                        data_inicio = df['date'].min()
                    df = df[df['date'] >= data_inicio]
            
            # --- AGRUPAMENTO ---
            if agrupamento and agrupamento != 'M':
                df.set_index('date', inplace=True)
                is_rate = 'percent' in str(df['unit'].iloc[0] or '').lower()
                agg_method = 'mean' if is_rate else 'last'
                
                df = df.resample(agrupamento).agg({
                    'value': agg_method,
                    'mom': 'sum',
                    'yoy': 'last',
                    'acum_12m': 'last',
                    'ytd': 'last',
                    'unit': 'first',
                    'display_name': 'first',
                    'category': 'first'
                }).dropna(subset=['value']).reset_index()
            
            # --- PREPARAR JSON ---
            df = df.replace({pd.NA: None, float('nan'): None})
            dados = df.to_dict(orient="records")
            for d in dados:
                if isinstance(d.get('date'), pd.Timestamp):
                    d['data'] = d['date'].strftime("%Y-%m-%d")
                    del d['date']
            
            return {"status": "success", "data": dados}
        
        except Exception as e:
            print(f"[ERROR] Get indicadores: {e}")
            return {"status": "error", "message": str(e)}
    
    @staticmethod
    def get_recessoes() -> dict:
        """Retorna períodos de recessão CODACE."""
        if not engine:
            return {"status": "error", "message": "Conexão SQL não configurada."}
        
        try:
            query = text("SELECT * FROM recessoes ORDER BY data_inicio")
            with engine.connect() as conn:
                result = conn.execute(query).fetchall()
            
            return {
                "status": "success",
                "data": [dict(row._mapping) for row in result]
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}
    
    @staticmethod
    def force_update() -> dict:
        """Força execução do ETL."""
        try:
            from etl_master import run_etl
            print("[INFO] Iniciando atualização manual do ETL Master...")
            run_etl()
            return {"status": "sucesso", "mensagem": "Dados econômicos atualizados!"}
        except Exception as e:
            return {"status": "erro", "mensagem": str(e)}
