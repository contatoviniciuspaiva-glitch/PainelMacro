/**
 * ==============================================================================
 * BRAZILMARKETSECTION.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to BrazilMarketSection.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState } from 'react';
import { Clock, TrendingUp, Layers, Zap, Flag, BarChart2, ChevronDown, ChevronUp } from 'lucide-react';
import TVBrazilIndicesWidget from './TVBrazilIndicesWidget';
import TVBrazilFuturesWidget from './TVBrazilFuturesWidget';
import TVBrazilRatesWidget from './TVBrazilRatesWidget';
import TVBrazilBlueChipsWidget from './TVBrazilBlueChipsWidget';
import TVBrazilSectorsWidget from './TVBrazilSectorsWidget';

// Wrapper Padronizado
const MarketCard = ({ 
    title, 
    icon, 
    children, 
    className = "",
    bgColor = "bg-[#09090b]",
    borderColor = "border-t-zinc-700"
}: { 
    title: string; 
    icon: React.ReactNode; 
    children?: React.ReactNode; 
    className?: string; 
    bgColor?: string;
    borderColor?: string;
}) => (
  <div className={`${bgColor} border-t-4 ${borderColor} rounded-lg border border-zinc-800 flex flex-col h-full overflow-hidden hover:border-zinc-700 transition-colors ${className}`}>
     <div className="px-3 py-1.5 border-b border-zinc-800 flex items-center gap-2 bg-zinc-900/50 flex-none h-[36px]">
        <span className="opacity-80">{icon}</span>
        <h4 className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider flex-1 truncate">{title}</h4>
     </div>
     <div className="flex-1 relative flex flex-col">
        {children}
     </div>
  </div>
);

export const BrazilMarketSection: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="bg-[#09090b] border border-zinc-800 rounded-lg border-t-4 border-t-emerald-600 overflow-hidden shadow-xl mt-4 transition-all duration-300">
      
      <div 
        className="bg-zinc-900/50 p-3 border-b border-zinc-800 flex items-center justify-between cursor-pointer hover:bg-zinc-900 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600/10 p-1.5 rounded text-emerald-500 border border-emerald-500/20">
            <Flag size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">Brasil</h2>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Visão Geral do Mercado Local</p>
          </div>
        </div>

        <div className="text-zinc-500 hover:text-emerald-400 transition-colors">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
            
            <MarketCard 
                title="Índices à Vista" 
                icon={<BarChart2 size={12} className="text-emerald-400"/>}
                className="h-[280px]" 
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-emerald-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVBrazilIndicesWidget />
                </div>
            </MarketCard>

            <MarketCard 
                title="Futuros" 
                icon={<Clock size={12} className="text-amber-400"/>}
                className="h-[280px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-amber-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVBrazilFuturesWidget />
                </div>
            </MarketCard>

            <MarketCard 
                title="Curva de Juros (DI)" 
                icon={<TrendingUp size={12} className="text-rose-400"/>}
                className="h-[280px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-rose-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVBrazilRatesWidget />
                </div>
            </MarketCard>

            {/* Linha 2 - Widgets Maiores */}
            <MarketCard 
                title="Setores IBOV" 
                icon={<Layers size={12} className="text-cyan-400"/>}
                className="h-[420px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-cyan-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                   <TVBrazilSectorsWidget />
                </div>
            </MarketCard>

            <MarketCard 
                title="Principais Ações IBOV" 
                icon={<Zap size={12} className="text-indigo-400"/>}
                className="h-[420px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-indigo-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                    <TVBrazilBlueChipsWidget />
                </div>
            </MarketCard>

          </div>
        </div>
      )}
    </div>
  );
};