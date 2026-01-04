/**
 * ==============================================================================
 * USMARKETSECTION.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to USMarketSection.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState } from 'react';
import { USMarketData } from '../../types';
import { Clock, TrendingUp, Layers, Zap, Briefcase, BarChart2, Activity, ChevronDown, ChevronUp } from 'lucide-react';
import TVIndicesWidget from './TVIndicesWidget';
import TVFuturesWidget from './TVFuturesWidget';
import TVTreasuriesWidget from './TVTreasuriesWidget';
import TVSevenMagnificsWidget from './TVSevenMagnificsWidget';
import TVSectorsWidget from './TVSectorsWidget';
import TVETFsWidget from './TVETFsWidget';

interface USMarketSectionProps {
  data: USMarketData;
}

// Wrapper Padronizado - Atualizado para Tema Zinc/Carbon
const MarketCard = ({ 
    title, 
    icon, 
    children, 
    className = "",
    bgColor = "bg-[#0F0F0F]", // Fundo preto puro para match com widget
    borderColor = "border-t-zinc-700"
}: { 
    title: string; 
    icon: React.ReactNode; 
    children?: React.ReactNode; 
    className?: string; 
    bgColor?: string;
    borderColor?: string;
}) => (
  <div className={`${bgColor} border-t-4 ${borderColor} rounded-lg border border-zinc-800 flex flex-col h-full overflow-hidden hover:border-zinc-600 transition-colors ${className}`}>
     {/* Header Padronizado */}
     <div className="px-3 py-1.5 border-b border-zinc-800 flex items-center gap-2 bg-zinc-900/50 flex-none h-[36px]">
        <span className="opacity-80">{icon}</span>
        <h4 className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider flex-1 truncate">{title}</h4>
     </div>
     
     {/* Conteúdo */}
     <div className="flex-1 relative flex flex-col">
        {children}
     </div>
  </div>
);

export const USMarketSection: React.FC<USMarketSectionProps> = ({ data }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    // Box Principal "Estados Unidos"
    <div className="bg-[#09090b] border border-zinc-800 rounded-lg border-t-4 border-t-blue-600 overflow-hidden shadow-xl transition-all duration-300">
      
      {/* Cabeçalho da Seção (Clicável) */}
      <div 
        className="bg-zinc-900/50 p-3 border-b border-zinc-800 flex items-center justify-between cursor-pointer hover:bg-zinc-900 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="bg-blue-600/10 p-1.5 rounded text-blue-500 border border-blue-500/20">
            <Activity size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">Estados Unidos</h2>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Visão Geral do Mercado</p>
          </div>
        </div>
        
        {/* Ícone de Toggle */}
        <div className="text-zinc-500 hover:text-blue-400 transition-colors">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {/* Conteúdo Grid (Condicional) */}
      {isExpanded && (
        <div className="p-4 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
            
            {/* --- LINHA 1 (Widgets Pequenos - Ajustado para 280px) --- */}

            {/* 1. Índices à Vista (WIDGET) */}
            <MarketCard 
                title="Índices à Vista" 
                icon={<BarChart2 size={12} className="text-blue-400"/>}
                className="h-[280px]" 
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-blue-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVIndicesWidget />
                </div>
            </MarketCard>

            {/* 2. Futuros (WIDGET) */}
            <MarketCard 
                title="Futuros" 
                icon={<Clock size={12} className="text-purple-400"/>}
                className="h-[280px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-purple-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVFuturesWidget />
                </div>
            </MarketCard>

            {/* 3. Treasurys (WIDGET) */}
            <MarketCard 
                title="Treasuries (Yields)" 
                icon={<TrendingUp size={12} className="text-emerald-400"/>}
                className="h-[280px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-emerald-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                  <TVTreasuriesWidget />
                </div>
            </MarketCard>

            {/* --- LINHA 2 (Widgets Grandes - Ajustado para 420px) --- */}

            {/* 4. Setores (WIDGET) */}
            <MarketCard 
                title="Setores S&P 500" 
                icon={<Layers size={12} className="text-cyan-400"/>}
                className="h-[420px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-cyan-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                   <TVSectorsWidget />
                </div>
            </MarketCard>

            {/* 5. ETFs (WIDGET) */}
            <MarketCard 
                title="ETFs Americanas" 
                icon={<Briefcase size={12} className="text-indigo-400"/>}
                className="h-[420px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-indigo-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                    <TVETFsWidget />
                </div>
            </MarketCard>

            {/* 6. Seven Magnifics (WIDGET) */}
             <MarketCard 
                title="Seven Magnifics" 
                icon={<Zap size={12} className="text-amber-400"/>}
                className="h-[420px]"
                bgColor="bg-[#0F0F0F]"
                borderColor="border-t-amber-500"
            >
                <div className="flex-1 w-full overflow-hidden">
                   <TVSevenMagnificsWidget />
                </div>
            </MarketCard>

          </div>
        </div>
      )}
    </div>
  );
};