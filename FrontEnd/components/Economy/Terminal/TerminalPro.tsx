
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, LineStyle, ISeriesApi, PriceScaleMode, MouseEventParams, AreaSeries, LineSeries, HistogramSeries } from 'lightweight-charts';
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
import { RecessionPrimitive, alignRecessions } from './plugins/RecessionPrimitive';
import { ProjectionSimulator } from '../ProjectionSimulator';

export interface ActiveIndicator {
  name: string;
  label: string;
  paneId: string;
  color: string;
  seriesType?: 'normal' | 'price';
  code?: number;
  seriesRef?: ISeriesApi<"Line" | "Area" | "Histogram">; 
  lineWidth?: number;
  lineStyle?: number; 
  internalId: string;
  scaleId?: string;
  rawData?: any[];
  allowedViews?: string[];
  unit?: string;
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
  showGrid: true // Grid on by default for pro look
};

const getSeriesLabelFormat = (unit: string, label: string = '', showName: boolean = false) => {
    return { 
        type: 'custom', 
        formatter: (price: number) => {
            if(unit === '%') return `${price.toFixed(2)}%`;
            return showName ? `${label}   ${price.toFixed(2)}` : price.toFixed(2); 
        }, 
        minMove: 0.01 
    };
};

// --- SUB-COMPONENTS ---

const TerminalMenuBar = () => (
    <div className="h-8 bg-[#0c0c0e] border-b border-zinc-800 flex items-center justify-between px-3 text-[11px] text-zinc-400 select-none">
        <div className="flex items-center gap-1">
            <div className="flex items-center gap-2 pr-3 border-r border-zinc-800 mr-2">
                <Menu size={14} className="text-zinc-500"/>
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
            <span className="font-mono">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
    </div>
);

const ChartLegend: React.FC<{ 
    mainIndicator: MacroIndicator | null;
    activeIndicators: ActiveIndicator[];
    crosshairValues: Record<string, string>; 
}> = ({ mainIndicator, activeIndicators, crosshairValues }) => {
    if (!mainIndicator) return null;
    
    // Status Line (OHLC Mock for visual completeness)
    const displayValue = crosshairValues['main'] || '---';
    
    return (
        <div className="absolute top-0 left-0 right-0 z-[30] pointer-events-none flex flex-col">
            {/* Status Line Bar */}
            <div className="flex items-center gap-4 px-3 py-1.5 bg-zinc-900/80 border-b border-zinc-800/50 backdrop-blur-sm text-[10px] font-mono text-zinc-400">
                <span className="font-bold text-emerald-500 uppercase tracking-wider">{mainIndicator.label}</span>
                <span className="flex gap-1">
                    <span className="text-zinc-500">VAL:</span> 
                    <span className={`font-bold ${displayValue !== '---' ? 'text-white' : ''}`}>{displayValue}</span>
                </span>
                {/* Simulated OHLC for "Pro" feel even if data is monthly */}
                {displayValue !== '---' && (
                    <>
                        <span className="hidden sm:flex gap-1"><span className="text-zinc-500">ABR:</span> {displayValue}</span>
                        <span className="hidden sm:flex gap-1"><span className="text-zinc-500">MAX:</span> {displayValue}</span>
                        <span className="hidden sm:flex gap-1"><span className="text-zinc-500">MIN:</span> {displayValue}</span>
                    </>
                )}
            </div>

            {/* Float Legend for Comparisons */}
            <div className="p-3 flex flex-col gap-1">
                {activeIndicators.map((ai, idx) => (
                    <div key={idx} className="flex items-center gap-2 px-2 py-1 rounded bg-black/60 backdrop-blur-[1px] border border-zinc-800/50 shadow-sm w-fit animate-in fade-in slide-in-from-left-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ai.color }}></div>
                        <span className="text-[10px] font-bold text-zinc-300 shadow-black drop-shadow-md">{ai.label}</span>
                        {crosshairValues[ai.internalId] && <span className="text-[10px] font-mono text-white font-bold ml-1">{crosshairValues[ai.internalId]}</span>}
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

type DrawingObject = | { id: string; type: 'priceLine'; ref: any; price: number } | { id: string; type: 'canvasPath'; path: {x: number, y: number}[] };

export const TerminalPro: React.FC<TerminalProProps> = ({ onBack, initialIndicator }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<IChartApi | null>(null);
  const recessionPrimitiveRef = useRef<RecessionPrimitive | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<"Area" | "Line" | "Histogram"> | null>(null);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const currentPathRef = useRef<{x: number, y: number}[]>([]);
  const historyRef = useRef<DrawingObject[]>([]);
  const [drawingTool, setDrawingTool] = useState<string>('cursor');
  const drawingToolRef = useRef<string>('cursor');

  const [mainDataRaw, setMainDataRaw] = useState<any[]>([]);
  const [activeIndicators, setActiveIndicators] = useState<ActiveIndicator[]>([]);
  const [themeConfig, setThemeConfig] = useState<TerminalConfig>(initialTheme);
  
  // UI States
  const [showIndicatorsModal, setShowIndicatorsModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [searchMode, setSearchMode] = useState<'main' | 'compare'>('main');
  const [activeChartType, setActiveChartType] = useState('area');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // *** LAYOUT STATE: Table Visible by Default ***
  const [showTable, setShowTable] = useState(true); 
  const [showProjectionModal, setShowProjectionModal] = useState(false);

  const [analysisMode, setAnalysisMode] = useState('value');
  const [selectedIndicator, setSelectedIndicator] = useState<MacroIndicator | null>(null);
  const [indicatorsList, setIndicatorsList] = useState<MacroIndicator[]>([]);
  const [favorites, setFavorites] = useState<number[]>([433, 4189]); 
  const [dataError, setDataError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [crosshairValues, setCrosshairValues] = useState<Record<string, string>>({});

  // Computed Values
  const favoriteIndicators = useMemo(() => {
      return indicatorsList.filter(ind => favorites.includes(ind.code));
  }, [indicatorsList, favorites]);

  const loadMainData = async (ind: MacroIndicator) => {
      if (!chartInstance.current) return;
      setLoading(true); setDataError(false);
      recessionPrimitiveRef.current = null;
      
      // AUTO-OPEN TABLE: Requirement - Data table must be on screen
      setShowTable(true);

      // Cleanup previous
      activeIndicators.forEach(ai => { if (chartInstance.current && ai.seriesRef) try { chartInstance.current.removeSeries(ai.seriesRef); } catch(e){} });
      if (mainSeriesRef.current) { try { chartInstance.current.removeSeries(mainSeriesRef.current); } catch(e){} mainSeriesRef.current = null; }
      setActiveIndicators([]);

      try {
          const rawData = await fetchIndicatorData(ind.code, 'mensal'); 
          if (!rawData || rawData.length === 0) { setDataError(true); setLoading(false); return; }
          setMainDataRaw(rawData); // Store for Table

          const modeToUse = (ind.defaultView && ['YOY', 'MOM', '12M'].includes(ind.defaultView)) ? ind.defaultView.toLowerCase() === '12m' ? 'acum_12m' : ind.defaultView.toLowerCase() : 'value';
          setAnalysisMode(modeToUse);

          const formattedData = rawData.map((d: any) => ({ time: d.date, value: d[modeToUse] !== undefined ? parseFloat(d[modeToUse]) : parseFloat(d.value) })).filter((d: any) => !isNaN(d.value)).sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());
          
          const priceFormat = getSeriesLabelFormat(ind.unit, ind.label);
          const initialColor = '#10B981';

          let series;
          if (activeChartType === 'line') series = chartInstance.current.addSeries(LineSeries, { color: initialColor, lineWidth: 2, priceFormat: priceFormat as any });
          else if (activeChartType === 'bar') series = chartInstance.current.addSeries(HistogramSeries, { color: initialColor, priceFormat: priceFormat as any });
          else series = chartInstance.current.addSeries(AreaSeries, { lineColor: initialColor, topColor: `${initialColor}4D`, bottomColor: `${initialColor}03`, lineWidth: 2, priceFormat: priceFormat as any });
          
          series.setData(formattedData);
          mainSeriesRef.current = series;
          
          chartInstance.current.timeScale().fitContent();
      } catch (e) { console.error(e); setDataError(true); } finally { setLoading(false); }
  };

  const handleAddComparison = async (indicator: MacroIndicator, mode: 'merge' | 'new_price' | 'new_pane' = 'merge') => {
      if (!chartInstance.current) return;
      setLoading(true);
      try {
          const rawData = await fetchIndicatorData(indicator.code, 'mensal');
          const formattedData = rawData.map((d: any) => ({ time: d.date, value: d[analysisMode] ?? d.value })).sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());
          
          const color = COMPARE_COLORS[activeIndicators.length % COMPARE_COLORS.length];
          const series = chartInstance.current.addSeries(LineSeries, { color, lineWidth: 2, title: indicator.label });
          series.setData(formattedData);
          
          setActiveIndicators(prev => [...prev, {
              name: indicator.label, label: indicator.label, code: indicator.code, paneId: 'main', color, seriesRef: series, internalId: `comp-${Date.now()}`
          }]);
          setShowSearchModal(false);
      } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  // Init Chart
  useEffect(() => {
      if (!chartContainerRef.current) return;
      const chart = createChart(chartContainerRef.current, {
          layout: { background: { type: ColorType.Solid, color: themeConfig.bgColor }, textColor: themeConfig.textColor },
          grid: { vertLines: { color: themeConfig.showGrid ? themeConfig.gridColor : 'transparent' }, horzLines: { color: themeConfig.showGrid ? themeConfig.gridColor : 'transparent' } },
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
          timeScale: { borderColor: '#27272a', timeVisible: true },
          rightPriceScale: { borderColor: '#27272a', visible: true, autoScale: true },
      });
      chartInstance.current = chart;

      // Crosshair
      chart.subscribeCrosshairMove((param: MouseEventParams) => {
          if (!param.time || !param.seriesData) { setCrosshairValues({}); return; }
          const values: Record<string, string> = {};
          param.seriesData.forEach((val, series) => {
             // @ts-ignore
             values[series === mainSeriesRef.current ? 'main' : 'compare'] = val.value !== undefined ? val.value.toFixed(2) : '';
          });
          setCrosshairValues(values);
      });

      const resizeObserver = new ResizeObserver((entries) => {
          if (entries[0]?.contentRect && chartInstance.current) {
              chartInstance.current.applyOptions({ width: entries[0].contentRect.width, height: entries[0].contentRect.height });
              if(canvasRef.current) { canvasRef.current.width = entries[0].contentRect.width; canvasRef.current.height = entries[0].contentRect.height; }
          }
      });
      resizeObserver.observe(chartContainerRef.current);

      // Load Initial
      const target = initialIndicator || { code: 433, label: 'IPCA (Oficial)', unit: '%', defaultView: 'YOY', allowedViews: ['MENSAL'], category: 'INFLAÇÃO' } as MacroIndicator;
      setSelectedIndicator(target);
      loadMainData(target);

      // Load Meta
      fetchAllIndicatorsMetadata().then(list => { if(list.length) setIndicatorsList(list); });

      return () => { resizeObserver.disconnect(); chart.remove(); chartInstance.current = null; };
  }, []);

  const handleSelectTool = (tool: string) => {
      setDrawingTool(tool);
      drawingToolRef.current = tool;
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

  return (
    <div className="flex flex-col h-full w-full bg-[#09090b] text-zinc-300 font-sans overflow-hidden relative">
      
      {/* Modals */}
      {showIndicatorsModal && ( <IndicatorsModal onClose={() => setShowIndicatorsModal(false)} onSelect={() => {}} /> )}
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
            chartInstance={chartInstance}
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
                
                <ChartLegend mainIndicator={selectedIndicator} activeIndicators={activeIndicators} crosshairValues={crosshairValues} />
                
                {/* Floating Buttons */}
                <div className="absolute top-10 right-4 flex flex-col gap-2 z-30">
                    <button 
                        onClick={() => setShowProjectionModal(true)}
                        className="bg-zinc-800/80 hover:bg-emerald-600/80 text-white px-3 py-1.5 rounded text-xs font-bold flex items-center gap-2 border border-zinc-700 transition-colors backdrop-blur-sm shadow-lg"
                    >
                        <Calculator size={14} /> Simular
                    </button>
                </div>

                <div ref={chartContainerRef} className="w-full h-full" />
                <canvas ref={canvasRef} className="absolute inset-0 z-10 pointer-events-none" />
                {loading && <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50"><RefreshCw className="animate-spin text-emerald-500" /></div>}
            </div>

            {/* DATA TABLE PANEL */}
            {showTable ? (
                <div className="h-[45%] border-t border-zinc-800 bg-[#0c0c0e] flex flex-col shrink-0 transition-all shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.3)] z-30">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-[#18181b]">
                        <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                            <Table size={14} className="text-emerald-500"/> 
                            Dados: {selectedIndicator?.label}
                        </h4>
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={handleDownloadCSV} 
                                className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-600/30 text-emerald-500 hover:text-emerald-400 rounded text-[10px] font-bold uppercase transition-colors"
                                title="Baixar CSV"
                            >
                                <Download size={12}/> Exportar CSV
                            </button>
                            <div className="h-4 w-px bg-zinc-700"></div>
                            <button onClick={() => setShowTable(false)} className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors" title="Minimizar">
                                <ChevronDown size={16}/>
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
                        <ChevronUp size={14} className="text-emerald-500"/> 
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
                    if (chartInstance.current && ind.seriesRef) chartInstance.current.removeSeries(ind.seriesRef);
                    setActiveIndicators(prev => prev.filter(i => i !== ind));
                }}
                onUpdateIndicatorColor={(ind, color) => ind.seriesRef?.applyOptions({ color })}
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
                      <h2 className="text-white font-bold flex items-center gap-2"><Calculator size={20} className="text-emerald-500"/> Simulador de Projeção</h2>
                      <button onClick={() => setShowProjectionModal(false)} className="text-zinc-400 hover:text-white"><X size={24}/></button>
                  </div>
                  <div className="flex-1 overflow-hidden">
                      {/* Reuse existing component */}
                      <ProjectionSimulator />
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
