/**
 * ==============================================================================
 * TICKERCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TickerCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface TickerCardProps {
    asset: Asset;
    variant?: 'default' | 'box';
}

export const TickerCard: React.FC<TickerCardProps> = ({ asset, variant = 'default' }) => {
    const isPos = asset.chg_pct > 0;
    const isNeg = asset.chg_pct < 0;
    
    const colorClass = isPos ? 'text-emerald-500' : isNeg ? 'text-rose-500' : 'text-zinc-500';
    const barColor = isPos ? 'bg-emerald-500' : isNeg ? 'bg-rose-500' : 'bg-zinc-700';

    if (variant === 'box') {
        return (
            <div className={`p-2 rounded border bg-zinc-900/50 border-zinc-800 flex flex-col justify-between h-full hover:border-zinc-600 transition-colors group min-h-[50px]`}>
                <div className="flex justify-between items-start gap-1">
                     <span className="text-[10px] font-bold text-zinc-400 uppercase truncate w-full group-hover:text-white" title={asset.name}>
                        {asset.name}
                    </span>
                    <span className={`text-[9px] font-bold flex items-center shrink-0 ${colorClass}`}>
                         {Math.abs(asset.chg_pct).toFixed(2)}%
                    </span>
                </div>
                 <div className="mt-0.5">
                    <span className="text-xs font-mono font-bold text-white tracking-tight block">
                        {asset.price.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </span>
                 </div>
            </div>
        );
    }

    // Micro Row variant (Ultra Compact)
    return (
        <div className="flex items-center justify-between py-1 px-3 hover:bg-zinc-800/40 transition-colors group border-b border-zinc-800/30 last:border-0 h-[28px]">
            <div className="flex items-center gap-2 overflow-hidden min-w-0">
                <div className={`w-0.5 h-3 rounded-full shrink-0 ${barColor} opacity-70 group-hover:opacity-100 transition-opacity`}></div>
                <div className="flex items-center gap-2 min-w-0">
                     <span className="text-[10px] font-bold text-zinc-300 truncate group-hover:text-white leading-none pt-0.5" title={asset.name}>
                        {asset.name}
                    </span>
                    <span className="text-[8px] text-zinc-600 font-mono truncate hidden 2xl:inline-block pt-0.5">{asset.ticker}</span>
                </div>
            </div>
            
            <div className="text-right shrink-0 ml-2 flex items-center gap-2">
                <span className="font-mono font-bold text-zinc-400 text-[10px] leading-none">
                    {asset.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className={`text-[9px] font-bold w-10 flex items-center justify-end gap-0.5 ${colorClass}`}>
                    {isPos ? <ArrowUpRight size={8} /> : isNeg ? <ArrowDownRight size={8} /> : <Minus size={8} />}
                    {Math.abs(asset.chg_pct).toFixed(2)}%
                </span>
            </div>
        </div>
    );
};
