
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
    activeIndicators: ActiveIndicator[];
    selectedIndicator: MacroIndicator | null;
    onClose: () => void;
    onSettingsChange: (settings: ChartSettings) => void;
    onUpdateIndicator: (code: number, changes: any) => void;
    onRemoveIndicator: (code: number) => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({
    x, y, settings, activeIndicators, selectedIndicator,
    onClose, onSettingsChange, onUpdateIndicator, onRemoveIndicator
}) => {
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
            className="fixed z-[100] bg-[#18181b] border border-zinc-700 rounded-lg shadow-2xl py-2 w-[300px] text-xs max-h-[80vh] overflow-y-auto"
            style={{ left: Math.min(x, window.innerWidth - 320), top: Math.min(y, window.innerHeight - 500) }}
        >
            <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase font-bold border-b border-zinc-800">
                Séries e Customização
            </div>

            {/* Main Indicator */}
            <div className="px-3 py-3 border-b border-zinc-800">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-zinc-200 font-medium truncate w-full" title={selectedIndicator?.label}>
                        {selectedIndicator?.label || 'Principal'}
                    </span>
                    <span className="text-[10px] text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">Principal</span>
                </div>

                <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                        {LINE_COLORS.slice(0, 10).map(color => (
                            <button
                                key={color}
                                onClick={() => onSettingsChange({ ...settings, lineColor: color })}
                                className={`w-5 h-5 rounded-full border-2 transition-all ${settings.lineColor === color ? 'border-white scale-110' : 'border-transparent hover:border-zinc-500'}`}
                                style={{ backgroundColor: color }}
                            />
                        ))}
                    </div>

                    <div className="flex gap-2">
                        <div className="flex bg-zinc-800 rounded p-0.5">
                            {[1, 2, 3, 4].map(w => (
                                <button
                                    key={w}
                                    onClick={() => onSettingsChange({ ...settings, lineWidth: w })}
                                    className={`w-6 py-0.5 text-[10px] rounded ${settings.lineWidth === w ? 'bg-zinc-600 text-white' : 'text-zinc-500'}`}
                                >
                                    {w}px
                                </button>
                            ))}
                        </div>
                        <div className="flex bg-zinc-800 rounded p-0.5">
                            {['solid', 'dashed', 'dotted'].map(t => (
                                <button
                                    key={t}
                                    onClick={() => onSettingsChange({ ...settings, lineType: t as any })}
                                    className={`px-2 py-0.5 text-[10px] rounded ${settings.lineType === t ? 'bg-zinc-600 text-white' : 'text-zinc-500'}`}
                                >
                                    {t === 'solid' ? '___' : t === 'dashed' ? '- -' : '...'}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Comparisons */}
            {activeIndicators.map(ind => (
                <div key={ind.code} className="px-3 py-3 border-b border-zinc-800 bg-zinc-900/30">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-zinc-300 font-medium truncate w-[200px]" title={ind.label}>{ind.label}</span>
                        <button onClick={() => onRemoveIndicator(ind.code)} className="text-zinc-500 hover:text-rose-500 transition-colors">
                            <Trash2 size={13} />
                        </button>
                    </div>
                    <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                            {LINE_COLORS.slice(0, 10).map(color => (
                                <button
                                    key={color}
                                    onClick={() => onUpdateIndicator(ind.code, { color })}
                                    className={`w-5 h-5 rounded-full border-2 transition-all ${ind.color === color ? 'border-white scale-110' : 'border-transparent hover:border-zinc-500'}`}
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <div className="flex bg-zinc-800 rounded p-0.5">
                                {[1, 2, 3, 4].map(w => (
                                    <button
                                        key={w}
                                        onClick={() => onUpdateIndicator(ind.code, { lineWidth: w })}
                                        className={`w-6 py-0.5 text-[10px] rounded ${(ind.lineWidth || 2) === w ? 'bg-zinc-600 text-white' : 'text-zinc-500'}`}
                                    >
                                        {w}px
                                    </button>
                                ))}
                            </div>
                            <div className="flex bg-zinc-800 rounded p-0.5">
                                {['solid', 'dashed', 'dotted'].map(t => (
                                    <button
                                        key={t}
                                        onClick={() => onUpdateIndicator(ind.code, { lineType: t as any })}
                                        className={`px-2 py-0.5 text-[10px] rounded ${(ind.lineType || 'solid') === t ? 'bg-zinc-600 text-white' : 'text-zinc-500'}`}
                                    >
                                        {t === 'solid' ? '___' : t === 'dashed' ? '- -' : '...'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            ))}

            <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase font-bold mt-2">
                Opções Globais
            </div>

            <div className="px-3 py-1 flex items-center justify-between">
                <span className="text-zinc-400">Linhas de grade</span>
                <button onClick={() => onSettingsChange({ ...settings, showGrid: !settings.showGrid })} className={`text-[10px] px-2 py-1 rounded ${settings.showGrid ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-800 text-zinc-500'}`}>
                    {settings.showGrid ? 'Visível' : 'Oculto'}
                </button>
            </div>
            <div className="px-3 py-1 flex items-center justify-between">
                <span className="text-zinc-400">Marca d'água</span>
                <button onClick={() => onSettingsChange({ ...settings, showWatermark: !settings.showWatermark })} className={`text-[10px] px-2 py-1 rounded ${settings.showWatermark ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-800 text-zinc-500'}`}>
                    {settings.showWatermark ? 'Visível' : 'Oculto'}
                </button>
            </div>

            <div className="border-t border-zinc-800 mt-2 pt-2 px-3 flex justify-end">
                <button onClick={onClose} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-medium transition-colors">
                    Fechar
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

            // Default Zoom to Year 2000
            const startDate2000 = new Date('2000-01-01');
            const startIndex = formattedData.findIndex((d: any) => new Date(d.time) >= startDate2000);
            const startPercent = startIndex > 0 ? (startIndex / formattedData.length) * 100 : 0;

            setZoomRange({ start: startPercent, end: 100 });
            // applyTimeframe('Max', formattedData); // Removed to respect custom zoom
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
                    alert(`⚠️ Incompatibilidade de Visualização\n\nO indicador "${indicator.label}" não possui dados para a visualização atual ("${viewMode === 'mom' ? 'MoM %' : viewMode === 'yoy' ? 'YoY %' : 'Acum. 12M'}").\n\nEle será adicionado em uma NOVA ESCALA (Eixo Esquerdo) exibindo seus valores absolutos.`);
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
        // Determine if left axis (secondary) is needed
        const hasSecondarySeries = activeIndicators.some(ai => {
            if (viewMode === 'value') return true; // Always separate raw values
            const hasViewData = ai.data.some((d: any) => d[viewMode] !== undefined && d[viewMode] !== null);
            return !hasViewData;
        });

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
            // Check compatibility with current viewMode (Value always goes to secondary for safety)
            const supportsViewMode = viewMode !== 'value' && ai.data.some((d: any) => d[viewMode] !== undefined && d[viewMode] !== null);

            let comparisonData;
            let axisIndex;

            if (supportsViewMode) {
                // Compatible: Use viewMode data and SHARE Main Axis (Right - Index 0)
                comparisonData = ai.data
                    .filter((d: any) => {
                        if (viewMode === 'value') return d.value !== undefined;
                        return d[viewMode] !== undefined && d[viewMode] !== null;
                    })
                    .map((d: any) => [d.time, viewMode === 'value' ? d.value : d[viewMode]]);
                axisIndex = 0;
            } else {
                // Incompatible: Use RAW value and NEW Axis (Left - Index 1)
                comparisonData = ai.data
                    .filter((d: any) => d.value !== undefined)
                    .map((d: any) => [d.time, d.value]);
                axisIndex = 1;
            }

            series.push({
                name: ai.label + (supportsViewMode ? '' : ' (Absoluto)'),
                type: 'line',
                data: comparisonData,
                lineStyle: {
                    color: ai.color,
                    width: ai.lineWidth || 2,
                    type: ai.lineType || 'solid'
                },
                itemStyle: { color: ai.color },
                showSymbol: false,
                yAxisIndex: axisIndex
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
                    axisLabel: { show: hasSecondarySeries, color: chartSettings.textColor, fontSize: 11 },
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
                    activeIndicators={activeIndicators}
                    selectedIndicator={selectedIndicator}
                    onUpdateIndicator={updateIndicatorStyle}
                    onRemoveIndicator={(code) => setActiveIndicators(prev => prev.filter(ind => ind.code !== code))}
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
                        />
                    )}

                    {/* Watermark Logo - positioned above X-axis */}
                    <div className="absolute bottom-[45px] left-4 z-10 pointer-events-none opacity-80">
                        <Logo height={24} />
                    </div>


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
