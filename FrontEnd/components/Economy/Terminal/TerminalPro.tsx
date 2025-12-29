
import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import {
    Search, ChevronDown, TrendingUp, Plus, X, RefreshCw, Star, StarOff,
    MousePointer2, Minus, PenLine, Type, Ruler, Target, Circle, Square,
    Triangle, ArrowUpRight, Trash2, RotateCcw, Settings, Maximize2,
    Calendar, Clock, Eye, EyeOff, Download, Layers, BarChart2, LineChart
} from 'lucide-react';
import { fetchIndicatorData, fetchAllIndicatorsMetadata, fetchRecessions, getRecessionClusters } from '../../../services/api';
import { MacroIndicator } from '../../../config/indicators';
import { Logo } from '../../Layout/Logo';
import { AssetSearchModal } from './AssetSearchModal';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

interface ActiveIndicator {
    code: number;
    label: string;
    color: string;
    data: any[];
}

const TIMEFRAMES = [
    { label: '1D', days: 1 },
    { label: '5D', days: 5 },
    { label: '1M', days: 30 },
    { label: '3M', days: 90 },
    { label: '6M', days: 180 },
    { label: 'YTD', days: 0 },
    { label: '1A', days: 365 },
    { label: '5A', days: 1825 },
    { label: 'Todos', days: -1 },
];

const DRAWING_TOOLS = [
    { id: 'cursor', icon: MousePointer2, label: 'Cursor' },
    { id: 'crosshair', icon: Plus, label: 'Crosshair' },
    { id: 'trendline', icon: TrendingUp, label: 'Linha de Tendência' },
    { id: 'hline', icon: Minus, label: 'Linha Horizontal' },
    { id: 'ray', icon: ArrowUpRight, label: 'Raio' },
    { id: 'channel', icon: Layers, label: 'Canal' },
    { id: 'fib', icon: Ruler, label: 'Fibonacci' },
    { id: 'rect', icon: Square, label: 'Retângulo' },
    { id: 'circle', icon: Circle, label: 'Elipse' },
    { id: 'triangle', icon: Triangle, label: 'Triângulo' },
    { id: 'text', icon: Type, label: 'Texto' },
    { id: 'arrow', icon: ArrowUpRight, label: 'Seta' },
];

const COMPARE_COLORS = ['#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16', '#3b82f6'];

const hexToRgba = (hex: string, alpha: number) => {
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
        r = parseInt("0x" + hex[1] + hex[1]);
        g = parseInt("0x" + hex[2] + hex[2]);
        b = parseInt("0x" + hex[3] + hex[3]);
    } else if (hex.length === 7) {
        r = parseInt("0x" + hex[1] + hex[2]);
        g = parseInt("0x" + hex[3] + hex[4]);
        b = parseInt("0x" + hex[5] + hex[6]);
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface TerminalProProps {
    onBack?: () => void;
    initialIndicator?: MacroIndicator | null;
}

export const TerminalPro: React.FC<TerminalProProps> = ({ onBack, initialIndicator }) => {
    const chartRef = useRef<ReactECharts>(null);

    // Data States
    const [mainData, setMainData] = useState<any[]>([]);
    const [mainDataRaw, setMainDataRaw] = useState<any[]>([]);
    const [selectedIndicator, setSelectedIndicator] = useState<MacroIndicator | null>(null);
    const [indicatorsList, setIndicatorsList] = useState<MacroIndicator[]>([]);
    const [activeIndicators, setActiveIndicators] = useState<ActiveIndicator[]>([]);

    // Recession data
    const [recessionClusters, setRecessionClusters] = useState<any[]>([]);
    const [showRecessions, setShowRecessions] = useState(false);

    // UI States
    const [loading, setLoading] = useState(false);
    const [selectedTool, setSelectedTool] = useState('cursor');
    const [selectedTimeframe, setSelectedTimeframe] = useState('Todos');
    const [chartType, setChartType] = useState<'line' | 'area' | 'bar'>('line');
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [searchMode, setSearchMode] = useState<'main' | 'compare'>('main');
    const [showWatchlist, setShowWatchlist] = useState(true);
    const [zoomRange, setZoomRange] = useState({ start: 0, end: 100 });

    // Favorites/Watchlist
    const [favorites, setFavorites] = useState<number[]>([433, 4189, 28763, 22099]);
    const favoriteIndicators = useMemo(() => indicatorsList.filter(i => favorites.includes(i.code)), [indicatorsList, favorites]);

    // ========================================================================
    // DATA LOADING
    // ========================================================================

    const loadMainData = async (ind: MacroIndicator) => {
        setLoading(true);
        setActiveIndicators([]);
        setRecessionClusters([]);
        setShowRecessions(false);

        try {
            const rawData = await fetchIndicatorData(ind.code, 'mensal');
            if (!rawData || rawData.length === 0) {
                setLoading(false);
                return;
            }
            setMainDataRaw(rawData);

            const formattedData = rawData
                .map((d: any) => ({
                    time: d.date,
                    value: parseFloat(d.value),
                    yoy: d.yoy,
                    mom: d.mom,
                    acum_12m: d.acum_12m
                }))
                .filter((d: any) => !isNaN(d.value))
                .sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());

            setMainData(formattedData);

            // Calculate default zoom based on timeframe
            applyTimeframe('Todos', formattedData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const applyTimeframe = (tf: string, data: any[] = mainData) => {
        setSelectedTimeframe(tf);
        if (data.length === 0) return;

        const now = new Date();
        const lastDate = new Date(data[data.length - 1].time);
        let startDate = new Date(data[0].time);

        const tfConfig = TIMEFRAMES.find(t => t.label === tf);
        if (tfConfig) {
            if (tfConfig.days === -1) {
                // Todos
                setZoomRange({ start: 0, end: 100 });
                return;
            } else if (tfConfig.days === 0) {
                // YTD
                startDate = new Date(now.getFullYear(), 0, 1);
            } else {
                startDate = new Date(lastDate);
                startDate.setDate(startDate.getDate() - tfConfig.days);
            }
        }

        const startIndex = data.findIndex(d => new Date(d.time) >= startDate);
        const startPercent = startIndex > 0 ? (startIndex / data.length) * 100 : 0;
        setZoomRange({ start: startPercent, end: 100 });
    };

    const handleAddComparison = async (indicator: MacroIndicator) => {
        if (activeIndicators.some(ai => ai.code === indicator.code)) return;

        setLoading(true);
        try {
            const rawData = await fetchIndicatorData(indicator.code, 'mensal');
            const formattedData = rawData
                .map((d: any) => ({ time: d.date, value: parseFloat(d.value) }))
                .filter((d: any) => !isNaN(d.value))
                .sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());

            const color = COMPARE_COLORS[activeIndicators.length % COMPARE_COLORS.length];
            setActiveIndicators(prev => [...prev, { code: indicator.code, label: indicator.label, color, data: formattedData }]);
            setShowSearchModal(false);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const removeComparison = (code: number) => {
        setActiveIndicators(prev => prev.filter(ai => ai.code !== code));
    };

    const handleRecessionToggle = async () => {
        const newState = !showRecessions;
        setShowRecessions(newState);
        if (newState && recessionClusters.length === 0) {
            try {
                const recessionData = await fetchRecessions();
                const clusters = getRecessionClusters(recessionData);
                setRecessionClusters(clusters);
            } catch (e) {
                console.error(e);
            }
        }
    };

    // Init
    useEffect(() => {
        const target = initialIndicator || {
            code: 433,
            label: 'IPCA (Oficial)',
            unit: '%',
            category: 'INFLAÇÃO'
        } as MacroIndicator;
        setSelectedIndicator(target);
        loadMainData(target);
        fetchAllIndicatorsMetadata().then(list => { if (list.length) setIndicatorsList(list); });
    }, []);

    // ========================================================================
    // ECHARTS OPTIONS
    // ========================================================================

    const chartOptions = useMemo(() => {
        if (mainData.length === 0) return {};

        const series: any[] = [];
        const mainColor = '#2962ff'; // TradingView blue

        // Main Series
        const mainSeriesData = mainData.map(d => [d.time, d.value]);

        if (chartType === 'bar') {
            series.push({
                name: selectedIndicator?.label || 'Principal',
                type: 'bar',
                data: mainSeriesData,
                itemStyle: { color: mainColor },
                barWidth: '60%'
            });
        } else {
            series.push({
                name: selectedIndicator?.label || 'Principal',
                type: 'line',
                data: mainSeriesData,
                lineStyle: { color: mainColor, width: 2 },
                itemStyle: { color: mainColor },
                showSymbol: false,
                areaStyle: chartType === 'area' ? {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: hexToRgba(mainColor, 0.3) },
                            { offset: 1, color: hexToRgba(mainColor, 0) }
                        ]
                    }
                } : undefined
            });
        }

        // Comparison Series
        activeIndicators.forEach(ai => {
            series.push({
                name: ai.label,
                type: 'line',
                data: ai.data.map(d => [d.time, d.value]),
                lineStyle: { color: ai.color, width: 2 },
                itemStyle: { color: ai.color },
                showSymbol: false,
                yAxisIndex: 1
            });
        });

        // Recession markArea
        if (showRecessions && recessionClusters.length > 0 && series[0]) {
            const markAreaData = recessionClusters.map((cluster: any) => [
                { xAxis: cluster.start, itemStyle: { color: 'rgba(255, 80, 80, 0.15)' } },
                { xAxis: cluster.end }
            ]);
            series[0].markArea = { silent: true, data: markAreaData };
        }

        return {
            backgroundColor: '#131722',
            animation: false,
            tooltip: {
                trigger: 'axis',
                show: true,
                confine: true,
                backgroundColor: 'rgba(19, 23, 34, 0.95)',
                borderColor: '#363c4e',
                borderWidth: 1,
                padding: [10, 14],
                textStyle: { color: '#d1d4dc', fontSize: 12, fontFamily: 'system-ui' },
                axisPointer: {
                    type: 'cross',
                    lineStyle: { color: '#758696', type: 'dashed' },
                    crossStyle: { color: '#758696' },
                    label: { backgroundColor: '#363c4e' }
                },
                formatter: (params: any) => {
                    if (!params || params.length === 0) return '';
                    const date = new Date(params[0].value[0]);
                    const formattedDate = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
                    let html = `<div style="font-family: system-ui;"><div style="color: #787b86; font-size: 11px; margin-bottom: 6px;">${formattedDate}</div>`;
                    params.forEach((p: any) => {
                        const val = p.value[1];
                        html += `<div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">
                            <span style="display:inline-block;width:10px;height:3px;background:${p.color};border-radius:1px;"></span>
                            <span style="color: #787b86;">${p.seriesName}:</span>
                            <span style="font-weight: 700; color: #d1d4dc;">${val?.toFixed(2) || '--'}</span>
                        </div>`;
                    });
                    html += '</div>';
                    return html;
                }
            },
            legend: { show: false },
            grid: {
                left: 0,
                right: 80,
                top: 80,
                bottom: 60,
                containLabel: true
            },
            xAxis: {
                type: 'time',
                axisLine: { lineStyle: { color: '#363c4e' } },
                axisTick: { show: false },
                axisLabel: {
                    color: '#787b86',
                    fontSize: 11,
                    fontFamily: 'system-ui',
                    formatter: (value: number) => {
                        const d = new Date(value);
                        return d.getFullYear().toString();
                    }
                },
                splitLine: { show: false }
            },
            yAxis: [
                {
                    type: 'value',
                    position: 'right',
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: {
                        color: '#787b86',
                        fontSize: 11,
                        fontFamily: 'system-ui',
                        formatter: (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
                    },
                    splitLine: { lineStyle: { color: '#1e222d', type: 'solid' } }
                },
                {
                    type: 'value',
                    position: 'left',
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: { show: activeIndicators.length > 0, color: '#787b86', fontSize: 11 },
                    splitLine: { show: false }
                }
            ],
            dataZoom: [
                {
                    type: 'inside',
                    start: zoomRange.start,
                    end: zoomRange.end,
                    minValueSpan: 30 * 24 * 3600 * 1000
                },
                {
                    type: 'slider',
                    show: true,
                    height: 24,
                    bottom: 0,
                    start: zoomRange.start,
                    end: zoomRange.end,
                    backgroundColor: '#131722',
                    fillerColor: 'rgba(41, 98, 255, 0.1)',
                    borderColor: '#363c4e',
                    handleStyle: { color: '#2962ff', borderColor: '#2962ff' },
                    textStyle: { color: '#787b86', fontSize: 10 },
                    dataBackground: {
                        lineStyle: { color: '#363c4e' },
                        areaStyle: { color: '#1e222d' }
                    }
                }
            ],
            series
        };
    }, [mainData, activeIndicators, chartType, showRecessions, recessionClusters, selectedIndicator, zoomRange]);

    const lastValue = mainData.length > 0 ? mainData[mainData.length - 1].value : null;
    const firstValue = mainData.length > 0 ? mainData[0].value : null;
    const changePercent = lastValue && firstValue ? ((lastValue - firstValue) / Math.abs(firstValue)) * 100 : 0;

    // ========================================================================
    // RENDER
    // ========================================================================

    return (
        <div className="flex h-full w-full bg-[#131722] text-[#d1d4dc] font-sans overflow-hidden">
            {/* Search Modal */}
            <AssetSearchModal
                isOpen={showSearchModal}
                onClose={() => setShowSearchModal(false)}
                indicators={indicatorsList}
                onSelect={searchMode === 'main' ? (i) => { setSelectedIndicator(i); loadMainData(i); setShowSearchModal(false); } : handleAddComparison}
                favorites={favorites}
                onToggleFavorite={(code) => setFavorites(prev => prev.includes(code) ? prev.filter(f => f !== code) : [...prev, code])}
                mode={searchMode}
            />

            {/* ================================================================ */}
            {/* LEFT TOOLBAR - Drawing Tools */}
            {/* ================================================================ */}
            <div className="w-[46px] bg-[#1e222d] border-r border-[#363c4e] flex flex-col items-center py-2 gap-1 shrink-0">
                {DRAWING_TOOLS.map((tool) => (
                    <button
                        key={tool.id}
                        onClick={() => setSelectedTool(tool.id)}
                        title={tool.label}
                        className={`w-9 h-9 flex items-center justify-center rounded transition-colors ${selectedTool === tool.id
                                ? 'bg-[#2962ff] text-white'
                                : 'text-[#787b86] hover:text-white hover:bg-[#2a2e39]'
                            }`}
                    >
                        <tool.icon size={18} />
                    </button>
                ))}

                <div className="flex-1" />

                {/* Bottom tools */}
                <button
                    onClick={() => { }}
                    title="Limpar desenhos"
                    className="w-9 h-9 flex items-center justify-center rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors"
                >
                    <Trash2 size={18} />
                </button>
                <button
                    onClick={() => { }}
                    title="Desfazer"
                    className="w-9 h-9 flex items-center justify-center rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors"
                >
                    <RotateCcw size={18} />
                </button>
            </div>

            {/* ================================================================ */}
            {/* CENTER - Chart Area */}
            {/* ================================================================ */}
            <div className="flex-1 flex flex-col min-w-0">

                {/* TOP BAR */}
                <div className="h-[46px] bg-[#1e222d] border-b border-[#363c4e] flex items-center px-3 gap-3 shrink-0">
                    {/* Symbol Search */}
                    <button
                        onClick={() => { setSearchMode('main'); setShowSearchModal(true); }}
                        className="flex items-center gap-2 bg-[#2a2e39] hover:bg-[#363c4e] px-3 py-1.5 rounded text-sm font-bold transition-colors"
                    >
                        <Search size={14} className="text-[#787b86]" />
                        <span className="text-white">{selectedIndicator?.label?.substring(0, 20) || 'Buscar...'}</span>
                        <ChevronDown size={14} className="text-[#787b86]" />
                    </button>

                    <div className="h-5 w-px bg-[#363c4e]" />

                    {/* Timeframe */}
                    <div className="flex items-center gap-1">
                        {TIMEFRAMES.map(tf => (
                            <button
                                key={tf.label}
                                onClick={() => applyTimeframe(tf.label)}
                                className={`px-2 py-1 text-xs font-medium rounded transition-colors ${selectedTimeframe === tf.label
                                        ? 'bg-[#2962ff] text-white'
                                        : 'text-[#787b86] hover:text-white hover:bg-[#2a2e39]'
                                    }`}
                            >
                                {tf.label}
                            </button>
                        ))}
                    </div>

                    <div className="h-5 w-px bg-[#363c4e]" />

                    {/* Chart Type */}
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setChartType('line')}
                            className={`p-1.5 rounded transition-colors ${chartType === 'line' ? 'bg-[#2962ff] text-white' : 'text-[#787b86] hover:text-white hover:bg-[#2a2e39]'}`}
                            title="Linha"
                        >
                            <LineChart size={16} />
                        </button>
                        <button
                            onClick={() => setChartType('area')}
                            className={`p-1.5 rounded transition-colors ${chartType === 'area' ? 'bg-[#2962ff] text-white' : 'text-[#787b86] hover:text-white hover:bg-[#2a2e39]'}`}
                            title="Área"
                        >
                            <TrendingUp size={16} />
                        </button>
                        <button
                            onClick={() => setChartType('bar')}
                            className={`p-1.5 rounded transition-colors ${chartType === 'bar' ? 'bg-[#2962ff] text-white' : 'text-[#787b86] hover:text-white hover:bg-[#2a2e39]'}`}
                            title="Barras"
                        >
                            <BarChart2 size={16} />
                        </button>
                    </div>

                    <div className="h-5 w-px bg-[#363c4e]" />

                    {/* Compare */}
                    <button
                        onClick={() => { setSearchMode('compare'); setShowSearchModal(true); }}
                        className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-[#787b86] hover:text-white hover:bg-[#2a2e39] rounded transition-colors"
                    >
                        <Plus size={14} /> Comparar
                    </button>

                    {/* Recessions */}
                    <button
                        onClick={handleRecessionToggle}
                        className={`flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded transition-colors ${showRecessions ? 'bg-rose-500/20 text-rose-400' : 'text-[#787b86] hover:text-white hover:bg-[#2a2e39]'
                            }`}
                    >
                        {showRecessions ? <Eye size={14} /> : <EyeOff size={14} />} Recessões
                    </button>

                    <div className="flex-1" />

                    {/* Right controls */}
                    <button onClick={() => setShowWatchlist(!showWatchlist)} className="p-1.5 rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors" title="Watchlist">
                        <Layers size={16} />
                    </button>
                    <button onClick={onBack} className="p-1.5 rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors" title="Voltar">
                        <X size={16} />
                    </button>
                </div>

                {/* CHART INFO OVERLAY */}
                <div className="relative flex-1 bg-[#131722]">
                    {/* Symbol Name Overlay */}
                    <div className="absolute top-4 left-4 z-10 pointer-events-none">
                        <div className="text-4xl font-bold text-[#787b86]/30 tracking-tight">
                            {selectedIndicator?.label?.split(' ')[0] || 'ATIVO'}
                        </div>
                        <div className="text-sm text-[#787b86]/30 mt-1">
                            {selectedIndicator?.label || ''}
                        </div>
                    </div>

                    {/* Price Labels */}
                    {lastValue && (
                        <div className="absolute top-4 right-[90px] z-10 text-right pointer-events-none">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl font-bold text-white">{lastValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${changePercent >= 0 ? 'bg-[#26a69a]/20 text-[#26a69a]' : 'bg-[#ef5350]/20 text-[#ef5350]'}`}>
                                    {changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Active Comparisons */}
                    {activeIndicators.length > 0 && (
                        <div className="absolute top-16 left-4 z-10 flex flex-wrap gap-2">
                            {activeIndicators.map(ai => (
                                <div key={ai.code} className="flex items-center gap-2 bg-[#1e222d]/90 backdrop-blur-sm px-2 py-1 rounded border border-[#363c4e]">
                                    <div className="w-3 h-1 rounded" style={{ backgroundColor: ai.color }} />
                                    <span className="text-xs text-[#d1d4dc]">{ai.label}</span>
                                    <button onClick={() => removeComparison(ai.code)} className="text-[#787b86] hover:text-white">
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Chart */}
                    {loading && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#131722]/80">
                            <RefreshCw className="animate-spin text-[#2962ff]" size={32} />
                        </div>
                    )}

                    {mainData.length > 0 && (
                        <ReactECharts
                            ref={chartRef}
                            option={chartOptions}
                            style={{ width: '100%', height: '100%' }}
                            notMerge={true}
                            lazyUpdate={true}
                        />
                    )}

                    {/* Watermark */}
                    <div className="absolute bottom-10 left-4 z-10 pointer-events-none opacity-60">
                        <Logo height={20} />
                    </div>
                </div>

                {/* BOTTOM BAR */}
                <div className="h-[28px] bg-[#1e222d] border-t border-[#363c4e] flex items-center justify-between px-3 shrink-0">
                    <div className="flex items-center gap-3 text-[11px] text-[#787b86]">
                        <span className="flex items-center gap-1">
                            <Calendar size={12} />
                            {new Date().toLocaleDateString('pt-BR')}
                        </span>
                        <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} UTC-3
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#787b86]">
                        <button onClick={() => { }} className="hover:text-white transition-colors">AJUSTES</button>
                    </div>
                </div>
            </div>

            {/* ================================================================ */}
            {/* RIGHT SIDEBAR - Watchlist */}
            {/* ================================================================ */}
            {showWatchlist && (
                <div className="w-[220px] bg-[#1e222d] border-l border-[#363c4e] flex flex-col shrink-0">
                    <div className="h-[46px] border-b border-[#363c4e] flex items-center justify-between px-3">
                        <span className="text-xs font-bold text-[#d1d4dc] uppercase tracking-wider">Favoritos</span>
                        <div className="flex items-center gap-1">
                            <button className="p-1 rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors">
                                <Plus size={14} />
                            </button>
                            <button className="p-1 rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors">
                                <Settings size={14} />
                            </button>
                        </div>
                    </div>

                    {/* Watchlist Header */}
                    <div className="grid grid-cols-4 gap-1 px-3 py-2 text-[10px] text-[#787b86] uppercase border-b border-[#363c4e]">
                        <span className="col-span-2">Símbolo</span>
                        <span className="text-right">Preço</span>
                        <span className="text-right">Var%</span>
                    </div>

                    {/* Watchlist Items */}
                    <div className="flex-1 overflow-y-auto">
                        {favoriteIndicators.length === 0 ? (
                            <div className="p-4 text-center text-[#787b86] text-xs">
                                Nenhum favorito adicionado
                            </div>
                        ) : (
                            favoriteIndicators.map(ind => (
                                <button
                                    key={ind.code}
                                    onClick={() => { setSelectedIndicator(ind); loadMainData(ind); }}
                                    className={`w-full grid grid-cols-4 gap-1 px-3 py-2 text-xs hover:bg-[#2a2e39] transition-colors ${selectedIndicator?.code === ind.code ? 'bg-[#2962ff]/10 border-l-2 border-[#2962ff]' : ''
                                        }`}
                                >
                                    <span className="col-span-2 text-left truncate text-[#d1d4dc] font-medium">
                                        {ind.label.length > 15 ? ind.label.substring(0, 15) + '...' : ind.label}
                                    </span>
                                    <span className="text-right text-[#787b86] font-mono">--</span>
                                    <span className="text-right text-[#787b86]">--</span>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
