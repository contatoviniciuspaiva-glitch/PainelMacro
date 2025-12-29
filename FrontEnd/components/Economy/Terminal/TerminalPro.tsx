
import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { Monitor, Grid, Check, RefreshCw, Palette, Trash2, X, AlertTriangle, Type, Droplet, TrendingUp, Activity, MoreHorizontal, Layers, Layout, MousePointer2, Maximize2, Eye, EyeOff, RotateCcw, Settings, Table, Download, ChevronUp, ChevronDown, Calculator, Menu, FileText, Share2, HelpCircle, Command } from 'lucide-react';
import { TopToolbar } from './TopToolbar';
import { LeftDrawingToolbar } from './LeftDrawingToolbar';
import { RightSidebar } from './RightSidebar';
import { IndicatorsModal } from './IndicatorsModal';
import { AssetSearchModal } from './AssetSearchModal';
import { TerminalSettingsModal, TerminalConfig } from './TerminalSettingsModal';
import { Logo } from '../../Layout/Logo';
import { fetchIndicatorData, fetchAllIndicatorsMetadata, fetchRecessions, getRecessionClusters } from '../../../services/api';
import { MacroIndicator, MENU_STRUCTURE } from '../../../config/indicators';
import { ProjectionSimulator } from '../ProjectionSimulator';

export interface ActiveIndicator {
    name: string;
    label: string;
    paneId: string;
    color: string;
    seriesType?: 'normal' | 'price';
    code?: number;
    lineWidth?: number;
    lineStyle?: number;
    internalId: string;
    scaleId?: string;
    rawData?: any[];
    allowedViews?: string[];
    unit?: string;
    data?: any[];
}

const COMPARE_COLORS = ['#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899', '#84cc16', '#3b82f6'];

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

const initialTheme: TerminalConfig = {
    bgColor: '#09090b',
    gridColor: '#18181b',
    textColor: '#71717a',
    showWatermark: true,
    showRecessions: false,
    recessionColor: '#ff5050',
    scaleType: 'normal',
    precision: 2,
    showGrid: true
};

// --- SUB-COMPONENTS ---

const TerminalMenuBar = () => (
    <div className="h-8 bg-[#0c0c0e] border-b border-zinc-800 flex items-center justify-between px-3 text-[11px] text-zinc-400 select-none">
        <div className="flex items-center gap-1">
            <div className="flex items-center gap-2 pr-3 border-r border-zinc-800 mr-2">
                <Menu size={14} className="text-zinc-500" />
                <span className="font-bold text-zinc-200">PainelMacro</span>
            </div>
            {['Arquivo', 'Editar', 'Exibir', 'Inserir', 'Formatar', 'Ferramentas', 'Ajuda'].map(item => (
                <button key={item} className="px-2 py-1 hover:bg-zinc-800 hover:text-white rounded transition-colors cursor-default">
                    {item}
                </button>
            ))}
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-zinc-500">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <span>Conectado</span>
            </div>
            <span className="font-mono">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
    </div>
);

const ChartLegend: React.FC<{
    mainIndicator: MacroIndicator | null;
    activeIndicators: ActiveIndicator[];
    crosshairValue: string | null;
}> = ({ mainIndicator, activeIndicators, crosshairValue }) => {
    if (!mainIndicator) return null;

    const displayValue = crosshairValue || '---';

    return (
        <div className="absolute top-0 left-0 right-0 z-[30] pointer-events-none flex flex-col">
            {/* Status Line Bar */}
            <div className="flex items-center gap-4 px-3 py-1.5 bg-zinc-900/80 border-b border-zinc-800/50 backdrop-blur-sm text-[10px] font-mono text-zinc-400">
                <span className="font-bold text-emerald-500 uppercase tracking-wider">{mainIndicator.label}</span>
                <span className="flex gap-1">
                    <span className="text-zinc-500">VAL:</span>
                    <span className={`font-bold ${displayValue !== '---' ? 'text-white' : ''}`}>{displayValue}</span>
                </span>
            </div>

            {/* Float Legend for Comparisons */}
            <div className="p-3 flex flex-col gap-1">
                {activeIndicators.map((ai, idx) => (
                    <div key={idx} className="flex items-center gap-2 px-2 py-1 rounded bg-black/60 backdrop-blur-[1px] border border-zinc-800/50 shadow-sm w-fit animate-in fade-in slide-in-from-left-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ai.color }}></div>
                        <span className="text-[10px] font-bold text-zinc-300 shadow-black drop-shadow-md">{ai.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

interface TerminalProProps {
    onBack?: () => void;
    initialIndicator?: MacroIndicator | null;
}

export const TerminalPro: React.FC<TerminalProProps> = ({ onBack, initialIndicator }) => {
    const chartRef = useRef<ReactECharts>(null);

    const [mainData, setMainData] = useState<any[]>([]);
    const [mainDataRaw, setMainDataRaw] = useState<any[]>([]);
    const [activeIndicators, setActiveIndicators] = useState<ActiveIndicator[]>([]);
    const [themeConfig, setThemeConfig] = useState<TerminalConfig>(initialTheme);

    // Recession data
    const [recessionClusters, setRecessionClusters] = useState<any[]>([]);
    const [showRecessions, setShowRecessions] = useState(false);

    // UI States
    const [showIndicatorsModal, setShowIndicatorsModal] = useState(false);
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [showRightSidebar, setShowRightSidebar] = useState(true);
    const [searchMode, setSearchMode] = useState<'main' | 'compare'>('main');
    const [activeChartType, setActiveChartType] = useState('area');
    const [showSettingsModal, setShowSettingsModal] = useState(false);

    const [showTable, setShowTable] = useState(true);
    const [showProjectionModal, setShowProjectionModal] = useState(false);

    const [analysisMode, setAnalysisMode] = useState('value');
    const [selectedIndicator, setSelectedIndicator] = useState<MacroIndicator | null>(null);
    const [indicatorsList, setIndicatorsList] = useState<MacroIndicator[]>([]);
    const [favorites, setFavorites] = useState<number[]>([433, 4189]);
    const [dataError, setDataError] = useState(false);
    const [loading, setLoading] = useState(false);
    const [crosshairValue, setCrosshairValue] = useState<string | null>(null);
    const [drawingTool, setDrawingTool] = useState<string>('cursor');

    // Computed Values
    const favoriteIndicators = useMemo(() => {
        return indicatorsList.filter(ind => favorites.includes(ind.code));
    }, [indicatorsList, favorites]);

    const loadMainData = async (ind: MacroIndicator) => {
        setLoading(true);
        setDataError(false);
        setShowTable(true);
        setActiveIndicators([]);
        setRecessionClusters([]);
        setShowRecessions(false);

        try {
            const rawData = await fetchIndicatorData(ind.code, 'mensal');
            if (!rawData || rawData.length === 0) {
                setDataError(true);
                setLoading(false);
                return;
            }
            setMainDataRaw(rawData);

            const modeToUse = (ind.defaultView && ['YOY', 'MOM', '12M'].includes(ind.defaultView))
                ? ind.defaultView.toLowerCase() === '12m' ? 'acum_12m' : ind.defaultView.toLowerCase()
                : 'value';
            setAnalysisMode(modeToUse);

            const formattedData = rawData
                .map((d: any) => ({
                    time: d.date,
                    value: d[modeToUse] !== undefined ? parseFloat(d[modeToUse]) : parseFloat(d.value)
                }))
                .filter((d: any) => !isNaN(d.value))
                .sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());

            setMainData(formattedData);
        } catch (e) {
            console.error(e);
            setDataError(true);
        } finally {
            setLoading(false);
        }
    };

    const handleAddComparison = async (indicator: MacroIndicator, mode: 'merge' | 'new_price' | 'new_pane' = 'merge') => {
        setLoading(true);
        try {
            const rawData = await fetchIndicatorData(indicator.code, 'mensal');
            const formattedData = rawData
                .map((d: any) => ({ time: d.date, value: d[analysisMode] ?? d.value }))
                .sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());

            const color = COMPARE_COLORS[activeIndicators.length % COMPARE_COLORS.length];

            setActiveIndicators(prev => [...prev, {
                name: indicator.label,
                label: indicator.label,
                code: indicator.code,
                paneId: 'main',
                color,
                internalId: `comp-${Date.now()}`,
                data: formattedData
            }]);
            setShowSearchModal(false);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    // Init
    useEffect(() => {
        const target = initialIndicator || {
            code: 433,
            label: 'IPCA (Oficial)',
            unit: '%',
            defaultView: 'YOY',
            allowedViews: ['MENSAL'],
            category: 'INFLAÇÃO'
        } as MacroIndicator;

        setSelectedIndicator(target);
        loadMainData(target);
        fetchAllIndicatorsMetadata().then(list => { if (list.length) setIndicatorsList(list); });
    }, []);

    const handleSelectTool = (tool: string) => {
        setDrawingTool(tool);
    };

    const handleDownloadCSV = () => {
        if (!mainDataRaw || mainDataRaw.length === 0) return;
        const headers = ['Data', 'Valor Original', 'MoM %', 'YoY %', '12 Meses %'];
        const csvContent = "data:text/csv;charset=utf-8," + [
            headers.join(','),
            ...mainDataRaw.slice().reverse().map(r => [r.date, r.value, r.mom, r.yoy, r.acum_12m].join(','))
        ].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `${selectedIndicator?.label}_data.csv`);
        document.body.appendChild(link);
        link.click();
    };

    // ECharts Options
    const chartOptions = useMemo(() => {
        if (mainData.length === 0) return {};

        // Build series
        const series: any[] = [];
        const mainColor = '#10B981';

        // Main series
        if (activeChartType === 'bar') {
            series.push({
                name: selectedIndicator?.label || 'Principal',
                type: 'bar',
                data: mainData.map(d => [d.time, d.value]),
                itemStyle: { color: mainColor },
                barWidth: '60%'
            });
        } else {
            series.push({
                name: selectedIndicator?.label || 'Principal',
                type: 'line',
                data: mainData.map(d => [d.time, d.value]),
                lineStyle: { color: mainColor, width: 2 },
                itemStyle: { color: mainColor },
                showSymbol: false,
                areaStyle: activeChartType === 'area' ? {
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

        // Comparison series
        activeIndicators.forEach((ai) => {
            if (ai.data) {
                series.push({
                    name: ai.label,
                    type: 'line',
                    data: ai.data.map((d: any) => [d.time, d.value]),
                    lineStyle: { color: ai.color, width: 2 },
                    itemStyle: { color: ai.color },
                    showSymbol: false
                });
            }
        });

        // Recession markArea
        const markAreaData: any[] = [];
        if (showRecessions && recessionClusters.length > 0) {
            recessionClusters.forEach((cluster: any) => {
                markAreaData.push([
                    { xAxis: cluster.start, itemStyle: { color: 'rgba(255, 80, 80, 0.12)' } },
                    { xAxis: cluster.end }
                ]);
            });
            if (series[0]) {
                series[0].markArea = {
                    silent: true,
                    data: markAreaData
                };
            }
        }

        // Find start index for 2000
        const startFrom2000Index = mainData.findIndex(d => d.time >= '2000-01-01');
        const startPercent = startFrom2000Index > 0 ? (startFrom2000Index / mainData.length) * 100 : 0;

        return {
            backgroundColor: themeConfig.bgColor,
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
                        html += `<div style="display: flex; align-items: center; gap: 6px;">
                          <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};"></span>
                          <span>${p.seriesName}:</span>
                          <span style="font-weight: 600; color: #fff;">${p.value[1]?.toFixed(2) || '--'}</span>
                      </div>`;
                    });
                    html += '</div>';
                    return html;
                }
            },
            legend: {
                show: activeIndicators.length > 0,
                top: 40,
                right: 10,
                orient: 'vertical',
                textStyle: { color: '#71717a', fontSize: 10 },
                icon: 'circle',
                itemWidth: 8,
                itemHeight: 8
            },
            grid: {
                left: 10,
                right: activeIndicators.length > 0 ? 150 : 60,
                top: 50,
                bottom: 60,
                containLabel: true
            },
            xAxis: {
                type: 'time',
                axisLine: { lineStyle: { color: '#27272a' } },
                axisTick: { lineStyle: { color: '#27272a' } },
                axisLabel: {
                    color: themeConfig.textColor,
                    fontSize: 10,
                    fontFamily: 'Inter',
                    formatter: (value: number) => new Date(value).getFullYear().toString()
                },
                splitLine: { show: false }
            },
            yAxis: {
                type: themeConfig.scaleType === 'log' ? 'log' : 'value',
                position: 'right',
                axisLine: { lineStyle: { color: '#27272a' } },
                axisTick: { show: false },
                axisLabel: {
                    color: themeConfig.textColor,
                    fontSize: 10,
                    fontFamily: 'Inter',
                    formatter: (value: number) => `${value.toFixed(2)}`
                },
                splitLine: {
                    show: themeConfig.showGrid,
                    lineStyle: { color: themeConfig.gridColor, type: 'dashed' }
                }
            },
            dataZoom: [
                {
                    type: 'inside',
                    start: startPercent,
                    end: 100,
                    minValueSpan: 6 * 30 * 24 * 3600 * 1000
                },
                {
                    type: 'slider',
                    show: true,
                    height: 20,
                    bottom: 10,
                    start: startPercent,
                    end: 100,
                    backgroundColor: themeConfig.bgColor,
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
    }, [mainData, activeIndicators, activeChartType, themeConfig, showRecessions, recessionClusters, selectedIndicator]);

    // Handle chart events
    const onChartEvents = useMemo(() => ({
        'mousemove': (params: any) => {
            if (params.value && params.value[1] !== undefined) {
                setCrosshairValue(params.value[1].toFixed(2));
            }
        },
        'mouseout': () => {
            setCrosshairValue(null);
        }
    }), []);

    return (
        <div className="flex flex-col h-full w-full bg-[#09090b] text-zinc-300 font-sans overflow-hidden relative">

            {/* Modals */}
            {showIndicatorsModal && (<IndicatorsModal onClose={() => setShowIndicatorsModal(false)} onSelect={() => { }} />)}
            <AssetSearchModal
                isOpen={showSearchModal}
                onClose={() => setShowSearchModal(false)}
                indicators={indicatorsList}
                onSelect={searchMode === 'main' ? (i) => { setSelectedIndicator(i); loadMainData(i); setShowSearchModal(false); } : handleAddComparison}
                favorites={favorites}
                onToggleFavorite={(code) => setFavorites(prev => prev.includes(code) ? prev.filter(f => f !== code) : [...prev, code])}
                mode={searchMode}
            />
            <TerminalSettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} config={themeConfig} onApply={setThemeConfig} />

            {/* 1. PROFESSIONAL TOP MENU BAR */}
            <TerminalMenuBar />

            {/* 2. HEADER TOOLBAR */}
            <div className="h-10 shrink-0 z-20 bg-[#131722] border-b border-zinc-800">
                <TopToolbar
                    chartInstance={{ current: null }}
                    selectedIndicator={selectedIndicator}
                    activeType={activeChartType}
                    onTypeChange={setActiveChartType}
                    onOpenIndicators={() => setShowIndicatorsModal(true)}
                    onToggleFullscreen={() => setShowRightSidebar(!showRightSidebar)}
                    onBack={onBack}
                    onOpenSearch={() => { setSearchMode('main'); setShowSearchModal(true); }}
                    onOpenCompare={() => { setSearchMode('compare'); setShowSearchModal(true); }}
                    activeAnalysis={analysisMode}
                    onAnalysisChange={setAnalysisMode}
                    activeIndicators={activeIndicators}
                    onDownloadCSV={handleDownloadCSV}
                    onOpenProjection={() => setShowProjectionModal(true)}
                />
            </div>

            <div className="flex flex-1 overflow-hidden relative">
                {/* Left Toolbar */}
                <LeftDrawingToolbar onSelectTool={handleSelectTool} />

                {/* Center Area: Chart + Table (Vertical Split) */}
                <div className="flex-1 flex flex-col min-w-0 bg-[#09090b] relative">

                    {/* CHART AREA */}
                    <div className={`relative border-b border-zinc-800 min-h-0 transition-all duration-300 ${showTable ? 'h-[55%]' : 'flex-1'}`}>

                        <ChartLegend mainIndicator={selectedIndicator} activeIndicators={activeIndicators} crosshairValue={crosshairValue} />

                        {/* Floating Buttons */}
                        <div className="absolute top-10 right-4 flex flex-col gap-2 z-30">
                            <button
                                onClick={() => setShowProjectionModal(true)}
                                className="bg-zinc-800/80 hover:bg-emerald-600/80 text-white px-3 py-1.5 rounded text-xs font-bold flex items-center gap-2 border border-zinc-700 transition-colors backdrop-blur-sm shadow-lg"
                            >
                                <Calculator size={14} /> Simular
                            </button>
                        </div>

                        {!loading && mainData.length > 0 && (
                            <ReactECharts
                                ref={chartRef}
                                option={chartOptions}
                                style={{ width: '100%', height: '100%' }}
                                notMerge={true}
                                lazyUpdate={true}
                                onEvents={onChartEvents}
                            />
                        )}

                        {loading && <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50"><RefreshCw className="animate-spin text-emerald-500" /></div>}
                    </div>

                    {/* DATA TABLE PANEL */}
                    {showTable ? (
                        <div className="h-[45%] border-t border-zinc-800 bg-[#0c0c0e] flex flex-col shrink-0 transition-all shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.3)] z-30">
                            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-[#18181b]">
                                <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                                    <Table size={14} className="text-emerald-500" />
                                    Dados: {selectedIndicator?.label}
                                </h4>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={handleDownloadCSV}
                                        className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-600/30 text-emerald-500 hover:text-emerald-400 rounded text-[10px] font-bold uppercase transition-colors"
                                        title="Baixar CSV"
                                    >
                                        <Download size={12} /> Exportar CSV
                                    </button>
                                    <div className="h-4 w-px bg-zinc-700"></div>
                                    <button onClick={() => setShowTable(false)} className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors" title="Minimizar">
                                        <ChevronDown size={16} />
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 overflow-auto custom-scrollbar bg-[#0e0e10]">
                                <table className="w-full text-left text-xs font-mono">
                                    <thead className="sticky top-0 bg-[#18181b] z-10 text-zinc-500 font-bold uppercase shadow-sm">
                                        <tr>
                                            <th className="px-4 py-2 border-b border-zinc-800 bg-[#18181b]">Data</th>
                                            <th className="px-4 py-2 border-b border-zinc-800 bg-[#18181b] text-right">Valor Original</th>
                                            <th className="px-4 py-2 border-b border-zinc-800 bg-[#18181b] text-right">MoM %</th>
                                            <th className="px-4 py-2 border-b border-zinc-800 bg-[#18181b] text-right">YoY %</th>
                                            <th className="px-4 py-2 border-b border-zinc-800 bg-[#18181b] text-right">12 Meses %</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-800/50">
                                        {[...mainDataRaw].reverse().map((row, idx) => (
                                            <tr key={idx} className="hover:bg-zinc-800/50 transition-colors">
                                                <td className="px-4 py-2 text-zinc-300 border-r border-zinc-800/30">{row.date}</td>
                                                <td className="px-4 py-2 text-right text-emerald-400 font-bold border-r border-zinc-800/30">{row.value?.toLocaleString()}</td>
                                                <td className={`px-4 py-2 text-right ${row.mom >= 0 ? 'text-blue-400' : 'text-rose-400'} border-r border-zinc-800/30`}>{row.mom?.toFixed(2)}%</td>
                                                <td className={`px-4 py-2 text-right ${row.yoy >= 0 ? 'text-blue-400' : 'text-rose-400'} border-r border-zinc-800/30`}>{row.yoy?.toFixed(2)}%</td>
                                                <td className="px-4 py-2 text-right text-zinc-400">{row.acum_12m?.toFixed(2)}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="h-8 border-t border-zinc-800 bg-[#131722] flex items-center justify-between px-3 select-none z-30 shrink-0 cursor-pointer hover:bg-zinc-800 transition-colors" onClick={() => setShowTable(true)}>
                            <div className="flex items-center gap-2">
                                <ChevronUp size={14} className="text-emerald-500" />
                                <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider">Abrir Tabela de Dados</span>
                            </div>
                            <span className="text-[10px] text-zinc-500 font-mono">{mainDataRaw.length} Registros</span>
                        </div>
                    )}
                </div>

                {/* Right Sidebar (Notes & Objects) */}
                {showRightSidebar && (
                    <RightSidebar
                        indicators={favoriteIndicators}
                        selectedCode={selectedIndicator?.code}
                        onSelect={(i) => { setSelectedIndicator(i); loadMainData(i); }}
                        activeIndicators={activeIndicators}
                        onRemoveIndicator={(ind) => {
                            setActiveIndicators(prev => prev.filter(i => i.internalId !== ind.internalId));
                        }}
                        onUpdateIndicatorColor={(ind, color) => {
                            setActiveIndicators(prev => prev.map(i =>
                                i.internalId === ind.internalId ? { ...i, color } : i
                            ));
                        }}
                        onOpenSearch={() => { setSearchMode('main'); setShowSearchModal(true); }}
                        onRemoveFavorite={(code) => setFavorites(prev => prev.filter(f => f !== code))}
                    />
                )}
            </div>

            {/* Projection Modal (Simple Overlay) */}
            {showProjectionModal && (
                <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-10 animate-in fade-in duration-200">
                    <div className="bg-[#09090b] w-full max-w-6xl h-[80vh] rounded-lg border border-zinc-800 flex flex-col shadow-2xl">
                        <div className="flex justify-between items-center p-4 border-b border-zinc-800 bg-zinc-900">
                            <h2 className="text-white font-bold flex items-center gap-2"><Calculator size={20} className="text-emerald-500" /> Simulador de Projeção</h2>
                            <button onClick={() => setShowProjectionModal(false)} className="text-zinc-400 hover:text-white"><X size={24} /></button>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <ProjectionSimulator />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
