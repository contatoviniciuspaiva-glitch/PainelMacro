/**
 * ==============================================================================
 * CATEGORYDASHBOARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to CategoryDashboard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState, useCallback, useRef } from 'react';
import { MacroCategory, MacroIndicator } from '@/config/indicators';
import { AdvancedChartWidget, WidgetConfig } from './AdvancedChartWidget';
import { Plus, LayoutGrid, RotateCcw, ArrowLeft, Check, Code, ChevronDown, LayoutTemplate, Save, Trash2 } from 'lucide-react';
import { WidgetBuilderModal } from './WidgetBuilderModal';
import { fetchRecessions, getRecessionClusters, fetchAllIndicatorsMetadata } from '@/services/api';
import { indicatorCache } from '@/services/indicatorCache';
import { DEFAULT_PRESETS } from './dashboardPresets';
import { Responsive } from 'react-grid-layout';

// Custom WidthProvider robusto para substituir o da lib que falhou
const ValidWidthProvider = (WrappedComponent: any) => {
  return (props: any) => {
    const [width, setWidth] = useState(1280);
    const elementRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!elementRef.current) return;

      const measure = () => {
        if (elementRef.current) {
          setWidth(elementRef.current.offsetWidth);
        }
      };

      measure();

      const resizeObserver = new ResizeObserver(() => measure());
      resizeObserver.observe(elementRef.current);

      window.addEventListener('resize', measure);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener('resize', measure);
      };
    }, []);

    return (
      <div ref={elementRef} style={{ width: '100%' }}>
        <WrappedComponent {...props} width={width} />
      </div>
    );
  };
};

const ResponsiveGridLayout = ValidWidthProvider(Responsive);

// Interface local para evitar conflitos de tipo com a exportaÃ§Ã£o 'Layout' do react-grid-layout
interface GridItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  static?: boolean;
  moved?: boolean;
}

// --- PRESETS ---

// Presets movidos para arquivo externo: ./dashboardPresets.ts
const PRESETS: Record<string, any> = DEFAULT_PRESETS;


interface CategoryDashboardProps {
  category: MacroCategory;
  onSelectIndicator: (indicator: MacroIndicator) => void;
  onBack?: () => void;
  allIndicators?: MacroIndicator[];
}

export const CategoryDashboard: React.FC<CategoryDashboardProps> = ({ category, onSelectIndicator, onBack, allIndicators }) => {
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);
  const [layouts, setLayouts] = useState<{ [key: string]: GridItem[] }>({ lg: [], md: [], sm: [] });
  const [recessionData, setRecessionData] = useState<any[]>([]);
  const [dataReady, setDataReady] = useState(false); // PERFORMANCE: Tracks when prefetch completes

  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  // Layout Management
  const [currentLayoutName, setCurrentLayoutName] = useState('Personalizado');
  const [isLayoutMenuOpen, setIsLayoutMenuOpen] = useState(false);
  const [userPresets, setUserPresets] = useState<{ name: string, widgets: WidgetConfig[], layouts: any }[]>([]);

  const [builderIndicators, setBuilderIndicators] = useState<MacroIndicator[]>([]);

  // Load available indicators for Builder
  useEffect(() => {
    if (allIndicators && allIndicators.length > 0) {
      setBuilderIndicators(allIndicators);
    } else {
      import('../../services/api').then(({ fetchAllIndicatorsMetadata }) => {
        fetchAllIndicatorsMetadata().then(all => {
          if (all && all.length > 0) setBuilderIndicators(all);
          else setBuilderIndicators(category.items);
        });
      });
    }
  }, [allIndicators, category]);

  useEffect(() => {
    const loadRecessions = async () => {
      try {
        const recRaw = await fetchRecessions();
        const clusters = getRecessionClusters(recRaw);
        setRecessionData(clusters);
      } catch (e) {
        console.error("Erro ao carregar recessÃµes", e);
      }
    };
    loadRecessions();
  }, []);

  // Load User Presets
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`dashboard_user_presets_${category.category}`);
      if (saved) {
        setUserPresets(JSON.parse(saved));
      }
    } catch (e) { console.error(e); }
  }, [category]);

  const applyPreset = (name: string, data: any) => {
    setWidgets(data.widgets);
    setLayouts(data.layouts);
    setCurrentLayoutName(name);
    setIsLayoutMenuOpen(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);

    // Save to local storage immediately to persist choice
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(data.widgets));
    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify(data.layouts));
    localStorage.setItem(`dashboard_preset_name_${category.category}`, name);
  };

  const handleSaveLayout = () => {
    const name = window.prompt("Nome para este layout:");
    if (!name) return;

    const newPreset = { name, widgets, layouts };
    const updated = [...userPresets, newPreset];
    setUserPresets(updated);
    localStorage.setItem(`dashboard_user_presets_${category.category}`, JSON.stringify(updated));

    setCurrentLayoutName(name);
    setIsLayoutMenuOpen(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const handleCreateNew = () => {
    if (widgets.length > 0 && !window.confirm("Isso limparÃ¡ o painel atual para iniciar um novo. Continuar?")) return;

    setWidgets([]);
    setLayouts({ lg: [], md: [], sm: [] });
    setCurrentLayoutName('Novo Layout');
    setIsLayoutMenuOpen(false);

    // Reset storage for current view
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify([]));
    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify({ lg: [], md: [], sm: [] }));
    localStorage.setItem(`dashboard_preset_name_${category.category}`, 'Novo Layout');
  };

  const handleDeletePreset = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Excluir layout "${name}"?`)) {
      const updated = userPresets.filter(p => p.name !== name);
      setUserPresets(updated);
      localStorage.setItem(`dashboard_user_presets_${category.category}`, JSON.stringify(updated));
      if (currentLayoutName === name) setCurrentLayoutName('Personalizado');
    }
  };

  const createDefaultLayout = useCallback(() => {
    // --- MUNDSTOCK PRESET AUTO-LOAD ---
    if (category.category === 'ATIVIDADE') {
      applyPreset('Mundstock', MUNDSTOCK_ACTIVITY_PRESET);
      return;
    }
    if (category.category === 'PIB') {
      applyPreset('Mundstock', MUNDSTOCK_PIB_PRESET);
      return;
    }
    if (category.category === 'TRABALHO') {
      applyPreset('Mundstock', MUNDSTOCK_LABOR_PRESET);
      return;
    }
    if (category.category === 'INFLAÃ‡ÃƒO') {
      applyPreset('Mundstock', MUNDSTOCK_INFLATION_PRESET);
      return;
    }
    if (category.category === 'FISCAL') {
      applyPreset('Mundstock', MUNDSTOCK_FISCAL_PRESET);
      return;
    }

    const newWidgets = category.items.slice(0, 6).map((item, index) => ({
      id: `w-${Date.now()}-${item.code}`,
      series: [{
        id: `s-init-${item.code}`,
        indicator: item,
        type: 'line',
        color: '#10b981',
        yAxisIndex: 0,
        viewMode: item.defaultView === 'YOY' ? 'yoy' :
          item.defaultView === '12M' ? '12m' :
            item.defaultView === 'MOM' ? 'mom' : 'value',
        lineStyle: 'solid',
        showLabels: 'none'
      }],
      chartType: 'line',
      showRecessions: false,
      showGrid: true,
      showDataZoom: false,
      normalize: false,
      leftAxisLog: false,
      rightAxisLog: false,
      themeColor: '#10b981',
      title: item.label
    } as WidgetConfig));

    setWidgets(newWidgets);

    const defaultLayout: GridItem[] = newWidgets.map((w, i) => ({
      i: w.id,
      x: (i % 3) * 4,
      y: Math.floor(i / 3) * 6,
      w: 4,
      h: 9,
      minW: 3,
      minH: 6
    }));

    const initialLayouts = { lg: defaultLayout, md: defaultLayout, sm: defaultLayout };
    setLayouts(initialLayouts);
    setCurrentLayoutName('PadrÃ£o (Auto)');

    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(newWidgets));
    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify(initialLayouts));
  }, [category]);

  // Load Initial Layout
  useEffect(() => {
    const storageKey = `dashboard_widgets_v5_${category.category}`;
    const layoutKey = `dashboard_layout_v5_${category.category}`;
    const nameKey = `dashboard_preset_name_${category.category}`;

    const savedWidgets = localStorage.getItem(storageKey);
    const savedLayout = localStorage.getItem(layoutKey);
    const savedName = localStorage.getItem(nameKey);

    if (savedWidgets && savedLayout) {
      try {
        setWidgets(JSON.parse(savedWidgets));
        setLayouts(JSON.parse(savedLayout));
        if (savedName) setCurrentLayoutName(savedName);
      } catch (e) { createDefaultLayout(); }
    } else {
      createDefaultLayout();
    }
  }, [category, createDefaultLayout]);

  // PERFORMANCE: Prefetch all widget data in a single batch request BEFORE rendering widgets
  useEffect(() => {
    const prefetchWidgetData = async () => {
      setDataReady(false); // Reset ready state when widgets change

      // Extract all unique indicator codes from current widgets
      const codes = new Set<number>();
      widgets.forEach(widget => {
        widget.series.forEach(s => {
          if (s.indicator?.code) {
            codes.add(s.indicator.code);
          }
        });
        // Also check scatter plot indicators
        if (widget.scatterXIndicator?.code) codes.add(widget.scatterXIndicator.code);
        if (widget.scatterYIndicator?.code) codes.add(widget.scatterYIndicator.code);
      });

      // Prefetch all codes at once if there are any
      if (codes.size > 0) {
        console.log(`[CategoryDashboard] Prefetching ${codes.size} indicators for dashboard`);
        try {
          await indicatorCache.prefetch(Array.from(codes), 'mensal');
          console.log('[CategoryDashboard] Prefetch complete, enabling widget rendering');
        } catch (error) {
          console.error('[CategoryDashboard] Prefetch failed:', error);
        }
      }

      // Mark data as ready so widgets can render
      setDataReady(true);
    };

    if (widgets.length > 0) {
      prefetchWidgetData();
    } else {
      setDataReady(true); // No widgets = ready immediately
    }
  }, [widgets]);

  const handleLayoutChange = (currentLayout: GridItem[], allLayouts: { [key: string]: GridItem[] }) => {
    setLayouts(allLayouts);
    // Only switch to "Personalizado" if not already on a specific preset that allows modification, 
    // but generally dragging implies customization.
    if (currentLayoutName !== 'Personalizado') setCurrentLayoutName('Personalizado');

    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify(allLayouts));
  };

  const handleOpenBuilder = (widgetId?: string) => {
    setEditingWidgetId(widgetId || null);
    setIsBuilderOpen(true);
  };

  const handleSaveWidget = (config: WidgetConfig) => {
    let updatedWidgets;
    if (editingWidgetId) {
      updatedWidgets = widgets.map(w => w.id === editingWidgetId ? { ...config, id: editingWidgetId } : w);
    } else {
      updatedWidgets = [...widgets, config];
      const newLayoutItem: GridItem = { i: config.id, x: 0, y: Infinity, w: 4, h: 9, minW: 3, minH: 6 };
      setLayouts(prev => ({ ...prev, lg: [...(prev.lg || []), newLayoutItem] }));
    }
    setWidgets(updatedWidgets);
    setIsBuilderOpen(false);
    setEditingWidgetId(null);
    setCurrentLayoutName('Personalizado');
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(updatedWidgets));
  };

  const handleRemoveWidget = (id: string) => {
    const updated = widgets.filter(w => w.id !== id);
    setWidgets(updated);
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(updated));
  };

  const handleDevSave = async () => {
    const exportData = {
      category: category.category,
      widgets: widgets,
      layouts: layouts
    };
    const jsonStr = JSON.stringify(exportData, null, 2);
    try {
      await navigator.clipboard.writeText(jsonStr);
      alert("JSON copiado para o Clipboard! Cole no chat.");
    } catch (err) {
      alert("Erro ao copiar. Veja o Console (F12).");
    }
  };

  const getEditingConfig = () => widgets.find(w => w.id === editingWidgetId);

  return (
    <div className="flex flex-col h-full bg-[#09090b] p-6 overflow-hidden relative">
      {saveToast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[60] bg-emerald-600 text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-2 text-sm font-bold animate-in fade-in slide-in-from-top-2">
          <Check size={16} /> Layout Carregado!
        </div>
      )}

      <div className="flex items-center justify-between mb-6 shrink-0">
        <div className="flex items-center gap-4">
          {onBack && (
            <button onClick={onBack} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors">
              <ArrowLeft size={20} />
            </button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2 uppercase tracking-tight">
              <category.icon className="text-emerald-500" size={24} />
              {category.category}
            </h2>
            <p className="text-zinc-500 text-xs mt-1">EstÃºdio de AnÃ¡lise DinÃ¢mica</p>
          </div>
        </div>

        <div className="flex items-center gap-2">

          {/* LAYOUT SELECTOR */}
          <div className="relative">
            <button
              onClick={() => setIsLayoutMenuOpen(!isLayoutMenuOpen)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-xs font-bold rounded transition-colors flex items-center gap-2 min-w-[140px] justify-between"
            >
              <span className="flex items-center gap-2"><LayoutTemplate size={14} className="text-emerald-500" /> Layout: {currentLayoutName}</span>
              <ChevronDown size={12} />
            </button>

            {isLayoutMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsLayoutMenuOpen(false)}></div>
                <div className="absolute top-full right-0 mt-2 w-56 bg-[#18181b] border border-zinc-700 rounded-lg shadow-xl z-50 py-1 flex flex-col animate-in fade-in zoom-in-95">
                  <span className="px-3 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-800 mb-1">DefiniÃ§Ãµes</span>

                  {(category.category === 'ATIVIDADE' || category.category === 'PIB' || category.category === 'TRABALHO' || category.category === 'INFLAÃ‡ÃƒO' || category.category === 'FISCAL') && (
                    <button
                      onClick={() => applyPreset('Mundstock',
                        category.category === 'ATIVIDADE' ? MUNDSTOCK_ACTIVITY_PRESET :
                          category.category === 'PIB' ? MUNDSTOCK_PIB_PRESET :
                            category.category === 'TRABALHO' ? MUNDSTOCK_LABOR_PRESET :
                              category.category === 'INFLAÃ‡ÃƒO' ? MUNDSTOCK_INFLATION_PRESET :
                                MUNDSTOCK_FISCAL_PRESET
                      )}
                      className={`px-3 py-2 text-xs font-bold text-left hover:bg-zinc-800 flex items-center justify-between ${currentLayoutName === 'Mundstock' ? 'text-emerald-500 bg-emerald-500/10' : 'text-zinc-300'}`}
                    >
                      Mundstock <span className="text-[9px] text-zinc-500 font-mono">PRO</span>
                    </button>
                  )}

                  <button
                    onClick={createDefaultLayout}
                    className="px-3 py-2 text-xs font-medium text-left text-zinc-300 hover:bg-zinc-800"
                  >
                    PadrÃ£o (Auto)
                  </button>

                  {/* User Presets */}
                  {userPresets.length > 0 && (
                    <>
                      <div className="h-px bg-zinc-800 my-1"></div>
                      <span className="px-3 py-1 text-[9px] font-bold text-zinc-600 uppercase tracking-wider">Meus Layouts</span>
                      {userPresets.map(preset => (
                        <button
                          key={preset.name}
                          onClick={() => applyPreset(preset.name, { widgets: preset.widgets, layouts: preset.layouts })}
                          className={`px-3 py-2 text-xs font-medium text-left hover:bg-zinc-800 flex items-center justify-between group ${currentLayoutName === preset.name ? 'text-emerald-500' : 'text-zinc-300'}`}
                        >
                          {preset.name}
                          <div
                            onClick={(e) => handleDeletePreset(preset.name, e)}
                            className="p-1 text-zinc-600 hover:text-rose-500 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={12} />
                          </div>
                        </button>
                      ))}
                    </>
                  )}

                  <div className="h-px bg-zinc-800 my-1"></div>

                  <button
                    onClick={handleSaveLayout}
                    className="px-3 py-2 text-xs font-bold text-left hover:bg-zinc-800 text-blue-400 flex items-center gap-2"
                  >
                    <Save size={14} /> Salvar Layout Atual
                  </button>

                  <button
                    onClick={handleCreateNew}
                    className="px-3 py-2 text-xs font-bold text-left hover:bg-zinc-800 text-emerald-500 flex items-center gap-2"
                  >
                    <Plus size={14} /> Criar Novo (Limpar)
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="h-6 w-px bg-zinc-800 mx-2"></div>

          <button
            onClick={handleDevSave}
            className="p-2 text-zinc-500 hover:text-amber-500 bg-zinc-900 hover:bg-amber-900/10 border border-zinc-800 hover:border-amber-500/30 rounded transition-colors"
            title="Exportar JSON (Dev)"
          >
            <Code size={16} />
          </button>

          <button onClick={() => handleOpenBuilder()} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors shadow-lg shadow-emerald-900/20">
            <Plus size={16} /> Novo GrÃ¡fico
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pb-20 pr-2">
        {widgets.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-4 border-2 border-dashed border-zinc-800 rounded-xl m-4">
            <LayoutGrid size={48} className="opacity-20" />
            <p className="text-sm">Seu dashboard estÃ¡ vazio.</p>
            <button onClick={() => handleOpenBuilder()} className="text-emerald-500 text-xs font-bold hover:underline">Adicionar GrÃ¡fico</button>
          </div>
        ) : !dataReady ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-4 m-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="text-sm">Carregando dados...</p>
          </div>
        ) : (
          <ResponsiveGridLayout
            className="layout"
            layouts={layouts}
            breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
            cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
            rowHeight={30}
            draggableHandle=".drag-handle"
            onLayoutChange={handleLayoutChange}
            margin={[20, 20]}
          >
            {widgets.map(widget => (
              <div
                key={widget.id}
                onMouseDown={(e) => {
                  // Allow clicks on buttons to pass through without starting drag
                  if ((e.target as HTMLElement).closest('button')) {
                    e.stopPropagation();
                  }
                }}
              >
                <AdvancedChartWidget
                  config={widget}
                  recessionData={recessionData}
                  onRemove={() => handleRemoveWidget(widget.id)}
                  onEdit={() => handleOpenBuilder(widget.id)}
                  onMaximize={() => onSelectIndicator(widget.series[0]?.indicator)}
                />
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </div>

      <WidgetBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => { setIsBuilderOpen(false); setEditingWidgetId(null); }}
        onSave={handleSaveWidget}
        initialConfig={getEditingConfig()}
        availableIndicators={builderIndicators.length > 0 ? builderIndicators : category.items}
      />
    </div>
  );
};


