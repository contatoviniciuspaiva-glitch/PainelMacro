/**
 * ==============================================================================
 * MARKETCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface MarketCardProps {
    asset?: Asset; // Opcional para suportar estado de loading/skeleton
    loading?: boolean;
}

export const MarketCard: React.FC<MarketCardProps> = ({ asset, loading = false }) => {
    if (loading || !asset) {
        return (
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 h-20 animate-pulse flex flex-col justify-between">
                <div className="flex justify-between items-start">
                    <div className="h-3 w-16 bg-zinc-800 rounded"></div>
                    <div className="h-3 w-8 bg-zinc-800 rounded"></div>
                </div>
                <div className="flex justify-between items-end">
                    <div className="h-5 w-24 bg-zinc-800 rounded"></div>
                </div>
            </div>
        );
    }

    const isPos = (asset.chg_pct || 0) > 0;
    const isNeg = (asset.chg_pct || 0) < 0;
    
    // Cores exatas solicitadas: Verde #4ADE80 (emerald-400), Vermelho #F87171 (rose-400)
    const colorClass = isPos ? 'text-emerald-400' : isNeg ? 'text-rose-400' : 'text-zinc-500';
    
    // Formatação inteligente do nome
    const displayName = (asset.name || '')
        .replace('Future', '')
        .replace('Index', '')
        .replace('Industrial', 'Ind.')
        .replace('Financial', 'Fin.')
        .split('(')[0]
        .trim();

    return (
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 flex flex-col justify-between h-20 transition-all hover:border-zinc-700">
            <div className="flex justify-between items-start min-w-0">
                <div className="flex flex-col min-w-0 pr-2">
                    <span className="text-[11px] font-bold text-zinc-300 uppercase truncate leading-none" title={asset.name}>
                        {displayName}
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono mt-1">{asset.ticker}</span>
                </div>
                <div className={`flex items-center gap-0.5 text-[10px] font-bold ${colorClass} bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800/50`}>
                    {isPos && <ArrowUp size={10} strokeWidth={3} />}
                    {isNeg && <ArrowDown size={10} strokeWidth={3} />}
                    {!isPos && !isNeg && <Minus size={10} />}
                    {Math.abs(asset.chg_pct || 0).toFixed(2)}%
                </div>
            </div>

            <div className="flex justify-between items-end">
                <span className="text-lg font-mono font-bold text-white tracking-tight leading-none">
                    {asset.price?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '--'}
                </span>
            </div>
        </div>
    );
};
