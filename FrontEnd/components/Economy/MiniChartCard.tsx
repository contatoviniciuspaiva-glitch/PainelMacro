/**
 * ==============================================================================
 * MINICHARTCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MiniChartCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { Loader2, X, Maximize2, TrendingUp, TrendingDown } from 'lucide-react';
import { fetchIndicatorData } from '../../services/api';
import { MacroIndicator } from '../../config/indicators';

interface MiniChartCardProps {
    indicator: MacroIndicator;
    onRemove: () => void;
    onMaximize: () => void;
}

export const MiniChartCard: React.FC<MiniChartCardProps> = ({ indicator, onRemove, onMaximize }) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<echarts.ECharts | null>(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ last: 0, change: 0 });

    useEffect(() => {
        let isMounted = true;

        const load = async () => {
            setLoading(true);
            try {
                const raw = await fetchIndicatorData(indicator.code, 'mensal');
                if (!isMounted) return;

                if (raw.length > 0) {
                    // Prepara dados para estatísticas
                    const last = raw[raw.length - 1].value;
                    const prev = raw.length > 1 ? raw[raw.length - 2].value : last;
                    const change = ((last - prev) / Math.abs(prev)) * 100;
                    setStats({ last, change });

                    // Prepara dados para o gráfico (últimos 24 meses)
                    const slice = raw.slice(-24);
                    const chartData = slice.map((d: any) => [d.date, d.value]);

                    // Render ECharts
                    if (chartContainerRef.current) {
                        // Ensure previous instance is disposed if it exists (safety)
                        if (chartInstance.current && !chartInstance.current.isDisposed()) {
                            chartInstance.current.dispose();
                        }

                        // Create new instance
                        if (!chartInstance.current || chartInstance.current.isDisposed()) {
                             chartInstance.current = echarts.init(chartContainerRef.current, 'dark', { renderer: 'canvas' });
                        }

                        const option: echarts.EChartsOption = {
                            backgroundColor: 'transparent',
                            grid: { top: 5, right: 0, bottom: 0, left: 0 },
                            xAxis: { type: 'time', show: false },
                            yAxis: { type: 'value', show: false, scale: true },
                            tooltip: {
                                trigger: 'axis',
                                backgroundColor: 'rgba(24, 24, 27, 0.9)',
                                borderColor: '#27272a',
                                textStyle: { color: '#fff', fontSize: 10 },
                                formatter: (params: any) => {
                                    const val = params[0].value[1];
                                    return `${val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                                }
                            },
                            series: [{
                                data: chartData,
                                type: 'line',
                                smooth: true,
                                symbol: 'none',
                                lineStyle: { width: 2, color: '#10B981' },
                                areaStyle: {
                                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                        { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
                                        { offset: 1, color: 'rgba(16, 185, 129, 0)' }
                                    ])
                                }
                            }]
                        };

                        if (chartInstance.current && !chartInstance.current.isDisposed()) {
                            chartInstance.current.setOption(option);
                        }
                    }
                }
            } catch (e) {
                console.error(e);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        load();

        const resizeObserver = new ResizeObserver(() => {
            if (chartInstance.current && !chartInstance.current.isDisposed()) {
                try {
                    chartInstance.current.resize();
                } catch(e) {
                    // Ignore resize errors during cleanup
                }
            }
        });
        
        if (chartContainerRef.current) resizeObserver.observe(chartContainerRef.current);

        return () => {
            isMounted = false;
            resizeObserver.disconnect();
            if (chartInstance.current && !chartInstance.current.isDisposed()) {
                chartInstance.current.dispose();
            }
            chartInstance.current = null;
        };
    }, [indicator.code]);

    const isPos = stats.change >= 0;

    return (
        <div className="bg-[#121214] border border-zinc-800 rounded-lg p-4 flex flex-col h-[220px] relative group hover:border-zinc-600 transition-colors">
            
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wide truncate w-[180px]" title={indicator.label}>
                        {indicator.label}
                    </h4>
                    <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-lg font-mono font-bold text-white">
                            {loading ? '...' : stats.last.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            <span className="text-[10px] text-zinc-500 ml-1">{indicator.unit}</span>
                        </span>
                        {!loading && (
                            <span className={`text-[10px] font-bold flex items-center ${isPos ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {isPos ? <TrendingUp size={10} className="mr-0.5"/> : <TrendingDown size={10} className="mr-0.5"/>}
                                {Math.abs(stats.change).toFixed(2)}%
                            </span>
                        )}
                    </div>
                </div>
                
                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={onMaximize} className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-blue-400" title="Ver Detalhes">
                        <Maximize2 size={14} />
                    </button>
                    <button onClick={onRemove} className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-rose-500" title="Remover do Dashboard">
                        <X size={14} />
                    </button>
                </div>
            </div>

            {/* Chart Container */}
            <div className="flex-1 w-full min-h-0 relative">
                {loading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="animate-spin text-zinc-600" size={20} />
                    </div>
                ) : (
                    <div ref={chartContainerRef} className="w-full h-full" />
                )}
            </div>
        </div>
    );
};
