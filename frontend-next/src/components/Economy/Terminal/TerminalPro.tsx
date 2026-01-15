/**
 * ==============================================================================
 * TERMINALPRO.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TERMINAL module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TerminalPro.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import {
    Search, ChevronDown, TrendingUp, Plus, X, RefreshCw, Star, StarOff,
    MousePointer2, Minus, PenLine, Type, Ruler, Target, Circle, Square,
    Triangle, ArrowUpRight, Trash2, RotateCcw, Settings, Maximize2,
    Calendar, Clock, Eye, EyeOff, Download, Layers, BarChart2, LineChart,
    Palette, ChevronLeft
} from 'lucide-react';
import { fetchIndicatorData, fetchAllIndicatorsMetadata, fetchRecessions, getRecessionClusters } from '@/services/api';
import { MacroIndicator, MENU_STRUCTURE } from '@/config/indicators';
import { Logo } from '../../Layout/Logo';
import { AssetSearchModal } from './AssetSearchModal';
import { DrawingOverlay, DrawingElement, DrawingTool } from '../ChartAnnotations/DrawingOverlay';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

export interface ActiveIndicator {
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

interface FavoriteList {
    id: string;
    name: string;
    indicators: number[];
    isDefault?: boolean;
    isCollapsed?: boolean;
}

interface Alert {
    id: string;
    indicatorCode: number;
    type: 'update' | 'above' | 'below';
    value?: number;
    active: boolean;
    triggered: boolean;
    lastTriggeredAt?: string;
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
    { id: 'trendline', icon: TrendingUp, label: 'Linha de Tendência' },
    { id: 'arrow', icon: ArrowUpRight, label: 'Seta' },
    { id: 'hline', icon: Minus, label: 'Linha Horizontal' },
    { id: 'vline', icon: Target, label: 'Linha Vertical' },
    { id: 'channel', icon: Layers, label: 'Canal' },
    { id: 'rect', icon: Square, label: 'Retângulo' },
    { id: 'circle', icon: Circle, label: 'Elipse' },
    { id: 'text', icon: Type, label: 'Texto' },
];

// Tickers trimestrais que devem exibir QoQ em vez de MoM
const QUARTERLY_TICKERS = [22099, 22108, 22109, 22107, 22114, 22115, 22105, 22106, 22110, 22111, 22113];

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

const CHART_GRID = {
    top: 60,
    bottom: 40,
    left: 10,
    right_single: 60,
    right_double: 120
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
    const [favoritesData, setFavoritesData] = useState<Record<number, { value: number; yoy: number | null; acum_12m: number | null }>>({});

    // Favorites & Alerts State
    const [favoriteLists, setFavoriteLists] = useState<FavoriteList[]>([
        { id: 'default', name: 'FAVORITOS', indicators: [433, 4189, 28763, 22099], isDefault: true, isCollapsed: false }
    ]);
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [activeSidebarTab, setActiveSidebarTab] = useState<'favorites' | 'alerts'>('favorites');
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'alert' } | null>(null);
    const [showCreateAlertModal, setShowCreateAlertModal] = useState(false);
    const [newAlertParams, setNewAlertParams] = useState<{ code: number; type: 'above' | 'below'; value: string }>({ code: 0, type: 'above', value: '' });

    // Date Picker State
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [dateRangeValues, setDateRangeValues] = useState({ start: '', end: '' });

    // New List Modal State
    const [showCreateListModal, setShowCreateListModal] = useState(false);
    const [newListName, setNewListName] = useState('');
    const [targetListId, setTargetListId] = useState<string | null>(null);

    // Y-Axis Scale State (1 = normal, >1 = zoomed in, <1 = zoomed out)
    const [yAxisScale, setYAxisScale] = useState(1);
    const [y2AxisScale, setY2AxisScale] = useState(1);

    // Drawing System States
    const [drawingElements, setDrawingElements] = useState<DrawingElement[]>([]);
    const [selectedDrawing, setSelectedDrawing] = useState<string | null>(null);
    const [drawingColor, setDrawingColor] = useState('#f59e0b');
    const [drawingWidth, setDrawingWidth] = useState(2);
    const [chartDimensions, setChartDimensions] = useState({ width: 0, height: 0 });

    // Map toolbar tool to DrawingTool type
    const getDrawingTool = (tool: string): DrawingTool => {
        switch (tool) {
            case 'cursor': return 'select';
            case 'trendline':
            case 'ray': return 'line';
            case 'arrow': return 'arrow';
            case 'hline': return 'hline';
            case 'vline': return 'vline';
            case 'channel': return 'channel';
            case 'rect': return 'rectangle';
            case 'circle': return 'ellipse';
            case 'text': return 'text';
            default: return 'select';
        }
    };

    // Handle drawing color change - update selected element if any
    const handleDrawingColorChange = useCallback((color: string) => {
        setDrawingColor(color);
        if (selectedDrawing) {
            setDrawingElements(prev => prev.map(el => {
                if (el.id !== selectedDrawing) return el;
                return {
                    ...el,
                    stroke: el.type !== 'text' ? color : el.stroke,
                    fill: el.type === 'text' ? color : el.fill
                };
            }));
        }
    }, [selectedDrawing]);

    // Handle clear all drawings
    const handleClearDrawings = useCallback(() => {
        setDrawingElements([]);
        setSelectedDrawing(null);
    }, []);

    // Estados para modal de renomear lista
    const [showRenameModal, setShowRenameModal] = useState(false);
    const [renameListId, setRenameListId] = useState<string | null>(null);
    const [renameListValue, setRenameListValue] = useState('');

    // Update chart dimensions
    useEffect(() => {
        if (!chartContainerRef.current) return;
        const updateDimensions = () => {
            if (chartContainerRef.current) {
                setChartDimensions({
                    width: chartContainerRef.current.offsetWidth,
                    height: chartContainerRef.current.offsetHeight
                });
            }
        };
        updateDimensions();
        const resizeObserver = new ResizeObserver(updateDimensions);
        resizeObserver.observe(chartContainerRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    const handleYAxisZoomIn = () => setYAxisScale(prev => Math.min(prev * 1.5, 10));
    const handleYAxisZoomOut = () => setYAxisScale(prev => Math.max(prev / 1.5, 0.1));
    const handleYAxisReset = () => setYAxisScale(1);

    const handleY2AxisZoomIn = () => setY2AxisScale(prev => Math.min(prev * 1.5, 10));
    const handleY2AxisZoomOut = () => setY2AxisScale(prev => Math.max(prev / 1.5, 0.1));
    const handleY2AxisReset = () => setY2AxisScale(1);

    // Toast Timer
    useEffect(() => {
        if (notification) {
            const timer = setTimeout(() => setNotification(null), 4000);
            return () => clearTimeout(timer);
        }
    }, [notification]);

    // Alert Monitoring Logic
    useEffect(() => {
        if (!alerts.some(a => a.active && !a.triggered)) return;

        alerts.forEach(alert => {
            if (!alert.active || alert.triggered) return;
            // Check favoritesData (assuming monitored items are there)
            const data = favoritesData[alert.indicatorCode];

            if (data && data.value !== undefined) {
                let isTriggered = false;
                if (alert.type === 'above' && alert.value !== undefined && data.value > alert.value) isTriggered = true;
                if (alert.type === 'below' && alert.value !== undefined && data.value < alert.value) isTriggered = true;

                if (isTriggered) {
                    const ind = indicatorsList.find(i => i.code === alert.indicatorCode);
                    const label = ind ? ind.label : 'Ativo';
                    setNotification({
                        message: `ALERTA: ${label} atingiu ${data.value.toLocaleString('pt-BR')} (Condição: ${alert.type === 'above' ? '>' : '<'} ${alert.value})`,
                        type: 'alert'
                    });

                    setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, triggered: true, lastTriggeredAt: new Date().toISOString() } : a));
                }
            }
        });
    }, [favoritesData, alerts, indicatorsList]);

    // Persistence
    useEffect(() => {
        const savedLists = localStorage.getItem('painel_favorites');
        if (savedLists) {
            try { setFavoriteLists(JSON.parse(savedLists)); } catch (e) { }
        }
        const savedAlerts = localStorage.getItem('painel_alerts');
        if (savedAlerts) {
            try { setAlerts(JSON.parse(savedAlerts)); } catch (e) { }
        }
    }, []);

    useEffect(() => {
        localStorage.setItem('painel_favorites', JSON.stringify(favoriteLists));
    }, [favoriteLists]);

    useEffect(() => {
        localStorage.setItem('painel_alerts', JSON.stringify(alerts));
    }, [alerts]);

    // Derived state for backward compatibility and ease of use
    const allFavoriteCodes = useMemo(() => {
        const codes = new Set<number>();
        favoriteLists.forEach(list => list.indicators.forEach(code => codes.add(code)));
        return Array.from(codes);
    }, [favoriteLists]);



    // Flatten favorites for data loading (unique codes)
    const favoriteIndicators = useMemo(() => {
        return indicatorsList.filter(i => allFavoriteCodes.includes(i.code));
    }, [indicatorsList, allFavoriteCodes]);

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
        const lastDataDate = new Date(data[data.length - 1].time);
        let startDate: Date;

        const tfConfig = TIMEFRAMES.find(t => t.label === tf);
        if (!tfConfig) return;

        if (tfConfig.days === -1) {
            // Max - mostrar tudo
            setZoomRange({ start: 0, end: 100 });
            return;
        } else if (tfConfig.days === 0) {
            // YTD - desde 1º de janeiro
            // Se os dados não chegaram ao ano atual, usar o ano da última data disponível
            const targetYear = lastDataDate.getFullYear() >= now.getFullYear()
                ? now.getFullYear()
                : lastDataDate.getFullYear();
            startDate = new Date(targetYear, 0, 1);
        } else {
            // Períodos em dias - baseado na última data disponível nos dados
            // (para garantir que sempre funcione mesmo com dados desatualizados)
            const referenceDate = lastDataDate > now ? now : lastDataDate;
            startDate = new Date(referenceDate);
            startDate.setDate(referenceDate.getDate() - tfConfig.days);
        }

        // Encontrar índice do primeiro ponto APÓS a data de início
        const startIndex = data.findIndex(d => new Date(d.time) >= startDate);

        if (startIndex === -1) {
            // Se não encontrar, mostrar tudo
            setZoomRange({ start: 0, end: 100 });
            return;
        }

        const startPercent = (startIndex / data.length) * 100;
        setZoomRange({ start: Math.max(0, startPercent), end: 100 });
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

    // ========================================================================
    // FAVORITES & ALERTS HANDLERS
    // ========================================================================

    const toggleListCollapse = (id: string) => {
        setFavoriteLists(prev => prev.map(list =>
            list.id === id ? { ...list, isCollapsed: !list.isCollapsed } : list
        ));
    };

    const handleCreateList = () => {
        setNewListName('');
        setShowCreateListModal(true);
    };

    const confirmCreateList = () => {
        if (!newListName.trim()) return;
        setFavoriteLists(prev => [...prev, {
            id: crypto.randomUUID(),
            name: newListName.trim(),
            indicators: [],
            isCollapsed: false,
            isDefault: false
        }]);
        setShowCreateListModal(false);
    };

    const handleDeleteList = (id: string) => {
        if (!confirm("Tem certeza que deseja excluir esta lista?")) return;
        setFavoriteLists(prev => prev.filter(l => l.id !== id));
    };

    const handleRenameList = (id: string) => {
        const list = favoriteLists.find(l => l.id === id);
        if (!list) return;
        setRenameListId(id);
        setRenameListValue(list.name);
        setShowRenameModal(true);
    };

    const confirmRenameList = () => {
        if (renameListId && renameListValue.trim()) {
            setFavoriteLists(prev => prev.map(l =>
                l.id === renameListId ? { ...l, name: renameListValue.trim() } : l
            ));
        }
        setShowRenameModal(false);
        setRenameListId(null);
        setRenameListValue('');
    };

    const cancelRenameList = () => {
        setShowRenameModal(false);
        setRenameListId(null);
        setRenameListValue('');
    };

    const handleRemoveFromList = (listId: string, code: number) => {
        setFavoriteLists(prev => prev.map(l => {
            if (l.id === listId) {
                return { ...l, indicators: l.indicators.filter(c => c !== code) };
            }
            return l;
        }));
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
        // Init with Merge Override
        fetchAllIndicatorsMetadata().then(list => {
            if (list.length) {
                // FORCE LOCAL OVERRIDE
                const mergedData = list.map((dbItem: MacroIndicator) => {
                    let localItem = null;
                    for (const cat of MENU_STRUCTURE) {
                        const found = cat.items.find(i => i.code === dbItem.code);
                        if (found) {
                            // Ensure we use the clean category name from local config, normalized
                            localItem = { ...found, category: cat.category.toUpperCase() };
                            break;
                        }
                    }
                    if (localItem) return { ...dbItem, ...localItem };
                    // If no local override, uppercase the DB category to match normalization
                    return { ...dbItem, category: (dbItem.category || 'GERAL').toUpperCase() };
                });
                setIndicatorsList(mergedData);
            }
        });
    }, []);

    // Close line menu on outside click


    // Load favorites data
    useEffect(() => {
        const loadFavoritesData = async () => {
            if (allFavoriteCodes.length === 0) return;

            const newData: Record<number, any> = {};
            // Using a simple delay to prevent request flooding if user toggles quickly
            const uniqueCodes = allFavoriteCodes; // already unique from useMemo

            for (const code of uniqueCodes) {
                if (favoritesData[code]) continue; // cache check
                try {
                    const data = await fetchIndicatorData(code, 'mensal');
                    if (data && data.length > 0) {
                        const sorted = data.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
                        const lastPoint = sorted[sorted.length - 1];

                        newData[code] = {
                            value: typeof lastPoint.value === 'number' ? lastPoint.value : parseFloat(lastPoint.value),
                            yoy: lastPoint.yoy,
                            acum_12m: lastPoint.acum_12m
                        };
                    }
                } catch (e) {
                    console.error(`Error loading fav ${code}`, e);
                }
            }

            if (Object.keys(newData).length > 0) {
                setFavoritesData(prev => ({ ...prev, ...newData }));
            }
        };

        loadFavoritesData();
    }, [allFavoriteCodes]);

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

        // Helper: Calculate consistent decimal places for axis labels
        const getDecimalPlaces = (values: number[]): number => {
            if (values.length === 0) return 2;
            const range = Math.max(...values) - Math.min(...values);
            if (range === 0) return 2;
            if (range < 0.1) return 4;
            if (range < 1) return 3;
            if (range < 10) return 2;
            if (range < 100) return 1;
            return 0;
        };

        // Get values for main axis
        const mainValues = mainData
            .filter(d => d[viewMode] !== undefined && d[viewMode] !== null)
            .map(d => viewMode === 'value' ? d.value : d[viewMode]);
        const mainDecimals = getDecimalPlaces(mainValues);

        // Formatter with consistent decimals
        const formatAxisValue = (value: number, decimals: number) =>
            value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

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
                left: CHART_GRID.left,
                right: hasSecondarySeries ? CHART_GRID.right_double : CHART_GRID.right_single,
                top: CHART_GRID.top,
                bottom: CHART_GRID.bottom,
                containLabel: false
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
                    offset: 0,
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: {
                        color: chartSettings.textColor,
                        fontSize: 11,
                        fontFamily: 'Inter, system-ui',
                        formatter: (value: number) => formatAxisValue(value, mainDecimals)
                    },
                    splitLine: {
                        show: chartSettings.showGrid,
                        lineStyle: { color: chartSettings.gridColor, type: 'dashed' }
                    },
                    scale: true,
                    // Apply Y-axis scale factor
                    min: (value: { min: number; max: number }) => {
                        const range = value.max - value.min;
                        const center = (value.max + value.min) / 2;
                        const scaledRange = range / yAxisScale;
                        return center - scaledRange / 2;
                    },
                    max: (value: { min: number; max: number }) => {
                        const range = value.max - value.min;
                        const center = (value.max + value.min) / 2;
                        const scaledRange = range / yAxisScale;
                        return center + scaledRange / 2;
                    }
                },
                {
                    type: 'value',
                    position: 'right',
                    offset: hasSecondarySeries ? 60 : 0,
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: {
                        show: hasSecondarySeries,
                        color: '#f97316',
                        fontSize: 11,
                        fontFamily: 'Inter, system-ui',
                        formatter: (value: number) => formatAxisValue(value, 2)
                    },
                    splitLine: { show: false },
                    scale: true
                }
            ],
            dataZoom: [
                // X-AXIS: Inside zoom (scroll wheel + drag)
                {
                    type: 'inside',
                    xAxisIndex: 0,
                    start: zoomRange.start,
                    end: zoomRange.end,
                    minValueSpan: 7 * 24 * 3600 * 1000,
                    zoomOnMouseWheel: true,
                    moveOnMouseMove: true,
                    moveOnMouseWheel: false,
                    preventDefaultMouseMove: false
                },
                // Y-AXIS: Inside only (no slider - behavior was confusing)
                {
                    type: 'inside',
                    yAxisIndex: 0,
                    zoomOnMouseWheel: false,
                    moveOnMouseMove: false,
                    orient: 'vertical',
                    filterMode: 'none',
                    preventDefaultMouseMove: false
                }
            ],
            series
        };
    }, [mainData, activeIndicators, chartType, showRecessions, recessionClusters, selectedIndicator, zoomRange, chartSettings, viewMode, yAxisScale, y2AxisScale]);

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
                favoriteLists={favoriteLists}
                onToggleFavorite={(code, listId) => {
                    const listIndex = favoriteLists.findIndex(l => l.id === listId);
                    if (listIndex === -1) return;

                    const list = favoriteLists[listIndex];
                    const isFav = list.indicators.includes(code);

                    setFavoriteLists(prev => {
                        const newState = [...prev];
                        if (isFav) {
                            // Remove from this list
                            newState[listIndex] = { ...list, indicators: list.indicators.filter(c => c !== code) };
                        } else {
                            // Add to this list
                            newState[listIndex] = { ...list, indicators: [...list.indicators, code] };
                        }
                        return newState;
                    });
                }}
                mode={searchMode}
                targetListId={targetListId}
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

            {/* Modal Renomear Lista */}
            {showRenameModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl p-6 w-80 animate-in fade-in zoom-in-95 duration-200">
                        <h3 className="text-lg font-bold text-white mb-4">Renomear Lista</h3>
                        <input
                            type="text"
                            value={renameListValue}
                            onChange={(e) => setRenameListValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') confirmRenameList();
                                if (e.key === 'Escape') cancelRenameList();
                            }}
                            placeholder="Nome da lista..."
                            className="w-full px-4 py-3 bg-zinc-800 border border-zinc-600 rounded-lg text-white text-sm font-medium placeholder-zinc-500 outline-none focus:border-emerald-500 transition-colors"
                            autoFocus
                        />
                        <div className="flex gap-3 mt-5">
                            <button
                                onClick={cancelRenameList}
                                className="flex-1 px-4 py-2.5 text-sm font-medium text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmRenameList}
                                className="flex-1 px-4 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
                            >
                                Salvar
                            </button>
                        </div>
                    </div>
                </div>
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

                {/* Color indicator */}
                {drawingElements.length > 0 && (
                    <div
                        className="w-9 h-9 flex items-center justify-center"
                        title={`${drawingElements.length} desenhos`}
                    >
                        <div className="w-4 h-4 rounded border-2 border-zinc-600" style={{ backgroundColor: drawingColor }} />
                    </div>
                )}

                <button
                    onClick={handleClearDrawings}
                    disabled={drawingElements.length === 0}
                    title="Limpar desenhos"
                    className={`w-9 h-9 flex items-center justify-center rounded transition-colors ${drawingElements.length > 0
                        ? 'text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10'
                        : 'text-zinc-700 cursor-not-allowed'
                        }`}
                >
                    <Trash2 size={18} />
                </button>
                <button
                    onClick={() => {
                        if (drawingElements.length > 0) {
                            setDrawingElements(prev => prev.slice(0, -1));
                        }
                    }}
                    disabled={drawingElements.length === 0}
                    title="Desfazer"
                    className={`w-9 h-9 flex items-center justify-center rounded transition-colors ${drawingElements.length > 0
                        ? 'text-zinc-500 hover:text-white hover:bg-zinc-800'
                        : 'text-zinc-700 cursor-not-allowed'
                        }`}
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
                    {/* Back Button */}
                    {onBack && (
                        <div className="flex items-center gap-2 mr-2 border-r border-zinc-800 pr-2">
                            <button
                                onClick={onBack}
                                className="w-7 h-7 flex items-center justify-center rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-all"
                                title="Voltar"
                            >
                                <ChevronLeft size={16} />
                            </button>
                        </div>
                    )}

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
                                <option value="mom">{selectedIndicator && QUARTERLY_TICKERS.includes(selectedIndicator.code) ? 'QoQ %' : 'MoM %'}</option>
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

                    {/* Drawing Overlay */}
                    {chartDimensions.width > 0 && chartDimensions.height > 0 && selectedTool !== 'cursor' && selectedTool !== 'crosshair' && (
                        <DrawingOverlay
                            width={chartDimensions.width}
                            height={chartDimensions.height}
                            activeTool={getDrawingTool(selectedTool)}
                            elements={drawingElements}
                            onElementsChange={setDrawingElements}
                            onToolComplete={() => setSelectedTool('cursor')}
                            selectedId={selectedDrawing}
                            onSelect={setSelectedDrawing}
                            strokeColor={drawingColor}
                            strokeWidth={drawingWidth}
                        />
                    )}

                    {/* Drawing Overlay for selection mode */}
                    {chartDimensions.width > 0 && drawingElements.length > 0 && selectedTool === 'cursor' && (
                        <DrawingOverlay
                            width={chartDimensions.width}
                            height={chartDimensions.height}
                            activeTool="select"
                            elements={drawingElements}
                            onElementsChange={setDrawingElements}
                            selectedId={selectedDrawing}
                            onSelect={setSelectedDrawing}
                            strokeColor={drawingColor}
                            strokeWidth={drawingWidth}
                        />
                    )}

                    {/* Watermark Logo - positioned above X-axis */}
                    <div className="absolute bottom-[45px] left-4 z-10 pointer-events-none opacity-80">
                        <Logo height={24} />
                    </div>

                    {/* ================================================================ */}
                    {/* ZOOM CONTROLS - Compact & Precisely Aligned */}
                    {/* Small buttons centered with price scale numbers */}
                    {/* ================================================================ */}

                    {/* PRIMARY Y-AXIS ZOOM CONTROLS */}
                    {/* (+) Button - Just ABOVE the topmost price number, centered with scale */}
                    <button
                        onClick={handleYAxisZoomIn}
                        title="Ampliar eixo Y"
                        className="absolute z-20 w-5 h-5 flex items-center justify-center bg-zinc-800/90 border border-zinc-600/50 rounded-sm text-zinc-400 hover:text-white hover:bg-zinc-600 transition-all duration-100 active:scale-90 text-xs font-medium"
                        style={{
                            top: CHART_GRID.top - 35,  // Increased distance from scale (moved up)
                            // Align with comma: shifted slightly more left (-8px) for top number "3,0" 
                            right: activeIndicators.length > 0
                                ? CHART_GRID.right_double / 2 + CHART_GRID.right_single / 2 - 8
                                : CHART_GRID.right_single / 2 - 8
                        }}
                    >
                        +
                    </button>

                    {/* (-) Button - Just BELOW the bottommost price number, centered with scale */}
                    <button
                        onClick={handleYAxisZoomOut}
                        title="Reduzir eixo Y"
                        className="absolute z-20 w-5 h-5 flex items-center justify-center bg-zinc-800/90 border border-zinc-600/50 rounded-sm text-zinc-400 hover:text-white hover:bg-zinc-600 transition-all duration-100 active:scale-90 text-xs font-medium"
                        style={{
                            bottom: CHART_GRID.bottom - 35,  // Increased distance from scale (moved down)
                            // Align with comma: kept at -5px as user confirmed it's correct for "-0,7"
                            right: activeIndicators.length > 0
                                ? CHART_GRID.right_double / 2 + CHART_GRID.right_single / 2 - 5
                                : CHART_GRID.right_single / 2 - 5
                        }}
                    >
                        −
                    </button>

                    {/* SECONDARY Y2-AXIS ZOOM CONTROLS (only when comparisons active) */}
                    {activeIndicators.length > 0 && (
                        <>
                            {/* (+) Button - Centered with secondary axis, above price numbers */}
                            <button
                                onClick={handleY2AxisZoomIn}
                                title="Ampliar eixo Y secundário"
                                className="absolute z-20 w-5 h-5 flex items-center justify-center bg-zinc-800/90 border border-orange-500/50 rounded-sm text-orange-400 hover:text-orange-300 hover:bg-orange-500/30 transition-all duration-100 active:scale-90 text-xs font-medium"
                                style={{
                                    top: CHART_GRID.top - 22,
                                    right: CHART_GRID.right_single / 2 - 5  // Center on comma of rightmost axis labels
                                }}
                            >
                                +
                            </button>

                            {/* (-) Button - Centered with secondary axis, below price numbers */}
                            <button
                                onClick={handleY2AxisZoomOut}
                                title="Reduzir eixo Y secundário"
                                className="absolute z-20 w-5 h-5 flex items-center justify-center bg-zinc-800/90 border border-orange-500/50 rounded-sm text-orange-400 hover:text-orange-300 hover:bg-orange-500/30 transition-all duration-100 active:scale-90 text-xs font-medium"
                                style={{
                                    bottom: CHART_GRID.bottom - 22,
                                    right: CHART_GRID.right_single / 2 - 5
                                }}
                            >
                                −
                            </button>
                        </>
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

                        <div className="w-px h-3 bg-zinc-800 mx-1" />

                        <div className="relative">
                            <button
                                onClick={() => setShowDatePicker(!showDatePicker)}
                                className={`flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${showDatePicker ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}
                            >
                                <Calendar size={12} />
                                <span>Personalizado</span>
                            </button>

                            {/* Date Picker Popover */}
                            {showDatePicker && (
                                <div className="absolute bottom-full left-0 mb-2 p-3 bg-[#18181b] border border-zinc-700 rounded shadow-xl min-w-[200px] z-50">
                                    <h4 className="text-xs font-bold text-zinc-400 mb-2">Período Personalizado</h4>
                                    <div className="space-y-2">
                                        <div>
                                            <label className="text-[10px] text-zinc-500 block mb-0.5">Data Início</label>
                                            <input
                                                type="date"
                                                className="w-full bg-[#09090b] border border-zinc-700 rounded px-2 py-1 text-xs text-white"
                                                value={dateRangeValues.start}
                                                onChange={(e) => setDateRangeValues(prev => ({ ...prev, start: e.target.value }))}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-zinc-500 block mb-0.5">Data Fim</label>
                                            <input
                                                type="date"
                                                className="w-full bg-[#09090b] border border-zinc-700 rounded px-2 py-1 text-xs text-white"
                                                value={dateRangeValues.end}
                                                onChange={(e) => setDateRangeValues(prev => ({ ...prev, end: e.target.value }))}
                                            />
                                        </div>
                                        <button
                                            onClick={() => {
                                                if (mainData.length > 0 && dateRangeValues.start && dateRangeValues.end) {
                                                    const start = new Date(dateRangeValues.start);
                                                    const end = new Date(dateRangeValues.end);

                                                    const startIndex = mainData.findIndex(d => new Date(d.time) >= start);
                                                    const endIndex = mainData.findIndex(d => new Date(d.time) >= end);

                                                    const effectiveEndIndex = endIndex === -1 ? mainData.length - 1 : endIndex;

                                                    if (startIndex !== -1) {
                                                        const startPercent = (startIndex / mainData.length) * 100;
                                                        const endPercent = (effectiveEndIndex / mainData.length) * 100;
                                                        setZoomRange({ start: startPercent, end: endPercent });
                                                        setSelectedTimeframe('Custom');
                                                        setShowDatePicker(false);
                                                    }
                                                }
                                            }}
                                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-1.5 rounded mt-1"
                                        >
                                            Aplicar
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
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
            {/* RIGHT SIDEBAR - Favorites & Alerts */}
            {/* ================================================================ */}
            {
                showWatchlist && (
                    <div className="w-[300px] bg-[#0c0c0e] border-l border-zinc-800 flex flex-col shrink-0">
                        {/* Tabs */}
                        <div className="flex border-b border-zinc-800">
                            <button
                                onClick={() => setActiveSidebarTab('favorites')}
                                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeSidebarTab === 'favorites' ? 'text-white border-b-2 border-emerald-500 bg-zinc-900/50' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                Favoritos
                            </button>
                            <button
                                onClick={() => setActiveSidebarTab('alerts')}
                                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeSidebarTab === 'alerts' ? 'text-white border-b-2 border-emerald-500 bg-zinc-900/50' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                Alertas
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            {activeSidebarTab === 'favorites' ? (
                                <div className="flex flex-col">
                                    {favoriteLists.map(list => (
                                        <div key={list.id} className="border-b border-zinc-800/50">
                                            {/* List Header */}
                                            <div className="flex items-center justify-between px-3 py-2 bg-[#141417] hover:bg-[#1a1a1e] cursor-pointer group"
                                                onClick={() => toggleListCollapse(list.id)}>
                                                <div className="flex items-center gap-2">
                                                    <ChevronDown size={14} className={`text-zinc-500 transition-transform ${list.isCollapsed ? '-rotate-90' : ''}`} />
                                                    <span className="text-xs font-bold text-zinc-300">{list.name}</span>
                                                    <span className="text-[10px] text-zinc-600">({list.indicators.length})</span>
                                                </div>
                                                {/* Actions */}
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleRenameList(list.id); }}
                                                        className="text-zinc-500 hover:text-blue-400"
                                                        title="Renomear"
                                                    >
                                                        <PenLine size={12} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setTargetListId(list.id);
                                                            setSearchMode('main');
                                                            setShowSearchModal(true);
                                                        }}
                                                        className="text-zinc-500 hover:text-emerald-500"
                                                        title="Adicionar Item"
                                                    >
                                                        <Plus size={12} />
                                                    </button>
                                                    {!list.isDefault && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDeleteList(list.id); }}
                                                            className="text-zinc-500 hover:text-rose-500"
                                                            title="Excluir"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* List Content */}
                                            {!list.isCollapsed && (
                                                <div>
                                                    {list.indicators.length > 0 && (
                                                        <div className="grid grid-cols-5 gap-1 px-2 py-1.5 text-[9px] text-zinc-600 uppercase border-b border-zinc-800/30 bg-[#0c0c0e]">
                                                            <span className="col-span-2">Símbolo</span>
                                                            <span className="text-right">Valor</span>
                                                            <span className="text-right">YoY</span>
                                                            <span className="text-right">12M</span>
                                                        </div>
                                                    )}

                                                    {list.indicators.map(code => {
                                                        const ind = indicatorsList.find(i => i.code === code);
                                                        const data = favoritesData[code];

                                                        if (!ind) return null;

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
                                                            <div
                                                                className={`grid grid-cols-5 gap-1 px-2 py-2 text-[10px] hover:bg-zinc-800/50 transition-colors cursor-pointer border-b border-zinc-800/20 last:border-0 relative group ${selectedIndicator?.code === code ? 'bg-emerald-500/10 border-l-2 border-emerald-500 pl-[6px]' : ''}`}
                                                                onClick={() => {
                                                                    setSelectedIndicator(ind);
                                                                    loadMainData(ind);
                                                                }}
                                                            >
                                                                <span className="col-span-2 text-left truncate text-zinc-300 font-medium">
                                                                    {ind.label.substring(0, 15)}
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

                                                                {/* Remove Item Button */}
                                                                <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#141417] pl-2">
                                                                    <button
                                                                        onClick={(e) => { e.stopPropagation(); handleRemoveFromList(list.id, code); }}
                                                                        className="text-zinc-600 hover:text-rose-500 p-1"
                                                                        title="Remover da lista"
                                                                    >
                                                                        <X size={12} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                    {list.indicators.length === 0 && (
                                                        <div className="p-3 text-center text-zinc-700 text-[10px] italic">
                                                            Lista vazia
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    <button
                                        onClick={handleCreateList}
                                        className="m-3 py-2 border border-dashed border-zinc-700 rounded text-xs text-zinc-500 hover:text-zinc-300 hover:border-zinc-500 transition-all flex items-center justify-center gap-2"
                                    >
                                        <Plus size={14} /> Nova Lista
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col p-2 space-y-3">
                                    {alerts.length === 0 ? (
                                        <div className="p-4 flex flex-col items-center justify-center text-zinc-500 h-[150px] border border-dashed border-zinc-800 rounded">
                                            <Target size={24} className="mb-2 opacity-50" />
                                            <span className="text-[10px]">Nenhum alerta ativo</span>
                                        </div>
                                    ) : (
                                        alerts.map(alert => {
                                            const ind = indicatorsList.find(i => i.code === alert.indicatorCode);
                                            const currentVal = favoritesData[alert.indicatorCode]?.value;
                                            return (
                                                <div key={alert.id} className="bg-[#141417] border border-zinc-800 rounded p-2 text-xs relative group">
                                                    <div className="flex justify-between items-start mb-1">
                                                        <span className="text-zinc-300 font-bold truncate pr-4">{ind?.label || alert.indicatorCode}</span>
                                                        <button onClick={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))} className="text-zinc-600 hover:text-rose-500"><X size={12} /></button>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                                                        <span className={`px-1.5 py-0.5 rounded ${alert.type === 'above' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                                            {alert.type === 'above' ? 'Acima de' : 'Abaixo de'} {alert.value}
                                                        </span>
                                                        <span>Atual: {currentVal !== undefined ? currentVal : '--'}</span>
                                                    </div>
                                                    {alert.triggered && (
                                                        <div className="mt-1 text-[9px] text-yellow-500 flex items-center gap-1">
                                                            <Clock size={9} /> Disparado!
                                                            <button
                                                                onClick={() => setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, triggered: false } : a))}
                                                                className="ml-auto underline hover:text-yellow-400"
                                                            >
                                                                Resetar
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}

                                    <button
                                        onClick={() => setShowCreateAlertModal(true)}
                                        className="mt-2 w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-medium transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Plus size={14} /> Criar Alerta
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )
            }

            {/* Create Alert Modal (Simple Overlay) */}
            {
                showCreateAlertModal && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm">
                        <div className="bg-[#18181b] border border-zinc-700 rounded-lg p-4 w-[300px] shadow-2xl">
                            <h3 className="text-sm font-bold text-white mb-4">Novo Alerta</h3>

                            <label className="text-[10px] text-zinc-500 uppercase font-bold block mb-1">Ativo</label>
                            <select
                                className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs text-white mb-3 focus:border-emerald-500 outline-none"
                                value={newAlertParams.code}
                                onChange={(e) => setNewAlertParams(prev => ({ ...prev, code: Number(e.target.value) }))}
                            >
                                <option value={0}>Selecione...</option>
                                {favoriteIndicators.map(i => (
                                    <option key={i.code} value={i.code}>{i.label}</option>
                                ))}
                            </select>

                            <label className="text-[10px] text-zinc-500 uppercase font-bold block mb-1">Condição</label>
                            <div className="flex gap-2 mb-3">
                                <button
                                    onClick={() => setNewAlertParams(prev => ({ ...prev, type: 'above' }))}
                                    className={`flex-1 py-1.5 rounded text-xs border ${newAlertParams.type === 'above' ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500' : 'bg-zinc-900 text-zinc-500 border-zinc-800'}`}
                                >Acima de</button>
                                <button
                                    onClick={() => setNewAlertParams(prev => ({ ...prev, type: 'below' }))}
                                    className={`flex-1 py-1.5 rounded text-xs border ${newAlertParams.type === 'below' ? 'bg-rose-500/20 text-rose-500 border-rose-500' : 'bg-zinc-900 text-zinc-500 border-zinc-800'}`}
                                >Abaixo de</button>
                            </div>

                            <label className="text-[10px] text-zinc-500 uppercase font-bold block mb-1">Valor</label>
                            <input
                                type="number"
                                className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs text-white mb-4 focus:border-emerald-500 outline-none"
                                value={newAlertParams.value}
                                onChange={(e) => setNewAlertParams(prev => ({ ...prev, value: e.target.value }))}
                                placeholder="0.00"
                            />

                            <div className="flex justify-end gap-2">
                                <button onClick={() => setShowCreateAlertModal(false)} className="px-3 py-1.5 text-xs text-zinc-500 hover:text-white">Cancelar</button>
                                <button
                                    onClick={() => {
                                        if (newAlertParams.code === 0 || !newAlertParams.value) return;
                                        setAlerts(prev => [...prev, {
                                            id: crypto.randomUUID(),
                                            indicatorCode: newAlertParams.code,
                                            type: newAlertParams.type,
                                            value: Number(newAlertParams.value),
                                            active: true,
                                            triggered: false
                                        }]);
                                        setShowCreateAlertModal(false);
                                    }}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs"
                                >
                                    Criar
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Create List Modal */}
            {showCreateListModal && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#18181b] border border-zinc-700 rounded-lg p-4 w-[280px] shadow-2xl">
                        <h3 className="text-sm font-bold text-white mb-3">Nova Lista</h3>
                        <input
                            type="text"
                            placeholder="Nome da lista (Ex: Câmbio)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs text-white mb-4 focus:border-emerald-500 outline-none"
                            value={newListName}
                            onChange={(e) => setNewListName(e.target.value)}
                            autoFocus
                        />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setShowCreateListModal(false)} className="px-3 py-1.5 text-xs text-zinc-500 hover:text-white">Cancelar</button>
                            <button
                                onClick={confirmCreateList}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold"
                            >
                                Criar Lista
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Global Notification Toast */}
            {
                notification && (
                    <div className={`fixed top-4 right-4 z-[120] px-4 py-3 rounded shadow-xl border flex items-center gap-3 animate-in fade-in slide-in-from-top-4 ${notification.type === 'alert' ? 'bg-rose-500/10 border-rose-500/50 text-rose-200' : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-200'}`}>
                        {notification.type === 'alert' ? <Target size={18} /> : <div className="w-2 h-2 rounded-full bg-current" />}
                        <span className="text-xs font-bold">{notification.message}</span>
                    </div>
                )
            }
        </div >
    );
};


