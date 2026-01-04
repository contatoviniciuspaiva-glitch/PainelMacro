/**
 * ==============================================================================
 * MARKETBLOCK.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketBlock.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React from 'react';
import { Asset } from '../../types';
import { TickerCard } from './TickerCard';
import { GripHorizontal } from 'lucide-react';

interface MarketBlockProps {
    title: string;
    assets: Asset[];
    layout?: 'list' | 'grid';
    gridCols?: number;
}

export const MarketBlock: React.FC<MarketBlockProps> = ({ title, assets, layout = 'list', gridCols = 4 }) => {
    return (
        <div className="bg-[#09090b] border border-zinc-800 rounded-lg flex flex-col overflow-hidden shadow-sm h-full w-full">
            {/* Header com Drag Handle */}
            <div className="bg-zinc-900/50 px-3 py-2 border-b border-zinc-800 flex items-center justify-between shrink-0 grid-drag-handle cursor-grab active:cursor-grabbing group">
                <div className="flex items-center gap-2">
                    <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest truncate select-none">{title}</h3>
                </div>
                <GripHorizontal size={12} className="text-zinc-700 group-hover:text-zinc-500 transition-colors" />
            </div>

            <div className="p-0 flex-1 overflow-y-auto custom-scrollbar">
                {layout === 'grid' ? (
                    <div 
                        className="grid gap-1 p-2"
                        style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
                    >
                        {assets.map(asset => (
                             <TickerCard key={asset.ticker} asset={asset} variant="box" />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col">
                        {assets.map(asset => (
                            <TickerCard key={asset.ticker} asset={asset} variant="default" />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};