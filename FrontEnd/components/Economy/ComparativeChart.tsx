/**
 * ==============================================================================
 * COMPARATIVECHART.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to ComparativeChart.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import { Search, Plus, X, RefreshCw, Layers, TrendingUp, Calendar, Info, MousePointer2 } from 'lucide-react';
import { fetchIndicatorData, fetchAllIndicatorsMetadata } from '../../services/api';
import { MacroIndicator } from '../../config/indicators';

// Paleta de cores para as linhas
const SERIES_COLORS = [
    '#10b981', // Emerald
    '#3b82f6', // Blue
    '#f59e0b', // Amber
    '#ec4899', // Pink
    '#8b5cf6', // Violet
    '#06b6d4', // Cyan
    '#f43f5e', // Rose
    '#84cc16'  // Lime
];

interface ActiveSeries {
    id: number;
    label: string;
    color: string;
    data: any[];
    normalizedData: any[];
}

interface LegendItem {
    id: number;
    label: string;
    value: string;
    color: string;
}

const TIMEFRAMES = [
    { label: '1M', days: 30 },
    { label: '6M', days: 180 },
    { label: '1A', days: 365 },
    { label: '5A', days: 1825 },
    { label: 'MAX', days: 0 },
];

export const ComparativeChart: React.FC = () => {
    const chartRef = useRef<ReactECharts>(null);

    // Estado
    const [allIndicators, setAllIndicators] = useState<MacroIndicator[]>([]);
    const [activeSeries, setActiveSeries] = useState<ActiveSeries[]>([]);
    const [legendValues, setLegendValues] = useState<LegendItem[]>([]);

    // UI State
    const [searchQuery, setSearchQuery] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [timeframe, setTimeframe] = useState('MAX');
    const [zoomStart, setZoomStart] = useState(0);
    const [zoomEnd, setZoomEnd] = useState(100);

    // 1. Carrega Lista de Indicadores
    useEffect(() => {
        const loadMeta = async () => {
            const list = await fetchAllIndicatorsMetadata();
            setAllIndicators(list);

            if (activeSeries.length === 0) {
                const defaultInd = list.find(i => i.code === 433);
                if (defaultInd) addSeries(defaultInd);
            }
        };
        loadMeta();
    }, []);

    // Normalize data (Base 0%)
    const normalizeData = (rawData: any[]): any[] => {
        if (rawData.length === 0) return [];
        const firstValue = rawData[0].value;
        return rawData.map((d: any) => ({
            time: d.date,
            value: ((d.value - firstValue) / Math.abs(firstValue)) * 100
        }));
    };

    // Add Series
    const addSeries = async (indicator: MacroIndicator) => {
        if (activeSeries.some(s => s.id === indicator.code)) {
            setIsDropdownOpen(false);
            return;
        }

        setLoading(true);
        setIsDropdownOpen(false);
        setSearchQuery('');

        try {
            const rawData = await fetchIndicatorData(indicator.code, 'mensal');

            if (!rawData || rawData.length === 0) {
                alert('Sem dados disponíveis para este indicador.');
                return;
            }

            const normalizedData = normalizeData(rawData);
            const color = SERIES_COLORS[activeSeries.length % SERIES_COLORS.length];

            const newSeries: ActiveSeries = {
                id: indicator.code,
                label: indicator.label,
                color: color,
                data: rawData,
                normalizedData: normalizedData
            };

            setActiveSeries(prev => {
                const newState = [...prev, newSeries];
                updateLegendState(newState);
                return newState;
            });

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    // Update legend state
    const updateLegendState = (seriesList: ActiveSeries[]) => {
        const initialLegend = seriesList.map(s => {
            const lastPoint = s.data[s.data.length - 1];
            const firstPoint = s.data[0];
            const pctTotal = ((lastPoint.value - firstPoint.value) / Math.abs(firstPoint.value)) * 100;
            return {
                id: s.id,
                label: s.label,
                value: `${pctTotal > 0 ? '+' : ''}${pctTotal.toFixed(2)}%`,
                color: s.color
            };
        });
        setLegendValues(initialLegend);
    };

    const removeSeries = (id: number) => {
        setActiveSeries(prev => {
            const newState = prev.filter(s => s.id !== id);
            updateLegendState(newState);
            return newState;
        });
    };

    // Timeframe zoom control
    const handleTimeRange = (rangeLabel: string, days: number) => {
        setTimeframe(rangeLabel);

        if (days === 0 || activeSeries.length === 0) {
            setZoomStart(0);
            setZoomEnd(100);
            return;
        }

        // Find max date across all series
        let maxDate = new Date(0);
        activeSeries.forEach(s => {
            const last = new Date(s.data[s.data.length - 1].date);
            if (last > maxDate) maxDate = last;
        });

        // Calculate start percentage
        const totalPoints = activeSeries[0]?.normalizedData.length || 0;
        if (totalPoints === 0) return;

        const fromDate = new Date(maxDate);
        fromDate.setDate(fromDate.getDate() - days);

        // Find approximate start index
        const startIndex = activeSeries[0]?.normalizedData.findIndex(
            d => new Date(d.time) >= fromDate
        ) || 0;

        const startPercent = (startIndex / totalPoints) * 100;
        setZoomStart(Math.max(0, startPercent));
        setZoomEnd(100);
    };

    // Filter Dropdown
    const filteredOptions = useMemo(() => {
        if (!searchQuery) return allIndicators.slice(0, 50);
        return allIndicators.filter(i =>
            i.label.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 20);
    }, [allIndicators, searchQuery]);

    // ECharts Options
    const chartOptions = useMemo(() => {
        if (activeSeries.length === 0) return {};

        const series = activeSeries.map(s => ({
            name: s.label,
            type: 'line',
            data: s.normalizedData.map(d => [d.time, d.value]),
            lineStyle: { color: s.color, width: 2 },
            itemStyle: { color: s.color },
            showSymbol: false,
            emphasis: { lineStyle: { width: 3 } }
        }));

        return {
            backgroundColor: '#09090b',
            animation: true,
            tooltip: {
                trigger: 'axis',
                backgroundColor: '#18181b',
                borderColor: '#27272a',
                borderWidth: 1,
                textStyle: { color: '#e4e4e7', fontSize: 11, fontFamily: 'Inter' },
                axisPointer: {
                    type: 'cross',
                    lineStyle: { color: '#52525b' },
                    crossStyle: { color: '#52525b' }
                },
                formatter: (params: any) => {
                    if (!params || params.length === 0) return '';
                    const date = new Date(params[0].axisValue);
                    const formattedDate = date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
                    let html = `<div style="font-family: Inter; font-size: 11px;">
                        <div style="color: #71717a; margin-bottom: 4px;">${formattedDate}</div>`;
                    params.forEach((p: any) => {
                        const val = p.value[1];
                        const sign = val > 0 ? '+' : '';
                        html += `<div style="display: flex; align-items: center; gap: 6px;">
                            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};"></span>
                            <span>${p.seriesName}:</span>
                            <span style="font-weight: 600; color: #fff;">${sign}${val?.toFixed(2) || '--'}%</span>
                        </div>`;
                    });
                    html += '</div>';
                    return html;
                }
            },
            legend: {
                show: activeSeries.length > 1,
                top: 10,
                right: 260,
                orient: 'horizontal',
                textStyle: { color: '#71717a', fontSize: 10 },
                icon: 'circle',
                itemWidth: 8,
                itemHeight: 8
            },
            grid: {
                left: 10,
                right: 230,
                top: 50,
                bottom: 60,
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
                    formatter: (value: number) => new Date(value).getFullYear().toString()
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
                    formatter: (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(0)}%`
                },
                splitLine: { lineStyle: { color: '#18181b', type: 'dashed' } }
            },
            dataZoom: [
                {
                    type: 'inside',
                    start: zoomStart,
                    end: zoomEnd,
                    minValueSpan: 3 * 30 * 24 * 3600 * 1000
                },
                {
                    type: 'slider',
                    show: true,
                    height: 20,
                    bottom: 10,
                    start: zoomStart,
                    end: zoomEnd,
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
            series
        };
    }, [activeSeries, zoomStart, zoomEnd]);

    return (
        <div className="flex flex-col h-full bg-[#09090b] text-zinc-300 font-sans relative">

            {/* --- TOP BAR: CONTROLS & HEADER --- */}
            <div className="flex flex-col md:flex-row items-center justify-between p-3 border-b border-zinc-800 bg-[#0c0c0e] gap-4 z-20">

                {/* Seção Título */}
                <div className="flex flex-col">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wide">
                        <TrendingUp size={16} className="text-emerald-500" /> Performance Relativa (%)
                    </h2>
                    <p className="text-[10px] text-zinc-500">
                        Base 0% normalizada no início do período.
                    </p>
                </div>

                {/* Seção Controles Centrais (Timeframe) */}
                <div className="flex bg-zinc-900 p-1 rounded-md border border-zinc-800">
                    {TIMEFRAMES.map((tf) => (
                        <button
                            key={tf.label}
                            onClick={() => handleTimeRange(tf.label, tf.days)}
                            className={`px-3 py-1 text-[10px] font-bold rounded transition-all ${timeframe === tf.label
                                    ? 'bg-zinc-700 text-white shadow-sm'
                                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
                                }`}
                        >
                            {tf.label}
                        </button>
                    ))}
                </div>

                {/* Seção Busca/Adicionar */}
                <div className="relative w-full md:w-auto">
                    <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-bold transition-colors w-full md:w-56 border ${isDropdownOpen ? 'bg-zinc-800 border-zinc-600 text-white' : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white'}`}
                    >
                        {isDropdownOpen ? <X size={14} /> : <Plus size={14} />}
                        {isDropdownOpen ? 'Fechar' : 'Adicionar Indicador'}
                    </button>

                    {isDropdownOpen && (
                        <div className="absolute top-full right-0 mt-2 w-full md:w-80 bg-[#18181b] border border-zinc-700 rounded-lg shadow-2xl p-3 animate-in fade-in slide-in-from-top-2 z-50">
                            <div className="relative mb-3">
                                <Search className="absolute left-3 top-2.5 text-zinc-500" size={14} />
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Buscar (ex: IPCA, PIB, Dólar)..."
                                    className="w-full bg-zinc-900 border border-zinc-800 text-white pl-9 pr-3 py-2 rounded text-xs focus:outline-none focus:border-emerald-500"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
                                {filteredOptions.map((item) => (
                                    <button
                                        key={item.code}
                                        onClick={() => addSeries(item)}
                                        className="w-full text-left px-3 py-2 rounded hover:bg-zinc-800 text-xs text-zinc-300 flex items-center justify-between group"
                                    >
                                        <span className="truncate pr-2">{item.label}</span>
                                        <span className="text-[10px] text-zinc-600 font-mono group-hover:text-zinc-400">{item.unit}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden relative">

                {/* --- FLOATING LEGEND --- */}
                <div className="absolute top-4 left-4 z-10 bg-[#09090b]/80 backdrop-blur-sm border border-zinc-800 rounded-lg p-3 shadow-lg pointer-events-none max-w-[250px]">
                    <h4 className="text-[9px] font-bold text-zinc-500 uppercase mb-2 border-b border-zinc-800 pb-1">
                        Variação Total
                    </h4>
                    <div className="space-y-1.5">
                        {legendValues.length === 0 ? (
                            <span className="text-[10px] text-zinc-600 italic">Adicione indicadores...</span>
                        ) : (
                            legendValues.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }}></div>
                                        <span className="text-[10px] font-bold text-zinc-300 truncate" style={{ color: item.color }}>
                                            {item.label}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-mono font-bold text-white">
                                        {item.value}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* --- CHART AREA --- */}
                <div className="flex-1 relative bg-[#09090b]">
                    {loading && (
                        <div className="absolute inset-0 z-20 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                            <RefreshCw className="animate-spin text-emerald-500" size={32} />
                        </div>
                    )}

                    {activeSeries.length > 0 && (
                        <ReactECharts
                            ref={chartRef}
                            option={chartOptions}
                            style={{ width: '100%', height: '100%' }}
                            notMerge={true}
                            lazyUpdate={true}
                        />
                    )}

                    {activeSeries.length === 0 && !loading && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="text-center text-zinc-600">
                                <TrendingUp size={48} className="mx-auto mb-4 opacity-30" />
                                <p className="text-sm">Adicione indicadores para comparar</p>
                            </div>
                        </div>
                    )}

                    {/* Watermark */}
                    <div className="absolute bottom-3 right-[240px] pointer-events-none opacity-30 flex items-center gap-2 text-zinc-600 text-[10px] font-mono">
                        <MousePointer2 size={12} /> Scroll para Zoom | Clique e arraste para Mover
                    </div>
                </div>

                {/* --- SIDEBAR ACTIVE SERIES --- */}
                <div className="w-56 bg-[#0c0c0e] border-l border-zinc-800 p-3 overflow-y-auto shrink-0 flex flex-col gap-4">
                    <div>
                        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Layers size={12} /> Gerenciar
                        </h3>
                        <div className="space-y-2">
                            {activeSeries.length === 0 ? (
                                <p className="text-[10px] text-zinc-600 italic text-center py-4 border border-dashed border-zinc-800 rounded">
                                    Adicione indicadores para comparar.
                                </p>
                            ) : (
                                activeSeries.map((series) => (
                                    <div key={series.id} className="bg-zinc-900/50 border border-zinc-800 rounded p-2 flex items-center justify-between group hover:border-zinc-600 transition-colors">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: series.color }}></div>
                                            <span className="text-[10px] font-bold text-zinc-400 truncate" title={series.label}>
                                                {series.label}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => removeSeries(series.id)}
                                            className="text-zinc-600 hover:text-rose-500 p-1 opacity-50 group-hover:opacity-100 transition-opacity"
                                            title="Remover"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="mt-auto p-3 bg-zinc-900/30 rounded border border-zinc-800/50 text-[9px] text-zinc-500 leading-relaxed">
                        <strong className="block text-zinc-400 mb-1 flex items-center gap-1"><Info size={10} /> Info:</strong>
                        Todos os indicadores são rebaseados para 0% no início da série histórica carregada para permitir a comparação de tendências relativas.
                    </div>
                </div>

            </div>
        </div>
    );
};
