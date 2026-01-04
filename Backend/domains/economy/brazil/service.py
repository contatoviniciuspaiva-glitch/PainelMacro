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
from shared.cache import daily_cache

@daily_cache
def _cached_fetch_series(code: int) -> dict:
    """Busca série do banco e retorna como dict (cacheado até 06:00)."""
    if not engine:
        return {}
    try:
        query = text("SELECT date, value FROM economic_data WHERE series_code = :code ORDER BY date ASC")
        with engine.connect() as conn:
            df = pd.read_sql(query, conn, params={"code": code})
        if df.empty:
            return {}
        df['date'] = pd.to_datetime(df['date'])
        return df.to_dict(orient='list')
    except Exception as e:
        print(f"[ERROR] _cached_fetch_series({code}): {e}")
        return {}



class BrazilEconomyService:
    """Serviço para operações de economia do Brasil."""
    
    @staticmethod
    @daily_cache
    def get_indicadores(
        code: int = None,
        periodo: str = "all",
        start_date: str = None,
        end_date: str = None,
        agrupamento: str = None
    ) -> dict:
        """Retorna indicadores econômicos do Brasil."""
        
        # Se todos os parâmetros forem padrão, cacheia. 
        # Se houver filtro de data específico, talvez não deva cachear ou cachear com chave completa.
        # caching.daily_cache já usa *args e **kwargs para chave.
        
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
            # Nota: series_metadata tem schema diferente no banco, buscando apenas de economic_data
            query = text("""
                SELECT date, value, mom, yoy, acum_12m,
                       three_month_annualized, six_month_annualized
                FROM economic_data 
                WHERE series_code = :code 
                ORDER BY date ASC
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
                # Usar 'last' como método padrão para agregação
                agg_method = 'last'
                
                agg_dict = {
                    'value': agg_method,
                    'mom': 'sum',
                    'yoy': 'last',
                    'acum_12m': 'last',
                }
                # Adicionar colunas opcionais se existirem
                if 'three_month_annualized' in df.columns:
                    agg_dict['three_month_annualized'] = 'last'
                if 'six_month_annualized' in df.columns:
                    agg_dict['six_month_annualized'] = 'last'
                    
                df = df.resample(agrupamento).agg(agg_dict).dropna(subset=['value']).reset_index()
            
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
            # Retorna mensagem genérica para não expor detalhes internos
            return {"status": "error", "message": "Erro ao processar requisição. Tente novamente."}

    @staticmethod
    def get_series_pandas(code: int) -> pd.Series:
        """
        Retorna uma pd.Series (DateIndex) com os valores do indicador.
        Uso interno para cálculos (ex: MarketSignalEngine).
        """
        data = _cached_fetch_series(code)
        
        if not data:
            return pd.Series(dtype=float)
            
        try:
            df = pd.DataFrame(data)
            df['date'] = pd.to_datetime(df['date'])
            df.set_index('date', inplace=True)
            return df['value'].astype(float)
        except Exception as e:
            print(f"[ERROR] get_series_pandas convert: {e}")
            return pd.Series(dtype=float)
    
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
            print(f"[ERROR] get_recessoes: {e}")
            return {"status": "error", "message": "Erro ao buscar períodos de recessão."}
    
    @staticmethod
    def force_update() -> dict:
        """Força execução do ETL."""
        try:
            from domains.economy.brazil.etl_master import run_etl
            print("[INFO] Iniciando atualização manual do ETL Master...")
            run_etl()
            return {"status": "sucesso", "mensagem": "Dados econômicos atualizados!"}
        except Exception as e:
            print(f"[ERROR] force_update: {e}")
            return {"status": "erro", "mensagem": "Erro ao executar atualização. Contate o suporte."}

