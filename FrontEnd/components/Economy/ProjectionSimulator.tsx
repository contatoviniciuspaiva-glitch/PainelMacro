
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, LineStyle, LineSeries } from 'lightweight-charts';
import { fetchIndicatorData, fetchAllIndicatorsMetadata } from '../../services/api';
import { MacroIndicator } from '../../config/indicators';
import { Calculator, Play, RotateCcw, Search, ChevronDown, ArrowRight } from 'lucide-react';

export const ProjectionSimulator: React.FC = () => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<IChartApi | null>(null);

    // Dados
    const [allIndicators, setAllIndicators] = useState<MacroIndicator[]>([]);
    const [selectedIndicator, setSelectedIndicator] = useState<MacroIndicator | null>(null);
    const [baseData, setBaseData] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);

    // Parâmetros de Projeção
    const [monthsToProject, setMonthsToProject] = useState(12);
    const [monthlyGrowth, setMonthlyGrowth] = useState(0.5); // %
    const [projectedData, setProjectedData] = useState<any[]>([]);

    useEffect(() => {
        const load = async () => {
            const list = await fetchAllIndicatorsMetadata();
            if (list.length > 0) {
                setAllIndicators(list);
                const selic = list.find(i => i.code === 433); // IPCA default
                if (selic) handleSelectIndicator(selic);
                else handleSelectIndicator(list[0]);
            }
        };
        load();
    }, []);

    const handleSelectIndicator = async (indicator: MacroIndicator) => {
        setSelectedIndicator(indicator);
        setDropdownOpen(false);
        const rawData = await fetchIndicatorData(indicator.code, 'mensal');
        const formatted = rawData.map((d: any) => ({
            time: d.date,
            value: d.value
        }));
        setBaseData(formatted);
        setProjectedData([]); // Limpa projeção anterior
    };

    const handleSimulate = () => {
        if (baseData.length === 0) return;

        const lastPoint = baseData[baseData.length - 1];
        let lastValue = lastPoint.value;
        let lastDate = new Date(lastPoint.time);

        const newPoints = [];
        // Adiciona o último ponto real como o primeiro da projeção para continuidade visual
        newPoints.push({ time: lastPoint.time, value: lastPoint.value });

        for (let i = 1; i <= monthsToProject; i++) {
            // Incrementa Mês
            lastDate.setMonth(lastDate.getMonth() + 1);
            const dateStr = lastDate.toISOString().split('T')[0];
            
            // Aplica Crescimento Composto
            lastValue = lastValue * (1 + (monthlyGrowth / 100));
            
            newPoints.push({ time: dateStr, value: lastValue });
        }
        setProjectedData(newPoints);
    };

    // --- CHART RENDER ---
    useEffect(() => {
        if (!chartContainerRef.current || baseData.length === 0) return;

        if (chartInstance.current) {
            try {
                chartInstance.current.remove();
            } catch(e) {}
            chartInstance.current = null;
        }

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: '#09090b' },
                textColor: '#71717a',
                fontFamily: 'monospace',
            },
            grid: {
                vertLines: { color: '#18181b' },
                horzLines: { color: '#18181b' },
            },
            width: chartContainerRef.current.clientWidth,
            height: chartContainerRef.current.clientHeight,
            crosshair: { mode: CrosshairMode.Normal },
            timeScale: { borderColor: '#27272a' },
            rightPriceScale: { borderColor: '#27272a' },
        });

        chartInstance.current = chart;

        try {
            // 1. Série Histórica (Sólida)
            const historySeries = chart.addSeries(LineSeries, {
                color: '#10b981',
                lineWidth: 2,
                title: 'Histórico'
            });
            historySeries.setData(baseData);

            // 2. Série Projetada (Tracejada)
            if (projectedData.length > 0) {
                const projectionSeries = chart.addSeries(LineSeries, {
                    color: '#f59e0b', // Amber
                    lineWidth: 2,
                    lineStyle: LineStyle.Dashed,
                    title: 'Projeção'
                });
                projectionSeries.setData(projectedData);
            }

            chart.timeScale().fitContent();
        } catch (e) {
            console.error("Erro ao plotar projeção:", e);
        }

        const handleResize = () => {
            if (chartContainerRef.current && chartInstance.current) {
                try {
                    chartInstance.current.applyOptions({ 
                        width: chartContainerRef.current.clientWidth,
                        height: chartContainerRef.current.clientHeight 
                    });
                } catch(e) {}
            }
        };
        window.addEventListener('resize', handleResize);
        
        return () => {
            window.removeEventListener('resize', handleResize);
            if (chartInstance.current) {
                try {
                    chartInstance.current.remove();
                } catch (e) {}
                chartInstance.current = null;
            }
        };
    }, [baseData, projectedData]);

    const filteredList = useMemo(() => {
        if (!searchQuery) return allIndicators;
        return allIndicators.filter(i => i.label.toLowerCase().includes(searchQuery.toLowerCase()));
    }, [allIndicators, searchQuery]);

    const handleClear = () => {
        setProjectedData([]);
    };

    return (
        <div className="flex h-full gap-4 bg-[#09090b] p-4 text-zinc-200">
            
            {/* SIDEBAR DE CONTROLE */}
            <div className="w-80 flex flex-col gap-6 border-r border-zinc-800 pr-4 shrink-0 overflow-y-auto">
                <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-4 flex items-center gap-2">
                        <Calculator size={16} className="text-emerald-500" /> Parâmetros
                    </h3>
                    
                    <div className="space-y-4">
                        {/* Seletor de Ativo */}
                        <div className="relative">
                            <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1 block">Indicador Base</label>
                            <button 
                                onClick={() => setDropdownOpen(!dropdownOpen)}
                                className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 px-3 py-2 rounded text-xs font-bold hover:border-emerald-500 transition-colors"
                            >
                                <span className="truncate">{selectedIndicator ? selectedIndicator.label : 'Carregando...'}</span>
                                <ChevronDown size={14}/>
                            </button>
                            {dropdownOpen && (
                                <div className="absolute top-full left-0 mt-2 w-full bg-[#0c0c0e] border border-zinc-700 rounded-lg shadow-xl z-50 p-2 max-h-64 overflow-y-auto custom-scrollbar">
                                    <input 
                                        autoFocus
                                        type="text" 
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded pl-2 py-1.5 text-xs text-white mb-2"
                                        placeholder="Filtrar..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    {filteredList.map(item => (
                                        <button 
                                            key={item.code} 
                                            onClick={() => handleSelectIndicator(item)}
                                            className="w-full text-left px-2 py-1.5 hover:bg-zinc-800 rounded text-[10px] text-zinc-300 font-medium truncate"
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Inputs de Premissa */}
                        <div>
                            <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1 block">Meses a Projetar</label>
                            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded px-3 py-2">
                                <input 
                                    type="number" 
                                    value={monthsToProject}
                                    onChange={(e) => setMonthsToProject(Number(e.target.value))}
                                    className="bg-transparent w-full text-sm font-mono text-white focus:outline-none"
                                />
                                <span className="text-xs text-zinc-500">M</span>
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] text-zinc-500 font-bold uppercase mb-1 block">Variação Mensal Média (%)</label>
                            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded px-3 py-2">
                                <input 
                                    type="number" 
                                    step="0.1"
                                    value={monthlyGrowth}
                                    onChange={(e) => setMonthlyGrowth(Number(e.target.value))}
                                    className="bg-transparent w-full text-sm font-mono text-white focus:outline-none"
                                />
                                <span className="text-xs text-zinc-500">%</span>
                            </div>
                            <p className="text-[9px] text-zinc-600 mt-1">Ex: 0.5% a.m para inflação controlada.</p>
                        </div>

                        <button 
                            onClick={handleSimulate}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 mt-2 transition-colors shadow-lg shadow-emerald-900/20"
                        >
                            <Play size={16} fill="white" /> Gerar Projeção
                        </button>
                    </div>
                </div>

                {projectedData.length > 0 && (
                    <div className="bg-zinc-900/50 p-4 rounded-lg border border-zinc-800 mt-4">
                        <h4 className="text-[10px] font-bold uppercase text-zinc-500 mb-2">Resultado Estimado</h4>
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-xs text-zinc-400">Valor Final:</span>
                            <span className="text-sm font-mono font-bold text-amber-500">{projectedData[projectedData.length-1].value.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-xs text-zinc-400">Data Final:</span>
                            <span className="text-xs font-mono text-zinc-300">{projectedData[projectedData.length-1].time}</span>
                        </div>
                    </div>
                )}
            </div>

            {/* ÁREA GRÁFICA */}
            <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        {selectedIndicator?.label || 'Simulador'} <span className="text-xs font-normal text-zinc-500 px-2 py-0.5 bg-zinc-900 rounded border border-zinc-800">Projeção Linear</span>
                    </h2>
                    {projectedData.length > 0 && (
                        <button onClick={handleClear} className="text-xs text-zinc-500 hover:text-white flex items-center gap-1">
                            <RotateCcw size={12}/> Limpar
                        </button>
                    )}
                </div>
                <div className="flex-1 bg-[#09090b] border border-zinc-800 rounded-lg relative overflow-hidden">
                    <div ref={chartContainerRef} className="w-full h-full" />
                </div>
            </div>

        </div>
    );
};
