
/**
 * ==============================================================================
 * TESTMARKETAPI.TS - API MOCK/TESTE PARA DADOS DE MERCADO
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Serviço utilizado para buscar dados de mercado falsos (mock) ou de teste.
 * Utilizado principalmente pelos componentes:
 * - TestMarketsView.tsx
 * - AssetDetailModal.tsx
 * 
 * OBJETIVO:
 * ---------
 * Permitir o desenvolvimento e teste de componentes de UI sem depender
 * de dados reais da API/Backend ou Yahoo Finance.
 * Gera dados aleatórios ou estáticos para índices, commodities, etc.
 * 
 * NOTA:
 * -----
 * Não deve ser utilizado em produção para dados reais.
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-04
 * ==============================================================================
 */

import { TestMarketSummary, TestTickerData, AssetDetail, CandleData } from '../types';

// --- CONFIGURAÇÃO ---
const CACHE_TTL_SUMMARY = 60 * 1000; // 60 segundos
const CACHE_TTL_DETAIL = 5 * 60 * 1000; // 5 minutos

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

const summaryCache: { current: CacheEntry<TestMarketSummary> | null } = { current: null };
const detailCache: Map<string, CacheEntry<AssetDetail>> = new Map();

// --- MAPPING DE TICKERS ---
const TICKERS = {
    global: [
        { ticker: '^GSPC', name: 'S&P 500' },
        { ticker: '^IXIC', name: 'Nasdaq 100' },
        { ticker: '^DJI', name: 'Dow Jones' },
        { ticker: '^RUT', name: 'Russell 2000' },
        { ticker: 'DX-Y.NYB', name: 'DXY Index' },
        { ticker: '^VIX', name: 'VIX' },
        { ticker: '^STOXX50E', name: 'Euro Stoxx 50' },
        { ticker: '^N225', name: 'Nikkei 225' }
    ],
    brazil: [
        { ticker: '^BVSP', name: 'Ibovespa' },
        { ticker: 'IFIX.SA', name: 'IFIX' },
        { ticker: 'SMLL.SA', name: 'Small Caps' }
    ],
    fx: [
        { ticker: 'BRL=X', name: 'USD/BRL' },
        { ticker: 'EURUSD=X', name: 'EUR/USD' },
        { ticker: 'GBPUSD=X', name: 'GBP/USD' },
        { ticker: 'BTC-USD', name: 'Bitcoin' }
    ],
    commodities: [
        { ticker: 'GC=F', name: 'Ouro (Gold)' },
        { ticker: 'BZ=F', name: 'Brent Oil' },
        { ticker: 'CL=F', name: 'WTI Oil' },
        { ticker: 'HG=F', name: 'Cobre' },
        { ticker: 'SI=F', name: 'Prata' }
    ],
    rates: [
        { ticker: '^IRX', name: 'Treasury 13W' },
        { ticker: '^FVX', name: 'Treasury 5Y' },
        { ticker: '^TNX', name: 'Treasury 10Y' },
        { ticker: '^TYX', name: 'Treasury 30Y' }
    ]
};

// --- API REAL (Yahoo Finance via Proxy) ---

const fetchYahooQuote = async (symbols: string[]): Promise<any> => {
    try {
        const symbolStr = symbols.join(',');
        const targetUrl = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbolStr}`;
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}&_t=${Date.now()}`;

        const response = await fetch(proxyUrl);
        if (!response.ok) throw new Error('Proxy Error');

        const data = await response.json();
        const json = JSON.parse(data.contents);
        return json.quoteResponse?.result || [];
    } catch (e) {
        return null;
    }
};

const normalizeYahooData = (yahooItem: any, nameOverride: string): TestTickerData => {
    const price = yahooItem.regularMarketPrice || yahooItem.price || 0;
    const prevClose = yahooItem.regularMarketPreviousClose || price;
    const change = price - prevClose;
    const chg_pct = (change / prevClose) * 100;

    return {
        ticker: yahooItem.symbol,
        name: nameOverride,
        price: parseFloat(price.toFixed(2)),
        change: parseFloat(change.toFixed(2)),
        chg_pct: parseFloat(chg_pct.toFixed(2)),
        updated: new Date().toISOString(),
        sparkline: [] // Sem dados fake
    };
};

export const getTestMarketSummary = async (): Promise<TestMarketSummary> => {
    if (summaryCache.current && (Date.now() - summaryCache.current.timestamp < CACHE_TTL_SUMMARY)) {
        return summaryCache.current.data;
    }

    const allGroups = [
        ...TICKERS.global,
        ...TICKERS.brazil,
        ...TICKERS.fx,
        ...TICKERS.commodities,
        ...TICKERS.rates
    ];
    const symbols = allGroups.map(t => t.ticker);

    const rawData = await fetchYahooQuote(symbols);
    const tickerMap = new Map<string, TestTickerData>();

    if (rawData) {
        rawData.forEach((item: any) => {
            const config = allGroups.find(t => t.ticker === item.symbol);
            if (config) {
                tickerMap.set(item.symbol, normalizeYahooData(item, config.name));
            }
        });
    }

    // Fill missing with Empty/Zero Data (NO FAKES)
    allGroups.forEach(t => {
        if (!tickerMap.has(t.ticker)) {
            tickerMap.set(t.ticker, {
                ticker: t.ticker,
                name: t.name,
                price: 0,
                change: 0,
                chg_pct: 0,
                updated: new Date().toISOString(),
                sparkline: []
            });
        }
    });

    const summary: TestMarketSummary = {
        timestamp: new Date().toISOString(),
        sentiment: 'neutral',
        blocks: {
            global: TICKERS.global.map(t => tickerMap.get(t.ticker)!),
            brazil: TICKERS.brazil.map(t => tickerMap.get(t.ticker)!),
            fx: TICKERS.fx.map(t => tickerMap.get(t.ticker)!),
            commodities: TICKERS.commodities.map(t => tickerMap.get(t.ticker)!),
            rates: TICKERS.rates.map(t => tickerMap.get(t.ticker)!)
        }
    };

    // Lógica simples de sentimento baseada em dados reais
    const spx = tickerMap.get('^GSPC');
    const vix = tickerMap.get('^VIX');
    if (spx && vix && spx.price > 0) {
        if (spx.chg_pct > 0.1 && vix.chg_pct < 0) summary.sentiment = 'risk-on';
        else if (spx.chg_pct < -0.2 && vix.chg_pct > 0) summary.sentiment = 'risk-off';
    }

    summaryCache.current = { data: summary, timestamp: Date.now() };
    return summary;
};

// Mapa de Ranges para Intervalos da API
const RANGE_CONFIG: Record<string, string> = {
    '1D': 'interval=5m&range=1d',
    '5D': 'interval=15m&range=5d',
    '1M': 'interval=1h&range=1mo',
    '6M': 'interval=1d&range=6mo',
    'YTD': 'interval=1d&range=ytd',
    '1Y': 'interval=1d&range=1y',
    '5Y': 'interval=1wk&range=5y',
};

export const getAssetDetail = async (ticker: string, name: string, range: string = '5D'): Promise<AssetDetail> => {
    const cacheKey = `${ticker}_${range}`;

    if (detailCache.has(cacheKey)) {
        const entry = detailCache.get(cacheKey)!;
        if (Date.now() - entry.timestamp < CACHE_TTL_DETAIL) {
            return entry.data;
        }
    }

    try {
        const queryParams = RANGE_CONFIG[range] || RANGE_CONFIG['5D'];
        const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?${queryParams}`;
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}&_t=${Date.now()}`;

        const response = await fetch(proxyUrl);
        const data = await response.json();
        const json = JSON.parse(data.contents);
        const result = json.chart?.result?.[0];

        if (!result) throw new Error("No chart data");

        const meta = result.meta;
        const quote = result.indicators.quote[0];
        const timestamps = result.timestamp;

        const candles: CandleData[] = [];

        if (timestamps && quote) {
            for (let i = 0; i < timestamps.length; i++) {
                if (quote.open[i] === null || quote.close[i] === null) continue;
                candles.push({
                    time: timestamps[i],
                    open: quote.open[i],
                    high: quote.high[i],
                    low: quote.low[i],
                    close: quote.close[i],
                    volume: quote.volume[i] || 0
                });
            }
        }

        const detail: AssetDetail = {
            ticker,
            name,
            price: meta.regularMarketPrice,
            change: meta.regularMarketPrice - meta.chartPreviousClose,
            chg_pct: ((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100,
            last_updated: new Date().toISOString(),
            candles
        };

        detailCache.set(cacheKey, { data: detail, timestamp: Date.now() });
        return detail;

    } catch (e) {
        console.error("Failed to fetch details for", ticker, e);
        // Retorna objeto vazio/zerado em vez de mock
        return {
            ticker,
            name,
            price: 0,
            change: 0,
            chg_pct: 0,
            last_updated: new Date().toISOString(),
            candles: []
        };
    }
};
