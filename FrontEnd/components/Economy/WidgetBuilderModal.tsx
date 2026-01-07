/**
 * ==============================================================================
 * WIDGETBUILDERMODAL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to WidgetBuilderModal.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useEffect, useMemo } from 'react';
import { X, BarChart2, Activity, TrendingUp, Layers, Palette, Grid, MousePointer2, Search, Check, Plus, Trash2, AlertTriangle, Monitor, ArrowLeft, ArrowRight, Settings, Maximize, Divide, AlignCenter, AlignLeft, AlignRight, AlignJustify, Calendar, Hash, ChevronDown, Tag, Clock, Type, Bold, ScatterChart, Grid3X3, LayoutTemplate, BoxSelect, PieChart, Gauge, ArrowLeftRight, Save, Code, Calculator, FunctionSquare, Eye, EyeOff, Info, CalendarDays } from 'lucide-react';
import { MacroIndicator } from '../../config/indicators';
import { AdvancedChartWidget, WidgetConfig, SeriesConfig } from './AdvancedChartWidget';
import { fetchRecessions, getRecessionClusters, SCATTER_ANNUAL_INDICATORS } from '../../services/api';
import { FormulaBuilderModal } from './FormulaBuilderModal';

interface WidgetBuilderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (config: WidgetConfig) => void;
    initialConfig?: WidgetConfig; // Edit Mode
    availableIndicators: MacroIndicator[];
}

const STEPS = [
    { id: 1, label: 'Seleção de Dados' },
    { id: 2, label: 'Tipo Visual' },
    { id: 3, label: 'Geometria' },
    { id: 4, label: 'Eixos & Escalas' },
    { id: 5, label: 'Cosmética' },
];

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16'];
const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const YEARS = Array.from({ length: 30 }, (_, i) => new Date().getFullYear() - i); // Últimos 30 anos

export const WidgetBuilderModal: React.FC<WidgetBuilderModalProps> = ({
    isOpen, onClose, onSave, initialConfig, availableIndicators
}) => {
    const [step, setStep] = useState(1);
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<'wizard' | 'pro'>('wizard');
    const [recessionData, setRecessionData] = useState<any[]>([]);

    // Formula Modal State
    const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
    const [editingFormulaSeries, setEditingFormulaSeries] = useState<Partial<SeriesConfig> | undefined>(undefined);

    // Pro Mode State
    const [jsonConfig, setJsonConfig] = useState('');
    const [jsonError, setJsonError] = useState<string | null>(null);

    // --- MASTER STATE ---
    const [config, setConfig] = useState<WidgetConfig>({
        id: `w-${Date.now()}`,
        series: [],
        chartType: 'line',
        showRecessions: false,
        showGrid: true,
        showDataZoom: false,
        normalize: false,
        leftAxisLog: false,
        rightAxisLog: false,
        themeColor: '#10b981',
        title: '',
        legendPosition: 'top',
        dateRange: undefined,
        scatterGranularity: 'monthly',
        scatterXSeriesId: undefined,
        scatterYSeriesId: undefined,
        // Seasonality defaults
        seasShowRealLines: true,
        seasShowAverage: true,
        seasLookbackYears: 5,
        seasUseHistoricalAvg: false
    });

    // Load Recessions for Preview
    useEffect(() => {
        const load = async () => {
            const data = await fetchRecessions();
            setRecessionData(getRecessionClusters(data));
        };
        load();
    }, []);

    // Init & Sync Pro Mode
    useEffect(() => {
        if (isOpen) {
            if (initialConfig) {
                setConfig(JSON.parse(JSON.stringify(initialConfig)));
                setJsonConfig(JSON.stringify(initialConfig, null, 2));
            } else {
                const def: WidgetConfig = {
                    id: `w-${Date.now()}`,
                    series: [],
                    chartType: 'line',
                    showRecessions: false,
                    showGrid: true,
                    showDataZoom: false,
                    normalize: false,
                    leftAxisLog: false,
                    rightAxisLog: false,
                    themeColor: '#10b981',
                    title: 'Novo Gráfico',
                    legendPosition: 'top',
                    dateRange: undefined,
                    scatterGranularity: 'monthly',
                    seasShowRealLines: true,
                    seasShowAverage: true,
                    seasLookbackYears: 5,
                    seasUseHistoricalAvg: false
                };
                setConfig(def);
                setJsonConfig(JSON.stringify(def, null, 2));
            }
            setStep(1);
            setSearch('');
            setActiveTab('wizard');
            setJsonError(null);
        }
    }, [isOpen, initialConfig]);

    // Update JSON when Config changes (if in Wizard mode)
    useEffect(() => {
        if (activeTab === 'wizard') {
            setJsonConfig(JSON.stringify(config, null, 2));
        }
    }, [config, activeTab]);

    const handleSeriesChange = (realIndex: number, field: keyof SeriesConfig, value: any) => {
        setConfig(prev => {
            const newSeries = [...prev.series];
            if (newSeries[realIndex]) {
                newSeries[realIndex] = { ...newSeries[realIndex], [field]: value };
            }
            return { ...prev, series: newSeries };
        });
    };

    const addSeries = (indicator: MacroIndicator) => {
        const newSeries: SeriesConfig = {
            id: `s-${Date.now()}-${indicator.code}`,
            indicator: indicator,
            type: (config.chartType === 'combo' || config.chartType === 'custom' || ['pie', 'gauge', 'heatmap', 'seasonality'].includes(config.chartType)) ? 'line' : (config.chartType as 'line' | 'bar' | 'area'),
            color: COLORS[config.series.length % COLORS.length],
            yAxisIndex: 0,
            viewMode: indicator.defaultView as any || 'value', // Default raw
            lineStyle: 'solid',
            smooth: false,
            nameOverride: indicator.label,
            showLabels: 'none', // Default
            labelFontSize: 9,
            labelFontWeight: 'normal',
            visible: true
        };

        setConfig(prev => {
            const updatedSeries = [...prev.series, newSeries];
            // Auto-assign scatter axes if undefined
            let updates: any = {};
            if (prev.chartType === 'scatter') {
                if (!prev.scatterXSeriesId && updatedSeries.length > 0) updates.scatterXSeriesId = updatedSeries[0].id;
                if (!prev.scatterYSeriesId && updatedSeries.length > 1) updates.scatterYSeriesId = updatedSeries[1].id;
            }
            return { ...prev, series: updatedSeries, ...updates };
        });
    };

    const handleSaveFormula = (newSeriesPartial: Partial<SeriesConfig>) => {
        const newSeries: SeriesConfig = {
            id: newSeriesPartial.id || `calc-${Date.now()}`,
            indicator: newSeriesPartial.indicator!,
            type: 'line',
            color: newSeriesPartial.color || COLORS[config.series.length % COLORS.length],
            yAxisIndex: 0,
            viewMode: 'value',
            lineStyle: 'dashed',
            smooth: true,
            nameOverride: newSeriesPartial.nameOverride,
            showLabels: 'none',
            isCalculated: true,
            formula: newSeriesPartial.formula,
            ...newSeriesPartial,
            visible: true
        } as SeriesConfig;

        setConfig(prev => {
            let updatedSeries = [...prev.series];

            // Atualiza existente ou adiciona novo
            if (editingFormulaSeries && editingFormulaSeries.id) {
                updatedSeries = updatedSeries.map(s => s.id === editingFormulaSeries.id ? newSeries : s);
            } else {
                updatedSeries.push(newSeries);
            }

            return { ...prev, series: updatedSeries };
        });

        setEditingFormulaSeries(undefined);
    };

    // --- SHADOW DATA LOGIC ---
    const removeSeries = (id: string) => {
        setConfig(prev => {
            // 1. Verifica se a série é dependência de alguma fórmula ativa
            // Procura em todas as séries calculadas E visíveis (ou mesmo ocultas, para não quebrar cadeias)
            const isDependency = prev.series.some(s =>
                s.isCalculated &&
                s.id !== id && // Não verifica ela mesma
                s.formula?.includes(id) // Verifica se o ID está na string da fórmula
            );

            if (isDependency) {
                // CASO SIM: "Shadow Data" - Apenas oculta da View, mantém no Store
                alert("Esta série é utilizada por uma fórmula ativa. Ela será ocultada da lista, mas mantida em memória para o cálculo.");
                return {
                    ...prev,
                    series: prev.series.map(s => s.id === id ? { ...s, visible: false } : s)
                };
            } else {
                // CASO NÃO: Exclusão real do Store
                return {
                    ...prev,
                    series: prev.series.filter(s => s.id !== id)
                };
            }
        });
    };

    const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setJsonConfig(val);
        try {
            const parsed = JSON.parse(val);
            setConfig(parsed);
            setJsonError(null);
        } catch (err: any) {
            setJsonError(err.message);
        }
    };

    // Helper para Data
    const handleDatePartChange = (type: 'start' | 'end', part: 'month' | 'year', value: string) => {
        setConfig(prev => {
            const currentStr = prev.dateRange?.[type] || new Date().toISOString().split('T')[0];
            const date = new Date(currentStr);

            if (part === 'month') date.setMonth(parseInt(value));
            if (part === 'year') date.setFullYear(parseInt(value));

            if (type === 'end') {
                const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
                date.setDate(lastDay.getDate());
            } else {
                date.setDate(1);
            }

            return {
                ...prev,
                dateRange: {
                    ...prev.dateRange,
                    [type]: date.toISOString().split('T')[0]
                }
            };
        });
    };

    const getDateParts = (dateStr?: string) => {
        if (!dateStr) return { month: new Date().getMonth(), year: new Date().getFullYear() };
        const d = new Date(dateStr);
        return { month: d.getMonth(), year: d.getFullYear() };
    };

    const isStartAuto = !config.dateRange?.start;
    const isEndAuto = !config.dateRange?.end;

    const toggleStartAuto = (checked: boolean) => {
        setConfig(prev => ({
            ...prev,
            dateRange: {
                ...prev.dateRange,
                start: checked ? undefined : '2020-01-01'
            }
        }));
    };

    const toggleEndAuto = (checked: boolean) => {
        setConfig(prev => ({
            ...prev,
            dateRange: {
                ...prev.dateRange,
                end: checked ? undefined : new Date().toISOString().split('T')[0]
            }
        }));
    };

    const filteredIndicators = useMemo(() => {
        if (!search) return availableIndicators.slice(0, 50);
        return availableIndicators.filter(i =>
            i.label.toLowerCase().includes(search.toLowerCase()) ||
            i.code.toString().includes(search)
        ).slice(0, 20);
    }, [availableIndicators, search]);

    // VIEW MODEL: Apenas séries visíveis aparecem na lista lateral
    // As séries ocultas (Shadow Data) continuam existindo em `config.series` mas não aqui.
    const visibleSeriesList = useMemo(() => {
        return config.series.filter(s => s.visible !== false);
    }, [config.series]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
            <div className="bg-[#09090b] w-[95vw] h-[90vh] rounded-2xl border border-zinc-800 shadow-2xl flex overflow-hidden">

                {/* --- LEFT PANEL: CONTROLS --- */}
                <div className="w-[450px] flex flex-col border-r border-zinc-800 bg-[#0c0c0e]">

                    {/* Header */}
                    <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
                        <div>
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">Chart Studio <span className="px-2 py-0.5 rounded bg-blue-600 text-[10px] uppercase">Pro</span></h2>
                            <p className="text-xs text-zinc-500 mt-1">Wizard de Configuração ECharts</p>
                        </div>
                        <div className="flex bg-zinc-900 rounded p-1 border border-zinc-800">
                            <button onClick={() => setActiveTab('wizard')} className={`px-3 py-1 rounded text-xs font-bold ${activeTab === 'wizard' ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}>Wizard</button>
                            <button onClick={() => setActiveTab('pro')} className={`px-3 py-1 rounded text-xs font-bold ${activeTab === 'pro' ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}>Pro</button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">

                        {/* WIZARD MODE */}
                        {activeTab === 'wizard' && (
                            <>
                                <div className="flex items-center justify-between mb-6 px-2 relative">
                                    <div className="absolute top-1/2 left-0 w-full h-0.5 bg-zinc-800 -z-10"></div>
                                    {STEPS.map((s) => (
                                        <div
                                            key={s.id}
                                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step >= s.id ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-500 border border-zinc-700'}`}
                                            title={s.label}
                                        >
                                            {s.id}
                                        </div>
                                    ))}
                                </div>

                                {step === 1 && (
                                    <div className="space-y-6 h-full flex flex-col">
                                        <div className="flex-none">
                                            <h3 className="text-lg font-bold text-zinc-200 mb-2">1. Dados & Matemática</h3>
                                            <div className="bg-zinc-900 border border-zinc-800 rounded p-3 mb-4">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-xs text-zinc-400 font-bold uppercase">Séries Selecionadas</span>
                                                    <span className="text-xs text-zinc-600 font-mono">{visibleSeriesList.length} ativos</span>
                                                </div>
                                                <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                                                    {visibleSeriesList.map((s) => {
                                                        // Encontra o índice real no array principal (Store) para atualizações
                                                        const realIndex = config.series.findIndex(orig => orig.id === s.id);

                                                        return (
                                                            <div key={s.id} className={`flex items-center gap-2 p-2 rounded border transition-colors ${s.isCalculated ? 'bg-emerald-900/10 border-emerald-500/30' : 'bg-black/40 border-zinc-800'}`}>
                                                                {s.isCalculated ? (
                                                                    <div className="w-5 h-5 rounded flex items-center justify-center bg-emerald-500/20 text-emerald-500 text-[10px] font-bold">ƒ</div>
                                                                ) : (
                                                                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }}></div>
                                                                )}
                                                                <div className="flex-1 min-w-0">
                                                                    <span className={`text-xs block truncate ${s.isCalculated ? 'text-emerald-300 font-bold' : 'text-white'}`}>
                                                                        {s.nameOverride || s.indicator.label}
                                                                    </span>
                                                                    <div className="flex items-center gap-2">
                                                                        {!s.isCalculated && (
                                                                            <div className="flex gap-2 mt-1">
                                                                                <select
                                                                                    value={s.viewMode}
                                                                                    onChange={(e) => handleSeriesChange(realIndex, 'viewMode', e.target.value)}
                                                                                    className="bg-zinc-800 text-[9px] text-zinc-300 rounded px-1 py-0.5 border border-zinc-700 outline-none"
                                                                                >
                                                                                    <option value="value">Valor Original</option>
                                                                                    <option value="mom">Var. Mensal (MoM)</option>
                                                                                    <option value="yoy">Var. Anual (YoY)</option>
                                                                                    <option value="12m">Acum. 12 Meses</option>
                                                                                    <option value="3M_ANUALIZADO">3M Anualizado</option>
                                                                                    <option value="6M_ANUALIZADO">6M Anualizado</option>
                                                                                </select>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                {s.isCalculated && (
                                                                    <button onClick={() => { setEditingFormulaSeries(s); setIsFormulaModalOpen(true); }} className="text-zinc-500 hover:text-emerald-400 p-1"><FunctionSquare size={14} /></button>
                                                                )}
                                                                <button onClick={() => removeSeries(s.id)} className="text-zinc-600 hover:text-rose-500"><Trash2 size={14} /></button>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex-1 flex flex-col min-h-0">
                                            <div className="mb-2">
                                                <div className="relative mb-2">
                                                    <Search className="absolute left-3 top-2.5 text-zinc-500" size={14} />
                                                    <input
                                                        type="text"
                                                        placeholder="Adicionar indicador..."
                                                        className="w-full bg-zinc-900 border border-zinc-800 rounded pl-9 pr-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                                                        value={search}
                                                        onChange={(e) => setSearch(e.target.value)}
                                                    />
                                                </div>
                                                <button
                                                    onClick={() => { setEditingFormulaSeries(undefined); setIsFormulaModalOpen(true); }}
                                                    className="w-full border border-dashed border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10 py-2 rounded text-xs font-bold uppercase flex items-center justify-center gap-2 transition-colors"
                                                >
                                                    <Calculator size={14} /> Criar Fórmula / Indicador
                                                </button>
                                            </div>
                                            <div className="flex-1 overflow-y-auto border border-zinc-800 rounded bg-zinc-900/50 custom-scrollbar">
                                                {filteredIndicators.map(ind => (
                                                    <button
                                                        key={ind.code}
                                                        onClick={() => addSeries(ind)}
                                                        className="w-full flex items-center justify-between px-3 py-2 border-b border-zinc-800/50 hover:bg-zinc-800 text-left group"
                                                    >
                                                        <div className="truncate pr-2 w-full">
                                                            <div className="flex justify-between w-full">
                                                                <span className="text-xs text-zinc-300 truncate">{ind.label}</span>
                                                                <span className="text-[10px] text-zinc-600 font-mono ml-2 shrink-0">{ind.code}</span>
                                                            </div>
                                                            {ind.category && <span className="text-[9px] text-zinc-500 font-bold uppercase">{ind.category}</span>}
                                                        </div>
                                                        <Plus size={14} className="text-zinc-600 group-hover:text-emerald-500 shrink-0" />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {step === 2 && (
                                    <div className="space-y-4">
                                        <h3 className="text-lg font-bold text-zinc-200">2. Tipo de Visual</h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            {[
                                                { id: 'line', label: 'Linha', icon: TrendingUp },
                                                { id: 'area', label: 'Mountain', icon: Activity },
                                                { id: 'bar', label: 'Barras', icon: BarChart2 },
                                                { id: 'scatter', label: 'Dispersão', icon: ScatterChart },
                                                { id: 'seasonality', label: 'Sazonalidade', icon: CalendarDays },
                                                { id: 'pie', label: 'Pizza/Donut', icon: PieChart },
                                            ].map(t => (
                                                <button
                                                    key={t.id}
                                                    onClick={() => setConfig(p => ({
                                                        ...p,
                                                        chartType: t.id as any,
                                                        // Auto-set series types based on chart choice
                                                        series: p.series.map(s => ({ ...s, type: ['pie', 'gauge', 'scatter', 'seasonality'].includes(t.id) ? 'line' : t.id as any })),
                                                        // Auto-init scatter props
                                                        scatterGranularity: t.id === 'scatter' ? 'monthly' : undefined,
                                                        scatterXSeriesId: t.id === 'scatter' && p.series.length > 0 ? p.series[0].id : undefined,
                                                        scatterYSeriesId: t.id === 'scatter' && p.series.length > 1 ? p.series[1].id : undefined,
                                                        // Seasonality defaults
                                                        showRecessions: t.id === 'seasonality' ? false : p.showRecessions,
                                                    }))}
                                                    className={`p-3 rounded-lg border flex flex-col items-center gap-2 transition-all ${config.chartType === t.id ? 'bg-emerald-600/10 border-emerald-500 text-emerald-500' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
                                                >
                                                    <t.icon size={20} />
                                                    <span className="text-[10px] font-bold uppercase">{t.label}</span>
                                                </button>
                                            ))}
                                        </div>

                                        {/* EXPANDED AREA FOR SCATTER CONFIG */}
                                        {config.chartType === 'scatter' && (
                                            <div className="mt-4 bg-zinc-900 border border-emerald-900/30 rounded p-4 animate-in slide-in-from-top-2 relative overflow-hidden">
                                                <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                                                <h4 className="text-xs font-bold text-emerald-500 uppercase mb-3 flex items-center gap-2">
                                                    <ScatterChart size={14} /> Configuração de Eixos
                                                </h4>

                                                {/* Granularidade */}
                                                <div className="mb-4">
                                                    <label className="text-[10px] text-zinc-400 block mb-1.5 uppercase font-bold flex items-center gap-2">
                                                        Agrupamento Temporal
                                                        <Info size={12} className="text-zinc-600" title="A visão anual usa indicadores pré-calculados com transformações apropriadas." />
                                                    </label>
                                                    <div className="flex bg-black rounded p-1 border border-zinc-800">
                                                        <button
                                                            onClick={() => setConfig(p => ({ ...p, scatterGranularity: 'monthly' }))}
                                                            className={`flex-1 py-1.5 rounded text-[10px] font-bold uppercase transition-colors ${config.scatterGranularity === 'monthly' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                                                        >
                                                            Mensal (Padrão)
                                                        </button>
                                                        <button
                                                            onClick={() => setConfig(p => ({ ...p, scatterGranularity: 'yearly' }))}
                                                            className={`flex-1 py-1.5 rounded text-[10px] font-bold uppercase transition-colors ${config.scatterGranularity === 'yearly' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                                                        >
                                                            Anual Consolidado
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* MENSAL: Usa indicadores normais */}
                                                {config.scatterGranularity === 'monthly' && (
                                                    <div className="grid grid-cols-1 gap-4">
                                                        {/* Eixo X */}
                                                        <div>
                                                            <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Indicador Eixo X</label>
                                                            <select
                                                                className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none focus:border-emerald-500"
                                                                value={config.scatterXIndicator?.code || ''}
                                                                onChange={(e) => {
                                                                    const code = parseInt(e.target.value);
                                                                    const ind = availableIndicators.find(i => i.code === code);
                                                                    if (ind) setConfig(p => ({ ...p, scatterXIndicator: { code: ind.code, label: ind.label } }));
                                                                }}
                                                            >
                                                                <option value="" disabled>Selecione...</option>
                                                                {availableIndicators.sort((a, b) => a.label.localeCompare(b.label)).map(s => (
                                                                    <option key={s.code} value={s.code}>{s.label}</option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        {/* Eixo Y */}
                                                        <div>
                                                            <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Indicador Eixo Y</label>
                                                            <select
                                                                className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none focus:border-emerald-500"
                                                                value={config.scatterYIndicator?.code || ''}
                                                                onChange={(e) => {
                                                                    const code = parseInt(e.target.value);
                                                                    const ind = availableIndicators.find(i => i.code === code);
                                                                    if (ind) setConfig(p => ({ ...p, scatterYIndicator: { code: ind.code, label: ind.label } }));
                                                                }}
                                                            >
                                                                <option value="" disabled>Selecione...</option>
                                                                {availableIndicators.sort((a, b) => a.label.localeCompare(b.label)).map(s => (
                                                                    <option
                                                                        key={s.code}
                                                                        value={s.code}
                                                                        disabled={s.code === config.scatterXIndicator?.code}
                                                                        className={s.code === config.scatterXIndicator?.code ? 'text-zinc-600' : ''}
                                                                    >
                                                                        {s.label}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        {/* Toggle Labels para Mensal */}
                                                        <div className="mt-2">
                                                            <label className="flex items-center gap-2 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={config.scatterShowLabels ?? true}
                                                                    onChange={(e) => setConfig(prev => ({ ...prev, scatterShowLabels: e.target.checked }))}
                                                                    className="accent-emerald-500 w-4 h-4 rounded border-zinc-700 bg-zinc-800"
                                                                />
                                                                <span className="text-xs text-zinc-300">
                                                                    Mostrar datas nos pontos
                                                                </span>
                                                            </label>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* ANUAL: Usa indicadores consolidados pré-calculados */}
                                                {config.scatterGranularity === 'yearly' && (
                                                    <div className="grid grid-cols-1 gap-4">
                                                        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded p-2 mb-2">
                                                            <p className="text-[10px] text-emerald-400">
                                                                <strong>Modo Consolidado:</strong> Indicadores pré-calculados com transformações apropriadas (acumulados, médias, variações %).
                                                            </p>
                                                        </div>
                                                        {/* Eixo X - Annual */}
                                                        <div>
                                                            <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Indicador Eixo X (Anual)</label>
                                                            <select
                                                                className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none focus:border-emerald-500"
                                                                value={config.scatterXAnnualColumn || ''}
                                                                onChange={(e) => {
                                                                    const col = e.target.value;
                                                                    const ind = SCATTER_ANNUAL_INDICATORS.find(i => i.column === col);
                                                                    if (ind) setConfig(p => ({ ...p, scatterXAnnualColumn: col, scatterXIndicator: { code: 0, label: ind.label } }));
                                                                }}
                                                            >
                                                                <option value="" disabled>Selecione...</option>
                                                                {SCATTER_ANNUAL_INDICATORS.map(s => (
                                                                    <option key={s.column} value={s.column}>{s.label}</option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        {/* Eixo Y - Annual */}
                                                        <div>
                                                            <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Indicador Eixo Y (Anual)</label>
                                                            <select
                                                                className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none focus:border-emerald-500"
                                                                value={config.scatterYAnnualColumn || ''}
                                                                onChange={(e) => {
                                                                    const col = e.target.value;
                                                                    const ind = SCATTER_ANNUAL_INDICATORS.find(i => i.column === col);
                                                                    if (ind) setConfig(p => ({ ...p, scatterYAnnualColumn: col, scatterYIndicator: { code: 0, label: ind.label } }));
                                                                }}
                                                            >
                                                                <option value="" disabled>Selecione...</option>
                                                                {SCATTER_ANNUAL_INDICATORS.map(s => (
                                                                    <option
                                                                        key={s.column}
                                                                        value={s.column}
                                                                        disabled={s.column === config.scatterXAnnualColumn}
                                                                        className={s.column === config.scatterXAnnualColumn ? 'text-zinc-600' : ''}
                                                                    >
                                                                        {s.label}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        {/* Escala Customizada */}
                                                        <div className="mt-4 pt-4 border-t border-zinc-700">
                                                            <h4 className="text-[10px] text-zinc-500 uppercase font-bold mb-3 flex items-center gap-2">
                                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12H3M21 6H3M21 18H3" /></svg>
                                                                Escalas dos Eixos
                                                            </h4>
                                                            <div className="grid grid-cols-2 gap-3">
                                                                <div>
                                                                    <label className="text-[9px] text-zinc-500 block mb-1">Eixo X (Min)</label>
                                                                    <input
                                                                        type="number"
                                                                        step="0.1"
                                                                        placeholder="Auto"
                                                                        value={config.scatterXMin ?? ''}
                                                                        onChange={(e) => setConfig(p => ({ ...p, scatterXMin: e.target.value ? parseFloat(e.target.value) : undefined }))}
                                                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label className="text-[9px] text-zinc-500 block mb-1">Eixo X (Max)</label>
                                                                    <input
                                                                        type="number"
                                                                        step="0.1"
                                                                        placeholder="Auto"
                                                                        value={config.scatterXMax ?? ''}
                                                                        onChange={(e) => setConfig(p => ({ ...p, scatterXMax: e.target.value ? parseFloat(e.target.value) : undefined }))}
                                                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label className="text-[9px] text-zinc-500 block mb-1">Eixo Y (Min)</label>
                                                                    <input
                                                                        type="number"
                                                                        step="0.1"
                                                                        placeholder="Auto"
                                                                        value={config.scatterYMin ?? ''}
                                                                        onChange={(e) => setConfig(p => ({ ...p, scatterYMin: e.target.value ? parseFloat(e.target.value) : undefined }))}
                                                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label className="text-[9px] text-zinc-500 block mb-1">Eixo Y (Max)</label>
                                                                    <input
                                                                        type="number"
                                                                        step="0.1"
                                                                        placeholder="Auto"
                                                                        value={config.scatterYMax ?? ''}
                                                                        onChange={(e) => setConfig(p => ({ ...p, scatterYMax: e.target.value ? parseFloat(e.target.value) : undefined }))}
                                                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Toggle YTD */}
                                                        <div className="mt-3">
                                                            <label className="flex items-center gap-2 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={config.scatterShowYtd ?? true}
                                                                    onChange={(e) => setConfig(prev => ({ ...prev, scatterShowYtd: e.target.checked }))}
                                                                    className="accent-amber-500 w-4 h-4 rounded border-zinc-700 bg-zinc-800"
                                                                />
                                                                <span className="text-xs text-zinc-300">
                                                                    Destacar ponto <span className="text-amber-500 font-bold">{new Date().getFullYear()} YTD</span>
                                                                </span>
                                                            </label>
                                                        </div>

                                                        {/* Toggle Labels (Datas) */}
                                                        <div className="mt-2">
                                                            <label className="flex items-center gap-2 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={config.scatterShowLabels ?? true}
                                                                    onChange={(e) => setConfig(prev => ({ ...prev, scatterShowLabels: e.target.checked }))}
                                                                    className="accent-emerald-500 w-4 h-4 rounded border-zinc-700 bg-zinc-800"
                                                                />
                                                                <span className="text-xs text-zinc-300">
                                                                    Mostrar datas nos pontos
                                                                </span>
                                                            </label>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* CONDITIONAL AREA FOR SEASONALITY */}
                                        {config.chartType === 'seasonality' && (
                                            <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-lg p-4 animate-in slide-in-from-top-2">
                                                <h4 className="text-xs font-bold text-emerald-500 uppercase mb-4 flex items-center gap-2">
                                                    <CalendarDays size={14} /> Configurações de Sazonalidade
                                                </h4>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                                                    {/* Column 1: Toggles */}
                                                    <div className="space-y-3">
                                                        <label className="flex items-center gap-2 cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={config.seasShowRealLines ?? true}
                                                                onChange={(e) => setConfig(prev => ({ ...prev, seasShowRealLines: e.target.checked }))}
                                                                className="accent-emerald-500 w-4 h-4 rounded border-zinc-700 bg-zinc-800"
                                                            />
                                                            <span className="text-xs text-zinc-300">Mostrar Linhas Anuais (Ghost)</span>
                                                        </label>

                                                        <label className="flex items-center gap-2 cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={config.seasShowAverage ?? true}
                                                                onChange={(e) => setConfig(prev => ({ ...prev, seasShowAverage: e.target.checked }))}
                                                                className="accent-emerald-500 w-4 h-4 rounded border-zinc-700 bg-zinc-800"
                                                            />
                                                            <span className="text-xs text-zinc-300">Mostrar Média (Tendência)</span>
                                                        </label>
                                                    </div>

                                                    {/* Column 2: Inputs */}
                                                    <div className="space-y-4">
                                                        <div className={`transition-opacity ${config.seasShowAverage === false ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                                                            <label className={`flex items-center gap-2 cursor-pointer mb-2 ${!config.seasShowAverage ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={config.seasUseHistoricalAvg ?? false}
                                                                    onChange={(e) => setConfig(prev => ({ ...prev, seasUseHistoricalAvg: e.target.checked }))}
                                                                    disabled={!config.seasShowAverage}
                                                                    className="accent-emerald-500 w-4 h-4 rounded border-zinc-700 bg-zinc-800"
                                                                />
                                                                <span className="text-xs text-zinc-300">Usar Média Histórica Total</span>
                                                            </label>

                                                            <div className={`transition-all ${config.seasUseHistoricalAvg ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                                                                <label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">Janela de Comparação (Anos)</label>
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        onClick={() => setConfig(prev => ({ ...prev, seasLookbackYears: Math.max(1, (prev.seasLookbackYears || 5) - 1) }))}
                                                                        className="w-8 h-8 rounded bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center"
                                                                    >
                                                                        -
                                                                    </button>
                                                                    <input
                                                                        type="number"
                                                                        value={config.seasLookbackYears ?? 5}
                                                                        onChange={(e) => setConfig(prev => ({ ...prev, seasLookbackYears: Math.max(1, parseInt(e.target.value) || 1) }))}
                                                                        className="w-16 h-8 bg-black border border-zinc-700 rounded text-center text-xs text-white font-mono focus:border-emerald-500 outline-none"
                                                                    />
                                                                    <button
                                                                        onClick={() => setConfig(prev => ({ ...prev, seasLookbackYears: (prev.seasLookbackYears || 5) + 1 }))}
                                                                        className="w-8 h-8 rounded bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center"
                                                                    >
                                                                        +
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {step === 3 && (
                                    <div className="space-y-4">
                                        <h3 className="text-lg font-bold text-zinc-200">3. Geometria das Séries</h3>
                                        <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                                            {visibleSeriesList.map((s) => {
                                                const realIndex = config.series.findIndex(orig => orig.id === s.id);
                                                return (
                                                    <div key={s.id} className={`bg-zinc-900 p-3 rounded border border-zinc-800`}>
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }}></div>
                                                            <span className="text-xs font-bold text-white truncate">{s.indicator.label}</span>
                                                        </div>

                                                        {/* CONTROLES COMPLETOS DE GEOMETRIA (RESTAURADOS) */}
                                                        <div className="grid grid-cols-2 gap-3">

                                                            {/* Nome Personalizado (Legenda) */}
                                                            <div className="col-span-2">
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Nome na Legenda</label>
                                                                <input
                                                                    type="text"
                                                                    value={s.nameOverride || ''}
                                                                    onChange={(e) => handleSeriesChange(realIndex, 'nameOverride', e.target.value)}
                                                                    className="w-full bg-black border border-zinc-700 rounded text-xs text-zinc-300 px-2 py-1 outline-none focus:border-emerald-500 transition-colors"
                                                                    placeholder={s.indicator.label}
                                                                />
                                                            </div>

                                                            {/* Cor da Série */}
                                                            <div>
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Cor</label>
                                                                <div className="flex items-center gap-2">
                                                                    <input type="color" value={s.color} onChange={(e) => handleSeriesChange(realIndex, 'color', e.target.value)} className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer" />
                                                                    <span className="text-[10px] font-mono text-zinc-400">{s.color}</span>
                                                                </div>
                                                            </div>

                                                            {/* Tipo de Gráfico */}
                                                            <div>
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Tipo</label>
                                                                <select
                                                                    value={s.type}
                                                                    onChange={(e) => handleSeriesChange(realIndex, 'type', e.target.value)}
                                                                    className="w-full bg-black border border-zinc-700 rounded text-xs text-zinc-300 px-2 py-1 outline-none"
                                                                >
                                                                    <option value="line">Linha</option>
                                                                    <option value="bar">Barra</option>
                                                                    <option value="area">Área</option>
                                                                    <option value="scatter">Dispersão</option>
                                                                </select>
                                                            </div>

                                                            {/* Eixo Y */}
                                                            <div>
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Eixo Y</label>
                                                                <div className="flex bg-black rounded p-0.5 border border-zinc-700">
                                                                    <button onClick={() => handleSeriesChange(realIndex, 'yAxisIndex', 0)} className={`flex-1 py-1 text-[9px] rounded ${s.yAxisIndex === 0 ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}>Esq</button>
                                                                    <button onClick={() => handleSeriesChange(realIndex, 'yAxisIndex', 1)} className={`flex-1 py-1 text-[9px] rounded ${s.yAxisIndex === 1 ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}>Dir</button>
                                                                </div>
                                                            </div>

                                                            {/* Estilo da Linha */}
                                                            <div>
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Estilo</label>
                                                                <select
                                                                    value={s.lineStyle}
                                                                    onChange={(e) => handleSeriesChange(realIndex, 'lineStyle', e.target.value)}
                                                                    className="w-full bg-black border border-zinc-700 rounded text-xs text-zinc-300 px-2 py-1 outline-none"
                                                                >
                                                                    <option value="solid">Sólido</option>
                                                                    <option value="dashed">Tracejado</option>
                                                                    <option value="dotted">Pontilhado</option>
                                                                </select>
                                                            </div>

                                                            {/* Suavização (Curve) */}
                                                            <div className="flex items-center justify-between col-span-1 border border-zinc-800 bg-black p-2 rounded">
                                                                <span className="text-[10px] text-zinc-400">Suavizar (Curve)</span>
                                                                <input type="checkbox" checked={s.smooth} onChange={(e) => handleSeriesChange(realIndex, 'smooth', e.target.checked)} className="accent-emerald-500" />
                                                            </div>

                                                            {/* Labels */}
                                                            <div>
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Rótulos</label>
                                                                <select
                                                                    value={s.showLabels}
                                                                    onChange={(e) => handleSeriesChange(realIndex, 'showLabels', e.target.value)}
                                                                    className="w-full bg-black border border-zinc-700 rounded text-xs text-zinc-300 px-2 py-1 outline-none"
                                                                >
                                                                    <option value="none">Oculto</option>
                                                                    <option value="all">Todos</option>
                                                                    <option value="minmax">Min/Máx</option>
                                                                </select>
                                                            </div>

                                                            {/* Formatação de Valores */}
                                                            <div className="col-span-2">
                                                                <label className="text-[9px] text-zinc-500 uppercase block mb-1">Formato Valor (ex: 0,0.. = Mi)</label>
                                                                <input
                                                                    type="text"
                                                                    value={s.valueFormat || ''}
                                                                    onChange={(e) => handleSeriesChange(realIndex, 'valueFormat', e.target.value || undefined)}
                                                                    placeholder="Auto (0,0.. = milhões)"
                                                                    className="w-full bg-black border border-zinc-700 rounded text-[10px] text-zinc-300 px-2 py-1 outline-none focus:border-emerald-500"
                                                                />
                                                            </div>

                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {step === 4 && (
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-bold text-zinc-200">4. Eixos & Escalas</h3>

                                        {/* CONTROLES DE DATA E EIXOS */}
                                        <div className="bg-zinc-900 border border-zinc-800 rounded p-4 space-y-4">

                                            {/* Intervalo de Tempo */}
                                            <div>
                                                <h4 className="text-xs font-bold text-zinc-500 uppercase flex items-center gap-2 mb-3 border-b border-zinc-800 pb-1">
                                                    <Calendar size={12} /> Intervalo de Tempo
                                                </h4>

                                                <div className="grid grid-cols-2 gap-4">
                                                    {/* Início */}
                                                    <div>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <label className="text-[10px] text-zinc-400 uppercase">Início</label>
                                                            <div className="flex items-center gap-1">
                                                                <input type="checkbox" checked={isStartAuto} onChange={(e) => toggleStartAuto(e.target.checked)} className="accent-emerald-500 w-3 h-3" />
                                                                <span className="text-[9px] text-zinc-500">Auto</span>
                                                            </div>
                                                        </div>
                                                        {!isStartAuto && (
                                                            <div className="flex gap-1">
                                                                <select className="bg-black text-[10px] text-white border border-zinc-700 rounded px-1 py-1 flex-1" value={getDateParts(config.dateRange?.start).month} onChange={(e) => handleDatePartChange('start', 'month', e.target.value)}>
                                                                    {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                                                                </select>
                                                                <select className="bg-black text-[10px] text-white border border-zinc-700 rounded px-1 py-1 flex-1" value={getDateParts(config.dateRange?.start).year} onChange={(e) => handleDatePartChange('start', 'year', e.target.value)}>
                                                                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                                                </select>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Fim */}
                                                    <div>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <label className="text-[10px] text-zinc-400 uppercase">Fim</label>
                                                            <div className="flex items-center gap-1">
                                                                <input type="checkbox" checked={isEndAuto} onChange={(e) => toggleEndAuto(e.target.checked)} className="accent-emerald-500 w-3 h-3" />
                                                                <span className="text-[9px] text-zinc-500">Hoje</span>
                                                            </div>
                                                        </div>
                                                        {!isEndAuto && (
                                                            <div className="flex gap-1">
                                                                <select className="bg-black text-[10px] text-white border border-zinc-700 rounded px-1 py-1 flex-1" value={getDateParts(config.dateRange?.end).month} onChange={(e) => handleDatePartChange('end', 'month', e.target.value)}>
                                                                    {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                                                                </select>
                                                                <select className="bg-black text-[10px] text-white border border-zinc-700 rounded px-1 py-1 flex-1" value={getDateParts(config.dateRange?.end).year} onChange={(e) => handleDatePartChange('end', 'year', e.target.value)}>
                                                                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                                                </select>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Configuração dos Eixos Y */}
                                            <div>
                                                <h4 className="text-xs font-bold text-zinc-500 uppercase flex items-center gap-2 mb-3 border-b border-zinc-800 pb-1 mt-4">
                                                    <Maximize size={12} /> Limites dos Eixos (Y)
                                                </h4>

                                                <div className="space-y-3">
                                                    {/* Eixo Esquerdo */}
                                                    <div className="p-2 bg-black/40 rounded border border-zinc-800">
                                                        <div className="flex justify-between items-center mb-2">
                                                            <span className="text-[10px] font-bold text-zinc-300">Eixo Esquerdo</span>
                                                            <div className="flex gap-3">
                                                                <label className="flex items-center gap-1 text-[9px] text-zinc-500 cursor-pointer">
                                                                    <input type="checkbox" checked={config.leftAxisLog} onChange={(e) => setConfig(p => ({ ...p, leftAxisLog: e.target.checked }))} /> Log
                                                                </label>
                                                                <label className="flex items-center gap-1 text-[9px] text-zinc-500 cursor-pointer">
                                                                    <input type="checkbox" checked={config.leftAxisInverted} onChange={(e) => setConfig(p => ({ ...p, leftAxisInverted: e.target.checked }))} /> Inverter
                                                                </label>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-2 mb-2">
                                                            <input type="number" placeholder="Min" className="w-full bg-zinc-900 border border-zinc-700 text-white text-xs px-2 py-1 rounded" value={config.leftAxisMin ?? ''} onChange={(e) => setConfig(p => ({ ...p, leftAxisMin: e.target.value ? Number(e.target.value) : undefined }))} />
                                                            <input type="number" placeholder="Max" className="w-full bg-zinc-900 border border-zinc-700 text-white text-xs px-2 py-1 rounded" value={config.leftAxisMax ?? ''} onChange={(e) => setConfig(p => ({ ...p, leftAxisMax: e.target.value ? Number(e.target.value) : undefined }))} />
                                                        </div>
                                                        <input type="text" placeholder="Formato (ex: 0,0.. para Mi)" className="w-full bg-zinc-900 border border-zinc-700 text-white text-[10px] px-2 py-1 rounded" value={config.leftAxisFormat ?? ''} onChange={(e) => setConfig(p => ({ ...p, leftAxisFormat: e.target.value || undefined }))} />
                                                    </div>

                                                    {/* Eixo Direito */}
                                                    <div className="p-2 bg-black/40 rounded border border-zinc-800">
                                                        <div className="flex justify-between items-center mb-2">
                                                            <span className="text-[10px] font-bold text-zinc-300">Eixo Direito</span>
                                                            <div className="flex gap-3">
                                                                <label className="flex items-center gap-1 text-[9px] text-zinc-500 cursor-pointer">
                                                                    <input type="checkbox" checked={config.rightAxisLog} onChange={(e) => setConfig(p => ({ ...p, rightAxisLog: e.target.checked }))} /> Log
                                                                </label>
                                                                <label className="flex items-center gap-1 text-[9px] text-zinc-500 cursor-pointer">
                                                                    <input type="checkbox" checked={config.rightAxisInverted} onChange={(e) => setConfig(p => ({ ...p, rightAxisInverted: e.target.checked }))} /> Inverter
                                                                </label>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-2 mb-2">
                                                            <input type="number" placeholder="Min" className="w-full bg-zinc-900 border border-zinc-700 text-white text-xs px-2 py-1 rounded" value={config.rightAxisMin ?? ''} onChange={(e) => setConfig(p => ({ ...p, rightAxisMin: e.target.value ? Number(e.target.value) : undefined }))} />
                                                            <input type="number" placeholder="Max" className="w-full bg-zinc-900 border border-zinc-700 text-white text-xs px-2 py-1 rounded" value={config.rightAxisMax ?? ''} onChange={(e) => setConfig(p => ({ ...p, rightAxisMax: e.target.value ? Number(e.target.value) : undefined }))} />
                                                        </div>
                                                        <input type="text" placeholder="Formato (ex: 0,0.. para Mi)" className="w-full bg-zinc-900 border border-zinc-700 text-white text-[10px] px-2 py-1 rounded" value={config.rightAxisFormat ?? ''} onChange={(e) => setConfig(p => ({ ...p, rightAxisFormat: e.target.value || undefined }))} />
                                                    </div>
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                )}

                                {/* STEP 5: COSMÉTICA (RESTAURADOS) */}
                                {step === 5 && (
                                    <div className="space-y-6">
                                        <h3 className="text-lg font-bold text-zinc-200">5. Cosmética Final</h3>

                                        {/* Título */}
                                        <div>
                                            <label className="text-xs font-bold text-zinc-500 uppercase block mb-1">Título do Gráfico</label>
                                            <input
                                                type="text"
                                                value={config.title}
                                                onChange={(e) => setConfig(p => ({ ...p, title: e.target.value }))}
                                                className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-white text-sm focus:border-emerald-500 outline-none"
                                                placeholder="Ex: Correlação Juros x Inflação"
                                            />
                                        </div>

                                        {/* Posição da Legenda */}
                                        <div>
                                            <label className="text-xs font-bold text-zinc-500 uppercase block mb-2">Posição da Legenda</label>
                                            <div className="grid grid-cols-4 gap-2">
                                                {['top', 'bottom', 'left', 'right'].map(pos => (
                                                    <button
                                                        key={pos}
                                                        onClick={() => setConfig(p => ({ ...p, legendPosition: pos as any }))}
                                                        className={`py-1.5 rounded border text-[10px] uppercase font-bold ${config.legendPosition === pos ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}
                                                    >
                                                        {pos}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Toggles Visuais */}
                                        <div className="bg-zinc-900 border border-zinc-800 rounded p-3 space-y-3">
                                            <label className="flex items-center justify-between cursor-pointer">
                                                <span className="text-xs text-zinc-300 flex items-center gap-2"><Grid size={14} /> Linhas de Grade</span>
                                                <input type="checkbox" checked={config.showGrid} onChange={(e) => setConfig(p => ({ ...p, showGrid: e.target.checked }))} className="accent-emerald-500" />
                                            </label>
                                            <label className="flex items-center justify-between cursor-pointer">
                                                <span className="text-xs text-zinc-300 flex items-center gap-2"><Activity size={14} /> Destacar Recessões</span>
                                                <input type="checkbox" checked={config.showRecessions} onChange={(e) => setConfig(p => ({ ...p, showRecessions: e.target.checked }))} className="accent-emerald-500" />
                                            </label>
                                            <label className="flex items-center justify-between cursor-pointer">
                                                <span className="text-xs text-zinc-300 flex items-center gap-2"><Maximize size={14} /> Slider de Zoom (DataZoom)</span>
                                                <input type="checkbox" checked={config.showDataZoom} onChange={(e) => setConfig(p => ({ ...p, showDataZoom: e.target.checked }))} className="accent-emerald-500" />
                                            </label>
                                            <label className="flex items-center justify-between cursor-pointer">
                                                <span className="text-xs text-zinc-300 flex items-center gap-2"><Divide size={14} /> Normalizar (Base 100)</span>
                                                <input type="checkbox" checked={config.normalize} onChange={(e) => setConfig(p => ({ ...p, normalize: e.target.checked }))} className="accent-emerald-500" />
                                            </label>
                                        </div>

                                        {/* Cor do Tema */}
                                        <div>
                                            <label className="text-xs font-bold text-zinc-500 uppercase block mb-2">Cor do Tema (Sliders)</label>
                                            <div className="flex gap-2">
                                                {COLORS.map(c => (
                                                    <button
                                                        key={c}
                                                        onClick={() => setConfig(p => ({ ...p, themeColor: c }))}
                                                        className={`w-6 h-6 rounded-full border-2 ${config.themeColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                                                        style={{ backgroundColor: c }}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {/* PRO MODE SETTINGS (EDITOR JSON) */}
                        {activeTab === 'pro' && (
                            <div className="space-y-4 h-full flex flex-col">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2"><Code size={18} /> Editor JSON</h3>
                                    <span className="text-[10px] text-zinc-500 font-mono">Modo Avançado</span>
                                </div>
                                <div className="flex-1 relative">
                                    <textarea
                                        className={`w-full h-full bg-[#09090b] border ${jsonError ? 'border-rose-500' : 'border-zinc-700'} rounded p-3 font-mono text-xs text-zinc-300 focus:outline-none resize-none`}
                                        value={jsonConfig}
                                        onChange={handleJsonChange}
                                        spellCheck={false}
                                    />
                                    {jsonError && (
                                        <div className="absolute bottom-2 left-2 right-2 bg-rose-900/90 text-white text-[10px] p-2 rounded border border-rose-700 font-mono">
                                            Erro: {jsonError}
                                        </div>
                                    )}
                                </div>
                                <div className="text-[10px] text-zinc-500 bg-zinc-900 p-2 rounded border border-zinc-800">
                                    Edite a configuração bruta do widget. As alterações são aplicadas em tempo real na pré-visualização.
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Footer Controls */}
                    <div className="p-6 border-t border-zinc-800 flex justify-between items-center bg-[#0c0c0e]">
                        {step > 1 && activeTab === 'wizard' ? (
                            <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white uppercase"><ArrowLeft size={14} /> Voltar</button>
                        ) : <div></div>}

                        <div className="flex gap-3">
                            <button onClick={onClose} className="px-4 py-2 text-xs font-bold text-zinc-500 hover:text-white">Cancelar</button>
                            {activeTab === 'wizard' && step < 5 ? (
                                <button onClick={() => setStep(s => s + 1)} className="px-6 py-2 bg-white text-black rounded hover:bg-zinc-200 text-xs font-bold uppercase flex items-center gap-2">Próximo <ArrowRight size={14} /></button>
                            ) : (
                                <button onClick={() => { onSave(config); onClose(); }} className="px-6 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-500 text-xs font-bold uppercase shadow-lg shadow-emerald-900/20 flex items-center gap-2">
                                    <Save size={14} /> Salvar Gráfico
                                </button>
                            )}
                        </div>
                    </div>

                </div>

                {/* --- RIGHT PANEL: LIVE PREVIEW --- */}
                <div className="flex-1 bg-[#09090b] relative flex flex-col">
                    <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded border border-white/10 text-[10px] text-white font-bold uppercase tracking-widest flex items-center gap-2">
                        <Monitor size={12} className="text-emerald-500" /> Live Preview
                    </div>

                    <div className="flex-1 p-8 flex items-center justify-center">
                        {config.chartType === 'scatter' && (!config.scatterXIndicator || !config.scatterYIndicator) ? (
                            <div className="text-center opacity-50 flex flex-col items-center">
                                <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-4">
                                    <ScatterChart size={32} className="text-zinc-500" />
                                </div>
                                <h3 className="text-xl font-bold text-zinc-400">Correlação de Dados</h3>
                                <p className="text-sm text-zinc-600 mt-2 max-w-xs">Selecione os eixos X e Y no painel esquerdo para visualizar a dispersão.</p>
                            </div>
                        ) : visibleSeriesList.length === 0 && config.chartType !== 'scatter' ? (
                            <div className="text-center opacity-30">
                                <Activity size={64} className="mx-auto mb-4 text-zinc-600" />
                                <h3 className="text-xl font-bold text-zinc-500">Adicione uma série para visualizar</h3>
                            </div>
                        ) : (
                            <div className="w-full h-full max-h-[600px] border border-zinc-800 rounded-lg shadow-2xl overflow-hidden">
                                <AdvancedChartWidget
                                    config={config}
                                    recessionData={recessionData}
                                />
                            </div>
                        )}
                    </div>

                    <div className="p-4 border-t border-zinc-800 bg-[#0c0c0e] text-[10px] text-zinc-600 font-mono text-center">
                        JSON CONFIG SIZE: {JSON.stringify(config).length} BYTES • ECHARTS RENDERER
                    </div>
                </div>

            </div>

            {/* FORMULA MODAL */}
            <FormulaBuilderModal
                isOpen={isFormulaModalOpen}
                onClose={() => setIsFormulaModalOpen(false)}
                onSave={handleSaveFormula}
                existingSeries={config.series}
                initialData={editingFormulaSeries}
            />
        </div>
    );
};
