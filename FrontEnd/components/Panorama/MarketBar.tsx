/**
 * ==============================================================================
 * MARKETBAR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketBar.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface MarketBarProps {
    data: Asset[];
}

export const MarketBar: React.FC<MarketBarProps> = ({ data }) => {
    // Filtrar apenas os essenciais para a fita
    const allowedTickers = ['SPX', 'NDX', 'DJI', 'VIX', 'DXY', 'US10Y', 'CL1!', 'GC1!'];
    const filteredData = data.filter(a => allowedTickers.includes(a.ticker));

    return (
        <div className="w-full bg-[#0F0F0F] border-b border-zinc-800 h-9 overflow-hidden flex items-center relative z-20">
            <div className="flex items-center px-4 border-r border-zinc-800 bg-zinc-900 h-full z-10 shadow-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 animate-pulse">
                    MARKET PULSE
                </span>
            </div>
            <div className="animate-marquee flex items-center gap-8 whitespace-nowrap px-4 hover:pause-animation mask-image-gradient">
                {[...filteredData, ...filteredData].map((asset, idx) => ( 
                    <div key={`${asset.ticker}-${idx}`} className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-zinc-300">{asset.ticker}</span>
                        <span className="font-mono text-zinc-400">{asset.price.toLocaleString()}</span>
                        <span className={`flex items-center font-bold ${asset.chg_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {asset.chg_pct > 0 ? <ArrowUp size={10} /> : asset.chg_pct < 0 ? <ArrowDown size={10} /> : <Minus size={10} />}
                            {Math.abs(asset.chg_pct).toFixed(2)}%
                        </span>
                    </div>
                ))}
            </div>
            
            <style>{`
                .animate-marquee { animation: marquee 30s linear infinite; }
                .hover\\:pause-animation:hover { animation-play-state: paused; }
                @keyframes marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
            `}</style>
        </div>
    );
};
