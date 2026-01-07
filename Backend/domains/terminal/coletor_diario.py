"""
================================================================================
COLETOR_DIARIO.PY - COLETA DE DADOS DE MERCADO EM TEMPO REAL
================================================================================

SÍNTESE:
--------
Este módulo coleta cotações de mercado em tempo real do Yahoo Finance e FRED.
Implementa cache em memória e agendamento automático para atualizações periódicas.

CATEGORIAS DE ATIVOS COLETADOS:
------------------------------
headline:     S&P 500, Nasdaq, Dow Jones, VIX, Ibovespa, DXY
treasuries:   US 2Y, 5Y, 10Y, 30Y + cálculo de curva de juros
br_rf:        Prefixados, IPCA+, DI Futuros
br_setores:   SMAL11, Financeiro, Materiais, Utilities, Consumo
us_setores:   XLE, XLK, XLF, XLI, XLP, XLV, etc.
fx:           USD/BRL, USD/EUR, USD/JPY, etc.
commodities:  WTI, Brent, Nat Gas, Gold, Silver, Copper
crypto:       Bitcoin, Ethereum, Solana, BNB

FUNÇÕES PRINCIPAIS:
------------------
get_ticker_data_direct(symbol) → Obtém cotação via Yahoo Finance v7/v8
fetch_market_data()            → Coleta todos os tickers e calcula sentiment
get_fed_radar_logic()          → Expectativa de taxa Fed via Fed Funds Futures
get_news_radar_logic()         → Agregador de notícias (Alpha Vantage + RSS)

CACHE:
------
cache.market_data   → Dados de mercado (atualizado a cada 1 min)
cache.fed_data      → Radar do Fed (atualizado a cada 10 min)
cache.news_data     → Notícias (atualizado a cada 10 min)

MANUTENÇÃO:
-----------
1. NOVO TICKER: Adicionar ao dicionário TICKERS_CONFIG na categoria apropriada
2. NOVA FONTE RSS: Adicionar ao array RSS_SOURCES
3. ALTERAR FREQUÊNCIA: Modificar scheduler em initialize_updater()
4. DEBUGGING: Verificar logs em logger.info/logger.error

CONFIGURAÇÃO:
-------------
- ALPHA_VANTAGE_KEY: Chave API para notícias
- FRED_API_KEY: Chave API para dados do Federal Reserve

⚠️ IMPORTANTE: O Yahoo Finance pode bloquear requests frequentes. 
   O scraper usa delays aleatórios para evitar bloqueio.

Autor: Equipe PainelMacro
Última Atualização: 2026-01-02
================================================================================
"""

import os
import math
import time
import requests
import json
import concurrent.futures
import cloudscraper
import feedparser
import random
import logging
from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
import atexit

# Configuracao de Logs
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==============================================================================
# 0. SESSAO E CHAVES (SEGURANCA)
# ==============================================================================
#  IMPORTANTE: Configure estas variáveis no ambiente (.env ou Render)
#  NÃO use fallbacks hardcoded em produção!
ALPHA_VANTAGE_KEY = os.getenv("ALPHA_VANTAGE_KEY", "")
FRED_API_KEY = os.getenv("FRED_API_KEY", "")
FRED_EFFR_SERIES = "EFFR"

# Validação de segurança - alertar se chaves não configuradas
if not ALPHA_VANTAGE_KEY:
    logger.warning("[SECURITY] ALPHA_VANTAGE_KEY não configurada - notícias podem falhar")
if not FRED_API_KEY:
    logger.warning("[SECURITY] FRED_API_KEY não configurada - dados Fed podem falhar")

# --- CONFIGURACAO CRITICA DO SCRAPER ---
scraper = cloudscraper.create_scraper(
    browser={
        'browser': 'chrome',
        'platform': 'windows',
        'desktop': True
    }
)

# ==============================================================================
# 1. CONFIGURACAO DOS TICKERS
# ==============================================================================
TICKERS_CONFIG = {
  "headline": {
    "S&P 500": "^GSPC", "Nasdaq Composite": "^IXIC", "Nasdaq 100": "^NDX",
    "Dow Jones": "^DJI", "Russell 2000": "^RUT", "VIX": "^VIX",
    "DXY": "DX-Y.NYB", "Nikkei 225": "^N225", "Euro Stoxx 50": "^STOXX50E",
    "Hang Seng": "^HSI", "Ibovespa": "^BVSP"
  },
  "treasuries": {
    "US 3M": "^IRX", "US 2Y": "^UST2Y", "US 5Y": "^FVX",
    "US 10Y": "^TNX", "US 30Y": "^TYX"
  },
  "br_rf": {
    "Prefixados": "IRFM11.SA", "IPCA+ Longo": "IMAB11.SA",
    "IPCA+ Curto": "B5P211.SA", "Futuros DI": "DI1F25.SA", "Juros Pre < 3Y": "FIXA11.SA"
  },
  "br_setores": {
    "SMAL11": "SMAL11.SA", "Financeiro": "FIND11.SA", "Materiais Basicos": "MATB11.SA",
    "Utilidade Publica": "UTIL11.SA", "Consumo": "ICON11.SA",
    "Industrial": "INDX11.SA", "Imobiliario": "IMOB11.SA"
  },
  "comparativos": {
    "Merc. Emergentes": "EEM", "Merc. Emergentes Ex. China": "EMXC",
    "Merc. Imobilario Ex. EUA": "VNQI", "Merc. Global": "ACWI",
    "Merc. Global Ex. EUA": "VEU", "Merc. Desenvolvidos": "URTH"
  },
  "us_setores": {
    "Energia (XLE)": "XLE", "Tecnologia (XLK)": "XLK", "Financeiro (XLF)": "XLF",
    "Industrial (XLI)": "XLI", "Consumo Basico (XLP)": "XLP", "Consumo Discr. (XLY)": "XLY",
    "Saude (XLV)": "XLV", "Materiais (XLB)": "XLB", "Utilities (XLU)": "XLU",
    "Real Estate (XLRE)": "XLRE", "Comunicacao (XLC)": "XLC"
  },
  "fatores": {
    "RSP": "RSP", "Empresas de Valor": "VTV", "Empresas de Crescimento": "VUG",
    "Empresas de Baixa Vol": "USMV", "Empresas de Momentum": "MTUM"
  },
  "fx": {
    "USD/EURL": "EUR=X", "USD/JPY": "JPY=X", "USD/GBP": "GBP=X",
    "USD/CAD": "CAD=X", "USD/SEK": "SEK=X", "USD/CHF": "CHF=X",
    "USD/BRL": "BRL=X", "USD/MXN": "MXN=X", "USD/CNY": "CNY=X",
    "USD/AUD": "AUD=X", "USD/ARS": "ARS=X"
  },
  "commodities": {
    "WTI Crude": "CL=F", "Brent Crude": "BZ=F", "Nat Gas": "NG=F",
    "Gold": "GC=F", "Silver": "SI=F", "Copper": "HG=F"
  },
  "crypto": {
    "Bitcoin": "BTC-USD", "Ethereum": "ETH-USD", "Solana": "SOL-USD",
    "BNB": "BNB-USD", "XRP": "XRP-USD"
  },
  "futuros": {
    "S&P Futures": "ES=F", "Nasdaq Futures": "NQ=F", "Dow Futures": "YM=F",
    "Russell Futures": "RTY=F", "VIX Futures": "VX=F"
  },
  "risk_indexes": {
    "VIX": "^VIX", "MOVE": "^MOVE"
  },
  "misc": {
    "IBOV (Misc)": "^BVSP", "IFIX": "IFIX.SA", "BoVespa HIGH BETA": "IBHB.SA", "Bovespa Low Vol.": "IBLV.SA"
  },
   "Asia & Europa": {
    "EuroNext": "ESG1N.AS",
    "FTSE 100": "^FTSE",
    "Euro Stoxx 50 ": "^STOXX50E",
    "EURO Stoxx 600": "^STOXX",
    "DAX": "DAX",
    "Japan Exchange Group": "JPXGY",
    "Hang Seng": "^HSI",
    "Shangai": "000001.SS",
    "Nifty 50": "^NSEI",
    "Nikkei 225 ": "^N225"
   }
}

# ==============================================================================
# 2. CACHE (Banco de Dados em Memoria)
# ==============================================================================
class DataCache:
    _instance = None
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(DataCache, cls).__new__(cls)
            cls._instance.market_data = {}
            cls._instance.market_last_update = 0
            cls._instance.fed_data = {}
            cls._instance.fed_last_update = 0
            cls._instance.news_data = []
            cls._instance.news_last_update = 0
            cls._instance.morning_call = None 
        return cls._instance

cache = DataCache()

# ==============================================================================
# 3. LOGICA DE DADOS
# ==============================================================================

def get_ticker_data_direct(symbol):
    clean_sym = symbol.split('?')[0]
    
    # 1. TENTATIVA V7 (Quote)
    url_v7 = f"https://query2.finance.yahoo.com/v7/finance/quote?symbols={clean_sym}"
    price, prev_close = None, None
    
    # Headers mais robustos para evitar 401 (Unauthorized) do Yahoo
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://finance.yahoo.com/',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'TE': 'trailers'
    }

    try:
        # Pequeno delay aleatorio para evitar bloqueio agressivo
        time.sleep(random.uniform(0.1, 0.3))
        
        # Tenta usar o scraper se disponivel, senao requests direto com headers
        try:
            r = scraper.get(url_v7, headers=headers, timeout=10)
        except Exception:
            # Fallback para requests direto se cloudscraper falhar
            r = requests.get(url_v7, headers=headers, timeout=10)
            
        if r.status_code == 200:
            data = r.json()
            if 'quoteResponse' in data and data['quoteResponse']['result']:
                item = data['quoteResponse']['result'][0]
                price = item.get('regularMarketPrice')
                prev_close = item.get('regularMarketPreviousClose')
                
                if prev_close is None:
                    change = item.get('regularMarketChange')
                    if price is not None and change is not None:
                        prev_close = price - change
    except Exception:
        pass 

    # 2. TENTATIVA V8 (Chart) - Fallback
    if price is None or prev_close is None:
        try:
            url_v8 = f"https://query1.finance.yahoo.com/v8/finance/chart/{clean_sym}?interval=1d&range=1d"
            try:
                r = scraper.get(url_v8, headers=headers, timeout=10)
            except Exception:
                r = requests.get(url_v8, headers=headers, timeout=10)
                
            if r.status_code == 200:
                data = r.json()
                result = data['chart']['result'][0]
                meta = result['meta']
                if price is None: price = meta.get('regularMarketPrice')
                if prev_close is None:
                    prev_close = meta.get('chartPreviousClose') or meta.get('previousClose')
        except Exception:
            pass

    if price is None or prev_close is None: return None

    # Ajuste para zero division error se necessario, mas Yahoo geralmente nao retorna 0
    if prev_close == 0: prev_close = price

    change_pts = price - prev_close
    change_pct = (change_pts / prev_close) * 100

    # Ajuste especifico para Treasuries que o Yahoo as vezes retorna multiplicado por 10
    if clean_sym.startswith("^") and clean_sym in ["^TNX", "^FVX", "^IRX", "^TYX"]:
            if price > 20: 
                price /= 10.0
                prev_close /= 10.0
                change_pts /= 10.0

    return {
        "symbol": clean_sym,
        "price": round(float(price), 4),
        "change": round(float(change_pct), 2),
        "change_points": round(float(change_pts), 2),
        "previous_close": round(float(prev_close), 4)
    }

def get_us2y_yield():
    try:
        url = f"https://api.stlouisfed.org/fred/series/observations?series_id=DGS2&api_key={FRED_API_KEY}&file_type=json&sort_order=desc&limit=1"
        r = requests.get(url, timeout=5)
        if r.status_code == 200: return float(r.json()['observations'][0]['value'])
    except: pass
    return None

def calculate_sentiment(data):
    try:
        if not data: return "NEUTRAL"
        score = 0
        spx = data.get('headline', {}).get('S&P 500', {}).get('change', 0)
        if spx > 0.10: score += 1
        elif spx < -0.10: score -= 1

        vix_obj = data.get('headline', {}).get('VIX', {})
        vix = vix_obj.get('price', 20)
        vix_chg = vix_obj.get('change', 0)
        if vix_chg < -0.5: score += 1
        elif vix_chg > 0.5: score -= 1
        if vix > 30: score -= 2
        if vix < 18: score += 0.5

        tnx = data.get('treasuries', {}).get('US 10Y', {}).get('change', 0)
        if tnx > 0.5: score += 1
        elif tnx < -0.5: score -= 1

        usdjpy = data.get('fx', {}).get('USD/JPY', {}).get('change', 0)
        if usdjpy > 0.10: score += 1
        elif usdjpy < -0.10: score -= 1

        if score >= 1.5: return "RISK-ON"
        elif score <= -1.5: return "RISK-OFF"
        return "NEUTRAL"
    except: return "NEUTRAL"

def worker_fetch(args):
    cat, name, sym = args
    data = get_ticker_data_direct(sym)
    if data: return (cat, name, data)
    return None

def fetch_market_data():
    try:
        tasks = []
        for category, items in TICKERS_CONFIG.items():
            for name, symbol in items.items():
                tasks.append((category, name, symbol))

        final_result = {cat: {} for cat in TICKERS_CONFIG.keys()}

        # Aumentei max_workers para agilizar, mas cuidado com rate limit do Yahoo
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
            results = executor.map(worker_fetch, tasks)

        for res in results:
            if res:
                cat, name, data = res
                final_result[cat][name] = data

        # Adiciona 2Y do FRED se disponivel
        fred_2y = get_us2y_yield()
        if fred_2y:
            final_result['treasuries']['US 2Y'] = {
                "price": fred_2y, "change": 0.0, "symbol": "DGS2 (FRED)", "previous_close": 0
            }

        # Calculo da Curva de Juros (10Y - 2Y)
        try:
            u10 = final_result['treasuries']['US 10Y']['price']
            u2 = final_result['treasuries']['US 2Y']['price']
            spread = u10 - u2
            status, cor = "NORMAL", "Verde"
            if spread < -0.05: status, cor = "INVERTIDA", "Vermelho"
            elif spread <= 0.15: status, cor = "FLAT (PLANA)", "Amarelo"
            
            final_result['curve_status'] = {
                "status": status, "color_code": cor, "spread": f"{spread:.2f} pts",
                "us10y": u10, "us2y": u2
            }
        except:
            final_result['curve_status'] = {"status": "N/D", "spread": "--"}

        final_result['timestamp'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        final_result['sentiment'] = calculate_sentiment(final_result)
        return final_result
    except Exception as e:
        logger.error(f"Erro em fetch_market_data: {e}")
        return None

# ==============================================================================
# 4. RADAR FED

# ==============================================================================

def get_ffer_rate():
    """
    Retorna a taxa EFFR (Effective Fed Funds Rate).
    Tenta FRED API -> Tenta Yahoo Finance (Implícito em ZQ=F) -> Falha (None)
    """
    # 1. Tenta FRED
    try:
        if FRED_API_KEY and FRED_API_KEY != "SUA_CHAVE_AQUI":
            url = f"https://api.stlouisfed.org/fred/series/observations?series_id={FRED_EFFR_SERIES}&api_key={FRED_API_KEY}&file_type=json&sort_order=desc&limit=1"
            r = requests.get(url, timeout=5)
            if r.status_code == 200: 
                return float(r.json()['observations'][0]['value'])
    except: pass
    
    # 2. Tenta Yahoo Finance (ZQ=F -> Futuro de 30 dias do Fed Funds)
    # Rate = 100 - Price
    try:
        zq_data = get_ticker_data_direct("ZQ=F")
        if zq_data and zq_data['price']:
            implied_rate = 100 - zq_data['price']
            # Garante float positivo e razoável
            if 0 <= implied_rate < 20: 
                return float(implied_rate)
    except: pass
    
    # 3. Falha Total 
    # Usuário solicitou explicitamente NÃO ter fallback fixo
    logger.error("Falha ao obter Taxa FED (FRED e Yahoo). Retornando Erro.")
    return None 

def get_fed_radar_logic():
    try:
        hoje = datetime.now()
        if hoje.month == 12 and hoje.day > 12: ano_alvo = hoje.year + 1
        else: ano_alvo = hoje.year
        suffix_ano = str(ano_alvo)[-2:] 
        ticker_zq = f"ZQZ{suffix_ano}.CBT"
     
        usintr = get_ffer_rate()
        
        # Se falhou em pegar a taxa, aborta com erro visual
        if usintr is None:
            return {
                "sucesso": False, 
                "sinal": "Erro", 
                "tarja_sinal": "Dados Indisponíveis",
                "msg_erro": "Falha na conexão com FED/Yahoo"
            }

        zq_data = get_ticker_data_direct(ticker_zq)
        esperada = usintr
        if zq_data and zq_data['price'] > 0:
            val = zq_data['price']
            if val > 10: esperada = 100 - val

        diferenca = usintr - esperada
        cortes = diferenca / 0.25
        piso_atual = math.floor(usintr/0.25)*0.25
        piso_futuro = math.floor(esperada/0.25)*0.25
  
        sinal, cor = "Manutencao", "Manutencao"
        if piso_futuro < piso_atual: sinal, cor = "Corte Previsto", "Corte"
        elif piso_futuro > piso_atual: sinal, cor = "Aumento Previsto", "Aumento"

        return {
            "sucesso": True, "ticker_alvo": ticker_zq,
            "taxa_atual_banda": f"{piso_atual:.2f}% - {piso_atual+0.25:.2f}%",
            "taxa_precificada_banda": f"{piso_futuro:.2f}% - {piso_futuro+0.25:.2f}%",
            "quant_movimento": f"{cortes:.1f}", "movimento_pontos": f"{diferenca:.2f}%",
            "tarja_sinal": sinal, "sinal": cor, "taxa_esperada_hoje": f"{esperada:.3f}%"
        }
    except: return {"sucesso": False, "sinal": "Manutencao"}
#

# ==============================================================================
# 5. NOTICIAS (AGREGADOR RSS MULTI-FONTE)
# ==============================================================================

RSS_SOURCES = [
    {"url": "https://finance.yahoo.com/news/rssindex", "source": "Yahoo", "cat": "Geral"},
    {"url": "https://valor.globo.com/ultimas-noticias/", "source": "Valor Economico", "cat": "Geral"},
    {"url": "https://news.google.com/rss/search?q=site%3Areuters.com&hl=en-US&gl=US&ceid=US%3Aen", "source": "Reuters", "cat": "Geral"},
    {"url": "https://news.google.com/rss/search?q=site%3Aportalibre.fgv.br&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "FGV", "cat": "Economia"},
    {"url": "https://news.google.com/rss/search?q=site%3Anytimes.com&hl=en-US&gl=US&ceid=US%3Aen", "source": "NY Times", "cat": "Geral"},
    {"url": "https://news.google.com/rss/search?q=site%3Areuters.com%2Fworld%2Fus%2F&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Reuters", "cat": "Economia"},
    {"url": "https://news.google.com/rss/search?q=site%3Abbc.com%2Fnews&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "BBC News", "cat": "Geral"}, 
    {"url": "https://news.google.com/rss/search?q=site%3ABloomberg.com&hl=en-US&gl=US&ceid=US%3Aen", "source": "Bloomberg", "cat": "Mercados"},
    {"url": "https://news.google.com/rss/search?q=site%3Anbcnews.com&hl=en-US&gl=US&ceid=US%3Aen", "source": "NBC", "cat": "Geral"},
    {"url": "https://news.google.com/rss/search?q=site%3Abloomberglinea.com&hl=en-US&gl=US&ceid=US%3Aen", "source": "BBG Linea", "cat": "Mercados"},
    {"url": "https://news.google.com/rss/search?q=site%3Abr.investing.com%2Fnews%2Feconomy&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Investing", "cat": "Economia"},
    {"url": "https://news.google.com/rss/search?q=site%3Abr.investing.com%2Fnews%2Feconomic-indicators&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Investing", "cat": "Economia"},
    {"url": "https://news.google.com/rss/search?q=site%3Abr.investing.com%2Fnews%2Fcommodities-news&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Investing", "cat": "Economia"},
    {"url": "https://news.google.com/rss/search?q=site%3Abr.investing.com%2Fnews%2Fpolitics&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Investing", "cat": "Geral"},
    {"url": "https://news.google.com/rss/search?q=site%3Abr.investing.com%2Fnews%2Fforex-news&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Investing", "cat": "Geral"},
    {"url": "https://news.google.com/rss/search?q=site%3Abr.investing.com%2Fnews%2Fcryptocurrency-news&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Investing", "cat": "Geral"},
    {"url": "https://metropoleonline.com.br/rss/category/economia", "source": "Metropole", "cat": "Economia"},
    {"url": "https://metropoleonline.com.br/rss/category/politica", "source": "Metropole", "cat": "Politica"},
    {"url": "https://news.google.com/rss/search?q=site%3Afinancialjuice.com&hl=en-US&gl=US&ceid=US%3Aen", "source": "FinJuice", "cat": "Mercados"},
    {"url": "https://news.google.com/rss/search?q=site%3Avalor.globo.com%2Fbrasil%2F&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Valor Economico", "cat": "Economia"},
    {"url": "https://news.google.com/rss/search?q=site%3Avalor.globo.com%2Fpolitica%2F&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Valor Economico", "cat": "Politica"},
    {"url": "https://news.google.com/rss/search?q=site%3Avalor.globo.com%2Ffinancas%2F&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "Valor Economico", "cat": "Economia"},    
    {"url": "https://news.google.com/rss/search?q=site%3Abr.advfn.com%2Fnoticias&hl=pt-BR&gl=BR&ceid=BR%3Apt-419", "source": "ADVFN", "cat": "Geral"}, 
    {"url": "https://www.federalreserve.gov/feeds/feds_notes.xml", "source": "federalreserve", "cat": "Economia"},
    {"url": "https://www.federalreserve.gov/feeds/speeches.xml", "source": "federalreserve", "cat": "Economia"},
    {"url": "https://www.federalreserve.gov/feeds/press_monetary.xml", "source": "federalreserve", "cat": "Economia"},
    {"url": "https://newsletter.marketreader.com/rss/?ref=newsletter.marketreader.com", "source": "federalreserve", "cat": "Geral"},
]

def map_topics_to_category(topics_list):
    for t in topics_list:
        topic_id = t.get('topic', '').lower()
        if 'blockchain' in topic_id: return "Cripto"
        if 'earnings' in topic_id: return "Resultados"
        if 'mergers_and_acquisitions' in topic_id: return "M&A"
        if 'ipo' in topic_id: return "IPO"
        if 'economy_monetary' in topic_id: return "Pol. Monetaria"
        if 'economy_fiscal' in topic_id: return "Fiscal"
        if 'economy_macro' in topic_id: return "Macroeconomia"
        if 'financial_markets' in topic_id: return "Mercados"
        if 'technology' in topic_id: return "Tech"
        if 'energy' in topic_id: return "Energia"
    return "Geral"

def fetch_rss_feed(feed_info):
    url = feed_info.get('url')
    source_name = feed_info.get('source', 'Desconhecido') 
    default_cat = feed_info.get('cat', 'Geral')
    
    if not url: return []

    news_items = []
    try:
        content = scraper.get(url, timeout=10).text
        feed = feedparser.parse(content)
        
        # Limita a 5 por feed para nao poluir
        for entry in feed.entries[:5]:
            try:
                if hasattr(entry, 'published_parsed') and entry.published_parsed:
                    dt_utc = datetime(*entry.published_parsed[:6])
                    dt_br = dt_utc - timedelta(hours=3)
                    time_str = dt_br.strftime("%H:%M")
                    ts_sort = dt_utc.timestamp()
                else:
                    time_str = "--:--"
                    ts_sort = time.time()
            except:
                time_str = "--:--"
                ts_sort = 0

            news_items.append({
                "title": entry.title,
                "link": entry.link,
                "source": source_name,
                "category": default_cat,
                "time": time_str,
                "timestamp": ts_sort
            })
    except Exception:
        # Logs de erro RSS sao muito verbosos, melhor ignorar ou logar apenas debug
        pass
    return news_items

def get_news_radar_logic():
    news_out = []
    
    # 1. ALPHA VANTAGE
    if ALPHA_VANTAGE_KEY:
        try:
            url = "https://www.alphavantage.co/query"
            params = {
                "function": "NEWS_SENTIMENT",
                "topics": "financial_markets,economy_macro,economy_monetary,economy_fiscal,technology,earnings,mergers_and_acquisitions,ipo,blockchain", 
                "sort": "LATEST",
                "limit": "20",
                "apikey": ALPHA_VANTAGE_KEY,
                "t": int(time.time())
            }
            r = requests.get(url, params=params, timeout=5)
            
            if r.status_code == 200:
                data = r.json()
                if "feed" in data:
                    for item in data["feed"]: 
                        try:
                            date_str = item.get('time_published', '')
                            dt_utc = datetime.strptime(date_str, "%Y%m%dT%H%M%S")
                            dt_br = dt_utc - timedelta(hours=3)
                            time_str = dt_br.strftime("%H:%M")
                            ts_sort = dt_utc.timestamp()
                        except:
                            time_str = "--:--"
                            ts_sort = 0

                        cat = map_topics_to_category(item.get('topics', []))

                        news_out.append({
                            "title": item.get('title'),
                            "link": item.get('url'),
                            "source": item.get('source'),
                            "category": cat,
                            "time": time_str,
                            "timestamp": ts_sort
                        })
        except Exception as e:
            logger.error(f"Erro Alpha Vantage: {e}")

    # 2. RSS FEEDS
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        results = executor.map(fetch_rss_feed, RSS_SOURCES)
        
    for res in results:
        news_out.extend(res)

    # Ordena e corta as 40 mais recentes
    news_out.sort(key=lambda x: x['timestamp'], reverse=True)
    return news_out[:40]

# ==============================================================================
# 6. FUNCOES DE ATUALIZACAO E AGENDADOR
# ==============================================================================

def update_market_only():
    """Atualiza APENAS precos (leve, frequente)"""
    logger.info(" Atualizando Mercado (Cotacoes)...")
    try:
        mkt = fetch_market_data()
        if mkt:
            cache.market_data = mkt
            cache.market_last_update = time.time()
            logger.info(" Mercado atualizado com sucesso.")
    except Exception as e:
        logger.error(f" Erro ao atualizar Mercado: {e}")

def update_news_and_fed():
    """Atualiza Noticias e Radar Fed (pesado, menos frequente)"""
    logger.info(" Atualizando Noticias e FED...")
    
    # 1. Noticias
    try:
        news = get_news_radar_logic()
        if news:
            cache.news_data = news
            cache.news_last_update = time.time()
            logger.info(f" Noticias atualizadas ({len(news)} itens).")
    except Exception as e:
        logger.error(f" Erro Noticias: {e}")

    # 2. Radar FED
    try:
        fed = get_fed_radar_logic()
        if fed:
            cache.fed_data = fed
            cache.fed_last_update = time.time()
            logger.info(" FED atualizado.")
    except Exception as e:
        logger.error(f" Erro FED: {e}")

def initialize_updater():
    """Inicia o agendador e roda a primeira carga de dados."""
    scheduler = BackgroundScheduler()
    
    # Mercado a cada 30 segundos (YFinance)
    scheduler.add_job(update_market_only, 'interval', seconds=30)
    
    # Noticias e Fed a cada 5 minutos
    scheduler.add_job(update_news_and_fed, 'interval', minutes=5)
    
    scheduler.start()
    atexit.register(lambda: scheduler.shutdown())

    # Boot inicial
    print(" BOOT: Preenchendo cache inicial...")
    # Rodamos em thread separada para nao travar o boot do servidor se demorar
    with concurrent.futures.ThreadPoolExecutor() as executor:
        executor.submit(update_market_only)
        executor.submit(update_news_and_fed)

# Para rodar se o script for chamado diretamente
if __name__ == "__main__":
    initialize_updater()
    # Mantem o script rodando
    try:
        while True:
            time.sleep(2)
    except (KeyboardInterrupt, SystemExit):
        pass
