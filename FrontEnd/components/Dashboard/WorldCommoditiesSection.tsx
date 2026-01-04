/**
 * ==============================================================================
 * WORLDCOMMODITIESSECTION.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to WorldCommoditiesSection.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState } from 'react';
import { Globe, Coins, Factory, Sprout, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';
import TVGlobalCurrenciesWidget from './TVGlobalCurrenciesWidget';
import TVEmergingCurrenciesWidget from './TVEmergingCurrenciesWidget';
import TVMetalsEnergyWidget from './TVMetalsEnergyWidget';
import TVAgroCommoditiesWidget from './TVAgroCommoditiesWidget';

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

export const WorldCommoditiesSection: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="bg-[#09090b] border border-zinc-800 rounded-lg border-t-4 border-t-purple-600 overflow-hidden shadow-xl mt-4 transition-all duration-300">
      
      <div 
        className="bg-zinc-900/50 p-3 border-b border-zinc-800 flex items-center justify-between cursor-pointer hover:bg-zinc-900 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="bg-purple-600/10 p-1.5 rounded text-purple-500 border border-purple-500/20">
            <Globe size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">Moedas & Commodities</h2>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Moedas e Matérias-Primas Globais</p>
          </div>
        </div>

        <div className="text-zinc-500 hover:text-purple-400 transition-colors">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
            
            <MarketCard 
                title="Moedas Fortes (DXY)" 
                icon={<DollarSign size={12} className="text-blue-400"/>}
                className="h-[340px]" 
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-blue-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVGlobalCurrenciesWidget />
                </div>
            </MarketCard>

            <MarketCard 
                title="Moedas Emergentes" 
                icon={<Coins size={12} className="text-amber-400"/>}
                className="h-[340px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-amber-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVEmergingCurrenciesWidget />
                </div>
            </MarketCard>

            <MarketCard 
                title="Metais & Energia" 
                icon={<Factory size={12} className="text-slate-400"/>}
                className="h-[340px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-slate-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVMetalsEnergyWidget />
                </div>
            </MarketCard>

            <MarketCard 
                title="Agrícolas" 
                icon={<Sprout size={12} className="text-emerald-400"/>}
                className="h-[340px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-emerald-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                   <TVAgroCommoditiesWidget />
                </div>
            </MarketCard>

          </div>
        </div>
      )}
    </div>
  );
};