/**
 * ==============================================================================
 * MACRODASHBOARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MacroDashboard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState } from 'react';
import { Building2, Loader2, TrendingDown, TrendingUp, Minus, Calendar, AlertTriangle, RefreshCw, Target } from 'lucide-react';
import { getFedRadar } from '../../services/api';
import { FedData } from '../../types';

export const MacroDashboard: React.FC = () => {
    const [data, setData] = useState<FedData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        const result = await getFedRadar();
        if (result && result.sucesso) {
            setData(result);
            setError(false);
        } else {
            setError(true);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 60000); // 60s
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
        <div className="bg-[#09090b] border border-zinc-800 rounded-lg flex flex-col h-full relative overflow-hidden shadow-lg group hover:border-zinc-700 transition-all">
            
            {/* Header */}
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <div className="flex items-center gap-2">
                    <div className="bg-blue-600/10 p-1.5 rounded text-blue-500 border border-blue-600/20">
                        <Building2 size={16} />
                    </div>
                    <div>
                        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide group-hover:text-white transition-colors">
                            Monitor de Juros (FED)
                        </h3>
                    </div>
                </div>
                {data && !error && (
                    <div className="text-[9px] font-mono text-zinc-500 flex items-center gap-1">
                        <Calendar size={10} /> {data.ultima_atualizacao ? data.ultima_atualizacao.split('T')[0] : 'Hoje'}
                    </div>
                )}
            </div>

            {/* Conteúdo */}
            <div className="flex-1 px-5 py-4 flex flex-col justify-center">
                {loading && !data ? (
                    <div className="flex flex-col items-center justify-center gap-2 opacity-60">
                        <Loader2 size={24} className="animate-spin text-blue-500" />
                        <span className="text-[10px] text-zinc-500">Sincronizando CME Group...</span>
                    </div>
                ) : error && !data ? (
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                        <div className="bg-rose-500/10 p-2 rounded-full text-rose-500 border border-rose-500/20">
                            <AlertTriangle size={20} />
                        </div>
                        <div>
                            <span className="text-xs font-bold text-zinc-400 block">Dados Indisponíveis</span>
                            <span className="text-[10px] text-zinc-600 block mt-1">Verifique conexão</span>
                        </div>
                        <button 
                            onClick={fetchData} 
                            className="flex items-center gap-1 text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded border border-zinc-700 transition-colors"
                        >
                            <RefreshCw size={10} /> Tentar Novamente
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-6 h-full items-center">
                        
                        {/* Coluna 1: Dados Numéricos (Classic Style) */}
                        <div className="flex flex-col gap-2 justify-center">
                            <div>
                                <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Taxa Atual (Banda)</span>
                                <span className="text-3xl font-mono font-bold text-white tracking-tight">
                                    {data?.taxa_atual_banda || '--'}
                                </span>
                            </div>
                            
                            <div>
                                <span className="text-[10px] text-emerald-500 font-bold uppercase block mb-1 flex items-center gap-1">
                                    <Target size={12} /> Precificação
                                </span>
                                <span className="text-xl font-mono font-bold text-emerald-400 tracking-tight">
                                    {data?.taxa_precificada_banda || '--'}
                                </span>
                            </div>
                        </div>

                        {/* Coluna 2: Box de Destaque */}
                        <div className={`rounded-lg border ${style.bg} ${style.border} p-3 flex flex-col items-center justify-center text-center gap-1 h-full min-h-[100px]`}>
                            <div className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${style.color} mb-1`}>
                                {style.icon} {data?.sinal}
                            </div>
                            
                            {/* O Grande Número: Taxa Precificada */}
                            <span className={`text-3xl font-bold font-mono tracking-tighter ${style.color}`}>
                                {data?.taxa_precificada_banda || data?.intervalo_estimado}
                            </span>
                            
                            {/* Linha de Movimento (Novo Requisito) */}
                            <div className="mt-1 text-[10px] font-bold">
                                {data?.sinal === 'Manutenção' ? (
                                    <span className="text-zinc-400 opacity-80">(Estável)</span>
                                ) : (
                                    <span className="text-white drop-shadow-md">
                                        Movimento Esperado: {data?.movimento_pontos} <span className="opacity-80">({data?.quant_movimento} {data?.sinal === 'Corte' ? 'Cortes' : 'Aumentos'})</span>
                                    </span>
                                )}
                            </div>
                        </div>

                    </div>
                )}
            </div>
            
            {/* Rodapé */}
            {data && !error && (
                <div className="px-4 py-2 border-t border-zinc-800 bg-zinc-900/30 flex justify-end items-center">
                    <span className="text-[9px] font-mono text-zinc-700 font-bold">{data.contrato_futuro}</span>
                </div>
            )}
        </div>
    );
};
