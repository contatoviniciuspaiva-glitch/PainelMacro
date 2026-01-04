/**
 * ==============================================================================
 * HEATMAPSECTION.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to HeatmapSection.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState } from 'react';
import { LayoutGrid, ChevronDown, ChevronUp } from 'lucide-react';
import TVSP500HeatmapWidget from './TVSP500HeatmapWidget';
import TVIbovHeatmapWidget from './TVIbovHeatmapWidget';

export const HeatmapSection: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="bg-[#09090b] border border-zinc-800 rounded-lg border-t-4 border-t-orange-600 overflow-hidden shadow-xl mt-4 transition-all duration-300">
      
      <div 
        className="bg-zinc-900/50 p-3 border-b border-zinc-800 flex items-center justify-between cursor-pointer hover:bg-zinc-900 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="bg-orange-600/10 p-1.5 rounded text-orange-500 border border-orange-500/20">
            <LayoutGrid size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">HeatMaps Mercados</h2>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Mapa de Calor S&P 500 e Ibovespa</p>
          </div>
        </div>

        <div className="text-zinc-500 hover:text-orange-400 transition-colors">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            <div className="bg-[#0F0F0F] border border-zinc-800 rounded-lg overflow-hidden h-[420px] shadow-lg flex flex-col">
                <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900/50 text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between h-[36px]">
                   <span>Ibovespa Heatmap</span>
                   <span className="text-[9px] text-emerald-500 border border-emerald-500/20 bg-emerald-500/10 px-1.5 rounded">B3</span>
                </div>
                <div className="flex-1 w-full">
                   <TVIbovHeatmapWidget />
                </div>
            </div>

            <div className="bg-[#0F0F0F] border border-zinc-800 rounded-lg overflow-hidden h-[420px] shadow-lg flex flex-col">
                <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900/50 text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between h-[36px]">
                   <span>S&P 500 Heatmap</span>
                   <span className="text-[9px] text-blue-500 border border-blue-500/20 bg-blue-500/10 px-1.5 rounded">NYSE/NASDAQ</span>
                </div>
                <div className="flex-1 w-full">
                   <TVSP500HeatmapWidget />
                </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};