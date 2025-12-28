
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, LineStyle, MouseEventParams, LineSeries } from 'lightweight-charts';
import { Search, Plus, X, RefreshCw, Layers, TrendingUp, Calendar, Info, MousePointer2 } from 'lucide-react';
import { fetchIndicatorData, fetchAllIndicatorsMetadata } from '../../services/api';
import { MacroIndicator } from '../../config/indicators';

// Paleta de cores para as linhas (Neon & High Contrast)
const SERIES_COLORS = [
    '#10b981', // Emerald
    '#3b82f6', // Blue
    '#f59e0b', // Amber
    '#ec4899', // Pink
    '#8b5cf6', // Violet
    '#06b6d4', // Cyan
    '#f43f5e', // Rose
    '#84cc16'  // Lime
];

interface ActiveSeries {
    id: number;
    label: string;
    color: string;
    data: any[]; // Dados Originais
    seriesRef: any; // Referência interna do Lightweight Charts
}

interface LegendItem {
    id: number;
    label: string;
    value: string;
    color: string;
}

const TIMEFRAMES = [
    { label: '1M', days: 30 },
    { label: '6M', days: 180 },
    { label: '1A', days: 365 },
    { label: '5A', days: 1825 },
    { label: 'MAX', days: 0 },
];

export const ComparativeChart: React.FC = () => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartInstance = useRef<IChartApi | null>(null);
    
    // Estado
    const [allIndicators, setAllIndicators] = useState<MacroIndicator[]>([]);
    const [activeSeries, setActiveSeries] = useState<ActiveSeries[]>([]);
    const [legendValues, setLegendValues] = useState<LegendItem[]>([]);
    
    // UI State
    const [searchQuery, setSearchQuery] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [timeframe, setTimeframe] = useState('MAX');

    // 1. Carrega Lista de Indicadores (Metadados)
    useEffect(() => {
        const loadMeta = async () => {
            const list = await fetchAllIndicatorsMetadata();
            setAllIndicators(list);
            
            // Adiciona um padrão para não começar vazio (ex: IPCA - código 433)
            // Verifica se já não tem séries ativas para evitar duplicidade em re-renders
            if (activeSeries.length === 0) {
                const defaultInd = list.find(i => i.code === 433);
                if (defaultInd) addSeries(defaultInd);
            }
        };
        loadMeta();
    }, []);

    // 2. Inicializa o Gráfico
    useEffect(() => {
        if (!chartContainerRef.current) return;

        // Limpa instância anterior se existir
        if (chartInstance.current) {
            chartInstance.current.remove();
            chartInstance.current = null;
        }

        // --- CONFIGURAÇÃO AVANÇADA DO GRÁFICO ---
        const chartOptions = {
            layout: {
                background: { type: ColorType.Solid, color: '#09090b' },
                textColor: '#71717a',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: 11,
            },
            grid: {
                vertLines: { color: '#18181b' },
                horzLines: { color: '#18181b' },
            },
            width: chartContainerRef.current.clientWidth,
            height: chartContainerRef.current.clientHeight,
            crosshair: {
                mode: CrosshairMode.Normal,
                vertLine: {
                    width: 1 as any, // TypeScript strict fix for v5
                    color: '#52525b',
                    style: LineStyle.Dashed,
                    labelBackgroundColor: '#27272a',
                },
                horzLine: {
                    width: 1 as any, // TypeScript strict fix for v5
                    color: '#52525b',
                    style: LineStyle.Dashed,
                    labelBackgroundColor: '#27272a',
                },
            },
            // Eixo de Preço (Porcentagem)
            rightPriceScale: {
                borderColor: '#27272a',
                visible: true,
                scaleMargins: { top: 0.1, bottom: 0.1 },
                mode: 2, // Percentage Mode (Base 100 automatic handling by library in some versions, but we calculate manually for control)
                // Vamos usar modo Normal mas formatar os dados como % manualmente para garantir controle total da base 0
            },
            timeScale: {
                borderColor: '#27272a',
                timeVisible: true,
                secondsVisible: false, // Oculta segundos
            },
            // Navegação
            handleScroll: {
                mouseWheel: true,
                pressedMouseMove: true,
                horzTouch: true,
                vertTouch: false,
            },
            handleScale: {
                axisPressedMouseMove: true, // Zoom arrastando eixo
                mouseWheel: true,
                pinch: true,
            },
        };

        const chart = createChart(chartContainerRef.current, chartOptions);
        chartInstance.current = chart;

        // --- LÓGICA DE TOOLTIP / LEGENDA FLUTUANTE ---
        chart.subscribeCrosshairMove((param: MouseEventParams) => {
            if (
                param.point === undefined ||
                !param.time ||
                param.point.x < 0 ||
                param.point.x > chartContainerRef.current!.clientWidth ||
                param.point.y < 0 ||
                param.point.y > chartContainerRef.current!.clientHeight
            ) {
                // Se sair do gráfico, mostra os últimos valores conhecidos ou zera
                // Aqui optamos por manter o último valor para leitura fácil
                return;
            }

            const currentValues: LegendItem[] = [];
            
            // Itera sobre as séries ativas no React State (usando ref interna para mapear)
            // Precisamos acessar o estado mais recente de 'activeSeries'. 
            // Como estamos dentro de um closure do useEffect, activeSeries pode estar "stale".
            // Solução: Iterar sobre param.seriesData
            
            param.seriesData.forEach((value: any, seriesApi: any) => {
                // Encontrar a série correspondente no nosso estado
                // O Lightweight charts não expõe metadados fáceis no seriesApi, 
                // então usamos a cor ou options para identificar, ou iteramos nosso array.
                
                // Uma maneira robusta é olhar para `seriesApi.options().title` se definimos
                const title = seriesApi.options().title;
                const color = seriesApi.options().color;
                
                // Formata valor
                const formattedValue = typeof value.value === 'number' 
                    ? `${value.value > 0 ? '+' : ''}${value.value.toFixed(2)}%` 
                    : '--';

                currentValues.push({
                    id: Math.random(), // Temp ID
                    label: title,
                    value: formattedValue,
                    color: color
                });
            });

            setLegendValues(currentValues);
        });

        const handleResize = () => {
            if (chartContainerRef.current && chartInstance.current) {
                chartInstance.current.applyOptions({ 
                    width: chartContainerRef.current.clientWidth,
                    height: chartContainerRef.current.clientHeight
                });
            }
        };

        window.addEventListener('resize', handleResize);

        // Re-adicionar séries se houver (caso de hot reload ou re-init)
        if (activeSeries.length > 0) {
            restoreSeries(chart, activeSeries);
        }

        return () => {
            window.removeEventListener('resize', handleResize);
            if (chartInstance.current) {
                chartInstance.current.remove();
                chartInstance.current = null;
            }
        };
    }, []); // Array de dependências vazio para rodar apenas na montagem

    // Função auxiliar para restaurar séries ao recriar o gráfico (se necessário)
    const restoreSeries = (chart: IChartApi, seriesList: ActiveSeries[]) => {
        seriesList.forEach(s => {
            const lineSeries = chart.addSeries(LineSeries, {
                color: s.color,
                lineWidth: 2,
                title: s.label,
                priceFormat: {
                    type: 'custom',
                    formatter: (price: any) => `${price.toFixed(2)}%`,
                },
            });
            
            // Recalcula normalização (base 0)
            if (s.data.length > 0) {
                const firstValue = s.data[0].value;
                const normalizedData = s.data.map((d: any) => ({
                    time: d.date,
                    value: ((d.value - firstValue) / Math.abs(firstValue)) * 100
                }));
                lineSeries.setData(normalizedData);
                
                // Atualiza a ref no estado (hacky mas necessário pois a ref antiga morreu)
                s.seriesRef = lineSeries; 
            }
        });
    };

    // 3. Adicionar Série (Lógica de Negócio)
    const addSeries = async (indicator: MacroIndicator) => {
        if (!chartInstance.current) return;
        
        // Verifica duplicidade
        if (activeSeries.some(s => s.id === indicator.code)) {
            setIsDropdownOpen(false);
            return; 
        }

        setLoading(true);
        setIsDropdownOpen(false);
        setSearchQuery('');

        try {
            const rawData = await fetchIndicatorData(indicator.code, 'mensal');
            
            if (!rawData || rawData.length === 0) {
                alert('Sem dados disponíveis para este indicador.');
                return;
            }

            // NORMALIZAÇÃO: Base 0%
            const firstValue = rawData[0].value;
            const normalizedData = rawData.map((d: any) => ({
                time: d.date,
                value: ((d.value - firstValue) / Math.abs(firstValue)) * 100
            }));

            // Cor Cíclica
            const color = SERIES_COLORS[activeSeries.length % SERIES_COLORS.length];

            const lineSeries = chartInstance.current.addSeries(LineSeries, {
                color: color,
                lineWidth: 2,
                title: indicator.label,
                crosshairMarkerVisible: true,
                priceFormat: {
                    type: 'custom',
                    formatter: (price: any) => `${price.toFixed(2)}%`,
                },
            });

            lineSeries.setData(normalizedData);

            const newSeries: ActiveSeries = {
                id: indicator.code,
                label: indicator.label,
                color: color,
                data: rawData,
                seriesRef: lineSeries
            };

            setActiveSeries(prev => {
                const newState = [...prev, newSeries];
                // Atualiza a legenda inicial
                updateLegendState(newState);
                return newState;
            });
            
            chartInstance.current.timeScale().fitContent();

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    // Atualiza a legenda estática (quando não hover)
    const updateLegendState = (seriesList: ActiveSeries[]) => {
        const initialLegend = seriesList.map(s => {
            const lastPoint = s.data[s.data.length - 1];
            const firstPoint = s.data[0];
            const pctTotal = ((lastPoint.value - firstPoint.value) / Math.abs(firstPoint.value)) * 100;
            return {
                id: s.id,
                label: s.label,
                value: `${pctTotal > 0 ? '+' : ''}${pctTotal.toFixed(2)}%`,
                color: s.color
            };
        });
        setLegendValues(initialLegend);
    };

    const removeSeries = (id: number) => {
        if (!chartInstance.current) return;
        
        const seriesToRemove = activeSeries.find(s => s.id === id);
        if (seriesToRemove && seriesToRemove.seriesRef) {
            chartInstance.current.removeSeries(seriesToRemove.seriesRef);
            setActiveSeries(prev => {
                const newState = prev.filter(s => s.id !== id);
                updateLegendState(newState);
                return newState;
            });
        }
    };

    // 4. Controle de Timeframe (Zoom)
    const handleTimeRange = (rangeLabel: string, days: number) => {
        setTimeframe(rangeLabel);
        if (!chartInstance.current || activeSeries.length === 0) return;

        if (days === 0) {
            chartInstance.current.timeScale().fitContent();
        } else {
            // Pega a data mais recente de todas as séries
            let maxDate = new Date(0);
            activeSeries.forEach(s => {
                const last = new Date(s.data[s.data.length - 1].date);
                if (last > maxDate) maxDate = last;
            });

            const fromDate = new Date(maxDate);
            fromDate.setDate(fromDate.getDate() - days);

            chartInstance.current.timeScale().setVisibleRange({
                from: fromDate.toISOString().split('T')[0],
                to: maxDate.toISOString().split('T')[0],
            });
        }
    };

    // Filter Dropdown Logic
    const filteredOptions = useMemo(() => {
        if (!searchQuery) return allIndicators.slice(0, 50); 
        return allIndicators.filter(i => 
            i.label.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 20);
    }, [allIndicators, searchQuery]);

    return (
        <div className="flex flex-col h-full bg-[#09090b] text-zinc-300 font-sans relative">
            
            {/* --- TOP BAR: CONTROLS & HEADER --- */}
            <div className="flex flex-col md:flex-row items-center justify-between p-3 border-b border-zinc-800 bg-[#0c0c0e] gap-4 z-20">
                
                {/* Seção Título */}
                <div className="flex flex-col">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wide">
                        <TrendingUp size={16} className="text-emerald-500" /> Performance Relativa (%)
                    </h2>
                    <p className="text-[10px] text-zinc-500">
                        Base 0% normalizada no início do período.
                    </p>
                </div>

                {/* Seção Controles Centrais (Timeframe) */}
                <div className="flex bg-zinc-900 p-1 rounded-md border border-zinc-800">
                    {TIMEFRAMES.map((tf) => (
                        <button
                            key={tf.label}
                            onClick={() => handleTimeRange(tf.label, tf.days)}
                            className={`px-3 py-1 text-[10px] font-bold rounded transition-all ${
                                timeframe === tf.label 
                                ? 'bg-zinc-700 text-white shadow-sm' 
                                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
                            }`}
                        >
                            {tf.label}
                        </button>
                    ))}
                </div>

                {/* Seção Busca/Adicionar */}
                <div className="relative w-full md:w-auto">
                    <button 
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-bold transition-colors w-full md:w-56 border ${isDropdownOpen ? 'bg-zinc-800 border-zinc-600 text-white' : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white'}`}
                    >
                        {isDropdownOpen ? <X size={14} /> : <Plus size={14} />}
                        {isDropdownOpen ? 'Fechar' : 'Adicionar Indicador'}
                    </button>

                    {isDropdownOpen && (
                        <div className="absolute top-full right-0 mt-2 w-full md:w-80 bg-[#18181b] border border-zinc-700 rounded-lg shadow-2xl p-3 animate-in fade-in slide-in-from-top-2 z-50">
                            <div className="relative mb-3">
                                <Search className="absolute left-3 top-2.5 text-zinc-500" size={14} />
                                <input 
                                    autoFocus
                                    type="text" 
                                    placeholder="Buscar (ex: IPCA, PIB, Dólar)..." 
                                    className="w-full bg-zinc-900 border border-zinc-800 text-white pl-9 pr-3 py-2 rounded text-xs focus:outline-none focus:border-emerald-500"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
                                {filteredOptions.map((item) => (
                                    <button
                                        key={item.code}
                                        onClick={() => addSeries(item)}
                                        className="w-full text-left px-3 py-2 rounded hover:bg-zinc-800 text-xs text-zinc-300 flex items-center justify-between group"
                                    >
                                        <span className="truncate pr-2">{item.label}</span>
                                        <span className="text-[10px] text-zinc-600 font-mono group-hover:text-zinc-400">{item.unit}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden relative">
                
                {/* --- FLOATING LEGEND (OVERLAY) --- */}
                <div className="absolute top-4 left-4 z-10 bg-[#09090b]/80 backdrop-blur-sm border border-zinc-800 rounded-lg p-3 shadow-lg pointer-events-none max-w-[250px]">
                    <h4 className="text-[9px] font-bold text-zinc-500 uppercase mb-2 border-b border-zinc-800 pb-1">
                        Valores no Cursor
                    </h4>
                    <div className="space-y-1.5">
                        {legendValues.length === 0 ? (
                            <span className="text-[10px] text-zinc-600 italic">Mova o mouse sobre o gráfico...</span>
                        ) : (
                            legendValues.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }}></div>
                                        <span className="text-[10px] font-bold text-zinc-300 truncate" style={{color: item.color}}>
                                            {item.label}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-mono font-bold text-white">
                                        {item.value}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* --- CHART AREA --- */}
                <div className="flex-1 relative bg-[#09090b]">
                    {loading && (
                        <div className="absolute inset-0 z-20 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                            <RefreshCw className="animate-spin text-emerald-500" size={32} />
                        </div>
                    )}
                    <div ref={chartContainerRef} className="w-full h-full" />
                    
                    {/* Watermark */}
                    <div className="absolute bottom-3 right-16 pointer-events-none opacity-30 flex items-center gap-2 text-zinc-600 text-[10px] font-mono">
                        <MousePointer2 size={12} /> Scroll para Zoom | Clique e arraste para Mover
                    </div>
                </div>

                {/* --- SIDEBAR ACTIVE SERIES --- */}
                <div className="w-56 bg-[#0c0c0e] border-l border-zinc-800 p-3 overflow-y-auto shrink-0 flex flex-col gap-4">
                    <div>
                        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Layers size={12} /> Gerenciar
                        </h3>
                        <div className="space-y-2">
                            {activeSeries.length === 0 ? (
                                <p className="text-[10px] text-zinc-600 italic text-center py-4 border border-dashed border-zinc-800 rounded">
                                    Adicione indicadores para comparar.
                                </p>
                            ) : (
                                activeSeries.map((series) => (
                                    <div key={series.id} className="bg-zinc-900/50 border border-zinc-800 rounded p-2 flex items-center justify-between group hover:border-zinc-600 transition-colors">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: series.color }}></div>
                                            <span className="text-[10px] font-bold text-zinc-400 truncate" title={series.label}>
                                                {series.label}
                                            </span>
                                        </div>
                                        <button 
                                            onClick={() => removeSeries(series.id)}
                                            className="text-zinc-600 hover:text-rose-500 p-1 opacity-50 group-hover:opacity-100 transition-opacity"
                                            title="Remover"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="mt-auto p-3 bg-zinc-900/30 rounded border border-zinc-800/50 text-[9px] text-zinc-500 leading-relaxed">
                        <strong className="block text-zinc-400 mb-1 flex items-center gap-1"><Info size={10}/> Info:</strong>
                        Todos os indicadores são rebaseados para 0% no início da série histórica carregada para permitir a comparação de tendências relativas.
                    </div>
                </div>

            </div>
        </div>
    );
};
