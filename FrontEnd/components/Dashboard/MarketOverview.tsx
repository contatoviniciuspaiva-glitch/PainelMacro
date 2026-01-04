/**
 * ==============================================================================
 * MARKETOVERVIEW.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketOverview.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState } from 'react';
import { Asset, MarketSummary } from '../../types';
import { getMarketSummary } from '../../services/api';
import { Globe, DollarSign, Box, Flag, Zap, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Layers, BarChart2, Scale, RefreshCw } from 'lucide-react';

interface AssetCardProps {
    asset: Asset;
    variant?: 'headline' | 'compact' | 'sector';
}

const AssetCard: React.FC<AssetCardProps> = ({ asset, variant = 'compact' }) => {
    const isPos = asset.chg_pct >= 0;
    const colorClass = isPos ? 'text-emerald-400' : 'text-rose-400';
    const bgClass = isPos ? 'bg-emerald-500/5' : 'bg-rose-500/5';
    const borderClass = isPos ? 'border-emerald-500/20' : 'border-rose-500/20';

    // HEADLINE (Card Grande)
    if (variant === 'headline') {
        return (
            <div className={`p-4 rounded-lg border ${borderClass} ${bgClass} flex flex-col justify-between h-28 transition-all hover:scale-[1.02] hover:shadow-lg`}>
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="font-bold text-white text-sm uppercase tracking-wide truncate max-w-[140px]" title={asset.name}>{asset.name}</h3>
                        <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">{asset.ticker}</span>
                    </div>
                    <div className={`p-1.5 rounded-md ${isPos ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
                        {isPos ? <TrendingUp size={18} className={colorClass} /> : <TrendingDown size={18} className={colorClass} />}
                    </div>
                </div>
                <div className="flex items-end justify-between mt-2">
                    <span className="text-2xl font-mono font-bold text-white tracking-tight leading-none">
                        {asset.price?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '--'}
                    </span>
                    <div className={`flex items-center gap-1 font-bold ${colorClass} bg-zinc-900/50 px-2 py-0.5 rounded text-xs`}>
                        <span>{isPos ? '+' : ''}{asset.chg_pct?.toFixed(2) || '0.00'}%</span>
                    </div>
                </div>
            </div>
        );
    }

    // SECTOR (Visual de Heatmap)
    if (variant === 'sector') {
         return (
            <div className={`p-2 rounded border ${borderClass} ${bgClass} flex flex-col items-center justify-center text-center h-20 transition-colors hover:brightness-110 cursor-default`}>
                <span className="text-[10px] font-bold text-zinc-300 uppercase truncate w-full mb-1">{asset.name.split('(')[0]}</span>
                <span className="text-sm font-bold text-white tracking-tight">{asset.chg_pct?.toFixed(2)}%</span>
            </div>
         );
    }

    // COMPACT (Lista)
    return (
        <div className="flex items-center justify-between p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-zinc-700 transition-colors h-full">
            <div className="flex flex-col">
                <span className="font-bold text-zinc-200 text-xs truncate max-w-[110px]" title={asset.name}>{asset.name}</span>
                <span className="text-[9px] text-zinc-500">{asset.ticker}</span>
            </div>
            <div className="text-right">
                <span className="block font-mono text-zinc-300 text-xs">{asset.price?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '--'}</span>
                <span className={`text-[9px] font-bold flex items-center justify-end gap-0.5 ${colorClass}`}>
                    {isPos ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                    {Math.abs(asset.chg_pct || 0).toFixed(2)}%
                </span>
            </div>
        </div>
    );
};

export const MarketOverview: React.FC = () => {
    const [summary, setSummary] = useState<MarketSummary | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        const data = await getMarketSummary();
        if (data) setSummary(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // 30s polling
        return () => clearInterval(interval);
    }, []);

    if (loading && !summary) {
        return (
            <div className="p-12 text-center flex flex-col items-center gap-3">
                <RefreshCw className="animate-spin text-zinc-600" />
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Carregando Dados Reais...</span>
            </div>
        );
    }

    if (!summary || !summary.blocks) {
         return (
            <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-lg text-center text-zinc-500 text-sm">
                Conectando ao feed de dados...
            </div>
        );
    }

    // Correctly matching keys from types.ts MarketSummary.blocks
    // Destructuring with alias to match variable usage in component
    const { 
        headline, 
        fx: currencies, 
        commodities, 
        us_setores: sectors_us, 
        br_setores: sectors_br, 
        fatores: factors 
    } = summary.blocks;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            
            {/* 1. HEADLINE (Grid Grande) */}
            <div>
                <div className="flex items-center gap-2 mb-3 px-1">
                    <Globe size={16} className="text-blue-500" />
                    <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Mercado Global (Termômetro)</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {headline.map((asset) => (
                        <AssetCard key={asset.ticker} asset={asset} variant="headline" />
                    ))}
                </div>
            </div>

            {/* 2. LAYOUT EM COLUNAS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                
                {/* COLUNA 1: MACRO (FX, JUROS, COMMODITIES) */}
                <div className="flex flex-col gap-4">
                    
                    {/* FX & Rates */}
                    <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4 shadow-sm h-full">
                        <div className="flex items-center gap-2 mb-3 border-b border-zinc-800 pb-2">
                            <DollarSign size={14} className="text-emerald-500" />
                            <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Câmbio & Juros</h3>
                        </div>
                        <div className="space-y-2">
                            {currencies.map(asset => <AssetCard key={asset.ticker} asset={asset} variant="compact" />)}
                        </div>
                    </div>

                    {/* Commodities */}
                    <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4 shadow-sm h-full">
                         <div className="flex items-center gap-2 mb-3 border-b border-zinc-800 pb-2">
                            <Box size={14} className="text-amber-500" />
                            <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Commodities</h3>
                        </div>
                        <div className="space-y-2">
                            {commodities.map(asset => <AssetCard key={asset.ticker} asset={asset} variant="compact" />)}
                        </div>
                    </div>
                </div>

                {/* COLUNA 2: SETORES EUA (Heatmap Style) */}
                <div className="flex flex-col gap-4">
                    <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4 shadow-sm h-full">
                        <div className="flex items-center gap-2 mb-3 border-b border-zinc-800 pb-2">
                            <Layers size={14} className="text-blue-400" />
                            <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Setores S&P 500</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {sectors_us.map(asset => <AssetCard key={asset.ticker} asset={asset} variant="sector" />)}
                        </div>
                    </div>
                </div>

                {/* COLUNA 3: SETORES BRASIL & FATORES */}
                <div className="flex flex-col gap-4 lg:col-span-1 xl:col-span-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
                        
                        {/* Brasil */}
                        <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center gap-2 mb-3 border-b border-zinc-800 pb-2">
                                <Flag size={14} className="text-emerald-500" />
                                <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Setores & Renda Fixa (Brasil)</h3>
                            </div>
                            <div className="grid grid-cols-1 gap-2 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
                                {sectors_br.map(asset => <AssetCard key={asset.ticker} asset={asset} variant="compact" />)}
                            </div>
                        </div>

                        {/* Fatores de Estilo */}
                        <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col">
                             <div className="flex items-center gap-2 mb-3 border-b border-zinc-800 pb-2">
                                <Scale size={14} className="text-purple-500" />
                                <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Fatores de Estilo</h3>
                            </div>
                            <div className="flex-1 space-y-2">
                                {factors.map(asset => <AssetCard key={asset.ticker} asset={asset} variant="compact" />)}
                            </div>
                            
                            {/* Dica de Leitura */}
                            <div className="mt-4 p-3 bg-zinc-900/50 rounded border border-zinc-800 text-[10px] text-zinc-500 leading-relaxed">
                                <strong className="text-zinc-400 block mb-1">Como ler:</strong>
                                Se <strong>Growth</strong> vence <strong>Value</strong>, o mercado busca risco.
                                Se <strong>Min Volatility</strong> sobe, o mercado busca proteção.
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
};
