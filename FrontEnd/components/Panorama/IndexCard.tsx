/**
 * ==============================================================================
 * INDEXCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to IndexCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export const IndexCard: React.FC<{ asset: Asset }> = ({ asset }) => {
    const isPos = asset.chg_pct > 0;
    const isNeg = asset.chg_pct < 0;
    const isNeutral = asset.chg_pct === 0;

    const colorClass = isPos ? 'text-emerald-500' : isNeg ? 'text-rose-500' : 'text-zinc-400';
    const bgClass = isPos ? 'bg-emerald-500/5 border-emerald-500/20' : isNeg ? 'bg-rose-500/5 border-rose-500/20' : 'bg-zinc-800/50 border-zinc-700/50';

    return (
        <div className={`border rounded px-3 py-2 flex flex-col justify-between h-20 shadow-sm relative overflow-hidden group ${bgClass} hover:border-opacity-50 transition-colors`}>
            
            {/* Header: Nome + Ticker */}
            <div className="flex justify-between items-start z-10">
                <div className="flex flex-col max-w-full">
                    <span className="text-[10px] font-bold text-zinc-300 uppercase truncate" title={asset.name}>
                        {asset.name}
                    </span>
                    <span className="text-[8px] text-zinc-500 font-mono hidden xl:block">{asset.ticker}</span>
                </div>
            </div>
            
            {/* Body: Preço + Variação */}
            <div className="flex items-end justify-between z-10 mt-1">
                <span className="text-sm font-mono font-bold text-white tracking-tight leading-none">
                    {asset.price.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </span>
                <div className={`flex items-center gap-0.5 text-[10px] font-bold ${colorClass}`}>
                    {isPos && <TrendingUp size={10} />}
                    {isNeg && <TrendingDown size={10} />}
                    {isNeutral && <Minus size={10} />}
                    {Math.abs(asset.chg_pct).toFixed(2)}%
                </div>
            </div>

            {/* Background Accent */}
            <div className={`absolute right-0 bottom-0 w-8 h-8 rounded-tl-full opacity-5 ${isPos ? 'bg-emerald-500' : isNeg ? 'bg-rose-500' : 'bg-zinc-500'}`}></div>
        </div>
    );
};
