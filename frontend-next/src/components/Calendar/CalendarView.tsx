/**
 * ==============================================================================
 * CALENDARVIEW.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the CALENDAR module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to CalendarView.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Bell, Clock, Globe, RefreshCw } from 'lucide-react';
import TradingViewWidget from './TradingViewWidget';

// Componente visual para as barras de volatilidade
const VolatilityBars = ({ level }: { level: 'High' | 'Medium' | 'Low' }) => {
  const bars = level === 'High' ? 3 : level === 'Medium' ? 2 : 1;
  const color = level === 'High' ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]' : level === 'Medium' ? 'bg-amber-500' : 'bg-zinc-600';
  
  return (
    <div className="flex items-end gap-[2px] h-3.5 w-4 mb-0.5">
      <div className={`w-[3px] h-1.5 rounded-[1px] transition-all ${color} ${bars >= 1 ? 'opacity-100' : 'opacity-10'}`}></div>
      <div className={`w-[3px] h-2.5 rounded-[1px] transition-all ${color} ${bars >= 2 ? 'opacity-100' : 'opacity-10'}`}></div>
      <div className={`w-[3px] h-3.5 rounded-[1px] transition-all ${color} ${bars >= 3 ? 'opacity-100' : 'opacity-10'}`}></div>
    </div>
  );
};

export const CalendarView: React.FC = () => {
  return (
    <div className="p-4 md:p-6 h-[calc(100vh-120px)] flex flex-col bg-[#09090b] text-zinc-300 animate-in fade-in duration-500">
      
      {/* HEADER DO CALENDÁRIO */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4 border-b border-zinc-800 pb-6 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="bg-emerald-500/10 p-1.5 rounded text-emerald-500">
               <Bell size={20} />
            </div>
            <h2 className="text-xl font-bold text-white uppercase tracking-tight font-mono">Agenda Econômica Global</h2>
          </div>
          <p className="text-xs text-zinc-500 font-medium">Eventos macroeconômicos e indicadores de volatilidade em tempo real via TradingView.</p>
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center gap-4 text-[10px] font-bold text-zinc-600 uppercase tracking-widest bg-zinc-900/50 px-4 py-2 rounded-lg border border-zinc-800">
               <Globe size={12} className="text-emerald-500" /> 
               Filtro: Principais Economias (G7 + BR)
            </div>
            <button 
                onClick={() => window.location.reload()}
                className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors"
                title="Recarregar Calendário"
            >
                <RefreshCw size={16} />
            </button>
        </div>
      </div>

      {/* CONTAINER DO WIDGET TRADINGVIEW */}
      <div className="flex-1 bg-[#0F0F0F] border border-zinc-800 rounded-xl overflow-hidden shadow-2xl relative">
          <TradingViewWidget />
          
          {/* Overlay sutil para matching de cores nas bordas */}
          <div className="absolute inset-0 pointer-events-none border border-white/5 rounded-xl"></div>
      </div>

      {/* FOOTER DA AGENDA - LEGENDA ATUALIZADA COM BARRAS */}
      <div className="mt-4 flex flex-col sm:flex-row items-center justify-between px-2 gap-4">
          <div className="flex items-center gap-6 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
             <div className="flex items-center gap-2">
                <VolatilityBars level="High" />
                <span className="text-rose-500">Alta Volatilidade</span>
             </div>
             <div className="flex items-center gap-2">
                <VolatilityBars level="Medium" />
                <span className="text-amber-500">Média Volatilidade</span>
             </div>
             <div className="flex items-center gap-2">
                <VolatilityBars level="Low" />
                <span className="text-zinc-500">Baixa Volatilidade</span>
             </div>
          </div>
          
          <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-600 uppercase tracking-widest bg-zinc-900/30 px-3 py-1.5 rounded border border-zinc-800/50">
             <Clock size={12} className="text-emerald-500" /> 
             Horário de Brasília (GMT-3)
          </div>
      </div>

    </div>
  );
};


