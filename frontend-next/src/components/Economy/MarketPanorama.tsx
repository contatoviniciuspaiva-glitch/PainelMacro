/**
 * ==============================================================================
 * MARKETPANORAMA.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketPanorama.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, TrendingUp, Activity, Percent, AlertTriangle, Target, ArrowRight, Gauge, LineChart } from 'lucide-react';
import { LineChart as ReLineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Area, ComposedChart } from 'recharts';

// --- MOCK DATA (Replace with real API calls) ---
const FOCUS_MOCK = {
    ipca: [
        { date: '2024-01', value: 4.62, exp: 4.50 },
        { date: '2024-06', value: 4.10, exp: 4.25 },
        { date: '2024-12', value: 4.50, exp: 4.50 },
        { date: '2025-06', value: null, exp: 4.00 },
        { date: '2025-12', value: null, exp: 3.50 },
    ],
    selic: [
        { date: '2024-01', value: 11.75, exp: 11.50 },
        { date: '2024-06', value: 10.50, exp: 10.50 },
        { date: '2024-12', value: 9.00, exp: 9.25 },
        { date: '2025-06', value: null, exp: 8.50 },
        { date: '2025-12', value: null, exp: 8.00 },
    ],
    pib: [
        { date: '2024-01', value: 2.9 },
        { date: '2024-06', value: 2.5 },
        { date: '2024-12', value: null, exp: 2.0 },
        { date: '2025-12', value: null, exp: 2.5 },
    ],
};

interface MarketSignal {
    pillar: string;
    level: 'green' | 'yellow' | 'red';
    title: string;
    description: string;
}

interface MarketPanoramaProps {
    onSelectIndicator: (code: number) => void;
}

const API_BASE = 'http://localhost:10000';

export const MarketPanorama: React.FC<MarketPanoramaProps> = ({ onSelectIndicator }) => {
    const [signals, setSignals] = useState<Record<string, MarketSignal>>({});
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState<any>(null);

    useEffect(() => {
        const fetchSignals = async () => {
            setLoading(true);
            try {
                const res = await fetch(`${API_BASE}/api/market-signals`, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' }
                });
                if (res.ok) {
                    const data = await res.json();
                    setSignals(data.signals || {});
                    setSummary(data.summary || null);
                }
            } catch (e) {
                console.error('Failed to fetch signals', e);
            } finally {
                setLoading(false);
            }
        };
        fetchSignals();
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

    const handleIndicatorClick = (code: number) => {
        onSelectIndicator(code);
    };

    return (
        <div className="h-full overflow-y-auto p-6 bg-[#09090b]">
            {/* Header */}
            <div className="mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-3 mb-2">
                    <Gauge className="text-emerald-500" size={24} />
                    Panorama de Mercado
                </h2>
                <p className="text-xs text-zinc-500">Leitura rápida da conjuntura econômica brasileira.</p>
            </div>

            {/* SECTION 1: Traffic Lights (Semáforos) */}
            <div className="mb-8">
                <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
                    <Activity size={14} /> Sinalizador de Ciclos
                </h3>
                {loading ? (
                    <div className="flex items-center gap-2 text-zinc-500">
                        <RefreshCw size={14} className="animate-spin" />
                        <span className="text-xs">Carregando sinais...</span>
                    </div>
                ) : (
                    <div className="flex flex-wrap gap-3">
                        {Object.entries(signals).map(([key, signal]: [string, MarketSignal]) => (
                            <div
                                key={key}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${getLevelColor(signal.level)} cursor-pointer hover:scale-105 transition-transform`}
                                onClick={() => {
                                    if (key === 'activity') handleIndicatorClick(24364); // IBC-Br
                                    if (key === 'inflation') handleIndicatorClick(433); // IPCA
                                    if (key === 'rates') handleIndicatorClick(432); // Selic
                                }}
                            >
                                <span className="text-2xl">{getLevelIcon(signal.level)}</span>
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold text-zinc-500 uppercase">{signal.pillar}</span>
                                    <span className="text-sm font-semibold">{signal.title}</span>
                                </div>
                            </div>
                        ))}
                        {Object.keys(signals).length === 0 && !loading && (
                            <p className="text-xs text-zinc-600">Nenhum sinal disponível. Verifique a conexão com o backend.</p>
                        )}
                    </div>
                )}
                {summary && (
                    <p className="text-xs text-zinc-400 mt-3 italic">
                        💡 {summary.overall_text}
                    </p>
                )}
            </div>

            {/* SECTION 2: Focus Summary */}
            <div className="mb-8">
                <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
                    <Target size={14} /> Expectativas Focus
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* IPCA Chart */}
                    <div
                        className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 cursor-pointer hover:border-emerald-500/50 transition-colors"
                        onClick={() => handleIndicatorClick(433)}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-zinc-400 flex items-center gap-1">
                                <Percent size={12} /> IPCA (Inflação)
                            </span>
                            <ArrowRight size={12} className="text-zinc-600" />
                        </div>
                        <div className="h-24">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={FOCUS_MOCK.ipca}>
                                    <XAxis dataKey="date" hide />
                                    <YAxis domain={['auto', 'auto']} hide />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', fontSize: '10px' }}
                                        labelStyle={{ color: '#71717a' }}
                                    />
                                    <ReferenceLine y={3.0} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Meta', fill: '#10b981', fontSize: 8 }} />
                                    <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} dot={false} name="Real" />
                                    <Line type="monotone" dataKey="exp" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Expec." />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="text-[10px] text-zinc-600 mt-2">Exp. 2025: 3.50%</p>
                    </div>

                    {/* Selic Chart */}
                    <div
                        className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 cursor-pointer hover:border-blue-500/50 transition-colors"
                        onClick={() => handleIndicatorClick(432)}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-zinc-400 flex items-center gap-1">
                                <TrendingUp size={12} /> Selic (Juros)
                            </span>
                            <ArrowRight size={12} className="text-zinc-600" />
                        </div>
                        <div className="h-24">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={FOCUS_MOCK.selic}>
                                    <XAxis dataKey="date" hide />
                                    <YAxis domain={['auto', 'auto']} hide />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', fontSize: '10px' }}
                                        labelStyle={{ color: '#71717a' }}
                                    />
                                    <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} name="Real" />
                                    <Line type="monotone" dataKey="exp" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Expec." />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="text-[10px] text-zinc-600 mt-2">Exp. 2025: 8.00%</p>
                    </div>

                    {/* PIB Chart */}
                    <div
                        className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 cursor-pointer hover:border-purple-500/50 transition-colors"
                        onClick={() => handleIndicatorClick(22109)}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-zinc-400 flex items-center gap-1">
                                <LineChart size={12} /> PIB (Atividade)
                            </span>
                            <ArrowRight size={12} className="text-zinc-600" />
                        </div>
                        <div className="h-24">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={FOCUS_MOCK.pib}>
                                    <XAxis dataKey="date" hide />
                                    <YAxis domain={['auto', 'auto']} hide />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', fontSize: '10px' }}
                                        labelStyle={{ color: '#71717a' }}
                                    />
                                    <ReferenceLine y={0} stroke="#71717a" strokeDasharray="3 3" />
                                    <Line type="monotone" dataKey="value" stroke="#a855f7" strokeWidth={2} dot={false} name="Real" />
                                    <Line type="monotone" dataKey="exp" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Expec." />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="text-[10px] text-zinc-600 mt-2">Exp. 2025: 2.5%</p>
                    </div>
                </div>
            </div>

            {/* SECTION 3: Quick Actions */}
            <div className="bg-gradient-to-r from-emerald-900/20 to-transparent border border-emerald-900/30 rounded-lg p-4">
                <h3 className="text-sm font-bold text-emerald-400 mb-2">💡 Próximo Passo</h3>
                <p className="text-xs text-zinc-400 mb-3">
                    Clique em qualquer indicador acima para carregá-lo no <strong>Laboratório Econométrico</strong> e explorar projeções SARIMA, volatilidade GARCH ou simulações de choque SVAR.
                </p>
            </div>
        </div>
    );
};

export default MarketPanorama;


