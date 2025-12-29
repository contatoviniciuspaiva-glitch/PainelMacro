
import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import {
    Search, ChevronDown, TrendingUp, Plus, X, RefreshCw, Star, StarOff,
    MousePointer2, Minus, PenLine, Type, Ruler, Target, Circle, Square,
    Triangle, ArrowUpRight, Trash2, RotateCcw, Settings, Maximize2,
    Calendar, Clock, Eye, EyeOff, Download, Layers, BarChart2, LineChart,
    Palette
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
    lineWidth?: number;
    lineType?: 'solid' | 'dashed' | 'dotted';
}

interface LineCustomization {
    seriesName: string;
    x: number;
    y: number;
}

interface ChartSettings {
    bgColor: string;
    gridColor: string;
    textColor: string;
    lineColor: string;
    lineWidth?: number;
    lineType?: 'solid' | 'dashed' | 'dotted';
    showGrid: boolean;
    showWatermark: boolean;
}

const TIMEFRAMES = [
    { label: 'YTD', days: 0 },
    { label: '1 ano', days: 365 },
    { label: '3 anos', days: 1095 },
    { label: '5 anos', days: 1825 },
    { label: '10 anos', days: 3650 },
    { label: 'Max', days: -1 },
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

const LINE_COLORS = [
    '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6',
    '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1'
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

const DEFAULT_SETTINGS: ChartSettings = {
    bgColor: '#09090b',
    gridColor: '#18181b',
    textColor: '#71717a',
    lineColor: '#10b981',
    lineWidth: 2,
    lineType: 'solid',
    showGrid: true,
    showWatermark: true
};

// ============================================================================
// CONTEXT MENU COMPONENT
// ============================================================================

interface ContextMenuProps {
    x: number;
    y: number;
    settings: ChartSettings;
    onClose: () => void;
    onSettingsChange: (settings: ChartSettings) => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, settings, onClose, onSettingsChange }) => {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    return (
        <div
            ref={menuRef}
            className="fixed z-[100] bg-[#18181b] border border-zinc-700 rounded-lg shadow-2xl py-2 w-[280px] text-xs"
            style={{ left: Math.min(x, window.innerWidth - 300), top: Math.min(y, window.innerHeight - 400) }}
        >
            <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase font-bold border-b border-zinc-800">
                Estilos Básicos do Gráfico
            </div>

            {/* Background */}
            <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-zinc-300">Fundo</span>
                <div className="flex items-center gap-2">
                    <select
                        className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-zinc-300"
                        value="solid"
                    >
                        <option value="solid">Sólido</option>
                    </select>
                    <input
                        type="color"
                        value={settings.bgColor}
                        onChange={(e) => onSettingsChange({ ...settings, bgColor: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer"
                    />
                </div>
            </div>

            {/* Grid Lines */}
            <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-zinc-300">Linhas de grade</span>
                <select
                    className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-zinc-300"
                    value={settings.showGrid ? 'show' : 'none'}
                    onChange={(e) => onSettingsChange({ ...settings, showGrid: e.target.value === 'show' })}
                >
                    <option value="show">Tracejada</option>
                    <option value="none">Nenhum</option>
                </select>
            </div>

            {/* Crosshair */}
            <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-zinc-300">Mira</span>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-zinc-700 rounded" />
                    <div className="w-8 h-0.5 bg-zinc-400" />
                </div>
            </div>

            {/* Watermark */}
            <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-zinc-300">Marca d'água</span>
                <select
                    className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-zinc-300"
                    value={settings.showWatermark ? 'show' : 'none'}
                    onChange={(e) => onSettingsChange({ ...settings, showWatermark: e.target.value === 'show' })}
                >
                    <option value="show">Cotação</option>
                    <option value="none">Nenhum</option>
                </select>
            </div>

            <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase font-bold border-t border-b border-zinc-800 mt-2">
                Cor da Linha do Gráfico
            </div>

            {/* Line Color */}
            <div className="px-3 py-3 flex flex-wrap gap-2">
                {LINE_COLORS.map(color => (
                    <button
                        key={color}
                        onClick={() => onSettingsChange({ ...settings, lineColor: color })}
                        className={`w-7 h-7 rounded-full border-2 transition-all ${settings.lineColor === color ? 'border-white scale-110' : 'border-transparent hover:border-zinc-500'
                            }`}
                        style={{ backgroundColor: color }}
                    />
                ))}
            </div>

            <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase font-bold border-t border-zinc-800">
                Escalas
            </div>

            {/* Text Color */}
            <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-zinc-300">Texto</span>
                <div className="flex items-center gap-2">
                    <input
                        type="color"
                        value={settings.textColor}
                        onChange={(e) => onSettingsChange({ ...settings, textColor: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer"
                    />
                    <select className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-zinc-300">
                        <option>12</option>
                        <option>14</option>
                    </select>
                </div>
            </div>

            {/* Grid Color */}
            <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-zinc-300">Linhas</span>
                <input
                    type="color"
                    value={settings.gridColor}
                    onChange={(e) => onSettingsChange({ ...settings, gridColor: e.target.value })}
                    className="w-6 h-6 rounded cursor-pointer"
                />
            </div>

            <div className="border-t border-zinc-800 mt-2 pt-2 px-3 flex justify-end gap-2">
                <button
                    onClick={onClose}
                    className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-medium transition-colors"
                >
                    Fechar
                </button>
                <button
                    onClick={() => onSettingsChange(DEFAULT_SETTINGS)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-medium transition-colors"
                >
                    Restaurar
                </button>
            </div>
        </div>
    );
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
    const chartContainerRef = useRef<HTMLDivElement>(null);

    // Data States
    const [mainData, setMainData] = useState<any[]>([]);
    const [mainDataRaw, setMainDataRaw] = useState<any[]>([]);
    const [selectedIndicator, setSelectedIndicator] = useState<MacroIndicator | null>(null);
    const [indicatorsList, setIndicatorsList] = useState<MacroIndicator[]>([]);
    const [activeIndicators, setActiveIndicators] = useState<ActiveIndicator[]>([]);

    // Recession data
    const [recessionClusters, setRecessionClusters] = useState<any[]>([]);
    const [showRecessions, setShowRecessions] = useState(false);

    // Chart Settings
    const [chartSettings, setChartSettings] = useState<ChartSettings>(DEFAULT_SETTINGS);

    // UI States
    const [loading, setLoading] = useState(false);
    const [selectedTool, setSelectedTool] = useState('cursor');
    const [selectedTimeframe, setSelectedTimeframe] = useState('Max');
    const [chartType, setChartType] = useState<'line' | 'area' | 'bar'>('line');
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [searchMode, setSearchMode] = useState<'main' | 'compare'>('main');
    const [showWatchlist, setShowWatchlist] = useState(true);
    const [zoomRange, setZoomRange] = useState({ start: 0, end: 100 });
    const [viewMode, setViewMode] = useState<'value' | 'mom' | 'yoy' | 'acum_12m'>('value');

    // Context Menu
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

    // Line Customization Menu
    const [lineCustomMenu, setLineCustomMenu] = useState<LineCustomization | null>(null);

    // Favorites/Watchlist
    const [favorites, setFavorites] = useState<number[]>([433, 4189, 28763, 22099]);
    const [favoritesData, setFavoritesData] = useState<Record<number, { value: number; yoy: number | null; acum_12m: number | null }>>({});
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
            applyTimeframe('Max', formattedData);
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
                setZoomRange({ start: 0, end: 100 });
                return;
            } else if (tfConfig.days === 0) {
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

            // Format data with all fields (value, yoy, mom, acum_12m)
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

            // Check if indicator supports current viewMode
            if (viewMode !== 'value') {
                const supportsViewMode = formattedData.some((d: any) => d[viewMode] !== undefined && d[viewMode] !== null);
                if (!supportsViewMode) {
                    alert(`⚠️ O indicador "${indicator.label}" não suporta a visualização "${viewMode === 'mom' ? 'MoM %' : viewMode === 'yoy' ? 'YoY %' : 'Acum. 12M'}" do indicador principal.\n\nO indicador será adicionado com valores absolutos.`);
                }
            }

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

    const updateIndicatorStyle = (code: number, updates: Partial<ActiveIndicator>) => {
        setActiveIndicators(prev => prev.map(ai =>
            ai.code === code ? { ...ai, ...updates } : ai
        ));
    };

    const handleChartClick = (params: any) => {
        if (params.componentType === 'series') {
            const seriesName = params.seriesName;
            const event = params.event?.event;
            if (event) {
                setLineCustomMenu({
                    seriesName,
                    x: event.clientX || event.pageX,
                    y: event.clientY || event.pageY
                });
            }
        }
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

    // Right-click handler
    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY });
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

    // Close line menu on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (lineCustomMenu) {
                const target = e.target as HTMLElement;
                if (!target.closest('.line-custom-menu')) {
                    setLineCustomMenu(null);
                }
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [lineCustomMenu]);

    // Load favorites data
    useEffect(() => {
        const loadFavoritesData = async () => {
            const dataMap: Record<number, { value: number; yoy: number | null; acum_12m: number | null }> = {};
            for (const code of favorites) {
                try {
                    const rawData = await fetchIndicatorData(code.toString(), 'mensal');
                    if (rawData && rawData.length > 0) {
                        const lastPoint = rawData[rawData.length - 1];
                        dataMap[code] = {
                            value: Number(lastPoint.value) || 0,
                            yoy: lastPoint.yoy != null ? Number(lastPoint.yoy) : null,
                            acum_12m: lastPoint.acum_12m != null ? Number(lastPoint.acum_12m) : null
                        };
                    }
                } catch (e) {
                    console.error(`Error loading favorite ${code}:`, e);
                }
            }
            setFavoritesData(dataMap);
        };
        if (favorites.length > 0) {
            loadFavoritesData();
        }
    }, [favorites]);

    // ========================================================================
    // ECHARTS OPTIONS
    // ========================================================================

    const chartOptions = useMemo(() => {
        if (mainData.length === 0) return {};

        const series: any[] = [];

        // Main Series - use viewMode to select data field
        const mainSeriesData = mainData
            .filter(d => d[viewMode] !== undefined && d[viewMode] !== null && !isNaN(d[viewMode]))
            .map(d => [d.time, viewMode === 'value' ? d.value : d[viewMode]]);

        if (chartType === 'bar') {
            series.push({
                name: selectedIndicator?.label || 'Principal',
                type: 'bar',
                data: mainSeriesData,
                itemStyle: { color: chartSettings.lineColor },
                barWidth: '60%'
            });
        } else {
            series.push({
                name: selectedIndicator?.label || 'Principal',
                type: 'line',
                data: mainSeriesData,
                lineStyle: {
                    color: chartSettings.lineColor,
                    width: chartSettings.lineWidth || 2,
                    type: chartSettings.lineType || 'solid'
                },
                itemStyle: { color: chartSettings.lineColor },
                showSymbol: false,
                smooth: false,
                areaStyle: chartType === 'area' ? {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: hexToRgba(chartSettings.lineColor, 0.4) },
                            { offset: 1, color: hexToRgba(chartSettings.lineColor, 0) }
                        ]
                    }
                } : undefined
            });
        }

        // Comparison Series - use viewMode when available
        activeIndicators.forEach(ai => {
            const comparisonData = ai.data
                .filter((d: any) => {
                    if (viewMode === 'value') return d.value !== undefined;
                    return d[viewMode] !== undefined && d[viewMode] !== null;
                })
                .map((d: any) => [d.time, viewMode === 'value' ? d.value : (d[viewMode] ?? d.value)]);

            series.push({
                name: ai.label,
                type: 'line',
                data: comparisonData.length > 0 ? comparisonData : ai.data.map((d: any) => [d.time, d.value]),
                lineStyle: {
                    color: ai.color,
                    width: ai.lineWidth || 2,
                    type: ai.lineType || 'solid'
                },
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
            backgroundColor: chartSettings.bgColor,
            animation: false,
            tooltip: {
                trigger: 'axis',
                show: true,
                confine: true,
                backgroundColor: 'rgba(24, 24, 27, 0.95)',
                borderColor: '#3f3f46',
                borderWidth: 1,
                padding: [12, 16],
                textStyle: { color: '#e4e4e7', fontSize: 12, fontFamily: 'Inter, system-ui' },
                axisPointer: {
                    type: 'cross',
                    lineStyle: { color: '#52525b', type: 'dashed' },
                    crossStyle: { color: '#52525b' },
                    label: { backgroundColor: '#27272a', color: '#e4e4e7', fontSize: 11 }
                },
                formatter: (params: any) => {
                    if (!params || params.length === 0) return '';
                    const date = new Date(params[0].value[0]);
                    const formattedDate = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
                    let html = `<div style="font-family: Inter, system-ui;">
                        <div style="color: #a1a1aa; font-size: 11px; margin-bottom: 8px; font-weight: 500;">${formattedDate}</div>`;
                    params.forEach((p: any) => {
                        const val = p.value[1];
                        html += `<div style="display: flex; align-items: center; gap: 10px; margin: 6px 0;">
                            <span style="display:inline-block;width:12px;height:4px;background:${p.color};border-radius:2px;"></span>
                            <span style="color: #a1a1aa; min-width: 100px;">${p.seriesName}:</span>
                            <span style="font-weight: 700; color: #ffffff; font-size: 14px;">${val?.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '--'}</span>
                        </div>`;
                    });
                    html += '</div>';
                    return html;
                }
            },
            legend: { show: false },
            grid: {
                left: 10,
                right: 5,
                top: 50,
                bottom: 20,
                containLabel: true
            },
            xAxis: {
                type: 'time',
                axisLine: { lineStyle: { color: '#2a2a2a' } },
                axisTick: { show: true, lineStyle: { color: '#2a2a2a' }, length: 4 },
                axisLabel: {
                    color: '#787b86',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui',
                    margin: 12,
                    formatter: (value: number) => {
                        const d = new Date(value);
                        const month = d.getMonth();
                        const year = d.getFullYear();
                        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

                        // Show year on January or when it's a good anchor point
                        if (month === 0) {
                            return year.toString();
                        }
                        return months[month];
                    }
                },
                splitLine: { show: false },
                axisPointer: {
                    show: true,
                    label: {
                        show: true,
                        backgroundColor: '#363c4e',
                        color: '#d1d4dc',
                        formatter: (params: any) => {
                            const d = new Date(params.value);
                            return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
                        }
                    }
                }
            },
            yAxis: [
                {
                    type: 'value',
                    position: 'right',
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: {
                        color: chartSettings.textColor,
                        fontSize: 11,
                        fontFamily: 'Inter, system-ui',
                        formatter: (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                    },
                    splitLine: {
                        show: chartSettings.showGrid,
                        lineStyle: { color: chartSettings.gridColor, type: 'dashed' }
                    },
                    scale: true
                },
                {
                    type: 'value',
                    position: 'left',
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: { show: activeIndicators.length > 0, color: chartSettings.textColor, fontSize: 11 },
                    splitLine: { show: false },
                    scale: true
                }
            ],
            dataZoom: [
                {
                    type: 'inside',
                    xAxisIndex: 0,
                    start: zoomRange.start,
                    end: zoomRange.end,
                    minValueSpan: 7 * 24 * 3600 * 1000,
                    zoomOnMouseWheel: true,
                    moveOnMouseMove: false,
                    moveOnMouseWheel: false,
                    preventDefaultMouseMove: false
                },
                {
                    type: 'inside',
                    yAxisIndex: 0,
                    zoomOnMouseWheel: false,
                    moveOnMouseMove: false,
                    orient: 'vertical',
                    preventDefaultMouseMove: false
                }
            ],
            series
        };
    }, [mainData, activeIndicators, chartType, showRecessions, recessionClusters, selectedIndicator, zoomRange, chartSettings, viewMode]);

    const lastValue = mainData.length > 0 ? mainData[mainData.length - 1].value : null;
    const firstValue = mainData.length > 0 ? mainData[0].value : null;
    const changePercent = lastValue && firstValue ? ((lastValue - firstValue) / Math.abs(firstValue)) * 100 : 0;

    // ========================================================================
    // RENDER
    // ========================================================================

    return (
        <div className="flex h-full w-full bg-[#09090b] text-zinc-300 font-sans overflow-hidden">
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

            {/* Context Menu */}
            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    settings={chartSettings}
                    onClose={() => setContextMenu(null)}
                    onSettingsChange={setChartSettings}
                />
            )}

            {/* ================================================================ */}
            {/* LEFT TOOLBAR - Drawing Tools */}
            {/* ================================================================ */}
            <div className="w-[46px] bg-[#0c0c0e] border-r border-zinc-800 flex flex-col items-center py-2 gap-1 shrink-0">
                {DRAWING_TOOLS.map((tool) => (
                    <button
                        key={tool.id}
                        onClick={() => setSelectedTool(tool.id)}
                        title={tool.label}
                        className={`w-9 h-9 flex items-center justify-center rounded transition-colors ${selectedTool === tool.id
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
                            }`}
                    >
                        <tool.icon size={18} />
                    </button>
                ))}

                <div className="flex-1" />

                <button
                    onClick={() => { }}
                    title="Limpar desenhos"
                    className="w-9 h-9 flex items-center justify-center rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                    <Trash2 size={18} />
                </button>
                <button
                    onClick={() => { }}
                    title="Desfazer"
                    className="w-9 h-9 flex items-center justify-center rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                    <RotateCcw size={18} />
                </button>
            </div>

            {/* ================================================================ */}
            {/* CENTER - Chart Area */}
            {/* ================================================================ */}
            <div className="flex-1 flex flex-col min-w-0">

                {/* TOP BAR - Redesigned per user mockup */}
                <div className="h-[42px] bg-[#0c0c0e] border-b border-zinc-800 flex items-center px-3 gap-2 shrink-0">
                    {/* Symbol Search */}
                    <button
                        onClick={() => { setSearchMode('main'); setShowSearchModal(true); }}
                        className="flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-3 py-1.5 rounded text-sm font-bold transition-colors"
                    >
                        <Search size={14} className="text-zinc-500" />
                        <span className="text-white">{selectedIndicator?.label?.substring(0, 15) || 'Buscar...'}</span>
                        <ChevronDown size={14} className="text-zinc-500" />
                    </button>

                    {/* Compare - Now next to symbol */}
                    <button
                        onClick={() => { setSearchMode('compare'); setShowSearchModal(true); }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 rounded border border-zinc-800 transition-colors"
                    >
                        <Plus size={14} /> Comparar
                    </button>

                    <div className="h-5 w-px bg-zinc-800" />

                    {/* Chart Type Icons */}
                    <div className="flex items-center gap-0.5">
                        <button
                            onClick={() => setChartType('line')}
                            className={`p-1.5 rounded transition-colors ${chartType === 'line' ? 'bg-emerald-500/20 text-emerald-500' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
                            title="Linha"
                        >
                            <LineChart size={16} />
                        </button>
                        <button
                            onClick={() => setChartType('area')}
                            className={`p-1.5 rounded transition-colors ${chartType === 'area' ? 'bg-emerald-500/20 text-emerald-500' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
                            title="Área"
                        >
                            <TrendingUp size={16} />
                        </button>
                        <button
                            onClick={() => setChartType('bar')}
                            className={`p-1.5 rounded transition-colors ${chartType === 'bar' ? 'bg-emerald-500/20 text-emerald-500' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
                            title="Barras"
                        >
                            <BarChart2 size={16} />
                        </button>
                    </div>

                    <div className="h-5 w-px bg-zinc-800" />

                    {/* View Mode Dropdown */}
                    <div className="relative">
                        <select
                            value={viewMode}
                            onChange={(e) => setViewMode(e.target.value as any)}
                            className="appearance-none bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-medium px-3 py-1.5 pr-7 rounded cursor-pointer hover:bg-zinc-800 focus:outline-none focus:border-emerald-500 transition-colors"
                        >
                            <option value="value">Padrão</option>
                            {mainData.some(d => d.mom !== undefined && d.mom !== null) && (
                                <option value="mom">MoM %</option>
                            )}
                            {mainData.some(d => d.yoy !== undefined && d.yoy !== null) && (
                                <option value="yoy">YoY %</option>
                            )}
                            {mainData.some(d => d.acum_12m !== undefined && d.acum_12m !== null) && (
                                <option value="acum_12m">Acum. 12M</option>
                            )}
                        </select>
                        <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                    </div>

                    <div className="h-5 w-px bg-zinc-800" />

                    {/* Recessions Toggle */}
                    <button
                        onClick={handleRecessionToggle}
                        className={`flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded transition-colors ${showRecessions ? 'bg-rose-500/20 text-rose-400' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
                    >
                        {showRecessions ? <Eye size={14} /> : <EyeOff size={14} />} Recessões
                    </button>

                    <div className="flex-1" />

                    {/* Right controls - simplified */}
                    <button onClick={() => setShowWatchlist(!showWatchlist)} className="p-1.5 rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors" title="Watchlist">
                        <Layers size={16} />
                    </button>
                    <button onClick={onBack} className="p-1.5 rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors" title="Fechar">
                        <X size={16} />
                    </button>
                </div>

                {/* CHART AREA */}
                <div
                    ref={chartContainerRef}
                    className="relative flex-1"
                    style={{ backgroundColor: chartSettings.bgColor }}
                    onContextMenu={handleContextMenu}
                >
                    {/* CENTER WATERMARK - Large symbol in center of chart */}
                    <div className="absolute inset-0 flex items-center justify-center z-[1] pointer-events-none select-none">
                        <div className="text-center">
                            <div className="text-7xl font-black text-zinc-500/25 tracking-widest uppercase">
                                {selectedIndicator?.label?.split(' ')[0] || 'INDICADOR'}
                            </div>
                            <div className="text-2xl text-zinc-500/20 mt-2 font-medium">
                                {selectedIndicator?.label || ''}
                            </div>
                        </div>
                    </div>

                    {/* TOP-LEFT: Compact Indicator Info + Value (TradingView style) */}
                    <div className="absolute top-2 left-2 z-10 pointer-events-none select-none">
                        <div className="flex items-center gap-2 text-xs">
                            <span className="text-zinc-400 font-medium">
                                {selectedIndicator?.label || 'Indicador'}
                            </span>
                            {lastValue && (
                                <span className="text-blue-400 font-bold">
                                    {lastValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            )}
                        </div>
                    </div>



                    {/* Active Comparisons */}
                    {activeIndicators.length > 0 && (
                        <div className="absolute top-8 left-2 z-10 flex flex-wrap gap-2">
                            {activeIndicators.map(ai => (
                                <div key={ai.code} className="flex items-center gap-2 bg-zinc-900/90 backdrop-blur-sm px-2 py-1 rounded border border-zinc-800">
                                    <div className="w-3 h-1 rounded" style={{ backgroundColor: ai.color }} />
                                    <span className="text-xs text-zinc-300">{ai.label}</span>
                                    <button onClick={() => removeComparison(ai.code)} className="text-zinc-500 hover:text-white">
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Chart */}
                    {loading && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#09090b]/80">
                            <RefreshCw className="animate-spin text-emerald-500" size={32} />
                        </div>
                    )}

                    {mainData.length > 0 && (
                        <ReactECharts
                            ref={chartRef}
                            option={chartOptions}
                            style={{ width: '100%', height: '100%' }}
                            notMerge={true}
                            lazyUpdate={true}
                            onEvents={{
                                click: handleChartClick
                            }}
                        />
                    )}

                    {/* Watermark Logo - positioned above X-axis */}
                    <div className="absolute bottom-[45px] left-4 z-10 pointer-events-none opacity-80">
                        <Logo height={24} />
                    </div>

                    {/* Line Customization Menu */}
                    {lineCustomMenu && (
                        <div
                            className="fixed z-[200] bg-[#18181b] border border-zinc-700 rounded-lg shadow-2xl p-3 w-[220px]"
                            style={{ left: Math.min(lineCustomMenu.x, window.innerWidth - 240), top: Math.min(lineCustomMenu.y, window.innerHeight - 300) }}
                        >
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-xs font-bold text-zinc-300 truncate max-w-[150px]">{lineCustomMenu.seriesName}</span>
                                <button onClick={() => setLineCustomMenu(null)} className="text-zinc-500 hover:text-white">
                                    <X size={14} />
                                </button>
                            </div>

                            {/* Color Picker */}
                            <div className="mb-3">
                                <span className="text-[10px] text-zinc-500 uppercase mb-1.5 block">Cor da Linha</span>
                                <div className="flex flex-wrap gap-1.5">
                                    {LINE_COLORS.map(color => {
                                        const isMainSeries = lineCustomMenu.seriesName === selectedIndicator?.label;
                                        const currentColor = isMainSeries ? chartSettings.lineColor :
                                            activeIndicators.find(ai => ai.label === lineCustomMenu.seriesName)?.color;
                                        return (
                                            <button
                                                key={color}
                                                onClick={() => {
                                                    if (isMainSeries) {
                                                        setChartSettings(prev => ({ ...prev, lineColor: color }));
                                                    } else {
                                                        const indicator = activeIndicators.find(ai => ai.label === lineCustomMenu.seriesName);
                                                        if (indicator) updateIndicatorStyle(indicator.code, { color });
                                                    }
                                                }}
                                                className={`w-6 h-6 rounded-full border-2 transition-all ${currentColor === color ? 'border-white scale-110' : 'border-transparent hover:border-zinc-500'}`}
                                                style={{ backgroundColor: color }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Line Width */}
                            <div className="mb-3">
                                <span className="text-[10px] text-zinc-500 uppercase mb-1.5 block">Espessura</span>
                                <div className="flex gap-1">
                                    {[1, 2, 3, 4].map(width => {
                                        const isMainSeries = lineCustomMenu.seriesName === selectedIndicator?.label;
                                        const indicator = activeIndicators.find(ai => ai.label === lineCustomMenu.seriesName);
                                        const currentWidth = isMainSeries ? (chartSettings.lineWidth || 2) : (indicator?.lineWidth || 2);

                                        return (
                                            <button
                                                key={width}
                                                onClick={() => {
                                                    if (isMainSeries) {
                                                        setChartSettings(prev => ({ ...prev, lineWidth: width }));
                                                    } else if (indicator) {
                                                        updateIndicatorStyle(indicator.code, { lineWidth: width });
                                                    }
                                                }}
                                                className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${currentWidth === width ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                                            >
                                                {width}px
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Line Style */}
                            <div className="mb-2">
                                <span className="text-[10px] text-zinc-500 uppercase mb-1.5 block">Estilo</span>
                                <div className="flex gap-1">
                                    {[
                                        { id: 'solid', label: '━━━' },
                                        { id: 'dashed', label: '╴ ╴ ╴' },
                                        { id: 'dotted', label: '• • •' }
                                    ].map(style => {
                                        const isMainSeries = lineCustomMenu.seriesName === selectedIndicator?.label;
                                        const indicator = activeIndicators.find(ai => ai.label === lineCustomMenu.seriesName);
                                        const currentStyle = isMainSeries ? (chartSettings.lineType || 'solid') : (indicator?.lineType || 'solid');

                                        return (
                                            <button
                                                key={style.id}
                                                onClick={() => {
                                                    if (isMainSeries) {
                                                        setChartSettings(prev => ({ ...prev, lineType: style.id as any }));
                                                    } else if (indicator) {
                                                        updateIndicatorStyle(indicator.code, { lineType: style.id as any });
                                                    }
                                                }}
                                                className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${currentStyle === style.id ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                                            >
                                                {style.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Remove Indicator Button (only for comparisons) */}
                            {lineCustomMenu.seriesName !== selectedIndicator?.label && (
                                <button
                                    onClick={() => {
                                        const indicator = activeIndicators.find(ai => ai.label === lineCustomMenu.seriesName);
                                        if (indicator) {
                                            removeComparison(indicator.code);
                                            setLineCustomMenu(null);
                                        }
                                    }}
                                    className="w-full mt-2 py-1.5 rounded text-xs font-medium bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                                >
                                    Remover Indicador
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* BOTTOM BAR - Timeframes left, Date/Time right */}
                <div className="h-[32px] bg-[#0c0c0e] border-t border-zinc-800 flex items-center justify-between px-3 shrink-0">
                    {/* Timeframes on left */}
                    <div className="flex items-center gap-1">
                        {TIMEFRAMES.map(tf => (
                            <button
                                key={tf.label}
                                onClick={() => applyTimeframe(tf.label)}
                                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${selectedTimeframe === tf.label
                                    ? 'bg-emerald-500/20 text-emerald-500'
                                    : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
                                    }`}
                            >
                                {tf.label}
                            </button>
                        ))}
                    </div>

                    {/* Date/Time on right */}
                    <div className="flex items-center gap-3 text-[10px] text-zinc-500">
                        <span className="flex items-center gap-1">
                            <Calendar size={11} />
                            {new Date().toLocaleDateString('pt-BR')}
                        </span>
                        <span className="flex items-center gap-1">
                            <Clock size={11} />
                            {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} UTC-3
                        </span>
                    </div>
                </div>
            </div>

            {/* ================================================================ */}
            {/* RIGHT SIDEBAR - Watchlist */}
            {/* ================================================================ */}
            {showWatchlist && (
                <div className="w-[260px] bg-[#0c0c0e] border-l border-zinc-800 flex flex-col shrink-0">
                    <div className="h-[42px] border-b border-zinc-800 flex items-center justify-between px-3">
                        <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Favoritos</span>
                        <div className="flex items-center gap-1">
                            <button className="p-1 rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors">
                                <Plus size={14} />
                            </button>
                        </div>
                    </div>

                    {/* Watchlist Header - Updated columns */}
                    <div className="grid grid-cols-5 gap-1 px-2 py-1.5 text-[9px] text-zinc-600 uppercase border-b border-zinc-800">
                        <span className="col-span-2">Símbolo</span>
                        <span className="text-right">Último Valor</span>
                        <span className="text-right">YoY</span>
                        <span className="text-right">12M</span>
                    </div>

                    {/* Watchlist Items - With real data */}
                    <div className="flex-1 overflow-y-auto">
                        {favoriteIndicators.length === 0 ? (
                            <div className="p-4 text-center text-zinc-600 text-xs">
                                Nenhum favorito adicionado
                            </div>
                        ) : (
                            favoriteIndicators.map(ind => {
                                const data = favoritesData[ind.code];

                                // Format Value Logic
                                let formattedValue = '--';
                                if (data?.value !== undefined) {
                                    if (Math.abs(data.value) >= 1_000_000) {
                                        formattedValue = (data.value / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + 'M';
                                    } else if (ind.unit === '%') {
                                        formattedValue = data.value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
                                    } else {
                                        formattedValue = data.value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                    }
                                }

                                return (
                                    <button
                                        key={ind.code}
                                        onClick={() => { setSelectedIndicator(ind); loadMainData(ind); setViewMode('value'); }}
                                        className={`w-full grid grid-cols-5 gap-1 px-2 py-2 text-[10px] hover:bg-zinc-800/50 transition-colors ${selectedIndicator?.code === ind.code ? 'bg-emerald-500/10 border-l-2 border-emerald-500' : ''}`}
                                    >
                                        <span className="col-span-2 text-left truncate text-zinc-300 font-medium">
                                            {ind.label.length > 12 ? ind.label.substring(0, 12) + '...' : ind.label}
                                        </span>
                                        <span className="text-right text-zinc-400 font-mono">
                                            {formattedValue}
                                        </span>
                                        <span className={`text-right font-mono ${data?.yoy != null ? (data.yoy >= 0 ? 'text-emerald-500' : 'text-rose-500') : 'text-zinc-600'}`}>
                                            {data?.yoy != null ? `${data.yoy >= 0 ? '+' : ''}${data.yoy.toFixed(1)}%` : '--'}
                                        </span>
                                        <span className={`text-right font-mono ${data?.acum_12m != null ? (data.acum_12m >= 0 ? 'text-emerald-500' : 'text-rose-500') : 'text-zinc-600'}`}>
                                            {data?.acum_12m != null ? `${data.acum_12m >= 0 ? '+' : ''}${data.acum_12m.toFixed(1)}%` : '--'}
                                        </span>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
