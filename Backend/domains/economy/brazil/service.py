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
    def get_indicadores_batch(codes: list, view_type: str = "mensal") -> dict:
        """
        Wrapper que normaliza os códigos antes de chamar a função cacheada.
        Ordena a lista para garantir cache hit independente da ordem de entrada.
        """
        if not codes:
            return {"status": "error", "message": "Parâmetros inválidos"}
        
        # CRITICAL: Ordena E converte para tuple (hashable) ANTES de chamar a função cacheada
        sorted_codes = tuple(sorted(codes))
        return BrazilEconomyService._get_indicadores_batch_cached(sorted_codes, view_type)
    
    @staticmethod
    @daily_cache
    def _get_indicadores_batch_cached(codes: tuple, view_type: str = "mensal") -> dict:
        """
        Implementação real cacheada. Recebe tuple ordenada de códigos.
        """
        if not engine:
            return {"status": "error", "message": "Parâmetros inválidos"}
        
        try:
            # Query otimizada: WHERE IN ao invés de múltiplas queries
            codes_str = ','.join(str(c) for c in codes)
            query = text(f"""
                SELECT date, series_code, value, mom, yoy, acum_12m,
                       three_month_annualized, six_month_annualized
                FROM economic_data 
                WHERE series_code IN ({codes_str})
                ORDER BY series_code, date ASC
            """)
            
            with engine.connect() as conn:
                df = pd.read_sql(query, conn)
            
            if df.empty:
                return {"status": "success", "data": {}}
            
            df['date'] = pd.to_datetime(df['date'])
            
            # Agrupar por código
            result = {}
            for code in codes:
                code_df = df[df['series_code'] == code].copy()
                
                if code_df.empty:
                    result[str(code)] = []
                    continue
                
                # Processar dados (mesma lógica do get_indicadores)
                code_df = code_df.replace({pd.NA: None, float('nan'): None})
                dados = code_df.to_dict(orient="records")
                
                # Converter datas para string
                for d in dados:
                    if isinstance(d.get('date'), pd.Timestamp):
                        d['data'] = d['date'].strftime("%Y-%m-%d")
                        del d['date']
                
                result[str(code)] = dados
            
            return {"status": "success", "data": result}
        
        except Exception as e:
            print(f"[ERROR] get_indicadores_batch: {e}")
            return {"status": "error", "message": "Erro ao processar batch"}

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
        """
        Retorna períodos de recessão CODACE.
        Lê do arquivo CSV local e computa os ranges de datas.
        """
        import os
        
        try:
            # Caminho do arquivo CSV
            csv_path = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'data', 'recessoes.csv')
            
            if not os.path.exists(csv_path):
                print(f"[WARN] get_recessoes: Arquivo não encontrado: {csv_path}")
                return {"status": "success", "data": []}
            
            # Ler CSV
            df = pd.read_csv(csv_path, sep=';', encoding='utf-8')
            
            # Mapear meses pt-BR para números
            meses = {
                'jan': '01', 'fev': '02', 'mar': '03', 'abr': '04',
                'mai': '05', 'jun': '06', 'jul': '07', 'ago': '08',
                'set': '09', 'out': '10', 'nov': '11', 'dez': '12'
            }
            
            # Converter "jan-00" para "2000-01-01"
            def parse_date(date_str):
                try:
                    parts = date_str.lower().split('-')
                    if len(parts) == 2:
                        mes = meses.get(parts[0], '01')
                        ano = int(parts[1])
                        # Assumir século 20/21
                        if ano >= 0 and ano <= 30:
                            ano = 2000 + ano
                        else:
                            ano = 1900 + ano
                        return f"{ano}-{mes}-01"
                except:
                    pass
                return None
            
            # Filtrar apenas períodos de recessão (Recessao == 1)
            df['date'] = df['Data'].apply(parse_date)
            recession_dates = df[df['Recessao'] == 1]['date'].dropna().tolist()
            
            if not recession_dates:
                return {"status": "success", "data": []}
            
            # Agrupar em ranges consecutivos (clusters)
            recession_dates = sorted(recession_dates)
            ranges = []
            current_start = recession_dates[0]
            prev_date = recession_dates[0]
            
            for i in range(1, len(recession_dates)):
                curr = recession_dates[i]
                # Se a diferença é maior que ~35 dias, novo cluster
                prev_dt = pd.to_datetime(prev_date)
                curr_dt = pd.to_datetime(curr)
                diff_days = (curr_dt - prev_dt).days
                
                if diff_days > 35:
                    # Fechar cluster anterior
                    ranges.append({
                        "data_inicio": current_start,
                        "data_fim": prev_date
                    })
                    current_start = curr
                
                prev_date = curr
            
            # Adicionar último cluster
            ranges.append({
                "data_inicio": current_start,
                "data_fim": prev_date
            })
            
            return {"status": "success", "data": ranges}
        
        except Exception as e:
            print(f"[ERROR] get_recessoes: {e}")
            import traceback
            traceback.print_exc()
            return {"status": "error", "message": "Erro ao buscar períodos de recessão."}
    
    @staticmethod
    @daily_cache
    def get_scatter_annual(x_column: str = None, y_column: str = None) -> dict:
        """
        Retorna dados da tabela analytics_scatter_annual para gráficos de dispersão.
        Dados são cacheados até 06:00 AM (igual aos outros indicadores).
        
        Args:
            x_column: Nome da coluna para eixo X (opcional)
            y_column: Nome da coluna para eixo Y (opcional)
        
        Returns:
            Lista de pontos {ano, valor_x, valor_y} ou todos os dados se colunas não especificadas
        """
        if not engine:
            return {"status": "error", "message": "Conexão SQL não configurada."}
        
        # Colunas válidas da tabela
        valid_columns = [
            'ibcbr_crescimento', 'ipca_anual', 'igpm_anual', 
            'desemprego_media', 'desemprego_variacao', 'caged_acumulado', 'fiscal_pib',
            'selic_media', 'commodities_var', 'inadimplencia_pf', 'varejo_crescimento', 'usd_variacao'
        ]
        
        try:
            # Se colunas específicas fornecidas, valida e retorna apenas elas
            if x_column and y_column:
                # Validar colunas para prevenir SQL injection
                if x_column not in valid_columns or y_column not in valid_columns:
                    return {"status": "error", "message": "Colunas inválidas"}
                
                query = text(f"""
                    SELECT ano, {x_column} as valor_x, {y_column} as valor_y
                    FROM analytics_scatter_annual
                    WHERE {x_column} IS NOT NULL AND {y_column} IS NOT NULL
                    ORDER BY ano ASC
                """)
            else:
                # Retorna todos os dados
                query = text("""
                    SELECT * FROM analytics_scatter_annual ORDER BY ano ASC
                """)
            
            with engine.connect() as conn:
                df = pd.read_sql(query, conn)
            
            if df.empty:
                return {"status": "success", "data": []}
            
            # Converter para lista de dicts
            df = df.replace({pd.NA: None, float('nan'): None})
            dados = df.to_dict(orient="records")
            
            return {"status": "success", "data": dados}
        
        except Exception as e:
            print(f"[ERROR] get_scatter_annual: {e}")
            return {"status": "error", "message": "Erro ao buscar dados de dispersão."}
    
    @staticmethod
    @daily_cache
    def get_scatter_monthly(x_code: int, y_code: int) -> dict:
        """
        Retorna dados para gráfico de dispersão mensal.
        Cruza dois indicadores por data para criar pontos (x, y).
        
        Args:
            x_code: Código do indicador para eixo X
            y_code: Código do indicador para eixo Y
        
        Returns:
            Lista de pontos {periodo, valor_x, valor_y}
        """
        if not engine:
            return {"status": "error", "message": "Conexão SQL não configurada."}
        
        try:
            # Query que cruza os dois indicadores pela data
            query = text("""
                SELECT 
                    TO_CHAR(x.date, 'YYYY-MM') AS periodo,
                    x.value AS valor_x,
                    y.value AS valor_y
                FROM economic_data x
                INNER JOIN economic_data y ON x.date = y.date
                WHERE x.series_code = :x_code 
                  AND y.series_code = :y_code
                  AND x.value IS NOT NULL 
                  AND y.value IS NOT NULL
                ORDER BY x.date ASC
            """)
            
            with engine.connect() as conn:
                df = pd.read_sql(query, conn, params={"x_code": x_code, "y_code": y_code})
            
            if df.empty:
                return {"status": "success", "data": []}
            
            # Converter para lista de dicts
            df = df.replace({pd.NA: None, float('nan'): None})
            dados = df.to_dict(orient="records")
            
            return {"status": "success", "data": dados}
        
        except Exception as e:
            print(f"[ERROR] get_scatter_monthly: {e}")
            return {"status": "error", "message": "Erro ao buscar dados de dispersão mensal."}
    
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

