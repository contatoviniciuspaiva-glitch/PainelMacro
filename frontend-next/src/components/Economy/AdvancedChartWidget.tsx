/**
 * ==============================================================================
 * ADVANCEDCHARTWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to AdvancedChartWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as echarts from 'echarts';
import { X, Maximize2, Edit2, Activity, GripHorizontal, CheckSquare, Square, Layers, Settings, Clock, Percent, TrendingUp, TrendingDown, CalendarDays, Eye, EyeOff, Palette, ChevronDown, ChevronUp, Pencil, PencilOff } from 'lucide-react';
import { MacroIndicator } from '../../config/indicators';
import { fetchIndicatorData, fetchScatterData, fetchScatterAnnualData } from '../../services/api';
import { indicatorCache } from '../../services/indicatorCache';
import { ChartToolbar, AnnotationTool, ChartAnnotation } from './ChartAnnotations/ChartToolbar';
import { DrawingOverlay, DrawingElement, DrawingTool } from './ChartAnnotations/DrawingOverlay';
import { SimpleDrawingToolbar } from './ChartAnnotations/SimpleDrawingToolbar';
import {
    getAnnotationsForWidget,
    saveAnnotationsForWidget,
    generateAnnotationId,
    annotationsToEChartsGraphic
} from '../../services/annotationStorage';

export interface SeriesConfig {
    id: string;
    indicator: MacroIndicator;
    type: 'line' | 'bar' | 'area' | 'scatter';
    color: string;
    yAxisIndex: 0 | 1;
    viewMode: 'value' | 'mom' | 'yoy' | '12m' | 'ytd' | '3M_ANUALIZADO' | '6M_ANUALIZADO';
    lineStyle?: 'solid' | 'dashed' | 'dotted';
    smooth?: boolean;
    step?: boolean;
    nameOverride?: string;
    showLabels?: 'none' | 'all' | 'minmax';
    labelFontSize?: number;
    labelColor?: string;
    labelFontWeight?: 'normal' | 'bold';
    visible?: boolean;
    valueFormat?: string; // Formatação personalizada: "0,0.." para milhões, "0,0." para milhares

    // --- CAMPOS DE CÁLCULO ---
    isCalculated?: boolean;
    formula?: string; // Sintaxe: "#{seriesId} + 2"
}

export interface YearConfig {
    color?: string;
    visible?: boolean;
    width?: number;
}

export interface WidgetConfig {
    id: string;
    series: SeriesConfig[];
    title?: string;
    chartType: 'custom' | 'combo' | 'line' | 'area' | 'bar' | 'scatter' | 'heatmap' | 'treemap' | 'boxplot' | 'pie' | 'gauge' | 'seasonality';
    showRecessions: boolean;
    showGrid: boolean;
    showDataZoom: boolean;
    normalize: boolean;
    leftAxisLog: boolean;
    rightAxisLog: boolean;
    themeColor: string;
    legendPosition?: 'top' | 'bottom' | 'left' | 'right';
    dateRange?: { start?: string; end?: string };
    leftAxisMin?: number;
    leftAxisMax?: number;
    rightAxisMin?: number;
    rightAxisMax?: number;
    scatterGranularity?: 'monthly' | 'yearly';
    scatterXSeriesId?: string; // Deprecated in favor of scatterXIndicator
    scatterYSeriesId?: string; // Deprecated in favor of scatterYIndicator
    // Scatter Pro Config
    scatterXIndicator?: { code: number; label: string };
    scatterYIndicator?: { code: number; label: string };
    // Scatter Annual Consolidated (pre-computed)
    scatterXAnnualColumn?: string;
    scatterYAnnualColumn?: string;
    // Scatter Axis Scales
    scatterXMin?: number;
    scatterXMax?: number;
    scatterYMin?: number;
    scatterYMax?: number;
    // Scatter YTD Point
    scatterShowYtd?: boolean;
    // Scatter Labels (mostrar/ocultar datas)
    scatterShowLabels?: boolean;
    // Seasonality Specific
    seasShowRealLines?: boolean;
    seasShowAverage?: boolean;
    seasLookbackYears?: number;
    seasUseHistoricalAvg?: boolean;
    seasNormalize?: boolean;
    seasYearConfig?: Record<number, YearConfig>; // Configuração específica por ano
    // Inverter Escala (eixo Y invertido)
    leftAxisInverted?: boolean;
    rightAxisInverted?: boolean;
    // Formatação personalizada (estilo Excel)
    leftAxisFormat?: string;  // Ex: "0,0.." para milhões
    rightAxisFormat?: string;
}

const THEME = {
    bg: '#121214',
    text: '#71717a',
    grid: '#27272a',
    recession: 'rgba(255, 80, 80, 0.15)',
    splitLine: '#27272a'
};

const LOGO_DATA_URI = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTgwIiBoZWlnaHQ9IjMyIiB2aWV3Qm94PSIwIDAgMTgwIDMyIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxwYXRoIGQ9Ik0yIDE2SDZMMTAgNkwxOCAyNkwyMiAxNkgyNiIHN0cm9rZT0iIzEwQjk4MSIHN0cm9rZS13aWR0aD0iMyIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48cmVjdCB4PSIwLjUiIHk9IjAuNSIgd2lkdGg9IjI4IiBoZWlnaHQ9IjMxIiByeD0iNCIgc3Ryb2tlPSIjMTBCOTgxIiBzdHJva2Utb3BhY2l0eT0iMC4yIiBzdHJva2Utd2lkdGg9IjEiLz48dGV4dCB4PSIzNiIgeT0iMjMiIGZpbGw9IiNGNEY0RjUiIGZvbnQtZmFtaWx5PSJtb25vc3BhY2UiIGZvbnQtc2l6ZT0iMjAiIGZvbnQtd2VpZ2h0PSI4MDAiIGxldHRlci1zcGFjaW5nPSItMC41Ij5QQUlORUw8L3RleHQ+PHRleHQgeD0iMTEwIiB5PSIyMyIgZmlsbD0iIzEwQjk4MSIgZm9udC1mYW1pbHk9Im1vbm9zcGFjZSIgZm9udC1zaXplPSIyMCIgZm9udC13ZWlnaHQ9IjgwMCIgbGV0dGVyLXNwYWNpbmc9Ii0wLjUiPk1BQ1JPPC90ZXh0Pjwvc3ZnPg==';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/**
 * Aplica formatação personalizada estilo Excel
 * Formatos suportados:
 * - "0,0.." = divide por 1.000.000 (milhões)
 * - "0,0." = divide por 1.000 (milhares)
 * - "#,##0" = formatação com separador de milhar
 * - Qualquer outro = usa toFixed(2)
 */
const applyCustomFormat = (val: number, format?: string): string => {
    if (!format) return val.toFixed(1);

    // Conta o número de pontos no final para determinar divisor
    const trailingDots = (format.match(/\.+$/)?.[0] || '').length;

    if (trailingDots >= 2) {
        // Dividir por milhões (cada "." extra divide por 1000)
        const divisor = Math.pow(1000, trailingDots);
        return `${(val / divisor).toFixed(1)}Mi`;
    } else if (trailingDots === 1) {
        // Dividir por milhares
        return `${(val / 1000).toFixed(1)}k`;
    }

    // Formatação padrão com separador de milhar
    if (format.includes('#,##')) {
        return val.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
    }

    return val.toFixed(1);
};


interface AdvancedChartWidgetProps {
    config: WidgetConfig;
    recessionData: any[];
    groupName?: string;
    onRemove?: () => void;
    onMaximize?: () => void;
    onEdit?: () => void;
    onConfigChange?: (newConfig: WidgetConfig) => void;
    className?: string;
    style?: React.CSSProperties;
    onMouseDown?: React.MouseEventHandler;
    onMouseUp?: React.MouseEventHandler;
    onTouchEnd?: React.TouchEventHandler;
}

const MonthlyHeatmap = ({ data }: { data: { month: number; positiveCount: number; totalCount: number }[] }) => {
    return (
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 p-4 h-full">
            {data.map((stat) => {
                const winRate = stat.totalCount > 0 ? (stat.positiveCount / stat.totalCount) * 100 : 0;
                let bgColor = '#27272a';
                if (winRate > 50) {
                    const intensity = (winRate - 50) / 50;
                    bgColor = `rgba(16, 185, 129, ${0.2 + intensity * 0.6})`;
                } else if (winRate < 50) {
                    const intensity = (50 - winRate) / 50;
                    bgColor = `rgba(244, 63, 94, ${0.2 + intensity * 0.6})`;
                }
                return (
                    <div key={stat.month} className="flex flex-col items-center justify-center rounded border border-zinc-800" style={{ backgroundColor: bgColor }}>
                        <span className="text-[10px] font-bold text-white mb-0.5">{MONTHS[stat.month]}</span>
                        <span className="text-[9px] font-mono text-zinc-300">{winRate.toFixed(0)}%</span>
                        <span className="text-[7px] text-zinc-500 opacity-70">{stat.positiveCount}/{stat.totalCount}</span>
                    </div>
                );
            })}
        </div>
    );
};

const calculateLinearRegression = (xData: number[], yData: number[]) => {
    const n = xData.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (let i = 0; i < n; i++) {
        sumX += xData[i];
        sumY += yData[i];
        sumXY += xData[i] * yData[i];
        sumXX += xData[i] * xData[i];
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return { slope, intercept };
};

const aggregateData = (data: { date: string, value: number }[], granularity: 'monthly' | 'yearly' = 'monthly') => {
    if (granularity === 'monthly') return data;
    const grouped = new Map<string, number[]>();
    data.forEach(d => {
        if (!d.date) return;
        const year = d.date.split('-')[0];
        if (!grouped.has(year)) grouped.set(year, []);
        const yearData = grouped.get(year);
        if (yearData) yearData.push(d.value);
    });
    const aggregated: { date: string, value: number }[] = [];
    grouped.forEach((values, year) => {
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        aggregated.push({ date: year, value: avg });
    });
    return aggregated.sort((a, b) => parseInt(a.date) - parseInt(b.date));
};

// FLUXOS FINANCEIROS - Acum12M em valor absoluto (USD milhões), não %
const CODIGOS_FLUXOS_ACUMULADOS = [
    22701,  // Transações Correntes (já Acum12M)
    22707,  // Balança de Bens
    22708,  // Exportação de Bens
    22709,  // Importação de Bens
    22719,  // Balança de Serviços
    22720,  // Exportação de Serviços
    22721,  // Importação de Serviços
    22800,  // Renda Primária
    22838,  // Renda Secundária
    22851,  // Conta Capital
    22863,  // Conta Financeira
    22865,  // Inv. Direto no Exterior
    22885,  // IDP Líquido
    22886,  // IDP Ingressos
    22887,  // IDP Saídas
    4144,   // Resultado Primário (R$ milhões)
    99003,  // TC + IDP (Gap)
];

const isPercentage = (s: SeriesConfig) => {
    // CAGED nunca é percentual
    if (s.indicator.code === 28763) return false;

    // Fluxos financeiros em Acum12M são valores absolutos, não %
    if (s.viewMode === '12m' && CODIGOS_FLUXOS_ACUMULADOS.includes(s.indicator.code)) {
        return false;
    }

    return ['mom', 'yoy', '12m', 'ytd'].includes(s.viewMode) || s.indicator.unit === '%';
};

// --- MATH ENGINE SAFE ---
const evaluateFormula = (formula: string, date: string, dataMap: Map<string, any[]>) => {
    try {
        let expression = formula;
        const matches = formula.match(/#\{([^}]+)\}/g);

        if (!matches) return null;

        let hasData = true;

        for (const match of matches) {
            const seriesId = match.replace('#{', '').replace('}', '');
            const seriesData = dataMap.get(seriesId);

            if (!seriesData) { hasData = false; break; }

            const point = seriesData.find((d: any) => d.date === date);

            if (!point || point.value === undefined || point.value === null) {
                hasData = false;
                break;
            }

            expression = expression.replace(match, String(point.value));
        }

        if (!hasData) return null;

        const result = new Function('return ' + expression)();

        if (typeof result === 'number' && isFinite(result)) {
            return result;
        }
        return null;

    } catch (e) {
        console.warn(`Erro ao avaliar fórmula "${formula}" para data ${date}:`, e);
        return null;
    }
};

// --- SEASONALITY ROBUST GENERATOR ---

interface SeasonalityResult {
    echartsSeries: any[];
    monthlyStats: { month: number; positiveCount: number; totalCount: number; avgValue: number; trend: 'up' | 'down' | 'flat' }[];
    availableYears: number[];
    markAreaData?: any[];
}

const getSeasonalityChartOptions = (rawData: any[], config: WidgetConfig, recessionData: any[] = []): SeasonalityResult | null => {
    if (!rawData || !Array.isArray(rawData) || rawData.length === 0) {
        return null;
    }

    try {
        const yearsMap = new Map<number, { normDate: string, value: number, rawDate: Date, month: number }[]>();
        const currentYear = new Date().getFullYear();
        const lookback = config.seasLookbackYears || 5;
        const isNormalized = config.seasNormalize ?? false;

        const mainSeries = config.series[0];
        const viewMode = mainSeries?.viewMode || 'value';
        const activeField = ['mom', 'yoy', '12m'].includes(viewMode) ?
            (viewMode === '12m' ? 'acum_12m' : viewMode) : 'value';

        const isCaged = Number(mainSeries?.indicator?.code) === 28763;

        rawData.forEach(item => {
            const val = item[activeField];
            if (!item || !item.date || val === undefined || val === null) return;

            const parts = item.date.split('-');
            if (parts.length < 3) return;

            const year = parseInt(parts[0]);
            const month = parseInt(parts[1]) - 1;
            const day = parseInt(parts[2]);

            if (isNaN(year) || isNaN(month) || isNaN(day)) return;

            const normDate = `2000-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            if (!yearsMap.has(year)) yearsMap.set(year, []);

            yearsMap.get(year)!.push({
                normDate,
                value: Number(val),
                rawDate: new Date(year, month, day),
                month
            });
        });

        const years = Array.from(yearsMap.keys()).sort((a, b) => b - a);

        const seriesList: any[] = [];
        const avgAccumulatorByMonth: { sum: number, count: number }[] = Array(12).fill(null).map(() => ({ sum: 0, count: 0 }));
        const avgAccumulatorByDate: Record<string, { sum: number, count: number }> = {};

        const monthStats = Array(12).fill(0).map(() => ({ positiveCount: 0, totalCount: 0 }));

        years.forEach(year => {
            const points = yearsMap.get(year)!;
            points.sort((a, b) => a.rawDate.getTime() - b.rawDate.getTime());

            if (points.length === 0) return;

            const baseValue = points[0].value;
            let prevMonthVal = baseValue;

            const dataPoints = points.map(p => {
                let val = p.value;
                if (isNormalized && baseValue !== 0 && activeField === 'value') {
                    val = ((p.value / baseValue) - 1) * 100;
                } else if (isCaged && !isNormalized) {
                    if (Math.abs(p.value) > 9999) {
                        val = p.value / 1000;
                    } else {
                        val = p.value;
                    }
                }

                const isHistoricalEligible = config.seasUseHistoricalAvg ? (year !== currentYear) : (year !== currentYear && year >= currentYear - lookback);
                if (isHistoricalEligible) {
                    if (!avgAccumulatorByDate[p.normDate]) avgAccumulatorByDate[p.normDate] = { sum: 0, count: 0 };
                    avgAccumulatorByDate[p.normDate].sum += val;
                    avgAccumulatorByDate[p.normDate].count++;

                    if (p.month >= 0 && p.month <= 11) {
                        avgAccumulatorByMonth[p.month].sum += val;
                        avgAccumulatorByMonth[p.month].count++;
                    }
                }

                return [p.normDate, val];
            });

            for (let m = 0; m < 12; m++) {
                const monthPoints = points.filter(p => p.month === m);
                if (monthPoints.length > 0) {
                    const close = monthPoints[monthPoints.length - 1].value;
                    let returnVal = 0;

                    if (activeField === 'value') {
                        if (prevMonthVal !== 0) {
                            returnVal = close - prevMonthVal;
                        }
                    } else {
                        returnVal = close;
                    }

                    if (returnVal > 0) monthStats[m].positiveCount++;
                    monthStats[m].totalCount++;

                    prevMonthVal = close;
                }
            }

            // Create ECharts Series
            const isCurrent = year === currentYear;
            const yearCfg = config.seasYearConfig?.[year];

            let isVisible = false;
            if (yearCfg && yearCfg.visible !== undefined) {
                isVisible = yearCfg.visible;
            } else {
                isVisible = isCurrent || (config.seasShowRealLines !== false && year >= currentYear - lookback);
            }

            if (isVisible) {
                const color = yearCfg?.color || (isCurrent ? '#ffffff' : undefined);
                const opacity = isCurrent ? 1 : (yearCfg?.color ? 0.9 : 0.4);
                const width = isCurrent ? 3 : (yearCfg?.color ? 2 : 1);
                const z = isCurrent ? 10 : (yearCfg?.color ? 8 : 2);

                seriesList.push({
                    name: year.toString(),
                    type: 'line',
                    data: dataPoints,
                    showSymbol: false,
                    lineStyle: {
                        width,
                        opacity,
                        color
                    },
                    z,
                    silent: !isCurrent && !yearCfg?.color
                });
            }
        });

        // Add Average Series
        if (config.seasShowAverage !== false) {
            const avgData = Object.entries(avgAccumulatorByDate)
                .map(([date, acc]) => [date, acc.sum / acc.count])
                .sort((a, b) => (a[0] as string).localeCompare(b[0] as string));

            if (avgData.length > 0) {
                seriesList.push({
                    name: config.seasUseHistoricalAvg ? 'Média Histórica' : `Média ${lookback} Anos`,
                    type: 'line',
                    data: avgData,
                    showSymbol: false,
                    lineStyle: { color: '#3b82f6', width: 2, type: 'dashed' },
                    itemStyle: { color: '#3b82f6' },
                    z: 9
                });
            }
        }

        const finalMonthlyStats = monthStats.map((stat, idx) => {
            const currentAvg = avgAccumulatorByMonth[idx].count > 0 ? avgAccumulatorByMonth[idx].sum / avgAccumulatorByMonth[idx].count : 0;
            const prevIdx = idx === 0 ? 11 : idx - 1;

            let trend: 'up' | 'down' | 'flat' = 'flat';

            if (idx > 0 && avgAccumulatorByMonth[prevIdx].count > 0 && avgAccumulatorByMonth[idx].count > 0) {
                const prevAvg = avgAccumulatorByMonth[prevIdx].sum / avgAccumulatorByMonth[prevIdx].count;
                if (currentAvg > prevAvg) trend = 'up';
                else if (currentAvg < prevAvg) trend = 'down';
            } else if (idx === 0) {
                const winRate = stat.totalCount > 0 ? (stat.positiveCount / stat.totalCount) * 100 : 50;
                trend = winRate >= 50 ? 'up' : 'down';
            }

            return {
                month: idx,
                positiveCount: stat.positiveCount,
                totalCount: stat.totalCount,
                avgValue: currentAvg,
                trend
            };
        });

        // --- MARK AREA LOGIC (RECESSIONS) ---
        // Verifica todos os anos que estão visíveis no gráfico.
        // Se algum desses anos tem recessão, projeta a data normalizada em 2000.
        let markAreaData: any[] = [];
        if (config.showRecessions && recessionData.length > 0) {

            // 1. Identificar anos visíveis
            const visibleYears = years.filter(y => {
                const yearCfg = config.seasYearConfig?.[y];
                if (yearCfg && yearCfg.visible !== undefined) return yearCfg.visible;
                return y === currentYear || (config.seasShowRealLines !== false && y >= currentYear - lookback);
            });

            // 2. Para cada ano visível, verificar se intersecta alguma recessão
            visibleYears.forEach(year => {
                recessionData.forEach(r => {
                    const rStart = new Date(r.start);
                    const rEnd = new Date(r.end);

                    const yearStart = new Date(year, 0, 1);
                    const yearEnd = new Date(year, 11, 31);

                    // Verifica sobreposição de intervalo
                    if (rStart <= yearEnd && rEnd >= yearStart) {
                        // Calcula os limites dentro deste ano específico
                        const effStart = rStart < yearStart ? yearStart : rStart;
                        const effEnd = rEnd > yearEnd ? yearEnd : rEnd;

                        // Normaliza para o ano 2000 (base do gráfico)
                        const normStart = `2000-${String(effStart.getMonth() + 1).padStart(2, '0')}-${String(effStart.getDate()).padStart(2, '0')}`;
                        const normEnd = `2000-${String(effEnd.getMonth() + 1).padStart(2, '0')}-${String(effEnd.getDate()).padStart(2, '0')}`;

                        markAreaData.push([{ xAxis: normStart }, { xAxis: normEnd }]);
                    }
                });
            });
        }

        return { echartsSeries: seriesList, monthlyStats: finalMonthlyStats, availableYears: years, markAreaData };

    } catch (e) {
        console.error("Critical Error in Seasonality Logic:", e);
        return null;
    }
};

export const AdvancedChartWidget: React.FC<AdvancedChartWidgetProps> = ({
    config, recessionData, groupName, onRemove, onMaximize, onEdit, onConfigChange,
    className, style, onMouseDown, onMouseUp, onTouchEnd
}) => {
    const chartRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<echarts.ECharts | null>(null);
    const [loading, setLoading] = useState(true);

    // --- SEASONALITY STATE ---
    const [showHeatmap, setShowHeatmap] = useState(false);
    const [monthlyReturns, setMonthlyReturns] = useState<{ month: number; positiveCount: number; totalCount: number }[] | null>(null);
    const [seasShowRealLines, setSeasShowRealLines] = useState(config.seasShowRealLines ?? true);
    const [seasShowAverage, setSeasShowAverage] = useState(config.seasShowAverage ?? true);
    const [seasUseHistoricalAvg, setSeasUseHistoricalAvg] = useState(config.seasUseHistoricalAvg ?? false);
    const [seasLookbackYears, setSeasLookbackYears] = useState(config.seasLookbackYears ?? 5);
    const [seasNormalize, setSeasNormalize] = useState(config.seasNormalize ?? false);

    const [localYearConfig, setLocalYearConfig] = useState<Record<number, YearConfig>>(config.seasYearConfig || {});
    const [availableYears, setAvailableYears] = useState<number[]>([]);
    const [showYearSettings, setShowYearSettings] = useState(false);

    // --- DRAWING STATE (SVG Overlay) ---
    const [showDrawTools, setShowDrawTools] = useState(false);
    const [drawingTool, setDrawingTool] = useState<DrawingTool>('select');
    const [drawingElements, setDrawingElements] = useState<DrawingElement[]>([]);
    const [selectedDrawing, setSelectedDrawing] = useState<string | null>(null);
    const [chartDimensions, setChartDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
    const [drawingColor, setDrawingColor] = useState('#f59e0b'); // Cor padrão amber
    const [drawingWidth, setDrawingWidth] = useState(2); // Espessura padrão

    // --- LEGACY ANNOTATION STATE (para compatibilidade) ---
    const [annotations, setAnnotations] = useState<ChartAnnotation[]>([]);

    // Load drawing elements from localStorage
    useEffect(() => {
        try {
            const stored = localStorage.getItem(`chart_drawings_${config.id}`);
            if (stored) {
                setDrawingElements(JSON.parse(stored));
            }
        } catch (e) { /* ignore */ }
    }, [config.id]);

    // Save drawing elements when they change
    useEffect(() => {
        localStorage.setItem(`chart_drawings_${config.id}`, JSON.stringify(drawingElements));
    }, [drawingElements, config.id]);

    // Handle drawing deletion
    const handleDeleteDrawing = useCallback(() => {
        if (selectedDrawing) {
            setDrawingElements(prev => prev.filter(el => el.id !== selectedDrawing));
            setSelectedDrawing(null);
        }
    }, [selectedDrawing]);

    // Handle clear all drawings
    const handleClearDrawings = useCallback(() => {
        setDrawingElements([]);
        setSelectedDrawing(null);
    }, []);

    // Handle color change - update selected element if any
    const handleColorChange = useCallback((color: string) => {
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

    // Handle width change - update selected element if any
    const handleWidthChange = useCallback((width: number) => {
        setDrawingWidth(width);
        if (selectedDrawing) {
            setDrawingElements(prev => prev.map(el => {
                if (el.id !== selectedDrawing) return el;
                return { ...el, strokeWidth: width };
            }));
        }
    }, [selectedDrawing]);

    // Update chart dimensions when container resizes
    const updateChartDimensions = useCallback(() => {
        if (chartRef.current) {
            const rect = chartRef.current.getBoundingClientRect();
            setChartDimensions({ width: rect.width, height: rect.height });
        }
    }, []);

    useEffect(() => {
        if (config.chartType === 'seasonality') {
            setSeasShowRealLines(config.seasShowRealLines ?? true);
            setSeasShowAverage(config.seasShowAverage ?? true);
            setSeasUseHistoricalAvg(config.seasUseHistoricalAvg ?? false);
            setSeasLookbackYears(config.seasLookbackYears ?? 5);
            setSeasNormalize(config.seasNormalize ?? false);
            setLocalYearConfig(config.seasYearConfig || {});
        }
    }, [config.chartType, config]);

    useEffect(() => {
        if (config.seasYearConfig) {
            setLocalYearConfig(prev => ({ ...prev, ...config.seasYearConfig }));
        }
    }, [config.seasYearConfig]);

    const handleYearConfigChange = (year: number, changes: Partial<YearConfig>) => {
        const newYearConfig = {
            ...localYearConfig,
            [year]: { ...(localYearConfig[year] || { visible: true }), ...changes }
        };
        setLocalYearConfig(newYearConfig);

        if (onConfigChange) {
            onConfigChange({
                ...config,
                seasYearConfig: newYearConfig
            });
        }
    };

    const processSeriesData = async (s: SeriesConfig) => {
        try {
            // PERFORMANCE: Check cache first before making API call
            let raw = indicatorCache.get(s.indicator.code, 'mensal');

            // If cache miss, wait with exponential backoff for prefetch to complete
            // Prefetch is started by CategoryDashboard and may take 1-3s for batch request
            if (!raw || raw.length === 0) {
                const retryDelays = [100, 300, 600]; // Total wait: up to 1 second
                for (const delay of retryDelays) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                    raw = indicatorCache.get(s.indicator.code, 'mensal');
                    if (raw && raw.length > 0) break;
                }
            }

            // Fallback to API if still not in cache after retries
            if (!raw || raw.length === 0) {
                raw = await fetchIndicatorData(s.indicator.code, 'mensal');
                // Store in cache for future use
                if (raw && raw.length > 0) {
                    indicatorCache.set(s.indicator.code, 'mensal', raw);
                }
            }

            if (!raw || raw.length === 0) {
                console.warn(`[AdvancedChartWidget] No data for indicator ${s.indicator.code}`);
                return [];
            }

            // Normalize field names: batch API returns 'data' (Portuguese), individual API returns 'date'
            // Also filter out records with missing date field to prevent TypeError
            const normalizedRecords = raw.map((item: any) => ({
                ...item,
                date: item.date || item.data  // Prefer 'date', fallback to 'data' (Portuguese)
            })).filter((item: any) => item.date != null);

            const sorted = [...normalizedRecords].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
            return sorted.map((item: any) => {
                let val = item.value ?? item.valor;  // Also handle 'valor' (Portuguese)
                // Use the appropriate field based on viewMode, but ONLY if the value exists and is not null
                if (s.viewMode === 'mom' && item.mom != null) val = item.mom;
                else if (s.viewMode === 'yoy' && item.yoy != null) val = item.yoy;
                else if (s.viewMode === '12m' && item.acum_12m != null) val = item.acum_12m;
                else if (s.viewMode === '3M_ANUALIZADO' && item.three_month_annualized != null) val = item.three_month_annualized;
                else if (s.viewMode === '6M_ANUALIZADO' && item.six_month_annualized != null) val = item.six_month_annualized;
                const dateStr = typeof item.date === 'string' ? item.date.split('T')[0] : String(item.date);
                return { date: dateStr, value: val };
            });
        } catch (e) {
            console.error(`[AdvancedChartWidget] Error processing series ${s.indicator.code}:`, e);
            return [];
        }
    };

    useEffect(() => {
        if (!chartRef.current) return;

        if (chartInstance.current && !chartInstance.current.isDisposed()) {
            chartInstance.current.dispose();
        }


        const chart = echarts.init(chartRef.current, 'dark', { renderer: 'canvas' });
        chartInstance.current = chart;
        if (groupName) chart.group = groupName;
        // NOTA: O desenho agora é feito via SVG overlay, não via click handler do ECharts
        // Isso evita problemas de timing e listeners

        // Capturar dimensões iniciais para o SVG overlay
        if (chartRef.current) {
            const rect = chartRef.current.getBoundingClientRect();
            setChartDimensions({ width: rect.width, height: rect.height });
        }

        let isMounted = true;

        const load = async () => {
            setLoading(true);
            try {
                if (chart.isDisposed() || !isMounted) return;

                // --- SEASONALITY LOGIC ---
                if (config.chartType === 'seasonality') {
                    // ... (Seasonality logic remains same)
                    const mainSeries = config.series[0];
                    if (!mainSeries) {
                        if (isMounted) setLoading(false);
                        return;
                    }

                    const rawData = await fetchIndicatorData(mainSeries.indicator.code, 'mensal');
                    if (!isMounted || chart.isDisposed()) return;

                    const runtimeConfig = {
                        ...config,
                        seasShowRealLines,
                        seasShowAverage,
                        seasUseHistoricalAvg,
                        seasLookbackYears,
                        seasNormalize,
                        seasYearConfig: localYearConfig,
                        showRecessions: config.showRecessions
                    };

                    const processed = getSeasonalityChartOptions(rawData, runtimeConfig, recessionData);

                    if (processed) {
                        setMonthlyReturns(processed.monthlyStats);
                        setAvailableYears(processed.availableYears);

                        const viewMode = mainSeries.viewMode;
                        let unit = config.series[0]?.indicator.unit || '';
                        const isCaged = Number(config.series[0]?.indicator.code) === 28763;

                        if (isCaged) {
                            unit = 'k';
                        } else if ((seasNormalize || viewMode === 'mom' || viewMode === 'yoy' || viewMode === '12m') && !isCaged) {
                            unit = '%';
                        }

                        const legendPos = config.legendPosition || 'top';
                        const legendOption: any = {
                            show: true,
                            type: 'scroll',
                            textStyle: { color: '#a1a1aa', fontSize: 10 },
                            pageIconColor: '#71717a',
                            pageTextStyle: { color: '#71717a' },
                            padding: 0
                        };
                        const gridOption: any = { top: 40, right: 20, bottom: 20, left: 40, containLabel: true };

                        if (legendPos === 'top') {
                            legendOption.top = 5; legendOption.left = 'center'; legendOption.orient = 'horizontal';
                            gridOption.top = 50;
                        } else if (legendPos === 'bottom') {
                            legendOption.bottom = 5; legendOption.left = 'center'; legendOption.orient = 'horizontal';
                            gridOption.bottom = 50;
                        } else if (legendPos === 'left') {
                            legendOption.left = 5; legendOption.top = 'middle'; legendOption.orient = 'vertical';
                            gridOption.left = 100;
                        } else if (legendPos === 'right') {
                            legendOption.right = 5; legendOption.top = 'middle'; legendOption.orient = 'vertical';
                            gridOption.right = 100;
                        }

                        const option = {
                            backgroundColor: 'transparent',
                            legend: legendOption,
                            grid: gridOption,
                            tooltip: {
                                trigger: 'axis',
                                backgroundColor: 'rgba(9, 9, 11, 0.95)',
                                borderColor: '#27272a',
                                padding: 12,
                                textStyle: { color: '#e4e4e7', fontSize: 11, fontFamily: 'monospace' },
                                formatter: (params: any[]) => {
                                    if (!params.length) return '';
                                    const date = params[0].value[0];
                                    const monthIdx = parseInt(date.split('-')[1]) - 1;
                                    const stats = processed.monthlyStats[monthIdx];

                                    const isGrowth = stats.trend === 'up';
                                    const trendLabel = isGrowth ? 'Crescimento' : 'Contração';
                                    const trendColor = isGrowth ? '#10b981' : '#f43f5e';
                                    const winRate = stats.totalCount > 0 ? (stats.positiveCount / stats.totalCount) * 100 : 0;

                                    const dateParts = date.split('-');
                                    const displayDate = `${dateParts[2]}/${dateParts[1]}`;

                                    let html = `
                                        <div style="border-bottom:1px solid #27272a;padding-bottom:8px;margin-bottom:8px;">
                                            <div style="font-weight:bold;font-size:12px;margin-bottom:4px;color:${trendColor};text-transform:uppercase;">
                                                ${monthIdx + 1 < 10 ? '0' : ''}${monthIdx + 1} - ${trendLabel}
                                            </div>
                                            <div style="font-size:10px;color:#a1a1aa;">
                                                Histórico: <span style="color:#fff;font-weight:bold">${winRate.toFixed(0)}%</span> positivo
                                            </div>
                                        </div>
                                        <div style="font-weight:bold;margin-bottom:4px;font-size:10px;color:#71717a">${displayDate}</div>
                                    `;

                                    params.forEach(p => {
                                        const val = typeof p.value[1] === 'number' ? p.value[1] : 0;
                                        const formattedVal = val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

                                        html += `<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:2px;">
                                            <span style="color:${p.color}">${p.seriesName}</span>
                                            <span style="font-weight:bold">${formattedVal}${unit}</span>
                                        </div>`;
                                    });
                                    return html;
                                }
                            },
                            xAxis: {
                                type: 'time',
                                axisLine: { show: true, lineStyle: { color: '#27272a' } },
                                splitLine: { show: false },
                                axisLabel: { color: '#71717a', fontSize: 10, formatter: '{MMM}' },
                                min: '2000-01-01',
                                max: '2000-12-31'
                            },
                            yAxis: {
                                type: 'value',
                                axisLine: { show: false },
                                splitLine: { show: config.showGrid, lineStyle: { color: '#27272a', width: 0.5 } },
                                axisLabel: { color: '#71717a', fontSize: 10, formatter: `{value}${unit === '%' ? '%' : unit === 'k' ? 'k' : ''}` },
                                scale: true,
                                min: config.leftAxisMin ?? undefined,
                                max: config.leftAxisMax ?? undefined
                            },
                            series: processed.echartsSeries
                        };

                        if (processed.markAreaData && processed.markAreaData.length > 0 && option.series.length > 0) {
                            const targetSeries = option.series[0];
                            // @ts-ignore
                            targetSeries.markArea = {
                                silent: true,
                                itemStyle: { color: THEME.recession },
                                data: processed.markAreaData
                            };
                        }

                        if (!chart.isDisposed()) {
                            chart.setOption(option, true);
                        }
                    }

                    if (isMounted) setLoading(false);
                    return;
                }

                // --- NEW SCATTER PLOT LOGIC VIA RPC ---
                if (config.chartType === 'scatter' && config.scatterXIndicator && config.scatterYIndicator) {
                    let scatterData: { periodo: string; valor_x: number; valor_y: number }[] = [];

                    // CHECK IF USING ANNUAL CONSOLIDATED DATA
                    if (config.scatterGranularity === 'yearly' && config.scatterXAnnualColumn && config.scatterYAnnualColumn) {
                        // Use pre-computed annual data from analytics_scatter_annual
                        scatterData = await fetchScatterAnnualData(
                            config.scatterXAnnualColumn,
                            config.scatterYAnnualColumn
                        );
                    } else {
                        // Use standard RPC for monthly data or legacy annual
                        const granularity = config.scatterGranularity === 'yearly' ? 'anual' : 'mensal';
                        scatterData = await fetchScatterData(
                            config.scatterXIndicator.code,
                            config.scatterYIndicator.code,
                            granularity
                        );
                    }

                    if (!isMounted || chart.isDisposed()) return;

                    // Formato ECharts: [x, y, label/date]
                    const plotData = scatterData.map(d => [d.valor_x, d.valor_y, d.periodo]);

                    // Regressão Linear Simples
                    const xValues = plotData.map(d => d[0] as number);
                    const yValues = plotData.map(d => d[1] as number);
                    let regressionLine: any[] = [];

                    if (xValues.length > 1) {
                        const { slope, intercept } = calculateLinearRegression(xValues, yValues);
                        const minX = Math.min(...xValues);
                        const maxX = Math.max(...xValues);
                        regressionLine = [
                            [minX, slope * minX + intercept],
                            [maxX, slope * maxX + intercept]
                        ];
                    }

                    // Separar ponto YTD (ano atual) dos demais
                    const currentYear = new Date().getFullYear().toString();
                    const ytdPoint = plotData.find(d => String(d[2]).startsWith(currentYear));
                    const historicalData = plotData.filter(d => !String(d[2]).startsWith(currentYear));

                    const echartsOption: echarts.EChartsOption = {
                        backgroundColor: 'transparent',
                        grid: { top: 40, right: 30, bottom: 30, left: 40, containLabel: true },
                        graphic: [{ type: 'image', style: { image: LOGO_DATA_URI, width: 100, height: 18, opacity: 0.5 }, left: 15, bottom: 30, z: 10, silent: true }],
                        tooltip: {
                            trigger: 'item',
                            backgroundColor: 'rgba(9, 9, 11, 0.9)',
                            borderColor: '#27272a',
                            textStyle: { color: '#e4e4e7', fontSize: 11, fontFamily: 'monospace' },
                            formatter: (params: any) => {
                                if (params.seriesType === 'line') return '';
                                const d = params.value;
                                const isYtd = String(d[2]).startsWith(currentYear);
                                const yearLabel = isYtd ? `${d[2]} (YTD)` : d[2];
                                return `<b>${yearLabel}</b><br/>${config.scatterXIndicator?.label}: ${d[0]?.toFixed(2) || 'N/A'}<br/>${config.scatterYIndicator?.label}: ${d[1]?.toFixed(2) || 'N/A'}`;
                            }
                        },
                        xAxis: {
                            type: 'value',
                            name: config.scatterXIndicator.label,
                            nameLocation: 'middle',
                            nameGap: 25,
                            scale: config.scatterXMin === undefined && config.scatterXMax === undefined,
                            min: config.scatterXMin,
                            max: config.scatterXMax,
                            axisLabel: { color: '#71717a', fontSize: 10 },
                            splitLine: { show: config.showGrid, lineStyle: { color: THEME.splitLine } },
                            axisLine: { show: true, lineStyle: { color: '#27272a' } }
                        },
                        yAxis: {
                            type: 'value',
                            name: config.scatterYIndicator.label,
                            scale: config.scatterYMin === undefined && config.scatterYMax === undefined,
                            min: config.scatterYMin,
                            max: config.scatterYMax,
                            axisLabel: { color: '#71717a', fontSize: 10 },
                            splitLine: { show: config.showGrid, lineStyle: { color: THEME.splitLine } },
                            axisLine: { show: true, lineStyle: { color: '#27272a' } }
                        },
                        series: [
                            {
                                type: 'scatter',
                                name: 'Histórico',
                                data: historicalData,
                                symbolSize: config.scatterGranularity === 'yearly' ? 12 : 6,
                                itemStyle: { color: config.themeColor || '#10b981', opacity: 0.8, borderColor: '#fff', borderWidth: 1 },
                                label: {
                                    show: config.scatterShowLabels !== false,
                                    formatter: (param: any) => {
                                        const label = param.value[2];
                                        if (config.scatterGranularity === 'yearly') return label.substring(0, 4);
                                        if (label.length >= 7) return label.substring(2, 7).replace('-', '/');
                                        return label;
                                    },
                                    position: 'right',
                                    fontSize: 9,
                                    color: '#71717a'
                                }
                            },
                            // Ponto YTD destacado (cor diferente - laranja/amarelo)
                            ...(config.scatterShowYtd !== false && ytdPoint ? [{
                                type: 'scatter' as const,
                                name: `${currentYear} YTD`,
                                data: [ytdPoint],
                                symbolSize: 16,
                                itemStyle: { color: '#f59e0b', opacity: 1, borderColor: '#fff', borderWidth: 2 },
                                label: {
                                    show: true,
                                    formatter: () => `${currentYear}*`,
                                    position: 'top' as const,
                                    fontSize: 11,
                                    fontWeight: 'bold' as const,
                                    color: '#f59e0b'
                                }
                            }] : []),
                            {
                                type: 'line',
                                name: 'Tendência',
                                data: regressionLine,
                                showSymbol: false,
                                lineStyle: { type: 'dashed', color: '#fff', width: 1, opacity: 0.5 },
                                tooltip: { show: false }
                            }
                        ]
                    };

                    if (chart && !chart.isDisposed()) {
                        chart.setOption(echartsOption, true);
                    }
                    if (isMounted) setLoading(false);
                    return;
                }

                // --- STANDARD LOGIC (UNCHANGED) ---
                const regularSeries = config.series.filter(s => !s.isCalculated);
                const calculatedSeries = config.series.filter(s => s.isCalculated);

                const regularPromises = regularSeries.map(s => processSeriesData(s).then(data => ({ id: s.id, data })));
                const regularResults = await Promise.all(regularPromises);

                if (!isMounted || chart.isDisposed()) return;

                const dataMap = new Map<string, any[]>();
                regularResults.forEach(res => dataMap.set(res.id, res.data));

                const calculatedResults = calculatedSeries.map(s => {
                    try {
                        if (!s.formula) return { id: s.id, data: [] };
                        const firstVal = dataMap.values().next().value;
                        const baseSeriesData = firstVal || [];
                        if (baseSeriesData.length === 0) return { id: s.id, data: [] };

                        const computedData = baseSeriesData.map((d: any) => {
                            const val = evaluateFormula(s.formula!, d.date, dataMap);
                            return { date: d.date, value: val };
                        }).filter((d: any) => d.value !== null);

                        dataMap.set(s.id, computedData);
                        return { id: s.id, data: computedData };
                    } catch (err) { return { id: s.id, data: [] }; }
                });

                const finalResults: any[][] = config.series.map(s => {
                    return dataMap.get(s.id) || [];
                });

                let echartsOption: echarts.EChartsOption;

                // Old Scatter Logic fallback (deprecated but kept for compatibility with manual series)
                if (config.chartType === 'scatter' && !config.scatterXIndicator && finalResults.length >= 2) {
                    const xSeriesIdx = config.series.findIndex(s => s.id === config.scatterXSeriesId);
                    const ySeriesIdx = config.series.findIndex(s => s.id === config.scatterYSeriesId);
                    const idxA = xSeriesIdx >= 0 ? xSeriesIdx : 0;
                    const idxB = ySeriesIdx >= 0 ? ySeriesIdx : 1;
                    const rawDataA = finalResults[idxA];
                    const rawDataB = finalResults[idxB];
                    const configA = config.series[idxA];
                    const configB = config.series[idxB];
                    const dataA = aggregateData(rawDataA, config.scatterGranularity);
                    const dataB = aggregateData(rawDataB, config.scatterGranularity);
                    const mapA = new Map<string, number>();
                    dataA.forEach(d => mapA.set(d.date, d.value));
                    const scatterData: any[] = [];
                    const xValues: number[] = [];
                    const yValues: number[] = [];
                    dataB.forEach(d => {
                        if (mapA.has(d.date)) {
                            const valA = mapA.get(d.date);
                            const valB = d.value;
                            if (valA !== undefined && valB !== undefined) {
                                scatterData.push([valA, valB, d.date]);
                                xValues.push(Number(valA));
                                yValues.push(Number(valB));
                            }
                        }
                    });
                    let regressionLine: any[] = [];
                    if (xValues.length > 1) {
                        const { slope, intercept } = calculateLinearRegression(xValues, yValues);
                        const minX = Math.min(...xValues);
                        const maxX = Math.max(...xValues);
                        regressionLine = [[minX, slope * minX + intercept], [maxX, slope * maxX + intercept]];
                    }
                    echartsOption = {
                        backgroundColor: 'transparent',
                        grid: { top: 40, right: 30, bottom: 30, left: 40, containLabel: true },
                        graphic: [{ type: 'image', style: { image: LOGO_DATA_URI, width: 100, height: 18, opacity: 0.5 }, left: 15, bottom: 30, z: 10, silent: true }],
                        tooltip: {
                            trigger: 'item',
                            backgroundColor: 'rgba(9, 9, 11, 0.9)',
                            borderColor: '#27272a',
                            textStyle: { color: '#e4e4e7', fontSize: 11, fontFamily: 'monospace' },
                            formatter: (params: any) => {
                                if (params.seriesType === 'line') return '';
                                const d = params.value;
                                return `<b>${d[2]}</b><br/>${configA.nameOverride || configA.indicator.label}: ${d[0].toFixed(2)}<br/>${configB.nameOverride || configB.indicator.label}: ${d[1].toFixed(2)}`;
                            }
                        },
                        xAxis: { type: 'value', name: configA.nameOverride || configA.indicator.label, nameLocation: 'middle', nameGap: 25, scale: true, axisLabel: { color: '#71717a', fontSize: 10 }, splitLine: { show: config.showGrid, lineStyle: { color: THEME.splitLine } }, axisLine: { show: true, lineStyle: { color: '#27272a' } } },
                        yAxis: { type: 'value', name: configB.nameOverride || configB.indicator.label, scale: true, axisLabel: { color: '#71717a', fontSize: 10 }, splitLine: { show: config.showGrid, lineStyle: { color: THEME.splitLine } }, axisLine: { show: true, lineStyle: { color: '#27272a' } } },
                        series: [
                            { type: 'scatter', name: 'Dispersão', data: scatterData, symbolSize: config.scatterGranularity === 'yearly' ? 12 : 6, itemStyle: { color: configA.color, opacity: 0.8, borderColor: '#fff', borderWidth: 1 }, label: { show: true, formatter: (param: any) => { const label = param.value[2]; return label.length > 4 ? label.substring(2, 4) : label; }, position: 'right', fontSize: 9, color: '#71717a' } },
                            { type: 'line', name: 'Tendência', data: regressionLine, showSymbol: false, lineStyle: { type: 'dashed', color: '#fff', width: 1, opacity: 0.5 }, tooltip: { show: false } }
                        ]
                    };
                } else {
                    // (Standard Chart Logic omitted for brevity but preserved)
                    let seriesData = finalResults.map((data, idx) => {
                        if (config.normalize && data.length > 0) {
                            const baseValue = data[0].value;
                            if (baseValue && baseValue !== 0) {
                                return data.map((d: any) => ({ date: d.date, value: (d.value / baseValue) * 100 }));
                            }
                        }
                        return data;
                    });
                    const echartsSeries: any[] = [];
                    let hasRightAxis = false;
                    config.series.forEach((s, idx) => {
                        if (s.visible === false) return;
                        const data = seriesData[idx];
                        if (!data || data.length === 0) return;
                        if (s.yAxisIndex === 1) hasRightAxis = true;
                        let chartType = s.type;
                        if (['pie', 'gauge'].includes(config.chartType)) chartType = config.chartType as any;
                        else if (chartType === 'area') chartType = 'line';
                        const sIsPct = isPercentage(s);
                        const formatLabel = (val: number) => {
                            // Usa formato personalizado se definido
                            if (s.valueFormat) return applyCustomFormat(val, s.valueFormat);
                            if (sIsPct) return `${val.toFixed(2)}%`;
                            if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)}k`;
                            return val.toFixed(1);
                        };
                        const commonLabelStyle = { color: s.labelColor || '#fff', fontSize: s.labelFontSize || 11, fontWeight: 'bold', fontFamily: 'sans-serif' };
                        const seriesOpt: any = {
                            name: s.nameOverride || s.indicator.label,
                            type: chartType,
                            yAxisIndex: s.yAxisIndex,
                            data: data.map((d: any) => [d.date, d.value]),
                            smooth: s.smooth,
                            step: s.step ? 'start' : undefined,
                            showSymbol: s.showLabels === 'all',
                            symbol: 'circle',
                            symbolSize: 4,
                            clip: true,
                            lineStyle: { width: 1.5, type: s.lineStyle || 'solid', color: s.color },
                            itemStyle: { color: s.color },
                            label: { show: s.showLabels === 'all', position: chartType === 'bar' ? 'outside' : 'top', ...commonLabelStyle, formatter: (params: any) => formatLabel(params.value[1]) },
                            labelLayout: { hideOverlap: true },
                            tooltip: {
                                valueFormatter: (value: number) => sIsPct ? `${value.toFixed(2)}%` : (Math.abs(value) >= 1000 ? value.toLocaleString('pt-BR') : value.toFixed(2))
                            }
                        };
                        if (config.chartType === 'pie') {
                            const lastPoint = data[data.length - 1];
                            seriesOpt.data = [{ value: lastPoint.value, name: s.nameOverride || s.indicator.label }];
                            seriesOpt.radius = ['40%', '70%'];
                            seriesOpt.center = ['50%', '50%'];
                            delete seriesOpt.yAxisIndex;
                            delete seriesOpt.lineStyle;
                        }
                        if (config.chartType === 'gauge') {
                            const lastPoint = data[data.length - 1];
                            seriesOpt.data = [{ value: lastPoint.value, name: s.nameOverride || s.indicator.label }];
                            delete seriesOpt.yAxisIndex;
                            delete seriesOpt.lineStyle;
                        }
                        if (s.showLabels === 'minmax' && !['pie', 'gauge', 'heatmap', 'treemap'].includes(config.chartType)) {
                            seriesOpt.markPoint = {
                                symbol: 'circle',
                                symbolSize: 1,
                                label: { show: true, ...commonLabelStyle, color: '#fff', formatter: (params: any) => formatLabel(params.value) },
                                data: [{ type: 'max', name: 'Máx' }, { type: 'min', name: 'Mín' }]
                            };
                        }
                        if (s.type === 'area' && !['pie', 'gauge'].includes(config.chartType)) {
                            seriesOpt.areaStyle = { opacity: 0.2, color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: s.color }, { offset: 1, color: 'transparent' }]) };
                        }
                        echartsSeries.push(seriesOpt);
                    });
                    if (config.showRecessions && recessionData && recessionData.length > 0 && echartsSeries.length > 0 && !['pie', 'gauge', 'heatmap', 'treemap'].includes(config.chartType)) {
                        echartsSeries[0].markArea = { silent: true, itemStyle: { color: THEME.recession }, data: recessionData.map((r: any) => [{ xAxis: r.start }, { xAxis: r.end }]) };
                    }
                    const showAxes = !['pie', 'gauge', 'treemap'].includes(config.chartType);
                    const leftSeries = config.series.filter(s => s.yAxisIndex === 0 && s.visible !== false);
                    const isLeftAxisPct = leftSeries.length > 0 && leftSeries.every(isPercentage);
                    const rightSeries = config.series.filter(s => s.yAxisIndex === 1 && s.visible !== false);
                    const isRightAxisPct = rightSeries.length > 0 && rightSeries.every(isPercentage);
                    const yAxis = showAxes ? [
                        {
                            type: config.leftAxisLog ? 'log' : 'value',
                            position: 'left',
                            min: config.leftAxisMin ?? undefined,
                            max: config.leftAxisMax ?? undefined,
                            inverse: config.leftAxisInverted ?? false,
                            splitLine: { show: config.showGrid, lineStyle: { color: THEME.splitLine, width: 0.5 } },
                            axisLabel: {
                                color: '#71717a', fontSize: 10, fontFamily: 'monospace', margin: 10,
                                formatter: (val: number) => {
                                    if (config.leftAxisFormat) return applyCustomFormat(val, config.leftAxisFormat);
                                    return isLeftAxisPct ? `${val.toFixed(1)}%` : (Math.abs(val) >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(1));
                                }
                            },
                            axisLine: { show: false },
                        }
                    ] : undefined;
                    if (showAxes && (hasRightAxis || config.series.some(s => s.yAxisIndex === 1 && s.visible !== false))) {
                        yAxis?.push({
                            type: config.rightAxisLog ? 'log' : 'value',
                            position: 'right',
                            min: config.rightAxisMin ?? undefined,
                            max: config.rightAxisMax ?? undefined,
                            inverse: config.rightAxisInverted ?? false,
                            splitLine: { show: false, lineStyle: { color: 'transparent', width: 0 } },
                            axisLabel: {
                                color: '#71717a', fontSize: 10, fontFamily: 'monospace', margin: 10,
                                formatter: (val: number) => {
                                    if (config.rightAxisFormat) return applyCustomFormat(val, config.rightAxisFormat);
                                    return isRightAxisPct ? `${val.toFixed(1)}%` : (Math.abs(val) >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(1));
                                }
                            },
                            axisLine: { show: false },
                        });
                    }
                    const startValue = config.dateRange?.start ? new Date(config.dateRange.start).getTime() : undefined;
                    const endValue = config.dateRange?.end ? new Date(config.dateRange.end).getTime() : undefined;
                    const dataZoom: any[] = showAxes ? [{ type: 'inside', xAxisIndex: 0, startValue, endValue }] : [];
                    if (config.showDataZoom && showAxes) {
                        dataZoom.push({ type: 'slider', xAxisIndex: 0, height: 16, bottom: 0, borderColor: 'transparent', backgroundColor: '#18181b', fillerColor: 'rgba(255, 255, 255, 0.05)', handleStyle: { color: config.themeColor }, showDetail: false });
                    }
                    const gridOption = { top: 30, right: 20, bottom: 20, left: 20, containLabel: true, show: false };
                    const legendPos = config.legendPosition || 'top';
                    let legendOption: any = { show: true, type: 'scroll', textStyle: { color: '#a1a1aa', fontSize: 10 }, pageIconColor: '#71717a', pageTextStyle: { color: '#71717a' }, padding: [0, 0, 0, 0] };
                    if (legendPos === 'top') { legendOption.top = 5; legendOption.left = 'center'; gridOption.top = 50; }
                    else if (legendPos === 'bottom') { legendOption.bottom = 5; legendOption.left = 'center'; gridOption.bottom = 50; }
                    else if (legendPos === 'left') { legendOption.left = 5; legendOption.top = 'middle'; legendOption.orient = 'vertical'; gridOption.left = 20; }
                    else if (legendPos === 'right') { legendOption.right = 5; legendOption.top = 'middle'; legendOption.orient = 'vertical'; gridOption.right = 20; }
                    echartsOption = {
                        backgroundColor: 'transparent',
                        animation: false,
                        grid: gridOption,
                        graphic: [{ type: 'image', style: { image: LOGO_DATA_URI, width: 100, height: 18, opacity: 0.5 }, left: 15, bottom: 30, z: 10, silent: true }],
                        tooltip: { trigger: ['pie', 'gauge'].includes(config.chartType) ? 'item' : 'axis', backgroundColor: 'rgba(9, 9, 11, 0.9)', borderColor: '#27272a', textStyle: { color: '#e4e4e7', fontSize: 11, fontFamily: 'monospace' }, confine: true, padding: 8 },
                        legend: legendOption,
                        dataZoom: dataZoom,
                        xAxis: showAxes ? { type: 'time', axisLine: { show: true, lineStyle: { color: '#27272a' } }, splitLine: { show: config.showGrid, lineStyle: { color: '#27272a', width: 0.5 } }, axisLabel: { color: '#71717a', fontSize: 10, fontFamily: 'monospace' }, boundaryGap: config.series.some(s => s.type === 'bar') ? ['1%', '1%'] : false } : undefined,
                        yAxis: yAxis,
                        series: echartsSeries
                    };
                }

                if (chart && !chart.isDisposed()) {
                    chart.setOption(echartsOption, true);

                    // Nota: O listener de clique já foi registrado após echarts.init()
                    // e usa refs para acessar estados atuais, evitando necessidade de re-registro aqui
                }
            } catch (e) { console.error(e); } finally { if (isMounted) setLoading(false); }
        };
        load();

        const resizeObserver = new ResizeObserver((entries) => {
            window.requestAnimationFrame(() => {
                // Atualizar dimensões para o SVG overlay
                if (entries[0]) {
                    const { width, height } = entries[0].contentRect;
                    setChartDimensions({ width, height });
                }
                if (chartInstance.current && !chartInstance.current.isDisposed()) {
                    try {
                        chartInstance.current.resize();
                    } catch (e) { console.warn("Resize error:", e); }
                }
            });
        });

        if (chartRef.current) {
            resizeObserver.observe(chartRef.current);
        }

        return () => {
            isMounted = false;
            resizeObserver.disconnect();
            if (chartInstance.current && !chartInstance.current.isDisposed()) {
                chartInstance.current.dispose();
            }
            chartInstance.current = null;
        };
    }, [config, recessionData, groupName, seasShowRealLines, seasShowAverage, seasUseHistoricalAvg, seasLookbackYears, seasNormalize, localYearConfig]);

    const primarySeries = config.series[0];
    return (
        <div className={`bg-[#121214] border border-zinc-800 rounded-lg w-full h-full relative group hover:border-zinc-700 transition-colors shadow-sm overflow-hidden flex flex-col ${className || ''}`} style={style} onMouseDown={onMouseDown} onMouseUp={onMouseUp} onTouchEnd={onTouchEnd}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800/50 bg-zinc-900/30 shrink-0 h-[32px]">
                <div className="flex items-center gap-2 overflow-hidden flex-1 min-w-0 pr-2">
                    <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-wide truncate block w-full text-left">{config.title || primarySeries?.indicator.label || 'Gráfico'}</span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    {config.chartType === 'seasonality' && (
                        <>
                            <button
                                onClick={() => setShowYearSettings(!showYearSettings)}
                                className={`p-1 rounded transition-colors mr-1 ${showYearSettings ? 'text-emerald-500 bg-emerald-500/10' : 'text-zinc-600 hover:text-zinc-400'}`}
                                title="Configurar Anos"
                            >
                                <Palette size={12} />
                            </button>
                            <button
                                onClick={() => setShowHeatmap(!showHeatmap)}
                                className={`p-1 rounded transition-colors mr-1 ${showHeatmap ? 'text-emerald-500 bg-emerald-500/10' : 'text-zinc-600 hover:text-zinc-400'}`}
                                title="Heatmap de Retornos Mensais"
                            >
                                <CalendarDays size={12} />
                            </button>
                        </>
                    )}

                    {/* Botão de toggle para ferramentas de desenho */}
                    <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowDrawTools(!showDrawTools);
                        }}
                        className={`p-1 rounded transition-colors mr-1 ${showDrawTools ? 'text-amber-500 bg-amber-500/10' : 'text-zinc-600 hover:text-zinc-400'}`}
                        title="Ferramentas de Desenho"
                    >
                        {showDrawTools ? <PencilOff size={12} /> : <Pencil size={12} />}
                    </button>

                    <div className="p-1 text-zinc-600 cursor-move drag-handle hover:text-zinc-400 transition-colors" title="Arrastar"><GripHorizontal size={12} /></div>
                    {onEdit && (
                        <button
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onEdit();
                            }}
                            className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-emerald-400 transition-colors"
                            title="Editar"
                        >
                            <Edit2 size={12} />
                        </button>
                    )}
                    {onRemove && (
                        <button
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onRemove();
                            }}
                            className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-rose-500 transition-colors"
                            title="Remover"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>
            </div>

            {/* PAINEL DE CONFIGURAÇÃO DE ANOS (SAZONALIDADE) */}
            {config.chartType === 'seasonality' && showYearSettings && (
                <div className="absolute top-9 right-2 z-20 bg-[#18181b] border border-zinc-700 rounded-lg shadow-2xl p-3 w-56 animate-in slide-in-from-top-2 fade-in">
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-800">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase">Personalizar Linhas</span>
                        <button onClick={() => setShowYearSettings(false)} className="text-zinc-500 hover:text-white"><X size={12} /></button>
                    </div>
                    <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
                        {availableYears.map(year => {
                            const cfg = localYearConfig[year] || { visible: true };
                            return (
                                <div key={year} className="flex items-center justify-between p-1 hover:bg-zinc-800 rounded">
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleYearConfigChange(year, { visible: !cfg.visible })}
                                            className={`p-1 rounded ${cfg.visible !== false ? 'text-zinc-300' : 'text-zinc-600'}`}
                                        >
                                            {cfg.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                                        </button>
                                        <span className={`text-[10px] font-mono ${cfg.visible !== false ? 'text-white' : 'text-zinc-600'}`}>{year}</span>
                                    </div>
                                    <input
                                        type="color"
                                        value={cfg.color || '#ffffff'}
                                        onChange={(e) => handleYearConfigChange(year, { color: e.target.value })}
                                        className="w-4 h-4 bg-transparent border-0 rounded cursor-pointer p-0"
                                    />
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {config.chartType === 'seasonality' && (
                <div className="px-3 py-1.5 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={seasShowRealLines} onChange={(e) => setSeasShowRealLines(e.target.checked)} className="accent-emerald-500 w-3 h-3 rounded" />
                            <span className="text-[10px] text-zinc-400 font-medium">Linhas Reais</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={seasShowAverage} onChange={(e) => setSeasShowAverage(e.target.checked)} className="accent-blue-500 w-3 h-3 rounded" />
                            <span className="text-[10px] text-zinc-400 font-medium">Média</span>
                        </label>
                    </div>

                    <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer" title="Normalizar para % (Base 0)">
                            <input type="checkbox" checked={seasNormalize} onChange={(e) => setSeasNormalize(e.target.checked)} className="accent-emerald-500 w-3 h-3 rounded" />
                            <Percent size={10} className="text-zinc-400" />
                        </label>

                        <div className="flex items-center gap-1 bg-black rounded border border-zinc-800 px-1.5 py-0.5">
                            <span className="text-[9px] text-zinc-500 uppercase font-bold">Lookback:</span>
                            <input
                                type="number"
                                value={seasLookbackYears}
                                onChange={(e) => setSeasLookbackYears(Math.max(1, parseInt(e.target.value)))}
                                className="w-8 bg-transparent text-[10px] text-white font-mono text-center outline-none"
                                min="1"
                            />
                        </div>

                        {seasShowAverage && (
                            <label className="flex items-center gap-1.5 cursor-pointer animate-in fade-in zoom-in duration-200">
                                <input type="checkbox" checked={seasUseHistoricalAvg} onChange={(e) => setSeasUseHistoricalAvg(e.target.checked)} className="accent-blue-500 w-3 h-3 rounded" />
                                <span className="text-[10px] text-zinc-400 font-medium">Hist. Total</span>
                            </label>
                        )}
                    </div>
                </div>
            )}

            {loading && <div className="absolute inset-0 z-0 flex items-center justify-center bg-[#121214]"><Activity className="animate-spin text-zinc-700" size={20} /></div>}

            {/* Toolbar de desenho flutuante - NOVO SISTEMA SVG */}
            {showDrawTools && (
                <div
                    className="absolute top-[40px] left-1/2 -translate-x-1/2 z-20 animate-in slide-in-from-top-2 duration-200"
                    onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                >
                    <SimpleDrawingToolbar
                        activeTool={drawingTool}
                        onToolChange={setDrawingTool}
                        onClear={handleClearDrawings}
                        onDeleteSelected={handleDeleteDrawing}
                        hasSelection={!!selectedDrawing}
                        elementCount={drawingElements.length}
                        selectedColor={drawingColor}
                        onColorChange={handleColorChange}
                        selectedWidth={drawingWidth}
                        onWidthChange={handleWidthChange}
                        onClose={() => setShowDrawTools(false)}
                    />
                </div>
            )}

            {/* Indicador de modo de desenho */}
            {showDrawTools && drawingTool !== 'select' && (
                <div
                    className="absolute bottom-2 left-2 z-20 bg-amber-500/20 border border-amber-500/50 px-2 py-1 rounded text-[10px] text-amber-400 font-medium"
                    onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                >
                    Arraste para desenhar {drawingTool}
                </div>
            )}

            <div className="flex-1 w-full min-h-0 relative">
                <div ref={chartRef} className="absolute inset-0" />

                {/* SVG Drawing Overlay - posicionado sobre o gráfico */}
                {showDrawTools && chartDimensions.width > 0 && (
                    <DrawingOverlay
                        width={chartDimensions.width}
                        height={chartDimensions.height}
                        activeTool={drawingTool}
                        elements={drawingElements}
                        onElementsChange={setDrawingElements}
                        onToolComplete={() => setDrawingTool('select')}
                        selectedId={selectedDrawing}
                        onSelect={setSelectedDrawing}
                        strokeColor={drawingColor}
                        strokeWidth={drawingWidth}
                    />
                )}

                {config.chartType === 'seasonality' && showHeatmap && monthlyReturns && (
                    <div className="h-40 bg-[#0e0e10] border-t border-zinc-800 overflow-y-auto">
                        <MonthlyHeatmap data={monthlyReturns} />
                    </div>
                )}
            </div>
        </div>
    );
};
