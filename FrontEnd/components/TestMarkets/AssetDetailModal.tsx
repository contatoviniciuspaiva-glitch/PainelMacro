
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi, LineStyle, CandlestickSeries, HistogramSeries, LineSeries } from 'lightweight-charts';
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
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<IChartApi | null>(null);
    
    // Series Refs
    const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
    const maSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
    const bbUpperRef = useRef<ISeriesApi<"Line"> | null>(null);
    const bbLowerRef = useRef<ISeriesApi<"Line"> | null>(null);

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

    // 2. Initialize / Update Chart
    useEffect(() => {
        if (!data || !chartContainerRef.current) return;

        // Limpa gráfico anterior se existir
        if (chartInstance.current) {
            try {
                chartInstance.current.remove();
            } catch (e) {}
            chartInstance.current = null;
        }

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: '#09090b' },
                textColor: '#71717a',
            },
            grid: {
                vertLines: { color: '#18181b' },
                horzLines: { color: '#18181b' },
            },
            width: chartContainerRef.current.clientWidth,
            height: 350,
            crosshair: {
                mode: CrosshairMode.Normal,
            },
            rightPriceScale: {
                borderColor: '#27272a',
                visible: true,
            },
            timeScale: {
                borderColor: '#27272a',
                timeVisible: true,
            },
        });

        chartInstance.current = chart;

        try {
            // --- Main Series: Candlesticks ---
            const candlestickSeries = chart.addSeries(CandlestickSeries, {
                upColor: '#10b981',
                downColor: '#f43f5e',
                borderVisible: false,
                wickUpColor: '#10b981',
                wickDownColor: '#f43f5e',
            });
            candlestickSeries.setData(data.candles as any);
            candleSeriesRef.current = candlestickSeries;

            // --- Indicator: Volume ---
            if (indicators.volume) {
                const volumeSeries = chart.addSeries(HistogramSeries, {
                    color: '#262626',
                    priceFormat: { type: 'volume' },
                    priceScaleId: '', // Overlay no fundo
                });
                
                // Manual scale margins
                chart.priceScale('').applyOptions({
                    scaleMargins: { top: 0.8, bottom: 0 },
                });
                
                const volumeData = data.candles.map(c => ({
                    time: c.time,
                    value: c.volume || 0,
                    color: (c.close >= c.open) ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'
                }));
                
                volumeSeries.setData(volumeData as any);
                volumeSeriesRef.current = volumeSeries;
            }

            // --- Indicator: MA20 ---
            if (indicators.ma20) {
                const maSeries = chart.addSeries(LineSeries, {
                    color: '#3b82f6', // Blue
                    lineWidth: 2,
                    crosshairMarkerVisible: false,
                });
                const smaData = calculateSMA(data.candles, 20);
                maSeries.setData(smaData as any);
                maSeriesRef.current = maSeries;
            }

            // --- Indicator: Bollinger Bands ---
            if (indicators.bb) {
                const bbData = calculateBollingerBands(data.candles, 20, 2);
                
                const upper = chart.addSeries(LineSeries, {
                    color: 'rgba(168, 85, 247, 0.5)', // Purple
                    lineWidth: 1,
                    lineStyle: LineStyle.Dashed
                });
                const lower = chart.addSeries(LineSeries, {
                    color: 'rgba(168, 85, 247, 0.5)',
                    lineWidth: 1,
                    lineStyle: LineStyle.Dashed
                });

                upper.setData(bbData.upper as any);
                lower.setData(bbData.lower as any);
                
                bbUpperRef.current = upper;
                bbLowerRef.current = lower;
            }

            chart.timeScale().fitContent();
        } catch (e) {
            console.error("Erro ao plotar séries do modal:", e);
        }

        const handleResize = () => {
            if (chartContainerRef.current && chartInstance.current) {
                try {
                    chartInstance.current.applyOptions({ width: chartContainerRef.current.clientWidth });
                } catch (e) {}
            }
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            if (chartInstance.current) {
                try {
                    chartInstance.current.remove();
                } catch(e) {}
                chartInstance.current = null;
            }
        };
    }, [data, indicators]); 

    const toggleIndicator = (key: keyof typeof indicators) => {
        setIndicators(prev => ({ ...prev, [key]: !prev[key] }));
    };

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
                <div className="flex-1 overflow-hidden relative">
                    {loading && (
                        <div className="absolute inset-0 z-20 bg-[#09090b]/80 flex items-center justify-center flex-col gap-3 backdrop-blur-sm">
                            <Loader2 size={32} className="animate-spin text-emerald-500" />
                            <span className="text-zinc-500 text-sm animate-pulse">Carregando dados ({selectedRange})...</span>
                        </div>
                    )}
                    
                    {/* Gráfico Container */}
                    <div className="w-full h-full bg-[#09090b]" ref={chartContainerRef}></div>
                </div>

                {/* Footer Stats & Actions */}
                {data && (
                    <div className="p-4 border-t border-zinc-800 bg-zinc-900/30 flex flex-col gap-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-zinc-900/30 p-2 rounded border border-zinc-800/50">
                                <span className="text-[9px] text-zinc-500 uppercase font-bold block">Open</span>
                                <span className="text-zinc-200 font-mono text-xs font-bold">{data.candles[data.candles.length-1]?.open.toFixed(2)}</span>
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
                                <span className="text-zinc-200 font-mono text-xs font-bold">{(data.candles.reduce((a,b) => a + (b.volume || 0), 0) / data.candles.length / 1000).toFixed(1)}k</span>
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
