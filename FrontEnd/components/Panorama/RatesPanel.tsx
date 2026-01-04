/**
 * ==============================================================================
 * RATESPANEL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to RatesPanel.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { TrendingUp, TrendingDown, Activity, AlertCircle, LineChart } from 'lucide-react';

interface RatesPanelProps {
    assets: Asset[];
}

export const RatesPanel: React.FC<RatesPanelProps> = ({ assets }) => {
    // Tenta capturar os yields principais
    const us10y = assets.find(a => a.ticker.includes('TNX'))?.price || 0;
    const us5y = assets.find(a => a.ticker.includes('FVX'))?.price || 0;
    
    // Cálculo do Spread (Curva)
    const spreadVal = us10y - us5y;
    const isInverted = spreadVal < 0;

    return (
        <div className="bg-[#09090b] border border-zinc-800 rounded-lg p-4 shadow-lg h-full flex flex-col relative overflow-hidden">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-800 grid-drag-handle cursor-grab active:cursor-grabbing">
                <div className="flex items-center gap-2">
                    <Activity size={16} className="text-blue-500" />
                    <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider select-none">Treasuries (Yields)</h3>
                </div>
            </div>

            <div className="flex-1 flex flex-col justify-start gap-3 overflow-y-auto custom-scrollbar">
                {assets.map((asset) => (
                    <div key={asset.ticker} className="flex items-center justify-between group">
                        <div className="flex flex-col">
                            <span className="font-bold text-zinc-200 text-xs group-hover:text-blue-400 transition-colors">{asset.name}</span>
                            <span className="text-[9px] text-zinc-500 font-mono">{asset.ticker}</span>
                        </div>
                        <div className="text-right">
                            <span className="block font-mono font-bold text-white text-sm">
                                {asset.price.toFixed(3)}%
                            </span>
                            <span className={`text-[9px] font-bold flex items-center justify-end gap-1 ${asset.chg_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {asset.chg_pct >= 0 ? <TrendingUp size={10}/> : <TrendingDown size={10}/>}
                                {Math.abs(asset.chg_pct).toFixed(2)}%
                            </span>
                        </div>
                    </div>
                ))}
            </div>
            
            {/* CURVA DE JUROS (INDICADOR DE RECESSÃO) */}
            {(us10y > 0 && us5y > 0) && (
                <div className={`mt-auto pt-4`}>
                    <div className={`p-3 rounded border flex items-center justify-between ${isInverted ? 'bg-rose-900/10 border-rose-500/30' : 'bg-emerald-900/10 border-emerald-500/30'}`}>
                        <div className="flex items-center gap-3">
                            <div className={`p-1.5 rounded-full ${isInverted ? 'bg-rose-500/20 text-rose-500' : 'bg-emerald-500/20 text-emerald-500'}`}>
                                <LineChart size={16} />
                            </div>
                            <div>
                                <span className={`block text-[10px] font-bold uppercase ${isInverted ? 'text-rose-400' : 'text-emerald-400'}`}>
                                    Curva 10Y-5Y
                                </span>
                                <span className="text-[9px] text-zinc-400">
                                    {isInverted ? '⚠️ Invertida (Risco)' : '✅ Normal (Expansão)'}
                                </span>
                            </div>
                        </div>
                        <span className={`text-lg font-mono font-bold ${isInverted ? 'text-rose-500' : 'text-emerald-500'}`}>
                            {spreadVal.toFixed(2)} bps
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
};
