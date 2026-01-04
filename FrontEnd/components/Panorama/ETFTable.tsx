/**
 * ==============================================================================
 * ETFTABLE.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to ETFTable.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { ArrowUpRight, ArrowDownRight, Crown, Loader2 } from 'lucide-react';

interface ETFTableProps {
    assets: Asset[];
}

export const ETFTable: React.FC<ETFTableProps> = ({ assets }) => {
    if (!assets || assets.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-2 opacity-50">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-[10px]">Dados indisponíveis</span>
            </div>
        );
    }

    const winner = [...assets].sort((a, b) => b.chg_pct - a.chg_pct)[0];

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 space-y-1.5 overflow-y-auto custom-scrollbar">
                {assets.map((asset) => {
                    const isWinner = asset.ticker === winner.ticker;
                    const color = asset.chg_pct >= 0 ? 'text-emerald-500' : 'text-rose-500';
                    
                    return (
                        <div 
                            key={asset.ticker} 
                            className={`
                                flex items-center justify-between px-3 py-2 rounded border 
                                ${isWinner ? 'bg-zinc-800/60 border-zinc-600/50' : 'bg-transparent border-zinc-800/30'}
                            `}
                        >
                            <div className="flex items-center gap-2">
                                {isWinner && <Crown size={12} className="text-amber-500 shrink-0" />}
                                <div>
                                    <span className={`block font-bold text-[11px] leading-tight ${isWinner ? 'text-white' : 'text-zinc-400'}`}>
                                        {asset.name.split('(')[0]}
                                    </span>
                                </div>
                            </div>
                            
                            <div className="text-right shrink-0">
                                <span className={`text-[10px] font-mono font-bold flex items-center justify-end ${color}`}>
                                    {asset.chg_pct >= 0 ? '+' : ''}{asset.chg_pct.toFixed(2)}%
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
