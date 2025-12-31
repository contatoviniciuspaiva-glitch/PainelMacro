import sys
import os
print(f"🐍 Python Backend is running!")
print(f"📂 Executable: {sys.executable}")
print(f"📂 CWD: {os.getcwd()}")
try:
    import uvicorn
    print("✅ Uvicorn module found.")
except ImportError:
    print("❌ Uvicorn module NOT found. Asking pip to install it...")
    os.system(f"{sys.executable} -m pip install uvicorn fastapi")
    import uvicorn

import time
import json
from dotenv import load_dotenv

# Força o carregamento do .env na pasta do script
basedir = os.path.abspath(os.path.dirname(__file__))
env_path = os.path.join(basedir, '.env')
load_dotenv(env_path)

print(f"📂 Tentando carregar .env de: {env_path}") # Log de debug
print(f"🔑 SUPABASE_URL encontrada? {'Sim' if os.environ.get('SUPABASE_URL') else 'Não'}") # Log de debug
import requests
import pandas as pd 
# IMPORTANTE: Certifique-se de que o arquivo anterior foi salvo como 'etl_master.py'
import etl_master 
from datetime import datetime
from typing import Optional, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from apscheduler.schedulers.background import BackgroundScheduler

# --- IMPORTS DO SUPABASE ---
from supabase import create_client, Client

# --- IMPORTS NECESSÁRIOS PARA O SQL ---
from sqlalchemy import create_engine, text

# --- IMPORTAÇÕES LOCAIS ---
from updater import cache, fetch_market_data, get_fed_radar_logic, get_news_radar_logic
from econometrics_engine import MacroSanitizer, EconometricModels, ForecastingModels
from scraper_investing import get_investing_calendar
from data_sanitizer import DataSanitizer, create_sanitizer_with_ipca, get_transformation_summary
from market_signals import MarketSignalEngine
from insights_engine import InsightsEngine
from alpha_hunter import AlphaHunter
from stress_testing import stress_engine, SENSITIVITY_MATRIX

# ==============================================================================
# CONFIGURAÇÃO SUPABASE (CLIENTE API + ENGINE SQL)
# ==============================================================================
# Remove espaços e aspas extras que podem causar erro de "Invalid URL"
SUPABASE_URL = os.environ.get("SUPABASE_URL", "").strip().replace("'", "").replace('"', "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "").strip().replace("'", "").replace('"', "")

supabase = None
if SUPABASE_URL and SUPABASE_KEY:
    try:
        if not SUPABASE_URL.startswith("http"):
             print(f"⚠️ AVISO: A URL do Supabase parece inválida (sem http): {SUPABASE_URL[:10]}...")

        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        print("✅ Supabase API conectado com sucesso!")
    except Exception as e:
        print(f"⚠️ Erro ao configurar Supabase API: {e}")
else:
    print("⚠️ Variáveis SUPABASE_URL ou SUPABASE_KEY não encontradas.")

# Engine SQL (Mantendo a configuração robusta para PgBouncer/Porta 6543)
SUPABASE_DB_URL = os.environ.get("SUPABASE_DB_URL") 
engine = None

if SUPABASE_DB_URL:
    try:
        engine = create_engine(
            SUPABASE_DB_URL,
            pool_pre_ping=True, 
            pool_recycle=300,   
            connect_args={
                "prepare_threshold": None, 
                "connect_timeout": 10
            }
        )
        print("✅ Engine SQLAlchemy conectado com sucesso (Modo Pooler)!")
    except Exception as e:
        print(f"⚠️ Erro ao configurar Engine SQL: {e}")
else:
    print("⚠️ Variável SUPABASE_DB_URL não encontrada.")

# ==============================================================================
# CONFIGURAÇÃO DA API
# ==============================================================================
app = FastAPI(title="Market Dashboard Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class MorningCallItem(BaseModel):
    titulo: str
    data: str
    html_content: str

# ==============================================================================
# AGENDADORES (ETL MASTER + MANUTENÇÃO)
# ==============================================================================
scheduler = BackgroundScheduler()

# 1. ETL Master (Dados Econômicos) - Roda 05:00 AM (Brasília)
# Substituindo o antigo etl_atividade pelo novo etl_master
scheduler.add_job(
    etl_master.run_etl, 
    'cron', 
    hour=5, 
    minute=0, 
    timezone='America/Sao_Paulo'
)

# 2. Manutenção / Ping (A cada 14 min para não hibernar no Render Grátis)
def keep_alive():
    try:
        url = "https://api-painel-invest.onrender.com/" 
        response = requests.get(url)
        print(f"💓 Ping de manutenção: {response.status_code}")
    except Exception as e:
        print(f"⚠️ Erro no ping: {e}")

scheduler.add_job(keep_alive, 'interval', minutes=14)

# 3. Calendário Econômico (A cada 1 hora)
def check_and_update_calendar_job():
    check_and_update_calendar()

scheduler.add_job(check_and_update_calendar_job, 'interval', minutes=60)

scheduler.start()
print("⏰ Agendador Global iniciado.")

# ==============================================================================
# ROTA: ATUALIZAÇÃO: RECESSÕES
# ==============================================================================
def load_recessions_csv(engine):
    print("📉 Processando Arquivo de Recessões...")
    
    file_path = 'recessoes.csv' 
    
    if not os.path.exists(file_path):
        print(f"⚠️ Arquivo {file_path} não encontrado na raiz. Pulei essa etapa.")
        return

    try:
        # ==========================================================
        # 1. TENTATIVA DE LEITURA (BLOCO TRY/EXCEPT)
        # ==========================================================
        try:
            df = pd.read_csv(file_path, sep=';', encoding='utf-8')
        except UnicodeDecodeError:
            # Se falhar UTF-8, tenta o formato do Windows (CP1252)
            df = pd.read_csv(file_path, sep=';', encoding='cp1252')

        # Normaliza nomes das colunas
        df.columns = [c.strip() for c in df.columns]

        # Identifica colunas
        cols = [c for c in df.columns if 'Data' in c or 'Recess' in c]
        if len(cols) < 2:
            print("⚠️ Colunas 'Data' e 'Recessão' não encontradas ou mal formatadas.")
            return

        data_col = [c for c in cols if 'Data' in c][0]
        rec_col = [c for c in cols if 'Recess' in c][0]

        # ==========================================================
        # 2. TRATAMENTO DE DATA
        # ==========================================================
        mapa_meses = {
            'jan': '01', 'fev': '02', 'mar': '03', 'abr': '04', 'mai': '05', 'jun': '06',
            'jul': '07', 'ago': '08', 'set': '09', 'out': '10', 'nov': '11', 'dez': '12',
            'Jan': '01', 'Fev': '02', 'Mar': '03', 'Abr': '04', 'Mai': '05', 'Jun': '06',
            'Jul': '07', 'Ago': '08', 'Set': '09', 'Out': '10', 'Nov': '11', 'Dez': '12'
        }

        def corrigir_data(data_str):
            try:
                parte_texto = str(data_str).strip().lower()[:3]
                ano_texto = str(data_str).strip().split('-')[-1]
                
                if len(ano_texto) == 2:
                    ano_int = int(ano_texto)
                    ano_completo = f"19{ano_texto}" if ano_int > 50 else f"20{ano_texto}"
                else:
                    ano_completo = ano_texto

                mes_num = mapa_meses.get(parte_texto)
                
                if mes_num:
                    return pd.to_datetime(f"{ano_completo}-{mes_num}-01")
                return pd.NaT
            except:
                return pd.NaT

        df['date_fixed'] = df[data_col].apply(corrigir_data)
        df = df.dropna(subset=['date_fixed'])
        
        if df.empty:
            print("❌ Erro: Nenhuma data válida identificada.")
            return

        df_final = pd.DataFrame()
        df_final['date'] = df['date_fixed']
        df_final['is_recession'] = pd.to_numeric(df[rec_col], errors='coerce').fillna(0).astype(int)

        with engine.connect() as conn:
            conn.execute(text("DELETE FROM recessions"))
            df_final.to_sql('recessions', conn, if_exists='append', index=False)
            conn.commit()
            
        print(f"✅ Histórico de Recessões importado: {len(df_final)} meses.")
        
    except Exception as e:
        print(f"❌ Erro crítico ao importar recessões: {e}")

# ==============================================================================
# ROTA: ECONOMIA / INDICADORES (DUAL MODE: MENU & CHART)
# ==============================================================================
@app.get("/api/indicadores")
def get_indicadores(
    code: int = None,
    periodo: str = "all",     # 1y, 5y, ytd, all
    start_date: str = None,   # Formato YYYY-MM-DD
    end_date: str = None,     # Formato YYYY-MM-DD
    agrupamento: str = None   # M, Q, Y
):
    if not engine:
        return {"status": "error", "message": "Conexão SQL não configurada."}

    try:
        # --- MODO MENU ---
        if code is None:
            # (Código do menu igual ao anterior...)
            query = text("SELECT DISTINCT series_code, display_name, category, unit FROM economic_data ORDER BY category, display_name")
            with engine.connect() as conn:
                result = conn.execute(query).fetchall()
            return {"status": "success", "data": [{"codigo": r.series_code, "nome": r.display_name, "categoria": r.category} for r in result]}

        # --- MODO GRÁFICO ---
        query = text("""
            SELECT date, value, mom, yoy, acum_12m, ytd, three_month_annualized, six_month_annualized, unit, display_name, category
            FROM economic_data 
            WHERE series_code = :code 
            ORDER BY date ASC
        """)
        
        with engine.connect() as conn:
            df = pd.read_sql(query, conn, params={"code": code})

        if df.empty: return {"status": "success", "data": []}

        df['date'] = pd.to_datetime(df['date'])

        # --- LÓGICA DE FILTRO DE DATA (AQUI MUDOU) ---
        # 1. Se o usuário mandou datas específicas (O "Range" de 7 meses)
        if start_date:
            df = df[df['date'] >= pd.to_datetime(start_date)]
        
        if end_date:
            df = df[df['date'] <= pd.to_datetime(end_date)]

        # 2. Se não mandou datas específicas, usa os atalhos (1y, 5y)
        elif periodo != "all":
            data_fim = df['date'].max()
            if pd.notna(data_fim):
                data_inicio = data_fim
                if periodo == "1y": data_inicio = data_fim - pd.DateOffset(years=1)
                elif periodo == "5y": data_inicio = data_fim - pd.DateOffset(years=5)
                elif periodo == "ytd": data_inicio = pd.Timestamp(f"{data_fim.year}-01-01")
                df = df[df['date'] >= data_inicio]

        # --- AGRUPAMENTO (Trimestral/Semestral) ---
        if agrupamento and agrupamento != 'M':
            df.set_index('date', inplace=True)
            # Regra inteligente: Taxas tiramos média, Fluxos nós somamos
            is_rate = 'percent' in str(df['unit'].iloc[0]) or 'level' in str(df['unit'].iloc[0])
            
            agg_method = 'mean' if is_rate else 'last' # Padrão seguro
            
            df = df.resample(agrupamento).agg({
                'value': agg_method,
                'mom': 'sum',         # Variação acumula
                'yoy': 'last',        # YoY é o fechamento
                'acum_12m': 'last',
                'ytd': 'last',
                'unit': 'first', 'display_name': 'first', 'category': 'first'
            }).dropna().reset_index()

        # PREPARAR JSON
        df = df.replace({pd.NA: None, float('nan'): None})
        dados = df.to_dict(orient="records")
        for d in dados:
            if isinstance(d['date'], pd.Timestamp):
                d['data'] = d['date'].strftime("%Y-%m-%d")
                del d['date']

        return {"status": "success", "data": dados}

    except Exception as e:
        return {"status": "error", "message": str(e)}

# ==============================================================================
# LÓGICA: CARREGAR MORNING CALL DO BANCO
# ==============================================================================
def load_morning_call_db():
    if not supabase: return

    print("📡 Buscando Morning Call no Banco de Dados...")
    try:
        response = supabase.table("morning_calls")\
            .select("*")\
            .order("created_at", desc=True)\
            .limit(1)\
            .execute()
        
        if response.data and len(response.data) > 0:
            ultimo = response.data[0]
            cache.morning_call = {
                "titulo": ultimo["titulo"],
                "data": ultimo["data_resumo"],
                "html_content": ultimo["html_content"]
            }
            print(f"✅ Morning Call recuperado: {ultimo['titulo']}")
        else:
            print("⚠️ Nenhum Morning Call encontrado no banco.")
            
    except Exception as e:
        print(f"❌ Erro ao conectar no Supabase: {e}")

# ==============================================================================
# LÓGICA: CALENDÁRIO ECONÔMICO
# ==============================================================================
CALENDAR_FILE = "calendar_cache.json"

def check_and_update_calendar():
    print("📅 Verificando atualização do Calendário Econômico...")
    try:
        should_update = False
        
        if not os.path.exists(CALENDAR_FILE):
            should_update = True
        else:
            timestamp = os.path.getmtime(CALENDAR_FILE)
            file_time = datetime.fromtimestamp(timestamp)
            now = datetime.now()
            hours_diff = (now - file_time).total_seconds() / 3600
            
            if file_time.date() != now.date() or hours_diff > 1.0:
                should_update = True

        if should_update:
            data = get_investing_calendar()
            if data:
                with open(CALENDAR_FILE, 'w', encoding='utf-8') as f:
                    json.dump(data, f, ensure_ascii=False, indent=4)
                print("✅ Calendário atualizado com sucesso!")
            else:
                print("⚠️ O scraper não retornou dados. Mantendo cache antigo.")
            
    except Exception as e:
        print(f"❌ Erro na verificação do calendário: {e}")

# --- EXECUÇÃO INICIAL ---
check_and_update_calendar() 
load_morning_call_db()      

# ==============================================================================
# ROTAS GERAIS DA API
# ==============================================================================

@app.get("/")
def home():
    return {"status": "online", "msg": "API Painel Invest Rodando 🚀 (Versão Data-First)"}

@app.post("/api/morning-call")
def receive_morning_call(item: MorningCallItem):
    # 1. Salva na Memória
    cache.morning_call = item.dict()
    
    # 2. Salva no Supabase
    if supabase:
        try:
            data_insert = {
                "titulo": item.titulo,
                "data_resumo": item.data,
                "html_content": item.html_content
            }
            supabase.table("morning_calls").insert(data_insert).execute()
            print(f"📝 Novo Morning Call salvo no Banco de Dados: {item.titulo}")
        except Exception as e:
            print(f"❌ Erro ao salvar no Supabase: {e}")

    return {"status": "sucesso", "msg": "Morning Call atualizado e salvo no banco"}

@app.get("/api/morning-call")
def get_morning_call():
    if hasattr(cache, 'morning_call') and cache.morning_call:
        return cache.morning_call
    
    if supabase:
        try:
            response = supabase.table("morning_calls")\
                .select("*")\
                .order("created_at", desc=True)\
                .limit(1)\
                .execute()
                
            if response.data and len(response.data) > 0:
                ultimo = response.data[0]
                dados_formatados = {
                    "titulo": ultimo["titulo"],
                    "data": ultimo["data_resumo"],
                    "html_content": ultimo["html_content"]
                }
                cache.morning_call = dados_formatados
                return dados_formatados
        except Exception as e:
            print(f"⚠️ Erro no fallback do banco: {e}")

    return {
        "titulo": "Aguardando Análise da IA",
        "data": datetime.now().strftime("%d/%m/%Y"),
        "html_content": "<p><i>O sistema está aguardando o processamento do Morning Call pelo N8N...</i></p>"
    }

@app.get("/painel")
@app.get("/api/market-data")
def get_painel():
    if cache.market_data and (time.time() - cache.market_last_update < 30):
        return cache.market_data
    
    try:
        data = fetch_market_data()
    except Exception as e:
        data = None

    if data:
        cache.market_data = data
        cache.market_last_update = time.time()
        return data
        
    if cache.market_data: 
        return cache.market_data
        
    raise HTTPException(status_code=503, detail="Dados de mercado indisponíveis")

@app.get("/api/radar-fed")
def get_fed():
    if cache.fed_data and (time.time() - cache.fed_last_update < 300):
        return cache.fed_data
        
    data = get_fed_radar_logic()
    if data:
        cache.fed_data = data
        cache.fed_last_update = time.time()
        return data

    if cache.fed_data: return cache.fed_data
    raise HTTPException(status_code=503, detail="Dados do FED indisponíveis")

@app.get("/api/news")
def get_news():
    if hasattr(cache, 'news_data') and cache.news_data and (time.time() - cache.news_last_update < 120):
        return cache.news_data
        
    news = get_news_radar_logic()
    
    if news is None or len(news) == 0:
        if hasattr(cache, 'news_data') and cache.news_data:
            return cache.news_data
        return [] 
        
    cache.news_data = news
    cache.news_last_update = time.time()
    return news

@app.get("/api/calendar")
def get_economic_calendar():
    if os.path.exists(CALENDAR_FILE):
        try:
            with open(CALENDAR_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            return data
        except Exception as e:
            return {"error": "Erro ao ler arquivo de calendário", "details": str(e)}
    
    return {"error": "Calendário ainda não disponível. O sistema está baixando os dados..."}

@app.get("/admin/forcar-atualizacao-bcb")
def force_update_bcb():
    try:
        print("Iniciando atualização manual do ETL Master...")
        etl_master.run_etl() 
        return {"status": "sucesso", "mensagem": "Dados Econômicos atualizados na tabela economic_data!"}
    except Exception as e:
        return {"status": "erro", "mensagem": str(e)}

# ==============================================================================
# ECONOMETRICS API ENDPOINTS
# ==============================================================================

def get_series_data(code: int) -> pd.Series:
    """Helper: Fetches time series from DB and returns as pd.Series"""
    if not engine:
        raise HTTPException(status_code=500, detail="Database engine not connected")
    
    query = text("""
        SELECT date, value 
        FROM economic_data 
        WHERE series_code = :code 
        ORDER BY date ASC
    """)
    
    with engine.connect() as conn:
        df = pd.read_sql(query, conn, params={"code": code})
    
    if df.empty:
        return pd.Series()
        
    df['date'] = pd.to_datetime(df['date'])
    df.set_index('date', inplace=True)
    return df['value']

class HPFilterRequest(BaseModel):
    code: int
    lamb: float = 14400

@app.post("/api/econometrics/hp_filter")
def api_hp_filter(req: HPFilterRequest):
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found or empty")
        
    try:
        # 1. Sanitize
        # Optional: Deflate if nominal? For now assuming simple usage
        
        # 2. Run Model
        result = EconometricModels.calculate_output_gap(series, req.lamb)
        
        # 3. Format Response
        df_res = pd.DataFrame(result)
        # Reset index to string for JSON
        df_res.index = df_res.index.strftime('%Y-%m-%d')
        return df_res.to_dict()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class GrangerRequest(BaseModel):
    target_code: int
    predictor_code: int
    max_lag: int = 6

@app.post("/api/econometrics/granger")
def api_granger(req: GrangerRequest):
    target = get_series_data(req.target_code)
    predictor = get_series_data(req.predictor_code)
    
    if target.empty or predictor.empty:
        raise HTTPException(status_code=404, detail="One or both series not found")
        
    try:
        # Sanitize: Make Stationary logic
        t_stat = MacroSanitizer.make_stationary(target)
        p_stat = MacroSanitizer.make_stationary(predictor)
        
        result = EconometricModels.detect_lead_lag(t_stat, p_stat, req.max_lag)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class VarIrfRequest(BaseModel):
    codes: list[int]
    shock_idx: int # Index in the codes list
    response_idx: int # Index in the codes list
    periods: int = 24

@app.post("/api/econometrics/var_irf")
def api_var_irf(req: VarIrfRequest):
    data_frames = []
    
    # Check bounds
    if req.shock_idx >= len(req.codes) or req.response_idx >= len(req.codes):
        raise HTTPException(status_code=400, detail="Index out of bounds")

    col_names = []
    for i, code in enumerate(req.codes):
        s = get_series_data(code)
        if s.empty: continue
        
        # Stationary transform is crucial for VAR
        s_stat = MacroSanitizer.make_stationary(s)
        s_stat.name = f"var_{i}" # Temp name for alignment
        data_frames.append(s_stat)
        col_names.append(f"var_{i}")

    if not data_frames:
        raise HTTPException(status_code=404, detail="No valid series found")

    df_multi = pd.concat(data_frames, axis=1, join='inner').dropna()
    
    if df_multi.empty:
        raise HTTPException(status_code=400, detail="Empty intersection of series dates")

    try:
        # Identify column names for shock/response based on temp names
        shock_col = f"var_{req.shock_idx}"
        resp_col = f"var_{req.response_idx}"
        
        result = EconometricModels.simulate_shock(
            df_multi, 
            shock_col=shock_col, 
            response_col=resp_col, 
            periods=req.periods
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class GarchRequest(BaseModel):
    code: int

@app.post("/api/econometrics/garch")
def api_garch(req: GarchRequest):
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found")
        
    try:
        # GARCH works on returns
        returns = MacroSanitizer.make_stationary(series, method='log_diff')
        vol = EconometricModels.measure_volatility_regime(returns)
        
        # Format
        if vol.empty:
             return {"error": "GARCH failed to converge"}
             
        # Convert Series to dict {date: val}
        vol.index = vol.index.strftime('%Y-%m-%d')
        return vol.to_dict()
    except Exception as e:
         raise HTTPException(status_code=500, detail=str(e))

class PCARequest(BaseModel):
    codes: list[int]

@app.post("/api/econometrics/pca")
def api_pca(req: PCARequest):
    data_frames = []
    for code in req.codes:
        s = get_series_data(code)
        if not s.empty:
            data_frames.append(s)
            
    if not data_frames:
        raise HTTPException(status_code=404, detail="No series data found")
        
    try:
        # Merge
        df_multi = pd.concat(data_frames, axis=1, join='inner').dropna()
        
        # PCA on levels or changes? Ideally levels for "Activity Index", 
        # but often stationary for rigorous analysis. 
        # User prompt suggested "Activity Index", usually done on standardized levels or YoY growth.
        # Let's assume standardizing levels (Sanitizer handles StandardScaler inside the model method)
        
        result = EconometricModels.generate_proprietary_index(df_multi)
        
        result.index = result.index.strftime('%Y-%m-%d')
        return result.to_dict()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================================
# FORECASTING API ENDPOINTS (Quant Lab - Projeções)
# ==============================================================================

class ARIMAForecastRequest(BaseModel):
    code: int
    periods: int = 12

@app.post("/api/forecast/arima")
def api_forecast_arima(req: ARIMAForecastRequest):
    """
    Gera previsão Auto-ARIMA com intervalos de confiança (Fan Chart).
    Retorna: forecast, lower, upper para períodos futuros.
    """
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found or empty")
    
    try:
        result = ForecastingModels.generate_forecast_arima(series, req.periods)
        
        # Verificar erro
        if 'error' in result.columns:
            raise HTTPException(status_code=400, detail=result['error'].iloc[0])
        
        # Converter índice para string para JSON e limpar NaN
        result.index = result.index.strftime('%Y-%m-%d')
        result = result.fillna(0)  # Substituir NaN por 0
        return result.to_dict()
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class DFMRequest(BaseModel):
    codes: list[int]
    k_factors: int = 1

@app.post("/api/forecast/dfm")
def api_dynamic_factor(req: DFMRequest):
    """
    Extrai fator dinâmico comum de múltiplas séries (Nowcasting).
    Útil para criar Índice de Atividade agregado.
    """
    data_frames = []
    for code in req.codes:
        s = get_series_data(code)
        if not s.empty:
            s.name = f"series_{code}"
            data_frames.append(s)
    
    if not data_frames:
        raise HTTPException(status_code=404, detail="No valid series found")
    
    try:
        # Merge séries
        df_multi = pd.concat(data_frames, axis=1, join='inner').dropna()
        
        if df_multi.empty:
            raise HTTPException(status_code=400, detail="No overlapping data between series")
        
        result = ForecastingModels.extract_dynamic_factor(df_multi, req.k_factors)
        
        # Verificar erro
        if 'error' in result.columns:
            raise HTTPException(status_code=400, detail=result['error'].iloc[0])
        
        result.index = result.index.strftime('%Y-%m-%d')
        return result.to_dict()
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class BacktestRequest(BaseModel):
    code: int
    model_type: str = "arima"
    test_size: int = 12

@app.post("/api/forecast/backtest")
def api_backtest(req: BacktestRequest):
    """
    Walk-Forward Validation: testa modelo contra últimos N meses.
    Retorna: actual, predicted, RMSE, MAPE, accuracy.
    """
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found or empty")
    
    try:
        result = ForecastingModels.run_backtest(series, req.model_type, req.test_size)
        
        if 'error' in result:
            raise HTTPException(status_code=400, detail=result['error'])
        
        # Limpar NaN de valores numéricos
        for key in ['actual', 'predicted']:
            if key in result and result[key]:
                result[key] = [0 if pd.isna(v) else v for v in result[key]]
        
        if 'rmse' in result and pd.isna(result['rmse']):
            result['rmse'] = 0
        if 'mape' in result and pd.isna(result['mape']):
            result['mape'] = 0
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class ScenarioRequest(BaseModel):
    code: int
    periods: int = 12
    shock_factor: float
    shock_type: str = "multiplicative"  # 'multiplicative' ou 'additive'
    scenario_name: str = "stress"
    cumulative_mode: bool = True  # Se True, calcula impacto acumulado para visualização

@app.post("/api/forecast/scenario")
def api_scenario(req: ScenarioRequest):
    """
    Gera previsão base e aplica choque de cenário.
    Retorna: forecast base + cenário estressado + dados acumulados (se cumulative_mode=True).
    """
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found or empty")
    
    try:
        # Primeiro gera forecast base
        base_forecast = ForecastingModels.generate_forecast_arima(series, req.periods)
        
        if 'error' in base_forecast.columns:
            raise HTTPException(status_code=400, detail=base_forecast['error'].iloc[0])
        
        # Aplica cenário estressado (choque sobre os valores brutos)
        result = ForecastingModels.apply_stress_scenario(
            base_forecast,
            req.shock_factor,
            req.shock_type,
            req.scenario_name
        )
        
        # Se modo acumulado ativado, calcular impacto composto (Boca de Jacaré)
        if req.cumulative_mode:
            base_series = result['forecast']
            stressed_series = result[f'forecast_{req.scenario_name}']
            
            cumulative = ForecastingModels.calculate_cumulative_impact(
                base_series,
                stressed_series
            )
            
            if 'error' not in cumulative.columns:
                result['cumulative_base'] = cumulative['cumulative_base']
                result['cumulative_stressed'] = cumulative['cumulative_stressed']
                result['spread_pp'] = cumulative['spread_pp']
        
        result.index = result.index.strftime('%Y-%m-%d')
        result = result.fillna(0)  # Substituir NaN por 0
        return result.to_dict()
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================================
# COMMERCIAL GRADE ENDPOINTS
# ==============================================================================

@app.get("/api/market-signals")
def api_market_signals():
    """
    Head-Up Display: Retorna sinais de mercado (Traffic Lights) para 4 pilares.
    
    O usuário sabe o "clima" do país em 5 segundos:
    - 🟢 Verde: Favorável
    - 🟡 Amarelo: Atenção
    - 🔴 Vermelho: Risco Alto
    """
    try:
        engine = MarketSignalEngine(get_series_data)
        return engine.get_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class InsightRequest(BaseModel):
    code: int
    indicator_name: Optional[str] = "Indicador"


@app.post("/api/insights")
def api_insights(req: InsightRequest):
    """
    Smart Insights: Gera texto explicativo automático para um indicador.
    
    Atua como "Analista IA" traduzindo estatísticas em linguagem acessível.
    """
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found")
    
    try:
        engine = InsightsEngine()
        insights = engine.generate_insights(
            series, 
            indicator_name=req.indicator_name
        )
        return {"insights": insights, "code": req.code}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class SanitizeRequest(BaseModel):
    code: int
    deflate: bool = True
    deseasonalize: bool = True
    treat_covid: bool = True


@app.post("/api/data/sanitize")
def api_sanitize_data(req: SanitizeRequest):
    """
    Data Refinery: Aplica protocolo de saneamento de dados.
    
    Transforma dados brutos em dados limpos para modelagem:
    - Deflação automática (IPCA)
    - Dessazonalização (STL)
    - Tratamento de outliers (COVID)
    """
    series = get_series_data(req.code)
    if series.empty:
        raise HTTPException(status_code=404, detail="Series not found")
    
    try:
        # Criar sanitizer com IPCA
        sanitizer = create_sanitizer_with_ipca(get_series_data)
        
        # Aplicar sanitização
        clean_series, metadata = sanitizer.sanitize(
            series,
            deflate=req.deflate,
            deseasonalize=req.deseasonalize,
            treat_covid=req.treat_covid
        )
        
        # Converter para resposta JSON
        result = {
            "original": {
                "data": series.dropna().to_dict(),
                "length": len(series.dropna())
            },
            "sanitized": {
                "data": clean_series.dropna().to_dict(),
                "length": len(clean_series.dropna())
            },
            "transformations": get_transformation_summary(metadata),
            "metadata": metadata
        }
        
        # Converter índices datetime para string
        result["original"]["data"] = {
            str(k): v for k, v in result["original"]["data"].items()
        }
        result["sanitized"]["data"] = {
            str(k): v for k, v in result["sanitized"]["data"].items()
        }
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



@app.post("/api/alpha-hunter")
async def api_alpha_hunter(file: str = None, series_name: str = "Minha Série"):
    """
    Alpha Hunter: Upload CSV e escaneia correlações com base BCB.
    
    Descobre quais indicadores macro antecedem ou explicam os dados do usuário.
    Retorna top correlações com lag e confiança.
    """
    if not file:
        raise HTTPException(status_code=400, detail="CSV content required")
    
    try:
        hunter = AlphaHunter(get_series_data)
        result = hunter.scan_from_csv(file, series_name)
        
        if 'error' in result:
            raise HTTPException(status_code=400, detail=result['error'])
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class AlphaHunterRequest(BaseModel):
    csv_content: str
    series_name: str = "Minha Série"


@app.post("/api/alpha-hunter/scan")
def api_alpha_hunter_scan(req: AlphaHunterRequest):
    """
    Alpha Hunter (JSON): Escaneia correlações via JSON request.
    """
    try:
        hunter = AlphaHunter(get_series_data)
        result = hunter.scan_from_csv(req.csv_content, req.series_name)
        
        if 'error' in result:
            raise HTTPException(status_code=400, detail=result['error'])
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- PORTFOLIO SIMULATOR ---

PORTFOLIO_PROFILES = {
    "conservador": {
        "name": "Conservador / Pós-fixado",
        "allocation": {"cdi": 0.6, "tesouro_ipca": 0.3, "fiis": 0.1},
        "sensitivities": {
            "selic": {"cdi": 1.0, "tesouro_ipca": -0.3, "fiis": -0.4},
            "ipca": {"cdi": 0.0, "tesouro_ipca": 0.8, "fiis": -0.2},
            "pib": {"cdi": 0.0, "tesouro_ipca": 0.1, "fiis": 0.3}
        }
    },
    "moderado": {
        "name": "Moderado / Balanceado",
        "allocation": {"cdi": 0.3, "tesouro_ipca": 0.2, "fiis": 0.2, "acoes": 0.3},
        "sensitivities": {
            "selic": {"cdi": 1.0, "tesouro_ipca": -0.3, "fiis": -0.4, "acoes": -0.3},
            "ipca": {"cdi": 0.0, "tesouro_ipca": 0.8, "fiis": -0.2, "acoes": -0.1},
            "pib": {"cdi": 0.0, "tesouro_ipca": 0.1, "fiis": 0.3, "acoes": 0.8}
        }
    },
    "arrojado": {
        "name": "Arrojado / Bolsa",
        "allocation": {"cdi": 0.1, "fiis": 0.2, "acoes": 0.5, "small_caps": 0.2},
        "sensitivities": {
            "selic": {"cdi": 1.0, "fiis": -0.4, "acoes": -0.3, "small_caps": -0.5},
            "ipca": {"cdi": 0.0, "fiis": -0.2, "acoes": -0.1, "small_caps": -0.2},
            "pib": {"cdi": 0.0, "fiis": 0.3, "acoes": 0.8, "small_caps": 1.2}
        }
    },
    "empresario_varejo": {
        "name": "Empresário / Varejo",
        "allocation": {"receita": 0.6, "custos": 0.2, "margem": 0.2},
        "sensitivities": {
            "selic": {"receita": -0.2, "custos": 0.3, "margem": -0.5},
            "ipca": {"receita": 0.8, "custos": 1.2, "margem": -0.4},
            "pib": {"receita": 1.0, "custos": 0.3, "margem": 0.7},
            "desemprego": {"receita": -0.5, "custos": 0.0, "margem": -0.5}
        }
    }
}


class PortfolioImpactRequest(BaseModel):
    profile: str  # conservador, moderado, arrojado, empresario_varejo
    shocks: dict  # {selic: +2, ipca: +1, pib: -0.5}


@app.post("/api/portfolio/impact")
def api_portfolio_impact(req: PortfolioImpactRequest):
    """
    Portfolio Simulator: Calcula impacto de choques macro na carteira/negócio.
    
    Retorna impacto estimado % por componente e total.
    """
    if req.profile not in PORTFOLIO_PROFILES:
        raise HTTPException(status_code=400, detail=f"Profile not found. Valid: {list(PORTFOLIO_PROFILES.keys())}")
    
    profile = PORTFOLIO_PROFILES[req.profile]
    allocation = profile["allocation"]
    sensitivities = profile["sensitivities"]
    
    # Calcular impacto por componente
    component_impacts = {}
    total_impact = 0.0
    
    for component, weight in allocation.items():
        component_impact = 0.0
        
        for shock_var, shock_value in req.shocks.items():
            if shock_var in sensitivities:
                sens = sensitivities[shock_var].get(component, 0)
                component_impact += sens * shock_value
        
        component_impacts[component] = round(component_impact, 2)
        total_impact += weight * component_impact
    
    # Interpretação
    if total_impact > 2:
        interpretation = "Cenário FAVORÁVEL para seu perfil"
        sentiment = "positive"
    elif total_impact < -2:
        interpretation = "Cenário DESFAVORÁVEL para seu perfil"
        sentiment = "negative"
    else:
        interpretation = "Impacto NEUTRO para seu perfil"
        sentiment = "neutral"
    
    return {
        "profile": profile["name"],
        "shocks_applied": req.shocks,
        "component_impacts": component_impacts,
        "total_impact_pct": round(total_impact, 2),
        "interpretation": interpretation,
        "sentiment": sentiment
    }


@app.get("/api/portfolio/profiles")
def api_portfolio_profiles():
    """Lista perfis disponíveis para simulação."""
    return {
        name: {"name": p["name"], "components": list(p["allocation"].keys())}
        for name, p in PORTFOLIO_PROFILES.items()
    }



# --- STRESS TESTING AVANÇADO ---

class StressTestItem(BaseModel):
    asset_type: str
    value: float
    name: Optional[str] = None


class StressTestRequest(BaseModel):
    portfolio: List[StressTestItem]
    shocks: dict  # {selic: 2, dolar: 10, pib: -1, inflacao: 0.5}


@app.get("/api/stress-test/assets")
def api_stress_test_assets():
    """
    Lista ativos disponíveis para stress test, organizados por categoria.
    
    Retorna SENSITIVITY_MATRIX com labels e descrições.
    """
    return stress_engine.get_available_assets()


@app.post("/api/stress-test")
def api_stress_test(req: StressTestRequest):
    """
    Executa stress test completo na carteira.
    
    Calcula impacto em R$ para cada ativo baseado em SENSITIVITY_MATRIX.
    Retorna breakdown por ativo com tooltips educativos.
    """
    try:
        portfolio = [item.dict() for item in req.portfolio]
        result = stress_engine.run_stress_test(portfolio, req.shocks)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Need to import List for the StressTestRequest model
from typing import List


# ==============================================================================
# INICIALIZAÇÃO
# ==============================================================================
if __name__ == "__main__":
    import os
    port = int(os.environ.get("PORT", 10000))
    uvicorn.run("app:app", host="0.0.0.0", port=port)

