/**
 * ==============================================================================
 * ASSETDETAILMODAL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TESTMARKETS module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to AssetDetailModal.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, useState, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { X, ExternalLink, Loader2, Activity, Settings, BarChart2, TrendingUp, Layers } from 'lucide-react';
import { AssetDetail, CandleData } from '../../types';
import { getAssetDetail } from '../../services/testMarketApi';

interface AssetDetailModalProps {
    ticker: string;
    name: string;
    onClose: () => void;
}

const TIME_RANGES = ['1D', '5D', '1M', '6M', 'YTD', '1Y', '5Y'];

// --- MATH HELPERS ---
const calculateSMA = (data: CandleData[], period: number) => {
    const smaData = [];
    for (let i = period - 1; i < data.length; i++) {
        const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val.close, 0);
        smaData.push({ time: data[i].time, value: sum / period });
    }
    return smaData;
};

const calculateBollingerBands = (data: CandleData[], period: number, multiplier: number) => {
    const upper = [];
    const lower = [];
    for (let i = period - 1; i < data.length; i++) {
        const slice = data.slice(i - period + 1, i + 1);
        const sum = slice.reduce((acc, val) => acc + val.close, 0);
        const avg = sum / period;

        const squaredDiffs = slice.map(val => Math.pow(val.close - avg, 2));
        const variance = squaredDiffs.reduce((acc, val) => acc + val, 0) / period;
        const stdDev = Math.sqrt(variance);

        upper.push({ time: data[i].time, value: avg + stdDev * multiplier });
        lower.push({ time: data[i].time, value: avg - stdDev * multiplier });
    }
    return { upper, lower };
};

export const AssetDetailModal: React.FC<AssetDetailModalProps> = ({ ticker, name, onClose }) => {
    const chartRef = useRef<ReactECharts>(null);

    const [data, setData] = useState<AssetDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedRange, setSelectedRange] = useState('5D');

    // Indicator Toggles
    const [indicators, setIndicators] = useState({
        volume: true,
        ma20: false,
        bb: false
    });

    // 1. Fetch Data on Range Change
    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            setLoading(true);
            try {
                const detail = await getAssetDetail(ticker, name, selectedRange);
                if (isMounted) {
                    setData(detail);
                    setLoading(false);
                }
            } catch (e) {
                console.error(e);
                setLoading(false);
            }
        };
        load();
        return () => { isMounted = false; };
    }, [ticker, name, selectedRange]);

    const toggleIndicator = (key: keyof typeof indicators) => {
        setIndicators(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // ECharts Options
    const chartOptions = useMemo(() => {
        if (!data || data.candles.length === 0) return {};

        const candleData = data.candles.map(c => [c.time, c.open, c.close, c.low, c.high]);
        const volumeData = data.candles.map(c => ({
            value: c.volume || 0,
            itemStyle: { color: c.close >= c.open ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)' }
        }));
        const dates = data.candles.map(c => c.time);

        const series: any[] = [
            {
                name: 'Candlestick',
                type: 'candlestick',
                data: candleData,
                itemStyle: {
                    color: '#10b981',
                    color0: '#f43f5e',
                    borderColor: '#10b981',
                    borderColor0: '#f43f5e'
                }
            }
        ];

        // Volume
        if (indicators.volume) {
            series.push({
                name: 'Volume',
                type: 'bar',
                xAxisIndex: 1,
                yAxisIndex: 1,
                data: volumeData,
                barWidth: '70%'
            });
        }

        // MA 20
        if (indicators.ma20) {
            const smaData = calculateSMA(data.candles, 20);
            series.push({
                name: 'MA 20',
                type: 'line',
                data: smaData.map(d => d.value),
                lineStyle: { color: '#3b82f6', width: 2 },
                itemStyle: { color: '#3b82f6' },
                showSymbol: false,
                smooth: true
            });
        }

        // Bollinger Bands
        if (indicators.bb) {
            const bbData = calculateBollingerBands(data.candles, 20, 2);
            series.push({
                name: 'BB Upper',
                type: 'line',
                data: bbData.upper.map(d => d.value),
                lineStyle: { color: 'rgba(168, 85, 247, 0.5)', width: 1, type: 'dashed' },
                itemStyle: { color: 'rgba(168, 85, 247, 0.5)' },
                showSymbol: false
            });
            series.push({
                name: 'BB Lower',
                type: 'line',
                data: bbData.lower.map(d => d.value),
                lineStyle: { color: 'rgba(168, 85, 247, 0.5)', width: 1, type: 'dashed' },
                itemStyle: { color: 'rgba(168, 85, 247, 0.5)' },
                showSymbol: false
            });
        }

        return {
            backgroundColor: '#09090b',
            animation: true,
            tooltip: {
                trigger: 'axis',
                backgroundColor: '#18181b',
                borderColor: '#27272a',
                borderWidth: 1,
                textStyle: { color: '#e4e4e7', fontSize: 11 },
                axisPointer: { type: 'cross' }
            },
            legend: {
                show: indicators.ma20 || indicators.bb,
                top: 5,
                right: 10,
                textStyle: { color: '#71717a', fontSize: 10 }
            },
            grid: indicators.volume ? [
                { left: 10, right: 50, top: 30, height: '55%', containLabel: true },
                { left: 10, right: 50, top: '75%', height: '15%', containLabel: true }
            ] : [
                { left: 10, right: 50, top: 30, bottom: 50, containLabel: true }
            ],
            xAxis: indicators.volume ? [
                {
                    type: 'category',
                    data: dates,
                    axisLine: { lineStyle: { color: '#27272a' } },
                    axisTick: { show: false },
                    axisLabel: { color: '#71717a', fontSize: 9 },
                    splitLine: { show: false }
                },
                {
                    type: 'category',
                    gridIndex: 1,
                    data: dates,
                    axisLine: { lineStyle: { color: '#27272a' } },
                    axisTick: { show: false },
                    axisLabel: { show: false },
                    splitLine: { show: false }
                }
            ] : [
                {
                    type: 'category',
                    data: dates,
                    axisLine: { lineStyle: { color: '#27272a' } },
                    axisTick: { show: false },
                    axisLabel: { color: '#71717a', fontSize: 9 },
                    splitLine: { show: false }
                }
            ],
            yAxis: indicators.volume ? [
                {
                    type: 'value',
                    position: 'right',
                    axisLine: { lineStyle: { color: '#27272a' } },
                    axisTick: { show: false },
                    axisLabel: { color: '#71717a', fontSize: 9 },
                    splitLine: { lineStyle: { color: '#18181b', type: 'dashed' } },
                    scale: true
                },
                {
                    type: 'value',
                    gridIndex: 1,
                    position: 'right',
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: { show: false },
                    splitLine: { show: false }
                }
            ] : [
                {
                    type: 'value',
                    position: 'right',
                    axisLine: { lineStyle: { color: '#27272a' } },
                    axisTick: { show: false },
                    axisLabel: { color: '#71717a', fontSize: 9 },
                    splitLine: { lineStyle: { color: '#18181b', type: 'dashed' } },
                    scale: true
                }
            ],
            dataZoom: [
                {
                    type: 'inside',
                    xAxisIndex: indicators.volume ? [0, 1] : [0],
                    start: 0,
                    end: 100
                }
            ],
            series
        };
    }, [data, indicators]);

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#09090b] border border-zinc-800 rounded-xl w-full max-w-4xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">

                {/* Header */}
                <div className="p-4 border-b border-zinc-800 flex justify-between items-start bg-zinc-900/50">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                {name} <span className="text-xs font-mono text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">{ticker}</span>
                            </h2>
                            {data && !loading && (
                                <div className="flex items-center gap-2">
                                    <span className="text-xl font-bold text-white font-mono">{data.price.toFixed(2)}</span>
                                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${data.change >= 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                        {data.change >= 0 ? '+' : ''}{data.change.toFixed(2)} ({data.chg_pct.toFixed(2)}%)
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Time Range Selectors */}
                        <div className="flex items-center gap-1 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800/50 w-fit">
                            {TIME_RANGES.map(range => (
                                <button
                                    key={range}
                                    onClick={() => !loading && setSelectedRange(range)}
                                    className={`
                                        px-2.5 py-1 text-[10px] font-bold rounded transition-all
                                        ${selectedRange === range
                                            ? 'bg-zinc-700 text-white shadow-sm'
                                            : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'}
                                    `}
                                >
                                    {range}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Toolbar de Indicadores */}
                <div className="px-4 py-2 border-b border-zinc-800 bg-[#09090b] flex items-center gap-4">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                        <Settings size={12} /> Indicadores:
                    </span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => toggleIndicator('volume')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded border text-[10px] font-bold uppercase transition-all ${indicators.volume ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}
                        >
                            <BarChart2 size={12} /> Volume
                        </button>
                        <button
                            onClick={() => toggleIndicator('ma20')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded border text-[10px] font-bold uppercase transition-all ${indicators.ma20 ? 'bg-blue-500/10 border-blue-500/30 text-blue-500' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}
                        >
                            <TrendingUp size={12} /> MA 20
                        </button>
                        <button
                            onClick={() => toggleIndicator('bb')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded border text-[10px] font-bold uppercase transition-all ${indicators.bb ? 'bg-purple-500/10 border-purple-500/30 text-purple-500' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}
                        >
                            <Layers size={12} /> Boll. Bands
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-hidden relative" style={{ minHeight: 350 }}>
                    {loading && (
                        <div className="absolute inset-0 z-20 bg-[#09090b]/80 flex items-center justify-center flex-col gap-3 backdrop-blur-sm">
                            <Loader2 size={32} className="animate-spin text-emerald-500" />
                            <span className="text-zinc-500 text-sm animate-pulse">Carregando dados ({selectedRange})...</span>
                        </div>
                    )}

                    {data && data.candles.length > 0 && (
                        <ReactECharts
                            ref={chartRef}
                            option={chartOptions}
                            style={{ width: '100%', height: '100%' }}
                            notMerge={true}
                            lazyUpdate={true}
                        />
                    )}
                </div>

                {/* Footer Stats & Actions */}
                {data && (
                    <div className="p-4 border-t border-zinc-800 bg-zinc-900/30 flex flex-col gap-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-zinc-900/30 p-2 rounded border border-zinc-800/50">
                                <span className="text-[9px] text-zinc-500 uppercase font-bold block">Open</span>
                                <span className="text-zinc-200 font-mono text-xs font-bold">{data.candles[data.candles.length - 1]?.open.toFixed(2)}</span>
                            </div>
                            <div className="bg-zinc-900/30 p-2 rounded border border-zinc-800/50">
                                <span className="text-[9px] text-zinc-500 uppercase font-bold block">High</span>
                                <span className="text-emerald-400 font-mono text-xs font-bold">{Math.max(...data.candles.map(c => c.high)).toFixed(2)}</span>
                            </div>
                            <div className="bg-zinc-900/30 p-2 rounded border border-zinc-800/50">
                                <span className="text-[9px] text-zinc-500 uppercase font-bold block">Low</span>
                                <span className="text-rose-400 font-mono text-xs font-bold">{Math.min(...data.candles.map(c => c.low)).toFixed(2)}</span>
                            </div>
                            <div className="bg-zinc-900/30 p-2 rounded border border-zinc-800/50">
                                <span className="text-[9px] text-zinc-500 uppercase font-bold block">Volume Médio</span>
                                <span className="text-zinc-200 font-mono text-xs font-bold">{(data.candles.reduce((a, b) => a + (b.volume || 0), 0) / data.candles.length / 1000).toFixed(1)}k</span>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-zinc-800/50">
                            <span className="text-[10px] text-zinc-500 flex items-center gap-1">
                                <Activity size={10} /> Dados fornecidos via API Teste (Delay ~15min)
                            </span>
                            <a
                                href={`https://br.tradingview.com/chart/?symbol=${ticker}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors"
                            >
                                Ir Operar <ExternalLink size={12} />
                            </a>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
