/**
 * ==============================================================================
 * MARKETSIGNALS.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketSignals.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Activity, TrendingUp, Percent, AlertTriangle, RefreshCw } from 'lucide-react';

interface MarketSignal {
    pillar: string;
    icon: string;
    level: 'green' | 'yellow' | 'red';
    title: string;
    description: string;
    value: number | null;
    threshold_info: string;
}

interface MarketSummary {
    signals: Record<string, MarketSignal>;
    summary: {
        overall: 'favorable' | 'mixed' | 'cautious';
        overall_text: string;
        green_count: number;
        yellow_count: number;
        red_count: number;
    };
}

const API_BASE = 'http://localhost:10000';

export const MarketSignals: React.FC = () => {
    const [data, setData] = useState<MarketSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchSignals = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE}/api/market-signals`, {
                headers: { 'X-Requested-With': 'XMLHttpRequest' }
            });
            if (!res.ok) throw new Error('Failed to fetch signals');
            const result = await res.json();
            setData(result);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSignals();
        // Atualizar a cada 5 minutos
        const interval = setInterval(fetchSignals, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    const getLevelColor = (level: string) => {
        switch (level) {
            case 'green': return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400';
            case 'yellow': return 'bg-amber-500/20 border-amber-500/50 text-amber-400';
            case 'red': return 'bg-rose-500/20 border-rose-500/50 text-rose-400';
            default: return 'bg-zinc-800 border-zinc-700 text-zinc-400';
        }
    };

    const getLevelIcon = (level: string) => {
        switch (level) {
            case 'green': return '🟢';
            case 'yellow': return '🟡';
            case 'red': return '🔴';
            default: return '⚪';
        }
    };

    const getPillarIcon = (key: string) => {
        switch (key) {
            case 'activity': return <Activity size={16} />;
            case 'inflation': return <Percent size={16} />;
            case 'rates': return <TrendingUp size={16} />;
            case 'risk': return <AlertTriangle size={16} />;
            default: return null;
        }
    };

    const getOverallStyle = () => {
        if (!data) return 'bg-zinc-900';
        switch (data.summary.overall) {
            case 'favorable': return 'bg-gradient-to-r from-emerald-900/30 to-zinc-900';
            case 'cautious': return 'bg-gradient-to-r from-rose-900/30 to-zinc-900';
            default: return 'bg-gradient-to-r from-amber-900/30 to-zinc-900';
        }
    };

    if (loading && !data) {
        return (
            <div className="w-full bg-zinc-900/50 border-b border-zinc-800 px-6 py-3">
                <div className="flex items-center gap-2 text-zinc-500">
                    <RefreshCw size={14} className="animate-spin" />
                    <span className="text-xs">Carregando sinais de mercado...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="w-full bg-rose-900/20 border-b border-rose-800/30 px-6 py-3">
                <span className="text-xs text-rose-400">⚠️ Erro ao carregar sinais: {error}</span>
            </div>
        );
    }

    if (!data) return null;

    return (
        <div className={`w-full ${getOverallStyle()} border-b border-zinc-800`}>
            {/* Header Row */}
            <div className="px-6 py-2 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        📊 Clima do Mercado
                    </span>
                    <span className="text-xs text-zinc-400 hidden md:inline">
                        {data.summary.overall_text}
                    </span>
                </div>

                <button
                    onClick={fetchSignals}
                    disabled={loading}
                    className="p-1.5 rounded hover:bg-zinc-800 transition-colors text-zinc-500 hover:text-zinc-300"
                    title="Atualizar sinais"
                >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Traffic Lights Row */}
            <div className="px-6 py-3 flex flex-wrap gap-3">
                {Object.entries(data.signals).map(([key, signal]: [string, MarketSignal]) => (
                    <div
                        key={key}
                        className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border ${getLevelColor(signal.level)} cursor-default group relative`}
                        title={signal.threshold_info}
                    >
                        {/* Icon + Name */}
                        <div className="flex items-center gap-2">
                            <span className="text-lg">{getLevelIcon(signal.level)}</span>
                            <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-zinc-500 uppercase">
                                    {signal.pillar}
                                </span>
                                <span className="text-xs font-semibold">
                                    {signal.title}
                                </span>
                            </div>
                        </div>

                        {/* Tooltip on Hover */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 w-64">
                            <p className="text-[11px] text-zinc-300 leading-relaxed">
                                {signal.description}
                            </p>
                            <div className="mt-2 pt-2 border-t border-zinc-800">
                                <p className="text-[9px] text-zinc-500">
                                    💡 {signal.threshold_info}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}

                {/* Summary Badges */}
                <div className="ml-auto flex items-center gap-2 text-[10px]">
                    <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-400">
                        {data.summary.green_count} ✓
                    </span>
                    <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-400">
                        {data.summary.yellow_count} ⚠
                    </span>
                    <span className="px-2 py-1 rounded bg-rose-500/20 text-rose-400">
                        {data.summary.red_count} ✕
                    </span>
                </div>
            </div>
        </div>
    );
};

export default MarketSignals;


