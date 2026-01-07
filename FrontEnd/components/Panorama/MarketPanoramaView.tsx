/**
 * ==============================================================================
 * MARKETPANORAMAVIEW.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketPanoramaView.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


// ... existing imports ...
import React, { useEffect, useState, useMemo } from 'react';
import { getMarketSummary, getNews, getCalendarEvents } from '../../services/api';
import { MarketSummary, Asset, NewsItem, CalendarEvent } from '../../types';
import {
    RefreshCw, Activity, LineChart, Flag, Globe, Layers, Zap,
    Newspaper, Calendar, AlertTriangle, Cpu, BarChart3, TrendingUp, TrendingDown,
    ExternalLink, Languages, Filter, ArrowUpRight, ArrowDownRight, Minus, X
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

// Inicializa IA (opcional - não quebra app se chave não existir)
// @ts-ignore - Vite env
const geminiApiKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GEMINI_API_KEY : null;
const ai = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;

// --- MINI COMPONENTS PARA ALTA DENSIDADE ---

const SectionHeader: React.FC<{ number: string, title: string, icon?: React.ReactNode }> = ({ number, title, icon }) => (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-zinc-800">
        <span className="text-[10px] font-mono text-zinc-600 font-black">{number}.</span>
        <h3 className="text-[10px] font-black text-zinc-100 uppercase tracking-[0.2em] flex items-center gap-2 font-sans">
            <span className="text-emerald-500/80">{icon}</span> {title}
        </h3>
    </div>
);

const HeadlineCard: React.FC<{ asset: Asset }> = ({ asset }) => (
    <div className="flex flex-col min-w-[130px] flex-1 border-r border-zinc-800/50 px-4 py-2 hover:bg-zinc-800/20 transition-colors">
        <div className="flex justify-between items-start mb-1">
            <span className="text-[10px] font-black text-zinc-200 uppercase truncate">{asset.name.split(' ')[0]}</span>
            <span className={`text-[9px] font-bold ${asset.chg_pct > 0 ? 'text-emerald-500' : asset.chg_pct < 0 ? 'text-rose-500' : 'text-zinc-500'}`}>
                {asset.chg_pct > 0 ? '+' : ''}{asset.chg_pct.toFixed(2)}%
            </span>
        </div>
        <div className="flex items-baseline gap-2">
            <span className="text-[10px] text-zinc-500 font-mono font-bold leading-none">{asset.ticker}</span>
            <span className="text-xs font-mono font-bold text-white tracking-tighter">
                {asset.price.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
        </div>
    </div>
);

const ListRow: React.FC<{ asset: Asset; isYield?: boolean }> = ({ asset, isYield = false }) => (
    <div className="flex items-center justify-between py-2 border-b border-zinc-800/30 last:border-0 group">
        <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-bold text-zinc-300 group-hover:text-emerald-400 transition-colors truncate uppercase">{asset.name}</span>
            <span className="text-[8px] text-zinc-600 font-mono font-bold leading-none tracking-tighter mt-1 uppercase">{asset.ticker}</span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
            <span className="text-[11px] font-mono font-bold text-zinc-400">
                {isYield ? `${asset.price.toFixed(2)}%` : asset.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className={`text-[10px] font-mono font-bold min-w-[50px] text-right ${asset.chg_pct > 0 ? 'text-emerald-400' : asset.chg_pct < 0 ? 'text-rose-400' : 'text-zinc-500'}`}>
                {asset.chg_pct > 0 ? '+' : ''}{asset.chg_pct.toFixed(2)}%
            </span>
        </div>
    </div>
);

const SectorBox: React.FC<{ asset: Asset }> = ({ asset }) => (
    <div className="bg-[#0c0c0e] border border-zinc-800 rounded p-2.5 flex flex-col justify-between hover:border-zinc-600 transition-colors h-[72px]">
        <div className="flex flex-col">
            <span className="text-[9px] font-black text-zinc-400 uppercase truncate leading-none mb-1">{asset.name.split(' (')[0]}</span>
            <span className="text-[8px] text-zinc-600 font-mono font-bold uppercase leading-none">{asset.ticker}</span>
        </div>
        <div className="flex justify-between items-baseline mt-1">
            <span className="text-xs font-mono font-bold text-white tracking-tighter">{asset.price.toFixed(2)}</span>
            <span className={`text-[10px] font-mono font-bold ${asset.chg_pct > 0 ? 'text-emerald-500' : asset.chg_pct < 0 ? 'text-rose-500' : 'text-zinc-500'}`}>
                {asset.chg_pct > 0 ? '+' : ''}{asset.chg_pct.toFixed(2)}%
            </span>
        </div>
    </div>
);

// Componente Específico para o Grid Terminal (Alta densidade visual)
const TerminalRow: React.FC<{ label: string; asset?: Asset | null; isYield?: boolean }> = ({ label, asset, isYield = false }) => {
    if (!asset) return (
        <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/30 opacity-50">
            <div className="flex items-center gap-2">
                <div className="w-0.5 h-2.5 bg-zinc-700"></div>
                <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-tight">{label}</span>
            </div>
            <span className="text-[11px] font-mono text-zinc-600">--</span>
        </div>
    );

    const isPos = asset.chg_pct > 0;
    const isNeg = asset.chg_pct < 0;
    const colorClass = isPos ? 'text-emerald-500' : isNeg ? 'text-rose-500' : 'text-zinc-500';
    const barClass = isPos ? 'bg-emerald-500' : isNeg ? 'bg-rose-500' : 'bg-zinc-600';

    return (
        <div className="flex justify-between items-center py-1.5 border-b border-zinc-800/30 last:border-0 hover:bg-white/5 transition-colors group">
            <div className="flex items-center gap-2">
                <div className={`w-0.5 h-2.5 ${barClass}`}></div>
                <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-tight group-hover:text-white truncate max-w-[170px]">
                    {label}
                </span>
            </div>
            <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono font-medium text-zinc-400 group-hover:text-zinc-200">
                    {isYield
                        ? `${asset.price.toFixed(2)}%`
                        : asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className={`text-[11px] font-mono font-bold w-14 text-right ${colorClass}`}>
                    {isPos ? '+' : ''}{asset.chg_pct.toFixed(2)}%
                </span>
            </div>
        </div>
    );
};

export const MarketPanoramaView: React.FC<{ setActiveTab: (t: string) => void }> = ({ setActiveTab }) => {
    const [data, setData] = useState<MarketSummary | null>(null);
    const [news, setNews] = useState<NewsItem[]>([]);
    const [calendar, setCalendar] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [translating, setTranslating] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    // Estados do Filtro
    const [activeFilter, setActiveFilter] = useState('Todos');
    const [showFilters, setShowFilters] = useState(false);

    const updateAll = async () => {
        setLoading(true);
        try {
            const [m, n, c] = await Promise.all([getMarketSummary(), getNews(), getCalendarEvents()]);
            if (m) setData(m);
            if (n && n.items) setNews(n.items);
            if (c) setCalendar(c.filter(e => e.Currency === 'USD' || e.Currency === 'BRL'));
            setLastUpdated(new Date());
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        updateAll();
        const interval = setInterval(updateAll, 60000);
        return () => clearInterval(interval);
    }, []);

    // Lógica de Categorias Dinâmicas
    const uniqueCategories = useMemo(() => {
        const cats = new Set<string>(['Todos']);
        news.forEach(n => {
            if (n.category) cats.add(n.category);
        });
        return Array.from(cats);
    }, [news]);

    // Lógica de Filtragem
    const filteredNews = useMemo(() => {
        if (activeFilter === 'Todos') return news;
        return news.filter(n => n.category === activeFilter);
    }, [news, activeFilter]);

    const handleTranslate = async () => {
        if (!ai) {
            console.warn('[MarketPanorama] Tradução desabilitada - VITE_GEMINI_API_KEY não configurado');
            return;
        }
        if (translating || news.length === 0) return;
        setTranslating(true);
        try {
            const items = news.slice(0, 15);
            const prompt = `Translate to BR-PT (ONLY JSON ARRAY): ${JSON.stringify(items.map(n => n.headline))}`;
            const res = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: prompt });

            // Safeguard: Ensure text exists and convert to string
            let text = '';
            if (res && res.text) {
                text = String(res.text);
            }

            // STRICT CHECK: match only if string
            const validText = (text && typeof text === 'string') ? text : '';
            const json = validText.match(/\[.*\]/s);

            if (json) {
                const trans = JSON.parse(json[0]);
                setNews(news.map((n, i) => i < 15 ? { ...n, headline: trans[i] || n.headline } : n));
            }
        } finally { setTranslating(false); }
    };

    const getAsset = (ticker: string) => {
        if (!data) return null;
        const all = Object.values(data.blocks).flat() as Asset[];
        return all.find(a => a.ticker.toUpperCase() === ticker.toUpperCase()) ||
            all.find(a => a.ticker.includes(ticker)) ||
            null;
    };

    const getAssetData = (ticker: string, label: string) => {
        const found = getAsset(ticker);
        return found ? { ...found, name: label } : { ticker, name: label, price: 0, chg_pct: 0, change: 0, updated: '' } as Asset;
    };

    const block = {
        topBar: ['^BVSP', '^GSPC', 'RSP', '^IXIC', '^DJI', '^RUT', '^N225'].map(getAsset).filter(Boolean) as Asset[],
        vix: getAsset('^VIX'),
        move: getAsset('^MOVE'),
        yields: [
            getAssetData('^IRX', 'US 3M'),
            getAssetData('^FVX', 'US 5Y'),
            getAssetData('^TNX', 'US 10Y'),
            getAssetData('^TYX', 'US 30Y')
        ],
        futuros: [
            getAssetData('ES=F', 'S&P FUTURES'),
            getAssetData('NQ=F', 'NASDAQ FUTURES'),
            getAssetData('RTY=F', 'RUSSELL FUTURES'),
            getAssetData('YM=F', 'DOW FUTURES')
        ],
        dxy: [
            getAssetData('DX-Y.NYB', 'DXY'),
            getAssetData('EUR=X', 'USD/EUR'),
            getAssetData('JPY=X', 'USD/JPY'),
            getAssetData('GBP=X', 'USD/GBP'),
            getAssetData('CAD=X', 'USD/CAD'),
            getAssetData('SEK=X', 'USD/SEK'),
            getAssetData('CHF=X', 'USD/CHF')
        ],
        sectors: data?.blocks.us_setores.slice(0, 11) || [],
        br_rf: data?.blocks.br_rf || [],
        br_setores: data?.blocks.br_setores || [],
        crypto: data?.blocks.crypto.slice(0, 5) || [],
        world: data?.blocks.headline.filter(a => ['^STOXX50E', '^FTSE', '^HSI'].includes(a.ticker)) || [],
        smartBeta: [
            getAssetData('VUG', 'Empresas de Crescimento'),
            getAssetData('VTV', 'Empresas de Valor'),
            getAssetData('MTUM', 'Empresas de Momentum'),
            getAssetData('USMV', 'Empresas de Baixa Vol')
        ],
        globalBench: [
            getAssetData('ACWI', 'Merc. Globais'),
            getAssetData('VEU', 'Merc. Globais EX. EUA'),
            getAssetData('URTH', 'Merc. Desenvolvidos'),
            getAssetData('EEM', 'Merc. Emergentes'),
            getAssetData('EMXC', 'Merc.Emergentes EX. China')
        ],
        commodities: data?.blocks.commodities || []
    };

    // --- LOGICA DE MAP PARA O TERMINAL ---
    const brazilFixed = [
        { label: 'PREFIXADOS', asset: getAsset('IRFM') },
        { label: 'PRÉ < 3 ANOS', asset: getAsset('FIXA11') },
        { label: 'IPCA+ LONGO', asset: getAsset('IMAB5+') || getAsset('B5P211') },
        { label: 'IPCA+ CURTO', asset: getAsset('IMAB11') }
    ];

    const brazilIndices = [
        { label: 'IBOVESPA', asset: getAsset('^BVSP') },
        { label: 'IBOVESPA HIGH BETA', asset: getAsset('IBHB.SA') },
        { label: 'IBOVESPA LOW VOL', asset: getAsset('IBLV.SA') },
        { label: 'SMALL CAPS', asset: getAsset('SMAL11') || getAsset('SMLL') },
        { label: 'IFIX (FIIs)', asset: getAsset('IFIX') },

        { label: 'FINANCEIRO', asset: getAsset('IFNC') || getAsset('FIND11') },
        { label: 'MATERIAIS BÁSICOS', asset: getAsset('IMAT') || getAsset('MATB11') }
    ];

    const emergingFx = [
        { label: 'USD/BRL (REAL)', asset: getAsset('BRL=X') },
        { label: 'USD/MXN (PESO MEX)', asset: getAsset('MXN=X') || getAsset('USDMXN') },
        { label: 'USD/CNY (YUAN)', asset: getAsset('CNY=X') || getAsset('USDCNY') },
        { label: 'USD/AUD (DÓLAR AUS)', asset: getAsset('AUD=X') || getAsset('USDAUD') },
        { label: 'USD/ARS (PESO ARG)', asset: getAsset('ARS=X') || getAsset('USDARS') }
    ];

    const commoditiesList = [
        { label: 'BRENT OIL', asset: getAsset('BZ=F') || getAsset('UKOIL') },
        { label: 'WTI OIL', asset: getAsset('CL=F') || getAsset('USOIL') },
        { label: 'GÁS NATURAL', asset: getAsset('NG=F') || getAsset('NATGAS') },
        { label: 'OURO (GOLD)', asset: getAsset('GC=F') || getAsset('XAUUSD') },
        { label: 'PRATA', asset: getAsset('SI=F') || getAsset('XAGUSD') },
        { label: 'COBRE', asset: getAsset('HG=F') || getAsset('COPPER') }
    ];

    const cryptoAssets = [
        { label: 'BITCOIN', asset: getAsset('BTC-USD') },
        { label: 'ETHEREUM', asset: getAsset('ETH-USD') },
        { label: 'SOLANA', asset: getAsset('SOL-USD') },
        { label: 'BINANCE COIN', asset: getAsset('BNB-USD') },
        { label: 'RIPPLE (XRP)', asset: getAsset('XRP-USD') }
    ];

    // --- EUROPA & ÁSIA ---
    const europeList = [
        { label: 'EuroNext', asset: getAsset('ESG1N.AS') },
        { label: 'FTSE 100', asset: getAsset('^FTSE') },
        { label: 'Euro Stoxx 50', asset: getAsset('^STOXX50E') },
        { label: 'Euro Stoxx 600', asset: getAsset('^STOXX') },
        { label: 'DAX (Alemanha)', asset: getAsset('DAX') || getAsset('^GDAXI') },
    ];

    const asiaList = [
        { label: 'Japan Exchange', asset: getAsset('JPXGY') },
        { label: 'Nikkei 225', asset: getAsset('^N225') },
        { label: 'Hang Seng', asset: getAsset('^HSI') },
        { label: 'Shangai SSE', asset: getAsset('000001.SS') },
        { label: 'Nifty 50', asset: getAsset('^NSEI') },
    ];

    if (loading && !data) return (
        <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
            <RefreshCw size={32} className="animate-spin text-emerald-500" />
            <span className="text-zinc-500 font-mono text-xs uppercase tracking-widest">Sincronizando Terminal...</span>
        </div>
    );

    return (
        <div className="bg-[#09090b] text-zinc-300 font-sans min-h-screen px-2 py-1 pb-16 select-none">

            {/* --- TOP INDEX BAR --- */}
            <div className="flex items-center bg-[#0c0c0e] border border-zinc-800 rounded-lg mb-4 h-14 shadow-2xl relative overflow-hidden">
                <div className="flex-1 flex items-center divide-x divide-zinc-800/50 overflow-x-auto custom-scrollbar">
                    {block.topBar.map(a => <HeadlineCard key={a.ticker} asset={a} />)}
                </div>

                {/* --- HUMOR & RISK BOX (DIREITA) --- */}
                <div className="flex items-center gap-4 px-4 border-l border-zinc-800 shrink-0 bg-zinc-950/40 h-full">
                    <div className="flex flex-col justify-center text-center">
                        <span className="text-[8px] text-zinc-600 font-black uppercase tracking-widest block mb-0.5">Humor Global</span>
                        <span className={`font-black italic text-xs ${data?.mood.label === 'Risk-On' ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {data?.mood.label || 'Neutro'}
                        </span>
                    </div>
                    <div className="flex gap-3">
                        <div className="text-right">
                            <div className="flex items-center gap-1">
                                <span className="text-[8px] text-zinc-600 font-black uppercase">VIX</span>
                                <span className="text-[10px] font-mono font-bold text-white">{block.vix?.price.toFixed(2) || '--'}</span>
                                <span className="text-[8px] font-mono font-bold text-rose-500">{block.vix?.chg_pct.toFixed(2)}%</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="text-[8px] text-zinc-600 font-black uppercase">MOVE</span>
                                <span className="text-[10px] font-mono font-bold text-white">{block.move?.price.toFixed(2) || '62.74'}</span>
                                <span className="text-[8px] font-mono font-bold text-zinc-500">0.00%</span>
                            </div>
                        </div>
                        <div className="text-right border-l border-zinc-800 pl-3">
                            <span className="text-[8px] text-zinc-600 font-black uppercase block">Curva de Juros EUA</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-mono font-bold text-emerald-500">0.64 pts</span>
                                <span className="text-[8px] font-black uppercase text-zinc-500 border border-zinc-800 px-1 rounded">Normal</span>
                            </div>
                        </div>
                        {/* Last Updated */}
                        {lastUpdated && (
                            <div className="text-right border-l border-zinc-800 pl-3">
                                <span className="text-[8px] text-zinc-600 font-black uppercase block">Última Att.</span>
                                <span className="text-[10px] font-mono font-bold text-zinc-400">
                                    {lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* --- GRID PRINCIPAL --- */}
            <div className="grid grid-cols-12 gap-5">

                {/* COLUNA 1: USA & NEWS */}
                <div className="col-span-12 lg:col-span-3 space-y-4">
                    <div>
                        <SectionHeader number="03" title="US Treasuries & Futuros" icon={<Activity size={12} />} />
                        <div className="bg-[#0c0c0e] border border-zinc-800 rounded-lg p-3 space-y-4 shadow-xl">
                            <div>
                                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-3 border-l-2 border-emerald-500 pl-2">Yields (Bonds)</span>
                                <div className="flex flex-col">
                                    {block.yields.map(a => <TerminalRow key={a.ticker} label={a.name} asset={a} isYield={true} />)}
                                </div>
                            </div>
                            <div className="pt-2 border-t border-zinc-800/50">
                                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-3 border-l-2 border-emerald-500 pl-2">Futuros (Contratos)</span>
                                <div className="flex flex-col">
                                    {block.futuros.map(a => <TerminalRow key={a.ticker} label={a.name} asset={a} />)}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Fatores de Estilo */}
                    <div>
                        <SectionHeader number="10" title="ETFs: Fluxo do Capital" icon={<Cpu size={12} />} />
                        <div className="bg-[#0c0c0e] border border-zinc-800 rounded-lg p-4 shadow-xl space-y-6">
                            <div>
                                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider block mb-3 border-l-2 border-emerald-500 pl-2">
                                    ETFS AMERICANAS DE FATOR
                                </span>
                                <div className="flex flex-col">
                                    {block.smartBeta.map(a => (
                                        <TerminalRow key={a.ticker} label={a.name} asset={a} />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider block mb-3 border-l-2 border-emerald-500 pl-2">
                                    BENCHMARK GLOBAL
                                </span>
                                <div className="flex flex-col">
                                    {block.globalBench.map(a => (
                                        <TerminalRow key={a.ticker} label={a.name} asset={a} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CARD 12: RADAR DE NOTÍCIAS (Movido para cá) */}
                    <div>
                        <SectionHeader number="12" title="Radar de Notícias" icon={<Newspaper size={12} />} />
                        <div className="bg-[#0c0c0e] border border-zinc-800 rounded-lg overflow-hidden flex flex-col h-[400px] shadow-xl">
                            <div className="p-2.5 border-b border-zinc-800 flex flex-col gap-2 bg-zinc-900/40">
                                <div className="flex items-center justify-between w-full">
                                    <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                                        <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></div> Feed em Tempo Real
                                    </span>
                                    <div className="flex gap-2">
                                        <button onClick={handleTranslate} className={`p-1 ${translating ? 'text-emerald-500 animate-spin' : 'text-zinc-500'}`}><Languages size={14} /></button>
                                        <button
                                            onClick={() => setShowFilters(!showFilters)}
                                            className={`p-1 transition-colors ${showFilters ? 'text-emerald-500' : 'text-zinc-500'}`}
                                        >
                                            <Filter size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* BARRA DE FILTROS DINÂMICA */}
                                {showFilters && (
                                    <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1 animate-in slide-in-from-top-1">
                                        {uniqueCategories.map(cat => (
                                            <button
                                                key={cat}
                                                onClick={() => setActiveFilter(cat)}
                                                className={`px-2 py-1 rounded text-[8px] font-bold uppercase tracking-wider border transition-colors whitespace-nowrap ${activeFilter === cat
                                                    ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30'
                                                    : 'bg-zinc-800 text-zinc-500 border-zinc-700 hover:text-zinc-300'
                                                    }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                                {news.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full text-zinc-500 opacity-50">
                                        <Newspaper size={20} className="mb-2" />
                                        <span className="text-[9px]">Carregando manchetes...</span>
                                    </div>
                                ) : filteredNews.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full text-zinc-500 opacity-50">
                                        <Filter size={20} className="mb-2" />
                                        <span className="text-[9px]">Nenhuma notícia nesta categoria.</span>
                                    </div>
                                ) : (
                                    filteredNews.slice(0, 15).map(n => (
                                        <div key={n.id} className="border-l border-zinc-800 pl-4 group hover:border-emerald-500/50 transition-colors">
                                            <div className="flex items-center justify-between mb-0.5">
                                                <span className="text-[9px] font-mono text-zinc-600">{n.time}</span>
                                                {n.category && (
                                                    <span className="text-[8px] font-bold uppercase text-zinc-600 border border-zinc-800 px-1 rounded bg-zinc-900/50">
                                                        {n.category}
                                                    </span>
                                                )}
                                            </div>
                                            <a href={n.url} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-zinc-200 hover:text-emerald-400 block leading-tight">
                                                {n.headline}
                                            </a>
                                            <span className="text-[8px] text-zinc-700 uppercase font-black mt-1.5 block tracking-tighter">Fonte: {n.source}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* COLUNA 2: CENTRAL (SETORIAL & BRASIL) */}
                <div className="col-span-12 lg:col-span-6 space-y-6">
                    <div>
                        <SectionHeader number="05" title="Mapa Setorial S&P 500" icon={<Layers size={12} />} />
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {block.sectors.map(a => <SectorBox key={a.ticker} asset={a} />)}
                        </div>
                    </div>

                    {/* CARD 06: ATUALIZADO PARA TERMINAL EMERGENTES & COMMODITIES */}
                    <div>
                        <SectionHeader number="06" title="EMERGENTES E COMMODITIES" icon={<Flag size={12} />} />

                        <div className="bg-[#09090b] border border-zinc-800 rounded-lg p-6 shadow-2xl relative overflow-hidden">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">

                                {/* LADO ESQUERDO: FOREX & COMMODITIES (INVERTIDO) */}
                                <div>
                                    <h4 className="text-[11px] font-black text-emerald-500/90 uppercase tracking-[0.2em] mb-4">
                                        FOREX & COMMODITIES
                                    </h4>

                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider block mb-2 border-l-2 border-emerald-500 pl-2">
                                                MOEDAS EMERGENTES
                                            </span>
                                            <div className="flex flex-col">
                                                {emergingFx.map((item, idx) => (
                                                    <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                                ))}
                                            </div>
                                        </div>

                                        <div className="pt-2">
                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider block mb-2 border-l-2 border-emerald-500 pl-2">
                                                COMMODITIES
                                            </span>
                                            <div className="flex flex-col">
                                                {commoditiesList.map((item, idx) => (
                                                    <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* LADO DIREITO: BRASIL (INVERTIDO) */}
                                <div>
                                    <h4 className="text-[11px] font-black text-emerald-500/90 uppercase tracking-[0.2em] mb-4">
                                        BRASIL
                                    </h4>

                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider block mb-2 border-l-2 border-emerald-500 pl-2">
                                                RENDA FIXA (INDEX)
                                            </span>
                                            <div className="flex flex-col">
                                                {brazilFixed.map((item, idx) => (
                                                    <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                                ))}
                                            </div>
                                        </div>

                                        <div className="pt-2">
                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-wider block mb-2 border-l-2 border-emerald-500 pl-2">
                                                ÍNDICES B3
                                            </span>
                                            <div className="flex flex-col">
                                                {brazilIndices.map((item, idx) => (
                                                    <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>

                {/* COLUNA 3: DIREITA (GLOBAL & FX) */}
                <div className="col-span-12 lg:col-span-3 space-y-6">
                    <div>
                        <SectionHeader number="09" title="COMPOSIÇÃO DXY" icon={<Zap size={12} />} />
                        <div className="bg-[#0c0c0e] border border-zinc-800 rounded-lg p-4 shadow-xl">
                            <span className="text-[9px] font-black text-emerald-500 uppercase block mb-3 border-l-2 border-emerald-500 pl-2">Principais Pares (FX)</span>
                            <div className="flex flex-col">
                                {block.dxy.map(a => (
                                    <TerminalRow key={a.ticker} label={a.name} asset={a} />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* MERCADO EUROPEU & ASIÁTICO (CARD 08) */}
                    <div>
                        <SectionHeader number="08" title="Europa & Ásia" icon={<Globe size={12} />} />
                        <div className="bg-[#0c0c0e] border border-zinc-800 rounded-lg p-3 shadow-xl">
                            {/* Bloco Europa */}
                            <div>
                                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-2 border-l-2 border-blue-500 pl-2">
                                    Europa
                                </span>
                                <div className="flex flex-col">
                                    {europeList.map((item, idx) => (
                                        <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                    ))}
                                </div>
                            </div>

                            {/* Bloco Ásia */}
                            <div className="pt-3 mt-1 border-t border-zinc-800/50">
                                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-2 border-l-2 border-rose-500 pl-2">
                                    Ásia-Pacífico
                                </span>
                                <div className="flex flex-col">
                                    {asiaList.map((item, idx) => (
                                        <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CARD 11: CRIPTOATIVOS */}
                    <div>
                        <SectionHeader number="11" title="Criptoativos" icon={<Zap size={12} />} />
                        <div className="bg-[#0c0c0e] border border-zinc-800 rounded-lg p-4 shadow-xl">
                            <span className="text-[9px] font-black text-emerald-500 uppercase block mb-3 border-l-2 border-emerald-500 pl-2">Top 5 Market Cap</span>
                            <div className="flex flex-col">
                                {cryptoAssets.map((item, idx) => (
                                    <TerminalRow key={idx} label={item.label} asset={item.asset} />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
