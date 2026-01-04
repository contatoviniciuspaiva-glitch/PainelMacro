/**
 * ==============================================================================
 * CHARTBUILDER.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to ChartBuilder.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


// ... (Imports unchanged)
import React, { useState, useEffect, useMemo } from 'react';
import { 
    Plus, Settings, Save, Trash2, Layers, TrendingUp, BarChart2, Activity, 
    Calendar, Maximize, RotateCcw, X, Eye, EyeOff, LayoutTemplate, 
    ScatterChart, PieChart, CalendarDays
} from 'lucide-react';
import { AdvancedChartWidget, WidgetConfig, SeriesConfig } from './AdvancedChartWidget';
import { AssetSearchModal } from './Terminal/AssetSearchModal';
import { fetchRecessions, getRecessionClusters, fetchAllIndicatorsMetadata } from '../../services/api';
import { MacroIndicator, MENU_STRUCTURE } from '../../config/indicators';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e', '#84cc16'];

export const ChartBuilder: React.FC = () => {
    // ... (State declarations unchanged)
    const [config, setConfig] = useState<WidgetConfig>({
        id: `w-${Date.now()}`,
        series: [],
        chartType: 'line',
        showRecessions: false,
        showGrid: true,
        showDataZoom: true,
        normalize: false,
        leftAxisLog: false,
        rightAxisLog: false,
        themeColor: '#10b981',
        title: 'Novo Gráfico',
        legendPosition: 'top',
        scatterGranularity: 'monthly',
        seasShowRealLines: true,
        seasShowAverage: true,
        seasLookbackYears: 5,
        seasUseHistoricalAvg: false
    });

    const [recessionData, setRecessionData] = useState<any[]>([]);
    const [indicators, setIndicators] = useState<MacroIndicator[]>([]);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [favorites, setFavorites] = useState<number[]>([]);

    useEffect(() => {
        const load = async () => {
            const [recData, indData] = await Promise.all([
                fetchRecessions(),
                fetchAllIndicatorsMetadata()
            ]);
            setRecessionData(getRecessionClusters(recData));
            if (indData && indData.length > 0) setIndicators(indData);
            else setIndicators(MENU_STRUCTURE.flatMap(c => c.items.map(i => ({...i, category: c.category}))));
        };
        load();
    }, []);

    // ... (addSeries, updateSeries, removeSeries, handleReset functions unchanged)
    const addSeries = (indicator: MacroIndicator) => {
        const newSeries: SeriesConfig = {
            id: `s-${Date.now()}-${indicator.code}`,
            indicator: indicator,
            type: ['pie', 'gauge', 'scatter', 'seasonality'].includes(config.chartType) ? 'line' : (config.chartType as any),
            color: COLORS[config.series.length % COLORS.length],
            yAxisIndex: 0,
            viewMode: indicator.defaultView as any || 'value',
            lineStyle: 'solid',
            smooth: false,
            nameOverride: indicator.label,
            showLabels: 'none',
            labelFontSize: 9,
            labelFontWeight: 'normal',
            visible: true
        };
        
        setConfig(prev => {
            const updatedSeries = [...prev.series, newSeries];
            let updates: any = {};
            if (prev.chartType === 'scatter') {
                if (!prev.scatterXSeriesId && updatedSeries.length > 0) updates.scatterXSeriesId = updatedSeries[0].id;
                if (!prev.scatterYSeriesId && updatedSeries.length > 1) updates.scatterYSeriesId = updatedSeries[1].id;
            }
            return { ...prev, series: updatedSeries, ...updates };
        });
        setIsSearchOpen(false);
    };

    const updateSeries = (id: string, field: keyof SeriesConfig, value: any) => {
        setConfig(prev => ({
            ...prev,
            series: prev.series.map(s => s.id === id ? { ...s, [field]: value } : s)
        }));
    };

    const removeSeries = (id: string) => {
        setConfig(prev => ({
            ...prev,
            series: prev.series.filter(s => s.id !== id)
        }));
    };

    const handleReset = () => {
        if(window.confirm("Limpar todas as configurações?")) {
            setConfig(prev => ({
                ...prev,
                series: [],
                title: 'Novo Gráfico',
                chartType: 'line'
            }));
        }
    };

    return (
        <div className="flex h-full bg-[#09090b] text-zinc-300">
            {/* SEARCH MODAL */}
            <AssetSearchModal 
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
                indicators={indicators}
                onSelect={addSeries}
                favorites={favorites}
                onToggleFavorite={(code) => setFavorites(prev => prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code])}
            />

            {/* LEFT SIDEBAR: CONFIG */}
            <div className="w-80 border-r border-zinc-800 flex flex-col bg-[#0c0c0e]">
                <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <LayoutTemplate size={16} className="text-emerald-500" /> Studio
                    </h2>
                    <button onClick={handleReset} className="p-1.5 hover:bg-zinc-800 rounded text-zinc-500 hover:text-white transition-colors">
                        <RotateCcw size={14} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
                    
                    {/* 1. Global Settings */}
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Título</label>
                            <input 
                                type="text" 
                                value={config.title}
                                onChange={(e) => setConfig(p => ({...p, title: e.target.value}))}
                                className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1.5 text-xs text-white focus:border-emerald-500 outline-none"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase">Tipo de Gráfico</label>
                            <div className="grid grid-cols-3 gap-1">
                                {[
                                    { id: 'line', icon: TrendingUp, label: 'Linha' },
                                    { id: 'area', icon: Activity, label: 'Área' },
                                    { id: 'bar', icon: BarChart2, label: 'Barra' },
                                    { id: 'scatter', icon: ScatterChart, label: 'Disp.' },
                                    { id: 'seasonality', icon: CalendarDays, label: 'Sazon.' },
                                    { id: 'pie', icon: PieChart, label: 'Pizza' }
                                ].map(type => (
                                    <button
                                        key={type.id}
                                        onClick={() => setConfig(p => ({...p, chartType: type.id as any}))}
                                        className={`flex flex-col items-center justify-center p-2 rounded border transition-all ${config.chartType === type.id ? 'bg-zinc-800 border-emerald-500 text-emerald-500' : 'bg-transparent border-zinc-800 text-zinc-500 hover:bg-zinc-900'}`}
                                        title={type.label}
                                    >
                                        <type.icon size={16} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button 
                                onClick={() => setConfig(p => ({...p, showRecessions: !p.showRecessions}))}
                                className={`px-2 py-1.5 rounded border text-[10px] font-bold uppercase transition-all ${config.showRecessions ? 'bg-rose-900/20 border-rose-500/50 text-rose-400' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
                            >
                                Recessões
                            </button>
                            <button 
                                onClick={() => setConfig(p => ({...p, normalize: !p.normalize}))}
                                className={`px-2 py-1.5 rounded border text-[10px] font-bold uppercase transition-all ${config.normalize ? 'bg-blue-900/20 border-blue-500/50 text-blue-400' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
                            >
                                Base 100
                            </button>
                        </div>
                    </div>

                    {/* 2. Series Management */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-zinc-800 pb-1">
                            <span className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                                <Layers size={12} /> Séries ({config.series.length})
                            </span>
                            <button onClick={() => setIsSearchOpen(true)} className="text-emerald-500 hover:text-emerald-400 p-1">
                                <Plus size={14} />
                            </button>
                        </div>

                        <div className="space-y-2">
                            {config.series.map((series, idx) => (
                                <div key={series.id} className="bg-zinc-900 border border-zinc-800 rounded p-2 group hover:border-zinc-700 transition-colors">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <input 
                                                type="color" 
                                                value={series.color}
                                                onChange={(e) => updateSeries(series.id, 'color', e.target.value)}
                                                className="w-4 h-4 rounded bg-transparent border-0 cursor-pointer p-0"
                                            />
                                            <span className="text-xs font-bold text-zinc-300 truncate" title={series.indicator.label}>{series.nameOverride || series.indicator.label}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => updateSeries(series.id, 'visible', !series.visible)} className="text-zinc-500 hover:text-white p-1">
                                                {series.visible !== false ? <Eye size={12}/> : <EyeOff size={12}/>}
                                            </button>
                                            <button onClick={() => removeSeries(series.id)} className="text-zinc-500 hover:text-rose-500 p-1">
                                                <Trash2 size={12}/>
                                            </button>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-2">
                                        <select 
                                            value={series.viewMode}
                                            onChange={(e) => updateSeries(series.id, 'viewMode', e.target.value)}
                                            className="bg-black border border-zinc-800 rounded px-1 py-1 text-[9px] text-zinc-400 outline-none"
                                        >
                                            <option value="value">Valor</option>
                                            <option value="mom">MoM %</option>
                                            <option value="yoy">YoY %</option>
                                            <option value="12m">12m %</option>
                                        </select>
                                        <div className="flex bg-black border border-zinc-800 rounded p-0.5">
                                            <button onClick={() => updateSeries(series.id, 'yAxisIndex', 0)} className={`flex-1 text-[9px] rounded ${series.yAxisIndex === 0 ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}>L</button>
                                            <button onClick={() => updateSeries(series.id, 'yAxisIndex', 1)} className={`flex-1 text-[9px] rounded ${series.yAxisIndex === 1 ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}>R</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {config.series.length === 0 && (
                                <div className="text-center py-4 text-zinc-600 text-xs italic border border-dashed border-zinc-800 rounded">
                                    Nenhuma série adicionada.
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            {/* MAIN AREA: CHART */}
            <div className="flex-1 flex flex-col p-6 bg-[#09090b] relative">
                <div className="flex-1 bg-[#0c0c0e] border border-zinc-800 rounded-lg shadow-2xl overflow-hidden relative">
                    {config.series.length === 0 ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500 gap-4">
                            <BarChart2 size={48} className="opacity-20" />
                            <p className="text-sm">Adicione séries para visualizar o gráfico.</p>
                            <button 
                                onClick={() => setIsSearchOpen(true)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase transition-colors"
                            >
                                <Plus size={14} className="inline mr-1" /> Adicionar Dados
                            </button>
                        </div>
                    ) : (
                        <AdvancedChartWidget 
                            config={config} 
                            recessionData={recessionData}
                            onConfigChange={setConfig} // Allow internal updates (e.g. seasonality year colors) to reflect back to local state
                        />
                    )}
                </div>
            </div>
        </div>
    );
};
