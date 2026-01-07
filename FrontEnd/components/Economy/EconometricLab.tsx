/**
 * ==============================================================================
 * ECONOMETRICLAB.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to EconometricLab.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useEffect } from 'react';
import {
    Activity, TrendingUp, Shuffle, Zap, BarChart3, Layers,
    Play, AlertCircle, Info, ChevronRight, CheckCircle
} from 'lucide-react';
import { fetchAllIndicatorsMetadata } from '../../services/api';
import { MENU_STRUCTURE, MacroIndicator } from '../../config/indicators';
import {
    ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

// --- API FETCHERS PLACEHOLDER ---
// (Move to services/api.ts later)
const API_BASE = 'http://localhost:10000'; // Matches app.py default port

const runHPFilter = async (code: number, lamb: number) => {
    try {
        const res = await fetch(`${API_BASE}/api/econometrics/hp_filter`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            body: JSON.stringify({ code, lamb })
        });
        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`API Error ${res.status}: ${errText}`);
        }
        return res.json();
    } catch (e) {
        console.error("HP Filter Error:", e);
        throw e;
    }
};

const runGranger = async (target: number, predictor: number, lag: number) => {
    try {
        const res = await fetch(`${API_BASE}/api/econometrics/granger`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            body: JSON.stringify({ target_code: target, predictor_code: predictor, max_lag: lag })
        });
        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`API Error ${res.status}: ${errText}`);
        }
        return res.json();
    } catch (e) {
        console.error("Granger Error:", e);
        throw e;
    }
};

const runGARCH = async (code: number) => {
    try {
        const res = await fetch(`${API_BASE}/api/econometrics/garch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            body: JSON.stringify({ code })
        });
        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`API Error ${res.status}: ${errText}`);
        }
        return res.json();
    } catch (e) {
        console.error("GARCH Error:", e);
        throw e;
    }
};

// --- TYPES ---
type ModelType = 'hp' | 'granger' | 'var' | 'garch' | 'pca';

export const EconometricLab: React.FC = () => {
    const [activeModel, setActiveModel] = useState<ModelType>('hp');
    const [indicators, setIndicators] = useState<MacroIndicator[]>([]);

    // States for HP Filter
    const [hpCode, setHpCode] = useState<number | null>(24363); // Default IBC-Br
    const [hpLambda, setHpLambda] = useState(14400);
    const [hpResult, setHpResult] = useState<any>(null);

    // States for Granger
    const [grangerTarget, setGrangerTarget] = useState<number | null>(21082); // Inadimplência
    const [grangerPred, setGrangerPred] = useState<number | null>(24369); // Desemprego
    const [grangerResult, setGrangerResult] = useState<any>(null);

    // States for GARCH
    const [garchCode, setGarchCode] = useState<number | null>(4189); // Selic/Ibovespa default?
    const [garchResult, setGarchResult] = useState<any>(null);

    // States for VAR
    const [varCodes, setVarCodes] = useState<number[]>([24363, 1178]); // Default IBC-Br, Indústria
    const [varPeriod, setVarPeriod] = useState(24);
    const [varResult, setVarResult] = useState<any>(null);

    // States for PCA
    const [pcaCodes, setPcaCodes] = useState<number[]>([24363, 1178, 1455]); // Activity indicators
    const [pcaResult, setPcaResult] = useState<any>(null);



    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Load indicators for dropdowns
        const load = async () => {
            const data = await fetchAllIndicatorsMetadata();
            setIndicators(data);
        };
        load();
    }, []);

    // --- EXECUTION HANDLERS ---

    const executeHP = async () => {
        if (!hpCode) return;
        setLoading(true);
        setError(null);
        try {
            const data = await runHPFilter(hpCode, hpLambda);
            // Transform for chart: {date, cycle, trend}
            // API returns {cycle: [], trend: [], dates: []}
            const chartData = data.dates.map((date: string, i: number) => ({
                date,
                cycle: data.cycle[i],
                trend: data.trend[i]
            }));
            setHpResult(chartData);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const executeGranger = async () => {
        if (!grangerTarget || !grangerPred) return;
        setLoading(true);
        setError(null);
        try {
            const data = await runGranger(grangerTarget, grangerPred, 6);
            setGrangerResult(data);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const executeGARCH = async () => {
        if (!garchCode) return;
        setLoading(true);
        setError(null);
        try {
            const data = await runGARCH(garchCode);
            // Transform: {date, volatility}
            // API returns {volatility: [], dates: []}
            const chartData = data.dates.map((date: string, i: number) => ({
                date,
                volatility: data.volatility[i]
            }));
            setGarchResult(chartData);

        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }

    const executeVAR = async () => {
        if (varCodes.length < 2) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE}/api/econometrics/var_irf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                body: JSON.stringify({
                    codes: varCodes,
                    shock_idx: 0,
                    response_idx: 1,
                    periods: varPeriod
                })
            });
            if (!res.ok) throw new Error(await res.text());
            const data = await res.json();

            // Format for chart: array of {period, value}
            const chartData = data.response.map((val: number, i: number) => ({
                period: i,
                response: val
            }));
            setVarResult(chartData);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const executePCA = async () => {
        if (pcaCodes.length < 2) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_BASE}/api/econometrics/pca`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                body: JSON.stringify({ codes: pcaCodes })
            });
            if (!res.ok) throw new Error(await res.text());
            const data = await res.json();

            // Check for error response from API
            if (data.error) {
                throw new Error(data.error);
            }

            // Transform {index: [], dates: []} to array
            // API returns {index: [], dates: []}
            const chartData = data.dates.map((date: string, i: number) => ({
                date,
                value: data.index[i]
            }));
            setPcaResult(chartData);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- RENDERERS ---

    const renderSidebarBtn = (id: ModelType, icon: any, label: string, desc: string) => (
        <button
            onClick={() => setActiveModel(id)}
            className={`w-full text-left px-4 py-4 border-b border-zinc-800 transition-colors flex items-start gap-3 group ${activeModel === id ? 'bg-zinc-800/50' : 'hover:bg-zinc-900'}`}
        >
            <div className={`mt-0.5 p-1.5 rounded ${activeModel === id ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400 group-hover:text-zinc-200'}`}>
                {icon}
            </div>
            <div>
                <h4 className={`font-bold text-sm ${activeModel === id ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-200'}`}>{label}</h4>
                <p className="text-[10px] text-zinc-500 leading-tight mt-1">{desc}</p>
            </div>
        </button>
    );

    const renderIndicatorSelect = (value: number | null, onChange: (v: number) => void, label: string) => (
        <div className="flex flex-col gap-1.5 mb-4">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">{label}</label>
            <select
                className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500"
                value={value || ''}
                onChange={(e) => onChange(Number(e.target.value))}
            >
                <option value="">Selecione um Indicador...</option>
                {indicators.map((ind) => (
                    <option key={ind.code} value={ind.code}>
                        {ind.code} - {ind.label || ind.name || 'Indicador sem Nome'}
                    </option>
                ))}
            </select>
        </div>
    );

    return (
        <div className="flex h-full bg-[#050505] text-zinc-300 font-sans overflow-hidden">
            {/* SIDEBAR */}
            <div className="w-64 border-r border-zinc-800 bg-[#09090b] flex flex-col flex-shrink-0">
                <div className="p-4 border-b border-zinc-800">
                    <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                        <Activity className="text-emerald-500" size={16} />
                        Quant Lab
                    </h2>
                    <p className="text-[10px] text-zinc-500 mt-1">Laboratório de Econometria v1.0</p>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {renderSidebarBtn('hp', <TrendingUp size={16} />, 'Filtro HP', 'Ciclos Econômicos e Hiato')}
                    {renderSidebarBtn('granger', <Shuffle size={16} />, 'Granger', 'Causalidade e Liderança')}
                    {renderSidebarBtn('var', <Zap size={16} />, 'Simulador de Choque', 'VAR & Impulse Response')}
                    {renderSidebarBtn('garch', <Activity size={16} />, 'Volatilidade', 'Modelos GARCH e Risco')}
                    {renderSidebarBtn('pca', <Layers size={16} />, 'Índice Composto', 'PCA & Redução Dimensional')}
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* TOOLBAR */}
                <div className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-[#09090b]/50">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-emerald-500">
                            {activeModel === 'hp' && 'HODRICK-PRESCOTT FILTER'}
                            {activeModel === 'granger' && 'GRANGER CAUSALITY TEST'}
                            {activeModel === 'var' && 'VECTOR AUTOREGRESSION (IRF)'}
                            {activeModel === 'garch' && 'GARCH VOL TILITY MODEL'}
                            {activeModel === 'pca' && 'PRINCIPAL COMPONENT ANALYSIS'}
                        </span>
                    </div>
                </div>

                {/* WORKSPACE */}
                <div className="flex-1 p-6 overflow-y-auto bg-[#050505] custom-scrollbar">
                    <div className="grid grid-cols-12 gap-6 items-start h-full">

                        {/* LEFT PANEL: CONFIG */}
                        <div className="col-span-3 bg-[#09090b] border border-zinc-800 rounded-lg p-5">
                            <h3 className="text-xs font-bold text-white mb-4 flex items-center gap-2">
                                <AlertCircle size={14} className="text-zinc-500" />
                                Parâmetros do Modelo
                            </h3>

                            {activeModel === 'hp' && (
                                <>
                                    {renderIndicatorSelect(hpCode, setHpCode, 'Série de Atividade')}
                                    <div className="flex flex-col gap-1.5 mb-6">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Lambda (Suavização)</label>
                                        <input
                                            type="number"
                                            className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:border-emerald-500"
                                            value={hpLambda}
                                            onChange={(e) => setHpLambda(Number(e.target.value))}
                                        />
                                        <span className="text-[9px] text-zinc-600">14400 (Mensal) | 1600 (Trimestral)</span>
                                    </div>
                                    <button
                                        onClick={executeHP}
                                        disabled={loading}
                                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded transition-colors flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Processando...' : <><Play size={12} fill="white" /> Executar Modelo</>}
                                    </button>
                                </>
                            )}

                            {activeModel === 'granger' && (
                                <>
                                    {renderIndicatorSelect(grangerTarget, setGrangerTarget, 'Variável Target (Y)')}
                                    {renderIndicatorSelect(grangerPred, setGrangerPred, 'Variável Preditiva (X)')}
                                    <button
                                        onClick={executeGranger}
                                        disabled={loading}
                                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded transition-colors mt-4 flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Testando...' : <><Shuffle size={12} /> Testar Causalidade</>}
                                    </button>
                                </>
                            )}

                            {activeModel === 'garch' && (
                                <>
                                    {renderIndicatorSelect(garchCode, setGarchCode, 'Série Financeira')}
                                    <button
                                        onClick={executeGARCH}
                                        disabled={loading}
                                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded transition-colors mt-4 flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Estimando...' : <><Activity size={12} /> Estimar Volatilidade</>}
                                    </button>
                                </>
                            )}

                            {activeModel === 'var' && (
                                <>
                                    <div className="flex flex-col gap-1.5 mb-4">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Variável de Choque (Impulso)</label>
                                        <select
                                            className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500"
                                            value={varCodes[0] || ''}
                                            onChange={(e) => setVarCodes([Number(e.target.value), varCodes[1]])}
                                        >
                                            <option value="">Selecione...</option>
                                            {indicators.map(ind => <option key={ind.code} value={ind.code}>{ind.code} - {ind.label || ind.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-1.5 mb-4">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Variável Resposta</label>
                                        <select
                                            className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500"
                                            value={varCodes[1] || ''}
                                            onChange={(e) => setVarCodes([varCodes[0], Number(e.target.value)])}
                                        >
                                            <option value="">Selecione...</option>
                                            {indicators.map(ind => <option key={ind.code} value={ind.code}>{ind.code} - {ind.label || ind.name}</option>)}
                                        </select>
                                    </div>
                                    <button
                                        onClick={executeVAR}
                                        disabled={loading}
                                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded transition-colors mt-4 flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Simulando...' : <><Zap size={12} /> Simular Choque</>}
                                    </button>
                                </>
                            )}

                            {activeModel === 'pca' && (
                                <>
                                    <div className="flex flex-col gap-1.5 mb-4">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Componentes do Índice</label>
                                        <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                                            {[0, 1, 2].map(i => (
                                                <select key={i}
                                                    className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500"
                                                    value={pcaCodes[i] || ''}
                                                    onChange={(e) => {
                                                        const newCodes = [...pcaCodes];
                                                        newCodes[i] = Number(e.target.value);
                                                        setPcaCodes(newCodes);
                                                    }}
                                                >
                                                    <option value="">Selecione...</option>
                                                    {indicators.map(ind => <option key={ind.code} value={ind.code}>{ind.code} - {ind.label || ind.name}</option>)}
                                                </select>
                                            ))}
                                        </div>
                                    </div>
                                    <button
                                        onClick={executePCA}
                                        disabled={loading}
                                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded transition-colors mt-4 flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Calculando...' : <><Layers size={12} /> Gerar Índice</>}
                                    </button>
                                </>
                            )}

                        </div>

                        {/* RIGHT PANEL: RESULTS */}
                        <div className="col-span-9 flex flex-col gap-4">
                            {error && (
                                <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded text-rose-400 text-xs flex items-center gap-2">
                                    <AlertCircle size={16} /> {error}
                                </div>
                            )}

                            {/* OUTPUT AREA */}
                            <div className="bg-[#09090b] border border-zinc-800 rounded-lg p-1 min-h-[400px] relative">
                                {!hpResult && !grangerResult && !garchResult && !varResult && !pcaResult && !loading && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-600">
                                        <BarChart3 size={48} className="opacity-20 mb-4" />
                                        <p className="text-xs font-mono">Selecione os parâmetros e execute o modelo.</p>
                                    </div>
                                )}

                                {/* HP FILTER CHART */}
                                {activeModel === 'hp' && hpResult && (
                                    <div className="h-[500px] w-full p-4">
                                        <h4 className="text-sm font-bold text-white mb-6">Decomposição de Ciclo (HP Filter)</h4>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <ComposedChart data={hpResult}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#555" minTickGap={30} />
                                                <YAxis yAxisId="left" stroke="#8884d8" fontSize={10} />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Legend />
                                                <Line yAxisId="left" type="monotone" dataKey="cycle" stroke="#10b981" dot={false} strokeWidth={2} name="Ciclo (Output Gap)" />
                                                <Line yAxisId="left" type="monotone" dataKey="trend" stroke="#6366f1" dot={false} strokeWidth={2} strokeDasharray="5 5" name="Tendência" />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                                {/* GRANGER RESULT CARD */}
                                {activeModel === 'granger' && grangerResult && (
                                    <div className="p-8 flex flex-col items-center justify-center h-full">
                                        <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${grangerResult.is_causal ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-800/50 text-zinc-500'}`}>
                                            {grangerResult.is_causal ? <CheckCircle size={48} /> : <Info size={48} />}
                                        </div>

                                        <h3 className="text-2xl font-bold text-white mb-2">
                                            {grangerResult.is_causal ? 'Causalidade Detectada!' : 'Sem Causalidade Estatística'}
                                        </h3>

                                        <p className="text-zinc-400 text-sm mb-8 text-center max-w-md">
                                            {grangerResult.is_causal
                                                ? `A variável X estatisticamente antecipa a variável Y com uma defasagem de ${grangerResult.best_lag} meses.`
                                                : "Não há evidência suficiente para afirmar que X antecipa Y nos lags testados."
                                            }
                                        </p>

                                        <div className="grid grid-cols-2 gap-4 w-full max-w-md">
                                            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded text-center">
                                                <span className="text-[10px] text-zinc-500 uppercase font-bold">P-Value (Teste F)</span>
                                                <div className="text-xl font-mono text-white mt-1">{grangerResult.p_value.toFixed(5)}</div>
                                            </div>
                                            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded text-center">
                                                <span className="text-[10px] text-zinc-500 uppercase font-bold">Melhor Lag</span>
                                                <div className="text-xl font-mono text-white mt-1">{grangerResult.best_lag || '--'} <span className="text-xs text-zinc-600">meses</span></div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* GARCH CHART */}
                                {activeModel === 'garch' && garchResult && (
                                    <div className="h-[500px] w-full p-4">
                                        <h4 className="text-sm font-bold text-white mb-6">Volatilidade Condicional (GARCH)</h4>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <ComposedChart data={garchResult}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#555" minTickGap={30} />
                                                <YAxis stroke="#f59e0b" fontSize={10} />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Legend />
                                                <Area type="monotone" dataKey="volatility" fill="#f59e0b" stroke="#f59e0b" fillOpacity={0.2} name="Volatilidade Estimada (%)" />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                                {/* VAR RESULT CHART */}
                                {activeModel === 'var' && varResult && (
                                    <div className="h-[500px] w-full p-4">
                                        <h4 className="text-sm font-bold text-white mb-6">Função de Resposta ao Impulso (IRF)</h4>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <ComposedChart data={varResult}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                <XAxis dataKey="period" tick={{ fontSize: 10 }} stroke="#555" />
                                                <YAxis stroke="#8884d8" fontSize={10} />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Line type="monotone" dataKey="response" stroke="#3b82f6" dot={true} strokeWidth={2} name="Resposta (%)" />
                                                <Line type="monotone" dataKey="zero" stroke="#666" strokeWidth={1} strokeDasharray="3 3" />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                                {/* PCA RESULT CHART */}
                                {activeModel === 'pca' && pcaResult && (
                                    <div className="h-[500px] w-full p-4">
                                        <h4 className="text-sm font-bold text-white mb-6">Índice Composto Proprietário (1º Componente Principal)</h4>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <ComposedChart data={pcaResult}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#555" minTickGap={30} />
                                                <YAxis stroke="#a855f7" fontSize={10} />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Area type="monotone" dataKey="value" fill="#a855f7" stroke="#a855f7" fillOpacity={0.2} name="Índice Sintético (Z-Score)" />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
