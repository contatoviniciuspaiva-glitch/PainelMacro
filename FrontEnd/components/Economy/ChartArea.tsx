
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, ColorType, IChartApi, CrosshairMode, ISeriesApi, AreaSeries } from 'lightweight-charts';
import { ChevronLeft, RefreshCw, AlertTriangle, Calendar, Table, TrendingUp, Activity, StickyNote, Download, Hash, GripHorizontal, Eye, EyeOff } from 'lucide-react';
import { MacroIndicator } from '../../config/indicators';
import { fetchIndicatorData, fetchRecessions, getRecessionClusters } from '../../services/api';
import { Logo } from '../Layout/Logo';
import { RecessionPrimitive, alignRecessions } from './Terminal/plugins/RecessionPrimitive';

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

export const ChartArea: React.FC<ChartAreaProps> = ({ indicator, onBack, onCompare }) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<IChartApi | null>(null);
    const leftColumnRef = useRef<HTMLDivElement>(null);
    const recessionPrimitiveRef = useRef<RecessionPrimitive | null>(null);
    const mainSeriesRef = useRef<ISeriesApi<"Area"> | null>(null);

    // Resize State
    const [chartHeightPercent, setChartHeightPercent] = useState(55);
    const [isResizing, setIsResizing] = useState(false);

    // Data States
    const [rawData, setRawData] = useState<any[]>([]);
    const [chartDataForAlign, setChartDataForAlign] = useState<any[]>([]); // Store for recession alignment
    const [stats, setStats] = useState<StatsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    // UI Options
    const [showRecessions, setShowRecessions] = useState(false);

    // Notepad State
    const [note, setNote] = useState('');

    // Formatter Helpers
    const fmtVal = (val: number) => val?.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
    const getSuffix = () => isCaged ? '' : '%';

    // --- RECESSION LOGIC ---
    const handleRecessionToggle = async () => {
        const newState = !showRecessions;
        setShowRecessions(newState);

        if (!chartInstance.current || !mainSeriesRef.current) return;

        if (newState) {
            try {
                // Se já carregou antes, só reatacha
                if (recessionPrimitiveRef.current) {
                    mainSeriesRef.current.attachPrimitive(recessionPrimitiveRef.current as any);
                    return;
                }

                const recessionData = await fetchRecessions();
                const clusters = getRecessionClusters(recessionData);

                // Alinha as datas da recessão com os pontos do gráfico
                const alignedClusters = alignRecessions(clusters, chartDataForAlign);

                const color = 'rgba(255, 80, 80, 0.12)';

                const primitive = new RecessionPrimitive(chartInstance.current, alignedClusters, color);
                mainSeriesRef.current.attachPrimitive(primitive);
                recessionPrimitiveRef.current = primitive;

            } catch (e) {
                console.error("Erro ao carregar recessões:", e);
            }
        } else {
            if (recessionPrimitiveRef.current) {
                mainSeriesRef.current.detachPrimitive(recessionPrimitiveRef.current as any);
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

    // --- LÓGICA EXISTENTE ---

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
        const headers = ['Data Ref.', `Valor (${indicator.unit})`, 'Var. Mensal', 'Var. Anual', 'Acum. 12M', '3M Anualizado', '6M Anualizado'];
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

    useEffect(() => {
        if (!chartContainerRef.current) return;

        if (chartInstance.current) {
            chartInstance.current.remove();
            chartInstance.current = null;
        }

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: '#09090b' },
                textColor: '#71717a',
                fontFamily: 'Inter, sans-serif',
                fontSize: 11
            },
            grid: {
                vertLines: { color: '#18181b' },
                horzLines: { color: '#18181b' },
            },
            width: chartContainerRef.current.clientWidth,
            height: chartContainerRef.current.clientHeight,
            rightPriceScale: {
                borderColor: '#27272a',
                scaleMargins: { top: 0.2, bottom: 0.1 },
            },
            timeScale: {
                borderColor: '#27272a',
                timeVisible: true,
            },
            crosshair: {
                mode: CrosshairMode.Normal,
                vertLine: { labelBackgroundColor: '#27272a', color: '#52525b' },
                horzLine: { labelBackgroundColor: '#27272a', color: '#52525b' }
            }
        });

        chartInstance.current = chart;

        const loadData = async () => {
            setLoading(true);
            setError(false);
            // Reset primitive ref on new data load
            recessionPrimitiveRef.current = null;
            setShowRecessions(false);

            try {
                const data = await fetchIndicatorData(indicator.code, 'mensal');
                if (!data || data.length === 0) {
                    setError(true);
                    return;
                }
                const dataForChart = [...data].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
                const dataForTable = [...data].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

                setRawData(dataForTable);
                setStats(calculateStatistics(dataForChart));

                const chartSeriesData = dataForChart.map((d: any) => ({ time: d.date, value: Number(d.value) }));
                setChartDataForAlign(chartSeriesData);

                const series = chart.addSeries(AreaSeries, {
                    lineColor: '#10b981',
                    topColor: 'rgba(16, 185, 129, 0.2)',
                    bottomColor: 'rgba(16, 185, 129, 0.0)',
                    lineWidth: 2,
                    priceFormat: {
                        type: 'custom',
                        formatter: (p: number) => `${p.toFixed(2)} ${indicator.unit}`
                    },
                });
                series.setData(chartSeriesData);
                mainSeriesRef.current = series;

                // Default Start Date: 2000
                if (chartSeriesData.length > 0) {
                    const firstDate = String(chartSeriesData[0].time);
                    const lastDate = String(chartSeriesData[chartSeriesData.length - 1].time);
                    const cutoffDate = '2000-01-01';

                    if (firstDate < cutoffDate) {
                        chart.timeScale().setVisibleRange({
                            from: cutoffDate,
                            to: lastDate
                        });
                    } else {
                        chart.timeScale().fitContent();
                    }
                }

            } catch (err) {
                console.error(err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        loadData();

        const resizeObserver = new ResizeObserver((entries) => {
            if (entries.length === 0 || !entries[0].contentRect) return;
            if (chartInstance.current) {
                const { width, height } = entries[0].contentRect;
                chartInstance.current.applyOptions({ width, height });
            }
        });

        resizeObserver.observe(chartContainerRef.current);

        return () => {
            resizeObserver.disconnect();
            if (chartInstance.current) {
                chartInstance.current.remove();
                chartInstance.current = null;
            }
        };
    }, [indicator]); // Only reload when indicator changes. Recession toggle is separate.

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
                                className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors backdrop-blur-sm border ${showRecessions ? 'bg-zinc-800 text-white border-zinc-600' : 'bg-zinc-900/80 text-zinc-500 border-zinc-800 hover:text-zinc-300'}`}
                                title="Destacar períodos de recessão (CODACE)"
                            >
                                {showRecessions ? <Eye size={12} className="text-emerald-500" /> : <EyeOff size={12} />}
                                Recessões
                            </button>
                        </div>

                        {loading && (
                            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#09090b]/80 backdrop-blur-sm">
                                <RefreshCw className="animate-spin text-emerald-500" size={32} />
                            </div>
                        )}

                        <div ref={chartContainerRef} className="w-full h-full" />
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
                            <table className="w-full text-left text-xs border-collapse">
                                <thead className="sticky top-0 bg-[#18181b] z-10 shadow-sm">
                                    <tr className="text-zinc-500 font-bold uppercase tracking-wider border-b border-zinc-800">
                                        <th className="px-4 py-3 font-mono">Data Ref.</th>
                                        <th className="px-4 py-3 text-right">Valor ({indicator.unit})</th>
                                        <th className="px-4 py-3 text-right">Var. Mensal</th>
                                        <th className="px-4 py-3 text-right">Var. Anual</th>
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
                                                {row.acum_12m ? `${fmtVal(row.acum_12m)}${getSuffix()}` : '--'}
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
const StatBox = ({ label, value, unit, date, highlight = false }: any) => (
    <div className={`flex flex-col px-4 py-2 rounded border min-w-[120px] ${highlight ? 'bg-zinc-900 border-zinc-700' : 'border-zinc-800 bg-transparent'}`}>
        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-0.5">{label}</span>
        <span className={`text-lg font-mono font-bold tracking-tight ${highlight ? 'text-white' : 'text-zinc-300'}`}>{value !== undefined ? value.toFixed(2) : '--'}<span className="text-xs text-zinc-600 ml-0.5">{unit}</span></span>
        {date && <span className="text-[8px] text-zinc-600 font-mono mt-0.5 flex items-center gap-1"><Calendar size={8} /> {new Date(date).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })}</span>}
    </div>
);

const getChangeColor = (val: number) => {
    if (val === undefined || val === null) return 'text-zinc-500';
    if (val > 0) return 'text-emerald-500';
    if (val < 0) return 'text-rose-500';
    return 'text-zinc-400';
};
