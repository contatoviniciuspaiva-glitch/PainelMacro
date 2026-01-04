/**
 * ==============================================================================
 * TESTMARKETSVIEW.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TESTMARKETS module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TestMarketsView.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useEffect, useState } from 'react';
import { RefreshCw, Zap, TrendingUp, TrendingDown, Minus, Globe, Flag, Coins, Box, Percent, AlertTriangle } from 'lucide-react';
import { getTestMarketSummary } from '../../services/testMarketApi';
import { TestMarketSummary, TestTickerData } from '../../types';
import { Sparkline } from './Sparkline';
import { AssetDetailModal } from './AssetDetailModal';

// --- UTILS VISUAIS ---

const getChangeColor = (val: number) => {
    if (val > 0) return 'text-emerald-500';
    if (val < 0) return 'text-rose-500';
    return 'text-zinc-400';
};

const getCardBorder = (val: number) => {
    if (val > 0) return 'border-emerald-500/20';
    if (val < 0) return 'border-rose-500/20';
    return 'border-zinc-800';
};

// --- SUB-COMPONENTES ---

interface MarketItemProps {
    data: TestTickerData;
    onSelect: (asset: { ticker: string, name: string }) => void;
}

const MarketCard: React.FC<MarketItemProps> = ({ data, onSelect }) => (
    <div
        onClick={() => onSelect({ ticker: data.ticker, name: data.name })}
        className={`
            bg-zinc-900 border rounded-lg p-4 cursor-pointer transition-all duration-200 
            hover:bg-zinc-800 hover:scale-[1.02] shadow-lg
            ${getCardBorder(data.chg_pct)}
        `}
    >
        <div className="flex justify-between items-start mb-3">
            <div className="flex flex-col">
                <h3 className="text-sm font-bold text-zinc-100 truncate w-32 md:w-40" title={data.name}>{data.name}</h3>
                <span className="text-[10px] text-zinc-500 font-mono">{data.ticker}</span>
            </div>
            <div className="text-right">
                <span className={`text-xs font-bold flex items-center justify-end gap-1 ${getChangeColor(data.chg_pct)}`}>
                    {data.chg_pct > 0 ? <TrendingUp size={12} /> : data.chg_pct < 0 ? <TrendingDown size={12} /> : <Minus size={12} />}
                    {Math.abs(data.chg_pct).toFixed(2)}%
                </span>
            </div>
        </div>

        <div className="flex justify-between items-end">
            <span className="text-xl font-mono font-bold text-white tracking-tight">{data.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            <div className="w-20 h-8 opacity-80">
                <Sparkline
                    data={data.sparkline}
                    color={data.chg_pct >= 0 ? '#10b981' : '#f43f5e'}
                    width={80}
                    height={32}
                />
            </div>
        </div>
    </div>
);

const RateRow: React.FC<MarketItemProps> = ({ data, onSelect }) => (
    <div
        onClick={() => onSelect({ ticker: data.ticker, name: data.name })}
        className="flex items-center justify-between p-3 border-b border-zinc-800 last:border-0 hover:bg-zinc-800/30 cursor-pointer transition-colors"
    >
        <div className="flex items-center gap-3">
            <div className={`w-1 h-8 rounded-full ${data.chg_pct >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
            <div>
                <span className="block font-bold text-zinc-200 text-sm">{data.name}</span>
                <span className="block text-[10px] text-zinc-500">{data.ticker}</span>
            </div>
        </div>
        <div className="text-right">
            <span className="block font-mono text-zinc-300 text-sm">{data.price.toFixed(3)}%</span>
            <span className={`text-[10px] font-bold ${getChangeColor(data.chg_pct)}`}>
                {data.chg_pct > 0 ? '+' : ''}{data.chg_pct.toFixed(2)}%
            </span>
        </div>
    </div>
);

export const TestMarketsView: React.FC = () => {
    const [summary, setSummary] = useState<TestMarketSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [selectedAsset, setSelectedAsset] = useState<{ ticker: string, name: string } | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await getTestMarketSummary();
            setSummary(data);
            setLastUpdated(new Date());
        } catch (e) {
            console.error("Erro ao atualizar panorama:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(() => {
            getTestMarketSummary().then((data) => {
                setSummary(data);
                setLastUpdated(new Date());
            });
        }, 5000); // 5 segundos polling
        return () => clearInterval(interval);
    }, []);

    const handleSelectAsset = (asset: { ticker: string, name: string }) => {
        setSelectedAsset(asset);
    };

    if (!summary) {
        return (
            <div className="h-full flex flex-col items-center justify-center gap-3 animate-pulse">
                <RefreshCw size={32} className="text-emerald-500 animate-spin" />
                <span className="text-zinc-500 text-sm font-mono uppercase">Conectando ao Backend de Mercado...</span>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-[1600px] mx-auto space-y-8">

            {/* CABEÇALHO */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-zinc-800 pb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Zap className="text-emerald-500 fill-emerald-500/20" /> Panorama de Mercado
                    </h1>
                    <div className="flex items-center gap-3 mt-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${summary.sentiment === 'risk-on' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                summary.sentiment === 'risk-off' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                                    'bg-zinc-800 text-zinc-400 border-zinc-700'
                            }`}>
                            Sentimento: {summary.sentiment}
                        </span>
                        <span className="text-[10px] text-zinc-500 flex items-center gap-1">
                            <RefreshCw size={10} className={loading ? "animate-spin" : ""} />
                            {lastUpdated ? `Atualizado há ${Math.floor((Date.now() - lastUpdated.getTime()) / 1000)}s` : 'Atualizando...'}
                        </span>
                    </div>
                </div>

                <button
                    onClick={() => setSelectedAsset({ ticker: '^VIX', name: 'Volatilidade VIX' })}
                    className="flex items-center gap-2 bg-rose-900/10 border border-rose-900/30 text-rose-400 px-4 py-2 rounded-lg text-xs font-bold uppercase hover:bg-rose-900/20 transition-colors"
                >
                    <AlertTriangle size={14} /> Monitorar Risco
                </button>
            </div>

            {/* SEÇÃO 1: ÍNDICES GLOBAIS */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 text-zinc-400 border-b border-zinc-800 pb-2">
                    <Globe size={16} />
                    <h2 className="text-sm font-bold uppercase tracking-wider">Índices Globais</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {summary.blocks.global.map(asset => (
                        <MarketCard key={asset.ticker} data={asset} onSelect={handleSelectAsset} />
                    ))}
                </div>
            </section>

            {/* SEÇÃO 2: ÍNDICES BRASIL (Destaque) */}
            <section className="space-y-4">
                <div className="flex items-center gap-2 text-zinc-400 border-b border-zinc-800 pb-2">
                    <Flag size={16} />
                    <h2 className="text-sm font-bold uppercase tracking-wider">Brasil (B3)</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {summary.blocks.brazil.map(asset => (
                        <MarketCard key={asset.ticker} data={asset} onSelect={handleSelectAsset} />
                    ))}
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* SEÇÃO 3: MOEDAS */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2 text-zinc-400 border-b border-zinc-800 pb-2">
                        <Coins size={16} />
                        <h2 className="text-sm font-bold uppercase tracking-wider">Moedas & Cripto</h2>
                    </div>
                    <div className="flex flex-col gap-3">
                        {summary.blocks.fx.map(asset => (
                            <MarketCard key={asset.ticker} data={asset} onSelect={handleSelectAsset} />
                        ))}
                    </div>
                </section>

                {/* SEÇÃO 4: COMMODITIES */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2 text-zinc-400 border-b border-zinc-800 pb-2">
                        <Box size={16} />
                        <h2 className="text-sm font-bold uppercase tracking-wider">Commodities</h2>
                    </div>
                    <div className="flex flex-col gap-3">
                        {summary.blocks.commodities.map(asset => (
                            <MarketCard key={asset.ticker} data={asset} onSelect={handleSelectAsset} />
                        ))}
                    </div>
                </section>

                {/* SEÇÃO 5: JUROS & RATES */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2 text-zinc-400 border-b border-zinc-800 pb-2">
                        <Percent size={16} />
                        <h2 className="text-sm font-bold uppercase tracking-wider">Juros & Bonds</h2>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
                        {summary.blocks.rates.map(asset => (
                            <RateRow key={asset.ticker} data={asset} onSelect={handleSelectAsset} />
                        ))}
                    </div>
                </section>

            </div>

            {/* MODAL DE DETALHES */}
            {selectedAsset && (
                <AssetDetailModal
                    ticker={selectedAsset.ticker}
                    name={selectedAsset.name}
                    onClose={() => setSelectedAsset(null)}
                />
            )}
        </div>
    );
};