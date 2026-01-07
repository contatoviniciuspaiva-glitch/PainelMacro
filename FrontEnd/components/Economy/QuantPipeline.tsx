/**
 * ==============================================================================
 * QUANTPIPELINE.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to QuantPipeline.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    Shield, Search, Building2, Zap, CheckCircle, AlertCircle,
    Info, ChevronRight, ChevronDown, Play, RefreshCw, Lock,
    TrendingUp, TrendingDown, BarChart3, Activity, Target,
    AlertTriangle, HelpCircle, Loader2
} from 'lucide-react';
import { fetchAllIndicatorsMetadata } from '../../services/api';
import { MacroIndicator } from '../../config/indicators';
import {
    ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer, ReferenceLine, Bar, Cell,
    AreaChart
} from 'recharts';
import { DataViewMode } from '../../hooks/useDataTransformer';

// --- API CONFIG ---
const API_BASE = 'http://localhost:10000';

// --- Types ---
type PipelinePhase = 'diagnostic' | 'structure' | 'scenarios' | 'validation';

interface TestResult {
    test: string;
    p_value?: number;
    is_stationary?: boolean | null;
    tooltip?: string;
    error?: string;
}

interface DiagnosticsResult {
    tests: {
        adf: TestResult;
        kpss: TestResult;
        pp: TestResult;
    };
    consensus: {
        is_stationary: boolean | null;
        recommendation: string;
        votes_stationary: number;
        votes_non_stationary: number;
    };
    action_required: boolean;
    suggested_action: string | null;
    series_length?: number;
}

interface CointegrationResult {
    is_cointegrated: boolean;
    cointegration_rank: number;
    recommendation: string;
    recommendation_reason: string;
    tooltip: string;
}

interface ValidationResult {
    overall_assessment: {
        is_valid: boolean;
        status: string;
        issues: string[];
        n_issues: number;
    };
    residual_diagnostics: any;
    normality_test: any;
    autocorrelation_test: any;
}

// --- API Fetchers ---
const runDiagnostics = async (code: number, viewMode: DataViewMode = 'original'): Promise<DiagnosticsResult> => {
    const res = await fetch(`${API_BASE}/api/quant/diagnostics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ code, view_mode: viewMode })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runStructuralBreaks = async (code: number) => {
    const res = await fetch(`${API_BASE}/api/quant/structural-breaks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ code })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runDifferencing = async (code: number, d: number = 1) => {
    const res = await fetch(`${API_BASE}/api/quant/differencing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ code, d })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runCointegration = async (codes: number[]) => {
    const res = await fetch(`${API_BASE}/api/quant/cointegration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ codes })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runLocalProjections = async (codes: number[], shockCode: number, responseCode: number, horizons: number = 12) => {
    const res = await fetch(`${API_BASE}/api/quant/local-projections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ codes, shock_code: shockCode, response_code: responseCode, horizons })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runPassThrough = async (baseCode: number, responseCode: number, shockPct: number = 10, periods: number = 12) => {
    const res = await fetch(`${API_BASE}/api/quant/pass-through`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ base_code: baseCode, response_code: responseCode, shock_pct: shockPct, periods })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runMarkovSwitching = async (code: number, kRegimes: number = 2) => {
    const res = await fetch(`${API_BASE}/api/quant/markov-switching`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ code, k_regimes: kRegimes })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runValidation = async (code: number, viewMode: string = 'original', modelType: string = 'arima', testSize: number = 12) => {
    // Use AbortController with 2 minute timeout since auto_arima can take 30-60 seconds
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minutes

    try {
        const res = await fetch(`${API_BASE}/api/quant/validate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            body: JSON.stringify({ code, model_type: modelType, test_size: testSize, view_mode: viewMode }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    } catch (error: any) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            throw new Error('Timeout: A validação demorou mais de 2 minutos. Tente novamente.');
        }
        throw error;
    }
};

// --- Tooltip Component ---
const InfoTooltip: React.FC<{ content: string }> = ({ content }) => (
    <div className="group relative inline-block ml-1">
        <HelpCircle size={12} className="text-zinc-600 hover:text-blue-400 cursor-help" />
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
            {content}
            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-zinc-700"></div>
        </div>
    </div>
);

// --- Test Result Card ---
const TestResultCard: React.FC<{ result: TestResult }> = ({ result }) => {
    const isStationary = result.is_stationary;
    const pValue = result.p_value;

    if (result.error) {
        return (
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-zinc-400">{result.test}</span>
                    <AlertCircle size={12} className="text-rose-500" />
                </div>
                <div className="text-[10px] text-rose-400">{result.error}</div>
            </div>
        );
    }

    return (
        <div className={`bg-zinc-900 border rounded-lg p-3 ${isStationary ? 'border-emerald-500/30' : isStationary === false ? 'border-rose-500/30' : 'border-zinc-800'
            }`}>
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-200">{result.test}</span>
                    {result.tooltip && <InfoTooltip content={result.tooltip} />}
                </div>
                {isStationary === true && <CheckCircle size={14} className="text-emerald-500" />}
                {isStationary === false && <AlertTriangle size={14} className="text-rose-500" />}
            </div>
            <div className="flex items-baseline gap-2">
                <span className="text-lg font-mono font-bold text-white">
                    {pValue !== undefined ? pValue.toFixed(4) : 'N/A'}
                </span>
                <span className="text-[10px] text-zinc-500">p-value</span>
            </div>
            <div className={`text-[10px] mt-1 ${isStationary ? 'text-emerald-400' : isStationary === false ? 'text-rose-400' : 'text-zinc-500'
                }`}>
                {isStationary ? '✓ Estacionária' : isStationary === false ? '✗ Não Estacionária' : 'Inconclusivo'}
            </div>
        </div>
    );
};

// --- Phase Status Badge ---
const PhaseStatusBadge: React.FC<{
    status: 'locked' | 'ready' | 'complete' | 'error';
    label: string;
}> = ({ status, label }) => {
    const styles = {
        locked: 'bg-zinc-800 text-zinc-500 border-zinc-700',
        ready: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
        complete: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        error: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
    };

    const icons = {
        locked: <Lock size={10} />,
        ready: <Play size={10} />,
        complete: <CheckCircle size={10} />,
        error: <AlertCircle size={10} />
    };

    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${styles[status]}`}>
            {icons[status]}
            {label}
        </span>
    );
};

// --- Main Component ---
export const QuantPipeline: React.FC = () => {
    // State
    const [indicators, setIndicators] = useState<MacroIndicator[]>([]);
    const [activePhase, setActivePhase] = useState<PipelinePhase>('diagnostic');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Selected variables
    const [primaryCode, setPrimaryCode] = useState<number | null>(433); // IPCA default
    const [secondaryCode, setSecondaryCode] = useState<number | null>(null);

    // Phase results
    const [diagnosticsResult, setDiagnosticsResult] = useState<DiagnosticsResult | null>(null);
    const [breaksResult, setBreaksResult] = useState<any>(null);
    const [cointegrationResult, setCointegrationResult] = useState<CointegrationResult | null>(null);
    const [impactResult, setImpactResult] = useState<any>(null);
    const [validationResult, setValidationResult] = useState<any>(null);

    // Phase completion tracking
    const [phasesCompleted, setPhasesCompleted] = useState({
        diagnostic: false,
        structure: false,
        scenarios: false,
        validation: false
    });

    // Data View Mode for transformed visualization
    const [viewMode, setViewMode] = useState<DataViewMode>('original');

    const VIEW_MODE_OPTIONS: { value: DataViewMode; label: string }[] = [
        { value: 'original', label: 'Original (Nível)' },
        { value: 'mom', label: 'Variação % (MoM)' },
        { value: 'yoy', label: 'Acumulado 12m' },
        { value: 'ytd', label: 'No Ano (YTD)' }
    ];

    // Load indicators
    useEffect(() => {
        const load = async () => {
            const data = await fetchAllIndicatorsMetadata();
            setIndicators(data);
        };
        load();
    }, []);

    // Phase definitions
    const phases = [
        { id: 'diagnostic' as PipelinePhase, icon: Search, label: '1. Diagnóstico', desc: 'Testes de Raiz Unitária' },
        { id: 'structure' as PipelinePhase, icon: Building2, label: '2. Estrutura', desc: 'Cointegração & Longo Prazo' },
        { id: 'scenarios' as PipelinePhase, icon: Zap, label: '3. Cenários', desc: 'Motor de Impacto' },
        { id: 'validation' as PipelinePhase, icon: Shield, label: '4. Validação', desc: 'Auditoria & Robustez' }
    ];

    // Check if phase is accessible
    const isPhaseAccessible = (phase: PipelinePhase): boolean => {
        const phaseIndex = phases.findIndex(p => p.id === phase);
        if (phaseIndex === 0) return true;
        return phasesCompleted[phases[phaseIndex - 1].id];
    };

    // Get indicator label
    const getIndicatorLabel = (code: number | null) => {
        if (!code) return 'Selecione...';
        const ind = indicators.find(i => i.code === code);
        return ind?.label || `Código ${code}`;
    };

    // --- Phase 1: Run Diagnostics ---
    const executePhase1 = async () => {
        if (!primaryCode) return;
        setLoading(true);
        setError(null);

        try {
            const [diagResult, breaksData] = await Promise.all([
                runDiagnostics(primaryCode, viewMode),
                runStructuralBreaks(primaryCode)
            ]);

            setDiagnosticsResult(diagResult);
            setBreaksResult(breaksData);
            setPhasesCompleted(prev => ({ ...prev, diagnostic: true }));

        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Phase 1: Apply Differencing ---
    const applyDifferencing = async () => {
        if (!primaryCode) return;
        setLoading(true);
        try {
            const diffResult = await runDifferencing(primaryCode, 1);
            // Update diagnostics with new results
            setDiagnosticsResult(diffResult.new_diagnostics);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Phase 2: Run Cointegration ---
    const executePhase2 = async () => {
        if (!primaryCode || !secondaryCode) {
            setError('Selecione duas variáveis para testar cointegração');
            return;
        }
        setLoading(true);
        setError(null);

        try {
            const result = await runCointegration([primaryCode, secondaryCode]);
            setCointegrationResult(result);
            setPhasesCompleted(prev => ({ ...prev, structure: true }));
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Phase 3: Run Impact Analysis ---
    const executeImpactAnalysis = async (type: 'local_projections' | 'markov') => {
        if (!primaryCode) return;
        setLoading(true);
        setError(null);

        try {
            let result;
            if (type === 'local_projections' && secondaryCode) {
                result = await runLocalProjections([primaryCode, secondaryCode], primaryCode, secondaryCode, 12);
            } else if (type === 'markov') {
                result = await runMarkovSwitching(primaryCode, 2);
            }
            setImpactResult({ type, data: result });
            setPhasesCompleted(prev => ({ ...prev, scenarios: true }));
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Phase 4: Run Validation ---
    const executePhase4 = async () => {
        if (!primaryCode) return;
        setLoading(true);
        setError(null);

        try {
            const result = await runValidation(primaryCode, viewMode, 'arima', 12);
            setValidationResult(result);
            setPhasesCompleted(prev => ({ ...prev, validation: true }));
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Render Phase Content ---
    const renderPhaseContent = () => {
        switch (activePhase) {
            case 'diagnostic':
                return renderDiagnosticPhase();
            case 'structure':
                return renderStructurePhase();
            case 'scenarios':
                return renderScenariosPhase();
            case 'validation':
                return renderValidationPhase();
            default:
                return null;
        }
    };

    // --- Phase 1 Content ---
    const renderDiagnosticPhase = () => (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Search size={20} className="text-blue-500" />
                        Fase 1: O Guardião
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">
                        Antes de qualquer modelo, validamos os dados com testes de estacionariedade.
                    </p>
                </div>
                <button
                    onClick={executePhase1}
                    disabled={loading || !primaryCode}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white font-bold text-xs rounded flex items-center gap-2 transition-colors"
                >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    Executar Diagnóstico
                </button>
            </div>

            {/* Variable Selector */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Série Temporal</label>
                <select
                    className="mt-2 w-full bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-blue-500"
                    value={primaryCode || ''}
                    onChange={(e) => setPrimaryCode(Number(e.target.value))}
                >
                    <option value="">Selecione um Indicador...</option>
                    {indicators.map((ind) => (
                        <option key={ind.code} value={ind.code}>
                            {ind.label || 'Indicador'}
                        </option>
                    ))}
                </select>

                {/* Data View Mode Selector */}
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mt-4 block">Visão do Dado</label>
                <select
                    className="mt-2 w-full bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
                    value={viewMode}
                    onChange={(e) => setViewMode(e.target.value as DataViewMode)}
                >
                    {VIEW_MODE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>

            {/* Results */}
            {diagnosticsResult && (
                <div className="space-y-4">
                    {/* Status Card */}
                    <div className={`p-4 rounded-lg border-2 ${diagnosticsResult.consensus.is_stationary
                        ? 'bg-emerald-500/10 border-emerald-500/50'
                        : diagnosticsResult.consensus.is_stationary === false
                            ? 'bg-rose-500/10 border-rose-500/50'
                            : 'bg-amber-500/10 border-amber-500/50'
                        }`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <h4 className="text-sm font-bold text-white mb-1">Status da Série: {getIndicatorLabel(primaryCode)}</h4>
                                <p className="text-xs text-zinc-400">
                                    {diagnosticsResult.series_length} observações analisadas
                                </p>
                            </div>
                            <div className="text-right">
                                <PhaseStatusBadge
                                    status={diagnosticsResult.consensus.is_stationary ? 'complete' : diagnosticsResult.action_required ? 'error' : 'ready'}
                                    label={diagnosticsResult.consensus.recommendation}
                                />
                            </div>
                        </div>

                        {/* Action Button */}
                        {diagnosticsResult.action_required && diagnosticsResult.suggested_action && (
                            <button
                                onClick={applyDifferencing}
                                disabled={loading}
                                className="mt-4 w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded flex items-center justify-center gap-2 transition-colors"
                            >
                                {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                {diagnosticsResult.suggested_action}
                            </button>
                        )}
                    </div>

                    {/* Test Results Grid */}
                    <div className="grid grid-cols-3 gap-4">
                        <TestResultCard result={diagnosticsResult.tests.adf} />
                        <TestResultCard result={diagnosticsResult.tests.kpss} />
                        <TestResultCard result={diagnosticsResult.tests.pp} />
                    </div>

                    {/* Structural Breaks */}
                    {breaksResult && breaksResult.breaks && breaksResult.breaks.length > 0 && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                            <h4 className="text-sm font-bold text-amber-400 mb-2 flex items-center gap-2">
                                <AlertTriangle size={16} />
                                Quebras Estruturais Detectadas
                            </h4>
                            <ul className="space-y-2">
                                {breaksResult.breaks.map((brk: any, idx: number) => (
                                    <li key={idx} className="flex items-center justify-between text-xs">
                                        <span className="text-zinc-300">{brk.date}</span>
                                        <button className="px-2 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[10px]">
                                            Inserir Dummy
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Next Phase Button */}
                    {phasesCompleted.diagnostic && (
                        <button
                            onClick={() => setActivePhase('structure')}
                            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded flex items-center justify-center gap-2 transition-colors"
                        >
                            Avançar para Fase 2: Estrutura
                            <ChevronRight size={16} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );

    // --- Phase 2 Content ---
    const renderStructurePhase = () => (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Building2 size={20} className="text-purple-500" />
                        Fase 2: O Arquiteto
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">
                        Selecione 2+ variáveis para testar cointegração e decidir entre VECM ou VAR.
                    </p>
                </div>
            </div>

            {/* Variable Selectors */}
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase">Variável 1</label>
                    <select
                        className="mt-2 w-full bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-sm text-zinc-300"
                        value={primaryCode || ''}
                        onChange={(e) => setPrimaryCode(Number(e.target.value))}
                    >
                        <option value="">Selecione...</option>
                        {indicators.map((ind) => (
                            <option key={ind.code} value={ind.code}>{ind.label}</option>
                        ))}
                    </select>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase">Variável 2</label>
                    <select
                        className="mt-2 w-full bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-sm text-zinc-300"
                        value={secondaryCode || ''}
                        onChange={(e) => setSecondaryCode(Number(e.target.value))}
                    >
                        <option value="">Selecione...</option>
                        {indicators.filter(i => i.code !== primaryCode).map((ind) => (
                            <option key={ind.code} value={ind.code}>{ind.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Data View Mode Selector */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Visão do Dado</label>
                <select
                    className="mt-2 w-full bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
                    value={viewMode}
                    onChange={(e) => setViewMode(e.target.value as DataViewMode)}
                >
                    {VIEW_MODE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>

            <button
                onClick={executePhase2}
                disabled={loading || !primaryCode || !secondaryCode}
                className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 text-white font-bold text-sm rounded flex items-center justify-center gap-2"
            >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                Testar Cointegração (Johansen)
            </button>

            {/* Cointegration Result */}
            {cointegrationResult && (
                <div className={`p-5 rounded-lg border-2 ${cointegrationResult.is_cointegrated
                    ? 'bg-emerald-500/10 border-emerald-500/50'
                    : 'bg-amber-500/10 border-amber-500/50'
                    }`}>
                    <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-full ${cointegrationResult.is_cointegrated ? 'bg-emerald-500/20' : 'bg-amber-500/20'}`}>
                            {cointegrationResult.is_cointegrated
                                ? <CheckCircle size={24} className="text-emerald-500" />
                                : <AlertTriangle size={24} className="text-amber-500" />
                            }
                        </div>
                        <div className="flex-1">
                            <h4 className="text-lg font-bold text-white">
                                {cointegrationResult.is_cointegrated ? 'Séries Cointegradas' : 'Séries NÃO Cointegradas'}
                            </h4>
                            <p className="text-sm text-zinc-400 mt-1">{cointegrationResult.recommendation_reason}</p>

                            <div className="mt-4 flex gap-3">
                                <span className={`px-3 py-1.5 rounded font-bold text-xs ${cointegrationResult.recommendation === 'VECM'
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-zinc-800 text-zinc-500'
                                    }`}>
                                    VECM {cointegrationResult.recommendation === 'VECM' && '✓'}
                                </span>
                                <span className={`px-3 py-1.5 rounded font-bold text-xs ${cointegrationResult.recommendation === 'VAR_DIFF'
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-zinc-800 text-zinc-500'
                                    }`}>
                                    VAR em Diferenças {cointegrationResult.recommendation === 'VAR_DIFF' && '✓'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {phasesCompleted.structure && (
                <button
                    onClick={() => setActivePhase('scenarios')}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded flex items-center justify-center gap-2"
                >
                    Avançar para Fase 3: Cenários
                    <ChevronRight size={16} />
                </button>
            )}
        </div>
    );

    // --- Phase 3 Content ---
    const renderScenariosPhase = () => (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Zap size={20} className="text-amber-500" />
                    Fase 3: O Motor de Impacto
                </h3>
                <p className="text-xs text-zinc-500 mt-1">
                    Modelos avançados organizados por objetivo de análise.
                </p>
            </div>

            {/* Analysis Options */}
            <div className="grid grid-cols-3 gap-4">
                <button
                    onClick={() => executeImpactAnalysis('local_projections')}
                    disabled={loading || !secondaryCode}
                    className="bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 rounded-lg p-4 text-left transition-colors disabled:opacity-50"
                >
                    <div className="text-amber-500 mb-2"><TrendingUp size={24} /></div>
                    <h4 className="text-sm font-bold text-white">Análise de Choque</h4>
                    <p className="text-[10px] text-zinc-500 mt-1">
                        Local Projections (Jordà) - IRF Robusto
                    </p>
                </button>

                <button
                    onClick={() => executeImpactAnalysis('markov')}
                    disabled={loading}
                    className="bg-zinc-900 border border-zinc-800 hover:border-purple-500/50 rounded-lg p-4 text-left transition-colors disabled:opacity-50"
                >
                    <div className="text-purple-500 mb-2"><Activity size={24} /></div>
                    <h4 className="text-sm font-bold text-white">Regime Switching</h4>
                    <p className="text-[10px] text-zinc-500 mt-1">
                        Markov Switching: Expansão vs Recessão
                    </p>
                </button>

                <button
                    onClick={() => setActivePhase('validation')}
                    disabled={!phasesCompleted.scenarios}
                    className="bg-zinc-900 border border-zinc-800 hover:border-blue-500/50 rounded-lg p-4 text-left transition-colors disabled:opacity-50"
                >
                    <div className="text-blue-500 mb-2"><Target size={24} /></div>
                    <h4 className="text-sm font-bold text-white">Previsão Pura</h4>
                    <p className="text-[10px] text-zinc-500 mt-1">
                        Auto-ARIMA/SARIMA
                    </p>
                </button>
            </div>

            {/* Loading */}
            {loading && (
                <div className="flex items-center justify-center py-8">
                    <Loader2 size={32} className="animate-spin text-amber-500" />
                </div>
            )}

            {/* Impact Results */}
            {impactResult && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                    <h4 className="text-sm font-bold text-white mb-4">
                        {impactResult.type === 'local_projections' ? 'Impulso-Resposta (Local Projections)' : 'Regime Switching (Markov)'}
                    </h4>

                    {impactResult.type === 'local_projections' && impactResult.data.irf && (
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={impactResult.data.irf.map((val: number, idx: number) => ({
                                    horizon: idx,
                                    irf: val,
                                    lower: impactResult.data.irf_lower_95[idx],
                                    upper: impactResult.data.irf_upper_95[idx]
                                }))}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                    <XAxis dataKey="horizon" stroke="#666" fontSize={10} />
                                    <YAxis stroke="#666" fontSize={10} />
                                    <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#333' }} />
                                    <ReferenceLine y={0} stroke="#666" />
                                    <Area type="monotone" dataKey="upper" stroke="none" fill="#3b82f6" fillOpacity={0.1} />
                                    <Area type="monotone" dataKey="lower" stroke="none" fill="#3b82f6" fillOpacity={0.1} />
                                    <Line type="monotone" dataKey="irf" stroke="#3b82f6" strokeWidth={2} dot={false} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    )}

                    {impactResult.type === 'markov' && impactResult.data.current_regime !== undefined && (
                        <div className="text-center py-4">
                            <div className="text-5xl font-black text-white mb-2">
                                {(impactResult.data.current_regime_probability * 100).toFixed(0)}%
                            </div>
                            <div className={`text-lg font-bold ${impactResult.data.current_regime === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {impactResult.data.current_regime_label}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {phasesCompleted.scenarios && (
                <button
                    onClick={() => setActivePhase('validation')}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded flex items-center justify-center gap-2"
                >
                    Avançar para Fase 4: Validação
                    <ChevronRight size={16} />
                </button>
            )}
        </div>
    );

    // --- Phase 4 Content ---
    const renderValidationPhase = () => (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Shield size={20} className="text-emerald-500" />
                        Fase 4: O Auditor
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">
                        Nenhum modelo vai para a tela sem o "Laudo Técnico".
                    </p>
                </div>
                <button
                    onClick={executePhase4}
                    disabled={loading || !primaryCode}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 text-white font-bold text-xs rounded flex items-center gap-2"
                >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    Gerar Laudo Técnico
                </button>
            </div>

            {/* Validation Results */}
            {validationResult && (
                <div className="space-y-4">
                    {/* Overall Status */}
                    <div className={`p-5 rounded-lg border-2 ${validationResult.overall_assessment?.is_valid
                        ? 'bg-emerald-500/10 border-emerald-500/50'
                        : 'bg-rose-500/10 border-rose-500/50'
                        }`}>
                        <div className="flex items-center gap-3">
                            {validationResult.overall_assessment?.is_valid
                                ? <CheckCircle size={32} className="text-emerald-500" />
                                : <AlertTriangle size={32} className="text-rose-500" />
                            }
                            <div>
                                <h4 className="text-xl font-bold text-white">
                                    {validationResult.overall_assessment?.status}
                                </h4>
                                {validationResult.overall_assessment?.issues?.length > 0 && (
                                    <ul className="mt-2 text-sm text-rose-400">
                                        {validationResult.overall_assessment.issues.map((issue: string, idx: number) => (
                                            <li key={idx}>• {issue}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Mini Charts Grid */}
                    <div className="grid grid-cols-3 gap-4">
                        {/* Residuals Chart */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                            <h5 className="text-xs font-bold text-zinc-400 mb-3 flex items-center gap-1">
                                Resíduos
                                <InfoTooltip content="Resíduos devem parecer ruído branco (sem padrão visível)." />
                            </h5>
                            <div className="h-32">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={validationResult.residual_diagnostics?.residuals_for_plot?.map((v: number, i: number) => ({ idx: i, val: v })) || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="idx" hide />
                                        <YAxis stroke="#666" fontSize={9} />
                                        <Bar dataKey="val" fill="#3b82f6" />
                                        <ReferenceLine y={0} stroke="#666" />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Normality Chart */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                            <h5 className="text-xs font-bold text-zinc-400 mb-3 flex items-center gap-1">
                                Normalidade
                                <InfoTooltip content="Erros devem seguir distribuição normal (formato de sino)." />
                            </h5>
                            <div className="h-32">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={validationResult.normality_test?.histogram_data?.map((v: number, i: number) => ({ idx: i, count: v })) || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="idx" hide />
                                        <YAxis stroke="#666" fontSize={9} />
                                        <Bar dataKey="count" fill="#10b981" />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="mt-2 text-center">
                                <span className={`text-[10px] font-bold ${validationResult.normality_test?.consensus_normal ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {validationResult.normality_test?.consensus_normal ? '✓ Normal' : '✗ Não Normal'}
                                </span>
                            </div>
                        </div>

                        {/* ACF Chart */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                            <h5 className="text-xs font-bold text-zinc-400 mb-3 flex items-center gap-1">
                                Autocorrelação
                                <InfoTooltip content="Barras dentro das linhas pontilhadas indicam ausência de autocorrelação." />
                            </h5>
                            <div className="h-32">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={validationResult.autocorrelation_test?.acf_values?.map((v: number, i: number) => ({ lag: i, acf: v })) || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="lag" stroke="#666" fontSize={9} />
                                        <YAxis stroke="#666" fontSize={9} domain={[-1, 1]} />
                                        <ReferenceLine y={validationResult.autocorrelation_test?.confidence_bound_95 || 0} stroke="#ef4444" strokeDasharray="5 5" />
                                        <ReferenceLine y={-(validationResult.autocorrelation_test?.confidence_bound_95 || 0)} stroke="#ef4444" strokeDasharray="5 5" />
                                        <Bar dataKey="acf" fill="#f59e0b" />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="mt-2 text-center">
                                <span className={`text-[10px] font-bold ${!validationResult.autocorrelation_test?.has_autocorrelation ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {!validationResult.autocorrelation_test?.has_autocorrelation ? '✓ Ruído Branco' : '✗ Autocorrelação'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Model Info */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                        <h5 className="text-xs font-bold text-zinc-400 mb-4">Informações do Modelo</h5>
                        <div className="grid grid-cols-4 gap-4 text-center">
                            <div>
                                <div className="text-lg font-mono font-bold text-white">
                                    {validationResult.model_info?.order ? `(${validationResult.model_info.order.join(',')})` : 'N/A'}
                                </div>
                                <div className="text-[10px] text-zinc-500">Ordem ARIMA</div>
                            </div>
                            <div>
                                <div className="text-lg font-mono font-bold text-white">
                                    {validationResult.model_info?.aic?.toFixed(1) || 'N/A'}
                                </div>
                                <div className="text-[10px] text-zinc-500">AIC</div>
                            </div>
                            <div>
                                <div className="text-lg font-mono font-bold text-white">
                                    {validationResult.model_info?.bic?.toFixed(1) || 'N/A'}
                                </div>
                                <div className="text-[10px] text-zinc-500">BIC</div>
                            </div>
                            <div>
                                <div className="text-lg font-mono font-bold text-emerald-400">
                                    {validationResult.model_info?.n_train || 'N/A'}
                                </div>
                                <div className="text-[10px] text-zinc-500">Obs. Treino</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="flex h-full bg-[#050505] text-zinc-300 font-sans overflow-hidden">
            {/* SIDEBAR */}
            <div className="w-64 border-r border-zinc-800 bg-[#09090b] flex flex-col flex-shrink-0">
                <div className="p-4 border-b border-zinc-800">
                    <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                        <TrendingUp className="text-blue-500" size={16} />
                        Quant Lab
                    </h2>
                    <p className="text-[10px] text-zinc-500 mt-1">Pipeline Econométrico</p>
                </div>

                {/* Phase Navigation */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {phases.map((phase, idx) => {
                        const Icon = phase.icon;
                        const isActive = activePhase === phase.id;
                        const isAccessible = isPhaseAccessible(phase.id);
                        const isComplete = phasesCompleted[phase.id];

                        return (
                            <button
                                key={phase.id}
                                onClick={() => isAccessible && setActivePhase(phase.id)}
                                disabled={!isAccessible}
                                className={`w-full text-left px-4 py-4 border-b border-zinc-800 transition-colors flex items-start gap-3 group ${isActive ? 'bg-zinc-800/50' : isAccessible ? 'hover:bg-zinc-900' : 'opacity-50 cursor-not-allowed'
                                    }`}
                            >
                                <div className={`mt-0.5 p-1.5 rounded ${isActive ? 'bg-blue-500 text-white' : isComplete ? 'bg-emerald-500 text-white' : 'bg-zinc-800 text-zinc-400'
                                    }`}>
                                    {isComplete ? <CheckCircle size={16} /> : !isAccessible ? <Lock size={16} /> : <Icon size={16} />}
                                </div>
                                <div>
                                    <h4 className={`font-bold text-sm ${isActive ? 'text-white' : 'text-zinc-400'}`}>
                                        {phase.label}
                                    </h4>
                                    <p className="text-[10px] text-zinc-500 leading-tight mt-1">{phase.desc}</p>
                                </div>
                                {isComplete && (
                                    <span className="ml-auto mt-1 text-[9px] font-bold text-emerald-400">✓</span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Guide */}
                <div className="p-4 border-t border-zinc-800 bg-zinc-900/30">
                    <h3 className="text-[10px] font-bold text-zinc-500 uppercase mb-2">Pipeline Sequencial</h3>
                    <div className="text-[9px] text-zinc-600 space-y-1">
                        <p>✓ Complete cada fase antes de avançar</p>
                        <p>✓ Resultados ficam salvos em cache</p>
                        <p>✓ Testes evitam erros grosseiros</p>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Error Banner */}
                {error && (
                    <div className="bg-rose-500/10 border-b border-rose-500/30 px-6 py-3 flex items-center gap-2 text-rose-400 text-xs">
                        <AlertCircle size={14} />
                        {error}
                        <button onClick={() => setError(null)} className="ml-auto text-rose-400 hover:text-rose-300">✕</button>
                    </div>
                )}

                {/* Workspace */}
                <div className="flex-1 p-6 overflow-y-auto bg-[#050505] custom-scrollbar">
                    <div className="max-w-4xl mx-auto">
                        {renderPhaseContent()}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuantPipeline;
