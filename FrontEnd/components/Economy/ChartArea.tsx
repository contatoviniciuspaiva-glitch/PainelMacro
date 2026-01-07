/**
 * ==============================================================================
 * CHARTAREA.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to ChartArea.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { ChevronLeft, RefreshCw, AlertTriangle, Calendar, Table, TrendingUp, Activity, StickyNote, Download, Hash, GripHorizontal, Eye, EyeOff } from 'lucide-react';
import { MacroIndicator, MENU_STRUCTURE } from '../../config/indicators';
import { fetchIndicatorData, fetchRecessions, getRecessionClusters } from '../../services/api';
import { Logo } from '../Layout/Logo';

interface ChartAreaProps {
    indicator: MacroIndicator;
    onBack?: () => void;
    onCompare?: () => void;
}

interface StatsData {
    avgHist: number;
    avg10y: number;
    avg5y: number;
    avg12m: number;
    lastValue: number;
    lastDate: string;
}

interface RecessionCluster {
    start: string;
    end: string;
}

export const ChartArea: React.FC<ChartAreaProps> = ({ indicator, onBack, onCompare }) => {
    const leftColumnRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<ReactECharts>(null);

    // Resize State
    const [chartHeightPercent, setChartHeightPercent] = useState(55);
    const [isResizing, setIsResizing] = useState(false);

    // Data States
    const [rawData, setRawData] = useState<any[]>([]);
    const [chartData, setChartData] = useState<any[]>([]);
    const [stats, setStats] = useState<StatsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    // Recession State
    const [showRecessions, setShowRecessions] = useState(false);
    const [recessionClusters, setRecessionClusters] = useState<RecessionCluster[]>([]);

    // View Mode State
    const [viewMode, setViewMode] = useState<'value' | 'mom' | 'yoy' | 'acum_12m'>('value');

    // Notepad State
    const [note, setNote] = useState('');

    // Resolve unit from MENU_STRUCTURE if indicator.unit is missing/empty
    const resolvedUnit = useMemo(() => {
        // If indicator already has a valid unit, use it
        if (indicator.unit && indicator.unit.trim() !== '') {
            return indicator.unit;
        }
        // Otherwise, look up in MENU_STRUCTURE by code
        for (const category of MENU_STRUCTURE) {
            const found = category.items.find(item => item.code === indicator.code);
            if (found && found.unit) {
                return found.unit;
            }
        }
        // Fallback if not found anywhere
        return 'Índice';
    }, [indicator.code, indicator.unit]);

    // Formatter Helpers
    const fmtVal = (val: number) => val?.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Formatação especial para valores muito grandes (CAGED em milhões)
    const fmtValLarge = (val: number) => {
        if (val === null || val === undefined) return '--';
        if (Math.abs(val) >= 1_000_000) {
            return (val / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + 'M';
        }
        return val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    const fmtDate = (dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length === 3) {
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return new Date(dateStr).toLocaleDateString('pt-BR');
    };

    // Exception for CAGED
    const isCaged = indicator.code === 28763;

    // FLUXOS FINANCEIROS - Acum12M em valor absoluto (USD milhões), não %
    // Esses códigos são fluxos financeiros e devem exibir valor absoluto (sem %)
    const CODIGOS_FLUXOS_ACUMULADOS = [
        22701,  // Transações Correntes (já Acum12M)
        22707,  // Balança de Bens - mensal
        22708,  // Exportação de Bens (mensal)
        22709,  // Importação de Bens (mensal)
        22719,  // Balança de Serviços (já Acum12M)
        22720,  // Exportação de Serviços (mensal)
        22721,  // Importação de Serviços (mensal)
        22800,  // Renda Primária (já Acum12M)
        22838,  // Renda Secundária (já Acum12M)
        22851,  // Conta Capital (USD milhões)
        22863,  // Conta Financeira (já Acum12M)
        22865,  // Inv. Direto no Exterior (já Acum12M)
        22885,  // IDP Líquido (já Acum12M)
        22886,  // IDP Ingressos (já Acum12M)
        22887,  // IDP Saídas (já Acum12M)
        4144,   // Resultado Primário (R$ milhões)
        99003,  // TC + IDP (Gap)
    ];
    const isFluxoFinanceiro = CODIGOS_FLUXOS_ACUMULADOS.includes(indicator.code);

    // Sufixo para colunas de variação (MoM, YoY) - sempre %
    const getSuffix = () => isCaged ? '' : '%';

    // Sufixo para coluna Acum12M - fluxos mostram valor absoluto, outros mostram %
    const getAcumSuffix = () => {
        if (isCaged) return '';
        if (isFluxoFinanceiro) return '';  // Valor absoluto, não %
        return '%';
    };

    // --- RECESSION LOGIC ---
    const handleRecessionToggle = async () => {
        const newState = !showRecessions;
        setShowRecessions(newState);

        if (newState && recessionClusters.length === 0) {
            try {
                const recessionData = await fetchRecessions();
                const clusters = getRecessionClusters(recessionData);
                setRecessionClusters(clusters);
            } catch (e) {
                console.error("Erro ao carregar recessões:", e);
            }
        }
    };

    // --- RESIZE HANDLERS ---
    const startResizing = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizing(true);
    }, []);

    const stopResizing = useCallback(() => {
        setIsResizing(false);
    }, []);

    const resize = useCallback((e: MouseEvent) => {
        if (isResizing && leftColumnRef.current) {
            const containerRect = leftColumnRef.current.getBoundingClientRect();
            const newHeightPercent = ((e.clientY - containerRect.top) / containerRect.height) * 100;
            if (newHeightPercent >= 20 && newHeightPercent <= 80) {
                setChartHeightPercent(newHeightPercent);
            }
        }
    }, [isResizing]);

    useEffect(() => {
        if (isResizing) {
            window.addEventListener('mousemove', resize);
            window.addEventListener('mouseup', stopResizing);
            document.body.style.cursor = 'row-resize';
            document.body.style.userSelect = 'none';
        } else {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }
        return () => {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [isResizing, resize, stopResizing]);

    // --- NOTES PERSISTENCE ---
    useEffect(() => {
        const savedNote = localStorage.getItem(`macro_note_${indicator.code}`);
        setNote(savedNote || '');
    }, [indicator.code]);

    const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = e.target.value;
        setNote(newValue);
        localStorage.setItem(`macro_note_${indicator.code}`, newValue);
    };

    const handleDownloadCSV = () => {
        if (!rawData || rawData.length === 0) return;
        const headers = ['Data Ref.', `Valor (${resolvedUnit})`, 'Var. Mensal', 'Var. Anual', 'Acum. 12M', '3M Anualizado', '6M Anualizado'];
        const csvContent = [
            headers.join(','),
            ...rawData.map(row => [
                fmtDate(row.date),
                `"${row.value.toString().replace('.', ',')}"`,
                row.mom ? `"${row.mom.toString().replace('.', ',')}"` : '',
                row.yoy ? `"${row.yoy.toString().replace('.', ',')}"` : '',
                row.acum_12m ? `"${row.acum_12m.toString().replace('.', ',')}"` : '',
                row.three_month_annualized ? `"${row.three_month_annualized.toString().replace('.', ',')}"` : '',
                row.six_month_annualized ? `"${row.six_month_annualized.toString().replace('.', ',')}"` : ''
            ].join(','))
        ].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${indicator.code}_${indicator.label.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const calculateStatistics = (data: any[]) => {
        if (!data || data.length === 0) return null;
        const now = new Date();
        const fiveYearsAgo = new Date(new Date().setFullYear(now.getFullYear() - 5));
        const tenYearsAgo = new Date(new Date().setFullYear(now.getFullYear() - 10));
        const getAvg = (dataSet: any[]) => {
            if (dataSet.length === 0) return 0;
            const sum = dataSet.reduce((acc, curr) => acc + (curr.value || 0), 0);
            return sum / dataSet.length;
        };
        const data5y = data.filter(d => new Date(d.date) >= fiveYearsAgo);
        const data10y = data.filter(d => new Date(d.date) >= tenYearsAgo);
        const data12Points = data.slice(-12);
        return {
            lastValue: data[data.length - 1].value,
            lastDate: data[data.length - 1].date,
            avgHist: getAvg(data),
            avg12m: getAvg(data12Points),
            avg5y: getAvg(data5y),
            avg10y: getAvg(data10y),
        };
    };

    // --- LOAD DATA ---
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(false);
            setShowRecessions(false);
            setRecessionClusters([]);

            try {
                const data = await fetchIndicatorData(indicator.code, 'mensal');
                if (!data || data.length === 0) {
                    setError(true);
                    return;
                }
                const dataForChart = [...data].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
                const dataForTable = [...data].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

                setRawData(dataForTable);
                setChartData(dataForChart);
                setStats(calculateStatistics(dataForChart));

            } catch (err) {
                console.error(err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [indicator]);

    // --- VIEW MODE OPTIONS ---
    // Tickers trimestrais que devem exibir QoQ em vez de MoM
    const QUARTERLY_TICKERS = [22099, 22108, 22109, 22107, 22114, 22115, 22105, 22106, 22110, 22111, 22113];
    const isQuarterly = QUARTERLY_TICKERS.includes(indicator.code);

    // Tickers de taxas de juros que usam p.p. (pontos percentuais) em vez de %
    const PP_TICKERS = [25351, 432];  // ICC, Meta Selic
    const isPP = PP_TICKERS.includes(indicator.code);

    const VIEW_MODES = [
        { id: 'value', label: `Valor (${resolvedUnit})`, field: 'value' },
        { id: 'mom', label: isQuarterly ? 'QoQ %' : (isPP ? 'MoM p.p.' : 'MoM %'), field: 'mom' },
        { id: 'yoy', label: isPP ? 'YoY p.p.' : 'YoY %', field: 'yoy' },
        { id: 'acum_12m', label: '12M %', field: 'acum_12m' }
    ];

    // Get current display unit based on view mode
    const getDisplayUnit = () => {
        if (viewMode === 'value') return resolvedUnit;
        return '%';
    };

    // --- ECHARTS OPTIONS ---
    const chartOptions = useMemo(() => {
        if (chartData.length === 0) return {};

        // Prepare data based on view mode
        const displayData = chartData
            .map(d => {
                const val = viewMode === 'value' ? d.value : d[viewMode];
                return [d.date, val !== undefined && val !== null ? Number(val) : null];
            })
            .filter(d => d[1] !== null);

        // Prepare markArea for recessions
        const markAreaData: any[] = [];
        if (showRecessions && recessionClusters.length > 0) {
            recessionClusters.forEach((cluster: RecessionCluster) => {
                markAreaData.push([
                    { xAxis: cluster.start, itemStyle: { color: 'rgba(255, 80, 80, 0.15)' } },
                    { xAxis: cluster.end }
                ]);
            });
        }

        // Find start index for 2000
        const startFrom2000Index = displayData.findIndex(d => d[0] >= '2000-01-01');
        const startIndex = startFrom2000Index > 0 ? startFrom2000Index : 0;

        // Get unit for display
        const displayUnit = viewMode === 'value' ? indicator.unit : '%';

        return {
            backgroundColor: '#09090b',
            animation: false,
            tooltip: {
                trigger: 'axis',
                show: true,
                confine: true,
                backgroundColor: 'rgba(24, 24, 27, 0.95)',
                borderColor: '#3f3f46',
                borderWidth: 1,
                padding: [10, 14],
                textStyle: { color: '#e4e4e7', fontSize: 12, fontFamily: 'Inter' },
                axisPointer: {
                    type: 'line',
                    lineStyle: { color: '#52525b', type: 'dashed' }
                },
                formatter: (params: any) => {
                    if (!params || params.length === 0) return '';
                    const point = params[0];
                    if (!point || !point.value) return '';
                    const dateStr = point.value[0];
                    const value = point.value[1];
                    const date = new Date(dateStr);
                    const formattedDate = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
                    const sign = viewMode !== 'value' && value > 0 ? '+' : '';
                    return `<div style="font-family: Inter, system-ui, sans-serif;">
                        <div style="color: #a1a1aa; font-size: 11px; margin-bottom: 8px; font-weight: 500;">${formattedDate}</div>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:#10b981;box-shadow: 0 0 6px rgba(16,185,129,0.5);"></span>
                            <span style="font-size: 16px; font-weight: 700; color: #ffffff;">${sign}${value?.toFixed(2)} <span style="font-size: 12px; color: #a1a1aa;">${displayUnit}</span></span>
                        </div>
                    </div>`;
                }
            },
            grid: {
                left: 10,
                right: 60,
                top: 40,
                bottom: 40,
                containLabel: true
            },
            xAxis: {
                type: 'time',
                axisLine: { lineStyle: { color: '#27272a' } },
                axisTick: { lineStyle: { color: '#27272a' } },
                axisLabel: {
                    color: '#71717a',
                    fontSize: 10,
                    fontFamily: 'Inter',
                    formatter: (value: number) => {
                        const date = new Date(value);
                        return date.getFullYear().toString();
                    }
                },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                position: 'right',
                axisLine: { lineStyle: { color: '#27272a' } },
                axisTick: { show: false },
                axisLabel: {
                    color: '#71717a',
                    fontSize: 10,
                    fontFamily: 'Inter',
                    formatter: (value: number) => `${value.toFixed(2)}`
                },
                splitLine: { lineStyle: { color: '#18181b', type: 'dashed' } }
            },
            dataZoom: [
                {
                    type: 'inside',
                    start: (startIndex / chartData.length) * 100,
                    end: 100,
                    minValueSpan: 6 * 30 * 24 * 3600 * 1000 // Min 6 months
                },
                {
                    type: 'slider',
                    show: true,
                    height: 20,
                    bottom: 10,
                    start: (startIndex / chartData.length) * 100,
                    end: 100,
                    backgroundColor: '#09090b',
                    fillerColor: 'rgba(16, 185, 129, 0.1)',
                    borderColor: '#27272a',
                    handleStyle: { color: '#10b981', borderColor: '#10b981' },
                    textStyle: { color: '#71717a', fontSize: 10 },
                    dataBackground: {
                        lineStyle: { color: '#27272a' },
                        areaStyle: { color: '#18181b' }
                    }
                }
            ],
            series: [
                {
                    name: indicator.label,
                    type: 'line',
                    data: displayData,
                    lineStyle: { color: '#10b981', width: 2 },
                    itemStyle: { color: '#10b981' },
                    showSymbol: false,
                    smooth: false,
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
                                { offset: 1, color: 'rgba(16, 185, 129, 0.0)' }
                            ]
                        }
                    },
                    markArea: markAreaData.length > 0 ? {
                        silent: true,
                        data: markAreaData
                    } : undefined
                }
            ]
        };
    }, [chartData, showRecessions, recessionClusters, indicator, viewMode]);

    return (
        <div className="flex flex-col h-full w-full bg-[#09090b] text-zinc-300 relative overflow-hidden">

            {/* --- HEADER SUPERIOR --- */}
            <div className="h-20 border-b border-zinc-800 bg-[#0c0c0e] shrink-0 flex items-center justify-between px-6">
                <div className="flex items-center gap-4">
                    {onBack && (
                        <button onClick={onBack} className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white hover:border-zinc-700 transition-all">
                            <ChevronLeft size={20} />
                        </button>
                    )}
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-black text-white uppercase tracking-tight leading-none">
                                {indicator.label}
                            </h2>
                            <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2 py-0.5 rounded uppercase">
                                {indicator.category}
                            </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-500 font-mono">
                            <span className="flex items-center gap-1"><Hash size={12} /> CÓD: {indicator.code}</span>
                            <span className="w-1 h-1 bg-zinc-700 rounded-full"></span>
                            <span className="flex items-center gap-1">FONTE: {indicator.source || 'BCB/IBGE'}</span>
                            <span className="w-1 h-1 bg-zinc-700 rounded-full"></span>
                            <span className="text-zinc-400">FREQ: {indicator.frequency || 'MENSAL'}</span>
                        </div>
                    </div>
                </div>

                <div className="flex gap-4">
                    <StatBox label="Último Valor" value={stats?.lastValue} unit={indicator.unit} date={stats?.lastDate} highlight />
                    <StatBox label="Média 12 Períodos" value={stats?.avg12m} unit={indicator.unit} />
                    <StatBox label="Média 5 Anos" value={stats?.avg5y} unit={indicator.unit} />
                    <StatBox label="Média Histórica" value={stats?.avgHist} unit={indicator.unit} />
                </div>
            </div>

            {/* --- LAYOUT PRINCIPAL (Split View) --- */}
            <div className="flex flex-1 overflow-hidden">

                {/* LADO ESQUERDO: GRÁFICO & TABELA */}
                <div ref={leftColumnRef} className="flex-1 flex flex-col min-w-0 border-r border-zinc-800 relative">

                    {/* Gráfico */}
                    <div style={{ height: `${chartHeightPercent}%` }} className="relative bg-[#09090b] min-h-[100px]">

                        {/* Toolbar do Gráfico */}
                        <div className="absolute top-3 left-4 z-10 flex items-center gap-2">
                            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest bg-zinc-900/80 px-2 py-1 rounded border border-zinc-800 backdrop-blur-sm">
                                Evolução Histórica
                            </span>

                            {/* BOTÃO TOGGLE RECESSÕES */}
                            <button
                                onClick={handleRecessionToggle}
                                className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors backdrop-blur-sm border ${showRecessions ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-zinc-900/80 text-zinc-500 border-zinc-800 hover:text-zinc-300'}`}
                                title="Destacar períodos de recessão (CODACE)"
                            >
                                {showRecessions ? <Eye size={12} className="text-rose-400" /> : <EyeOff size={12} />}
                                Recessões
                            </button>
                        </div>

                        {/* VIEW MODE SELECTOR */}
                        <div className="absolute top-3 right-4 z-10 flex items-center gap-1 bg-zinc-900/90 backdrop-blur-sm rounded border border-zinc-800 p-1">
                            {VIEW_MODES.map(mode => (
                                <button
                                    key={mode.id}
                                    onClick={() => setViewMode(mode.id as any)}
                                    className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${viewMode === mode.id
                                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                        : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
                                        }`}
                                >
                                    {mode.label}
                                </button>
                            ))}
                        </div>

                        {loading && (
                            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#09090b]/80 backdrop-blur-sm">
                                <RefreshCw className="animate-spin text-emerald-500" size={32} />
                            </div>
                        )}

                        {!loading && chartData.length > 0 && (
                            <ReactECharts
                                ref={chartRef}
                                option={chartOptions}
                                style={{ width: '100%', height: '100%' }}
                                notMerge={true}
                                lazyUpdate={true}
                            />
                        )}
                    </div>

                    {/* Resizer */}
                    <div
                        onMouseDown={startResizing}
                        className="h-1.5 bg-[#0c0c0e] border-y border-zinc-800 cursor-row-resize flex items-center justify-center hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-colors z-30 group"
                    >
                        <GripHorizontal size={12} className="text-zinc-700 group-hover:text-emerald-500 transition-colors" />
                    </div>

                    {/* Tabela */}
                    <div className="flex-1 flex flex-col bg-[#0c0c0e] min-h-0">
                        <div className="px-4 py-2 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                            <h3 className="text-xs font-bold text-zinc-300 uppercase flex items-center gap-2">
                                <Table size={14} className="text-blue-500" /> Dados Tabelados
                            </h3>
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] text-zinc-500 font-mono">{rawData.length} registros</span>
                                <button onClick={handleDownloadCSV} className="flex items-center gap-1 text-[10px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-1 rounded border border-zinc-700 transition-colors">
                                    <Download size={12} /> CSV
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            <table className="w-full text-left text-xs border-collapse table-fixed">
                                <thead className="sticky top-0 bg-[#18181b] z-10 shadow-sm">
                                    <tr className="text-zinc-500 font-bold uppercase tracking-wider border-b border-zinc-800">
                                        <th className="px-4 py-3 font-mono">Data Ref.</th>
                                        <th className="px-4 py-3 text-right">Valor ({resolvedUnit})</th>
                                        <th className="px-4 py-3 text-right">{isQuarterly ? 'Var. Trimestral' : (isPP ? 'Var. Mensal (p.p.)' : 'Var. Mensal')}</th>
                                        <th className="px-4 py-3 text-right">{isPP ? 'Var. Anual (p.p.)' : 'Var. Anual'}</th>
                                        <th className="px-4 py-3 text-right">Acum. 12M</th>
                                        <th className="px-4 py-3 text-right">3M Ann.</th>
                                        <th className="px-4 py-3 text-right">6M Ann.</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-800/50 font-mono text-zinc-300">
                                    {rawData.map((row: any, idx: number) => (
                                        <tr key={idx} className="hover:bg-zinc-800/30 transition-colors">
                                            <td className="px-4 py-2 text-zinc-400">{fmtDate(row.date)}</td>
                                            <td className="px-4 py-2 text-right font-bold text-white">{fmtVal(row.value)}</td>
                                            <td className={`px-4 py-2 text-right ${getChangeColor(row.mom)}`}>
                                                {row.mom ? `${row.mom > 0 ? '+' : ''}${fmtVal(row.mom)}${getSuffix()}` : '--'}
                                            </td>
                                            <td className={`px-4 py-2 text-right ${getChangeColor(row.yoy)}`}>
                                                {row.yoy ? `${row.yoy > 0 ? '+' : ''}${fmtVal(row.yoy)}${getSuffix()}` : '--'}
                                            </td>
                                            <td className="px-4 py-2 text-right text-zinc-500">
                                                {row.acum_12m ? `${fmtVal(row.acum_12m)}${getAcumSuffix()}` : '--'}
                                            </td>
                                            <td className="px-4 py-2 text-right text-zinc-500">
                                                {row.three_month_annualized ? `${fmtVal(row.three_month_annualized)}${getSuffix()}` : '--'}
                                            </td>
                                            <td className="px-4 py-2 text-right text-zinc-500">
                                                {row.six_month_annualized ? `${fmtVal(row.six_month_annualized)}${getSuffix()}` : '--'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Sidebar Direita */}
                <div className="w-[300px] bg-[#0c0c0e] flex flex-col shrink-0 border-l border-zinc-800">
                    <div className="grid grid-cols-2 gap-2 p-3 border-b border-zinc-800 bg-[#0c0c0e]">
                        <button onClick={onCompare} className="flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-blue-500/50 text-zinc-400 hover:text-blue-400 py-2 rounded transition-all text-[10px] font-bold uppercase tracking-wider group shadow-sm">
                            <Activity size={14} className="group-hover:text-blue-500" /> Comparar Série
                        </button>
                        <button className="flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-purple-500/50 text-zinc-400 hover:text-purple-400 py-2 rounded transition-all text-[10px] font-bold uppercase tracking-wider group shadow-sm">
                            <TrendingUp size={14} className="group-hover:text-purple-500" /> Projetar
                        </button>
                    </div>
                    <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/20 flex items-center justify-between">
                        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide flex items-center gap-2">
                            <StickyNote size={14} className="text-amber-500" /> Caderno de Pesquisa
                        </h3>
                        <span className="text-[9px] text-zinc-600 font-mono border border-zinc-800 px-1.5 rounded">{note.length} chars</span>
                    </div>
                    <div className="flex-1 relative">
                        <textarea className="w-full h-full bg-[#0c0c0e] p-4 text-xs text-zinc-300 font-mono resize-none focus:outline-none placeholder:text-zinc-700 leading-relaxed custom-scrollbar selection:bg-amber-500/20 selection:text-amber-200" placeholder={`Escreva suas teses...\n\nO texto é salvo automaticamente.`} value={note} onChange={handleNoteChange} spellCheck={false} />
                    </div>
                    <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/10">
                        <div className="flex items-start gap-2 text-[9px] text-zinc-600">
                            <AlertTriangle size={10} className="shrink-0 mt-0.5 text-zinc-500" />
                            <p className="leading-snug">Dados sujeitos a revisão. Fonte oficial: {indicator.source || 'BCB/IBGE'}.</p>
                        </div>
                        <div className="mt-3 flex justify-center opacity-30"><Logo height={16} /></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- SUB-COMPONENTES VISUAIS ---
const StatBox = ({ label, value, unit, date, highlight = false }: any) => {
    // Formata data manualmente para evitar bugs de fuso horário
    // new Date("2025-11-01") em GMT-3 vira "Out 2025" ao invés de "Nov 2025"
    const formatDateSafe = (dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('T')[0].split('-'); // Remove time if present
        if (parts.length >= 2) {
            const year = parts[0].slice(-2); // "25"
            const monthIndex = parseInt(parts[1], 10) - 1; // 0-indexed
            const months = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.',
                'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
            return `${months[monthIndex]} de ${year}`;
        }
        return dateStr;
    };

    return (
        <div className={`flex flex-col px-4 py-2 rounded border min-w-[120px] ${highlight ? 'bg-zinc-900 border-zinc-700' : 'border-zinc-800 bg-transparent'}`}>
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-0.5">{label}</span>
            <span className={`text-lg font-mono font-bold tracking-tight ${highlight ? 'text-white' : 'text-zinc-300'}`}>
                {value != null && !isNaN(value) ? value.toFixed(2) : '--'}
                <span className="text-xs text-zinc-600 ml-0.5">{unit}</span>
            </span>
            {date && <span className="text-[8px] text-zinc-600 font-mono mt-0.5 flex items-center gap-1"><Calendar size={8} /> {formatDateSafe(date)}</span>}
        </div>
    );
};

const getChangeColor = (val: number) => {
    if (val === undefined || val === null) return 'text-zinc-500';
    if (val > 0) return 'text-emerald-500';
    if (val < 0) return 'text-rose-500';
    return 'text-zinc-400';
};
