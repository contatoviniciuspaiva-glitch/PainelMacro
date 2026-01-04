/**
 * ==============================================================================
 * FEDWATCHCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to FedWatchCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useEffect, useState } from 'react';
import { Building2, Loader2, TrendingDown, TrendingUp, Minus, Calendar, AlertTriangle, RefreshCw } from 'lucide-react';
import { getInterestRateMonitor } from '../../services/api';
import { InterestRateMonitor } from '../../types';

export const FedWatchCard: React.FC = () => {
  const [data, setData] = useState<InterestRateMonitor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = async () => {
      if (!data && !error) setLoading(true);
      try {
          const result = await getInterestRateMonitor();
          if (result) {
              setData(result);
              setError(false);
          } else {
              if (!data) setError(true);
          }
      } catch (e) {
          console.error("Erro ao buscar dados do monitor de juros", e);
          if (!data) setError(true);
      } finally {
          setLoading(false);
      }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const getSignalStyle = () => {
      const signal = data?.sinal || 'Manutenção';
      if (signal === 'Corte') return { color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: <TrendingDown size={14} /> };
      if (signal === 'Aumento') return { color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/20', icon: <TrendingUp size={14} /> };
      return { color: 'text-zinc-400', bg: 'bg-zinc-800', border: 'border-zinc-700', icon: <Minus size={14} /> };
  };

  const style = getSignalStyle();

  return (
    <div className="bg-[#09090b] border border-zinc-800 rounded-lg flex flex-col h-full relative overflow-hidden hover:border-zinc-700 transition-colors shadow-lg group">
      
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
        <div className="flex items-center gap-2">
            <div className="bg-blue-500/10 p-1.5 rounded text-blue-500 border border-blue-500/20">
                <Building2 size={16} />
            </div>
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide group-hover:text-white transition-colors">
                Monitor FED
            </h3>
        </div>
        {data && !error && (
            <div className="text-[9px] font-mono text-zinc-500 flex items-center gap-1">
                <Calendar size={10} /> {data.lastUpdate}
            </div>
        )}
      </div>

      {/* Conteúdo */}
      <div className="flex-1 px-5 py-4 flex flex-col justify-center">
        {loading && !data ? (
           <div className="flex flex-col items-center justify-center gap-2 opacity-60">
             <Loader2 size={24} className="animate-spin text-blue-500" />
             <span className="text-[10px] text-zinc-500">Sincronizando ZQZ...</span>
           </div>
        ) : error && !data ? (
            <div className="flex flex-col items-center justify-center gap-3 text-center">
                <div className="bg-rose-500/10 p-2 rounded-full text-rose-500 border border-rose-500/20">
                    <AlertTriangle size={20} />
                </div>
                <div>
                    <span className="text-xs font-bold text-zinc-400 block">Serviço Indisponível</span>
                    <span className="text-[10px] text-zinc-600 block mt-1">Backend Off</span>
                </div>
                <button 
                    onClick={fetchData} 
                    className="flex items-center gap-1 text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded border border-zinc-700 transition-colors"
                >
                    <RefreshCw size={10} /> Recarregar
                </button>
            </div>
        ) : (
          <div className="grid grid-cols-2 gap-6 h-full items-center">
             
             {/* Coluna 1: Dados Numéricos */}
             <div className="flex flex-col gap-2 justify-center">
                 <div>
                     <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Taxa Atual (FED)</span>
                     <span className="text-3xl font-mono font-bold text-white tracking-tight">{data?.taxa_atual}</span>
                 </div>
                 {/* Taxa Implícita removida */}
             </div>

             {/* Coluna 2: Box de Destaque */}
             <div className={`rounded-lg border ${style.bg} ${style.border} p-3 flex flex-col items-center justify-center text-center gap-1 h-full min-h-[100px]`}>
                 <div className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${style.color} mb-1`}>
                    {style.icon} {data?.sinal}
                 </div>
                 
                 {/* O Grande Número (Intervalo Estimado) */}
                 <span className={`text-xl font-bold font-mono tracking-tighter ${style.color}`}>
                    {data?.intervalo_estimado}
                 </span>
                 
                 <div className="text-[9px] text-zinc-400 font-medium uppercase mt-1 opacity-80">
                    {data?.movimento}
                 </div>
             </div>

          </div>
        )}
      </div>
      
      {/* Rodapé Simplificado */}
      {data && !error && (
          <div className="px-4 py-2 border-t border-zinc-800 bg-zinc-900/30 flex justify-end items-center">
              <span className="text-[9px] font-mono text-zinc-700 font-bold">{data.contrato}</span>
          </div>
      )}
    </div>
  );
};