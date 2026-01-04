/**
 * ==============================================================================
 * COMMODITYBOX.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to CommodityBox.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface CommodityBoxProps {
    title: string;
    assets: Asset[];
    icon?: React.ReactNode;
    colorTheme?: 'amber' | 'blue' | 'purple' | 'emerald';
}

export const CommodityBox: React.FC<CommodityBoxProps> = ({ title, assets, icon, colorTheme = 'amber' }) => {
    return (
        <div className="bg-[#09090b] border border-zinc-800 rounded-lg overflow-hidden shadow-lg h-full flex flex-col">
            <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                    {icon && <span className="text-zinc-500">{icon}</span>}
                    <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">{title}</h3>
                </div>
            </div>
            
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/50 custom-scrollbar">
                {assets.map((asset) => {
                    const isPos = asset.chg_pct >= 0;
                    return (
                        <div key={asset.ticker} className="flex items-center justify-between px-3 py-2 hover:bg-zinc-800/30 transition-colors group">
                            <div className="flex flex-col">
                                <span className="font-bold text-zinc-300 text-[11px] group-hover:text-white truncate max-w-[120px]" title={asset.name}>
                                    {asset.name.split('(')[0]}
                                </span>
                                <span className="text-[9px] text-zinc-500 font-mono">{asset.ticker}</span>
                            </div>
                            <div className="text-right">
                                <span className="block font-mono text-zinc-300 text-[11px]">
                                    {asset.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                                <span className={`text-[9px] font-bold flex items-center justify-end gap-0.5 ${isPos ? 'text-emerald-500' : 'text-rose-500'}`}>
                                    {isPos ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                                    {Math.abs(asset.chg_pct).toFixed(2)}%
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
