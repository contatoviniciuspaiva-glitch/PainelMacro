/**
 * ==============================================================================
 * ECONOMYVIEW.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to EconomyView.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MENU_STRUCTURE, MacroIndicator, MacroCategory } from '../../config/indicators';
import { ChartArea } from './ChartArea';
import { EconomicDashboard } from './EconomicDashboard';
import { EconometricLab } from './EconometricLab';
import { QuantLab } from './QuantLab';
import { CategoryDashboard } from './CategoryDashboard';
import { ChartBuilder } from './ChartBuilder';
import { Search, ChevronRight, ChevronDown, Layers, Activity, RefreshCw, LayoutDashboard, PenTool, Zap, Wallet, PanelLeftClose, PanelLeft } from 'lucide-react';
import { fetchAllIndicatorsMetadata } from '../../services/api';
import { TerminalPro } from './Terminal/TerminalPro';
import { MarketSignals } from './MarketSignals';
import { PortfolioSimulator } from './PortfolioSimulator';
import { ProjectionsHub } from './ProjectionsHub';

type ViewMode = 'dashboard' | 'chart' | 'projection' | 'terminal' | 'categoryDashboard' | 'builder' | 'portfolio';

export const EconomyView: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>('dashboard');
  const [selectedIndicator, setSelectedIndicator] = useState<MacroIndicator | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<MacroCategory | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [menuItems, setMenuItems] = useState<MacroCategory[]>(MENU_STRUCTURE);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set()); // Inicia fechado

  const toggleCategory = (categoryName: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryName)) {
        next.delete(categoryName);
      } else {
        next.add(categoryName);
      }
      return next;
    });
  };

  // Carrega Menu
  const loadMenu = useCallback(async () => {
    setLoadingMenu(true);
    try {
      const dbIndicators = await fetchAllIndicatorsMetadata();
      if (dbIndicators && dbIndicators.length > 0) {
        // Track codes that exist in DB
        const dbCodes = new Set(dbIndicators.map((i: any) => i.code));

        const grouped = dbIndicators.reduce((acc: any, curr: any) => {
          // MERGE LOGIC: Prioritize Local Config
          // 1. Get raw category (force UPPERCASE for safe keying)
          let effectiveCategory = curr.category ? curr.category.toUpperCase() : 'GERAL';
          let effectiveLabel = curr.label;

          // 2. Find in local MENU_STRUCTURE to override
          for (const cat of MENU_STRUCTURE) {
            const found = cat.items.find(i => i.code === curr.code);
            if (found) {
              effectiveCategory = cat.category.toUpperCase(); // Force UPPERCASE
              effectiveLabel = found.label; // Force local label
              break;
            }
          }

          if (!acc[effectiveCategory]) acc[effectiveCategory] = [];

          // Push merged object
          acc[effectiveCategory].push({
            ...curr,
            label: effectiveLabel,
            category: effectiveCategory
          });
          return acc;
        }, {});

        // ADD LOCAL-ONLY INDICATORS (not in DB yet)
        for (const cat of MENU_STRUCTURE) {
          const catKey = cat.category.toUpperCase();
          if (!grouped[catKey]) grouped[catKey] = [];

          for (const item of cat.items) {
            if (!dbCodes.has(item.code)) {
              // This indicator exists only in local config, add it
              grouped[catKey].push({
                ...item,
                category: catKey
              });
            }
          }
        }

        const newMenuStructure: MacroCategory[] = Object.keys(grouped).map(catName => {
          const existing = MENU_STRUCTURE.find(m => m.category.toUpperCase() === catName.toUpperCase());
          return {
            category: catName.toUpperCase(),
            icon: existing ? existing.icon : Activity,
            items: grouped[catName]
          };
        });

        const priority = ['ATIVIDADE', 'INFLAÇÃO', 'MONETÁRIO', 'CRÉDITO', 'FISCAL', 'SETOR EXTERNO', 'SETORIAL'];
        newMenuStructure.sort((a, b) => {
          const idxA = priority.indexOf(a.category);
          const idxB = priority.indexOf(b.category);
          if (idxA !== -1 && idxB !== -1) return idxA - idxB;
          if (idxA !== -1) return -1;
          if (idxB !== -1) return 1;
          return a.category.localeCompare(b.category);
        });

        setMenuItems(newMenuStructure);
      }
    } catch (e) {
      console.error("Erro ao carregar menu dinâmico:", e);
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const filteredMenu = useMemo(() => {
    if (!searchTerm) return menuItems;
    return menuItems.map(cat => ({
      ...cat,
      items: cat.items.filter(item =>
        item.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code.toString().includes(searchTerm)
      )
    })).filter(cat => cat.items.length > 0);
  }, [searchTerm, menuItems]);

  const handleIndicatorSelect = (indicator: MacroIndicator) => {
    setSelectedIndicator(indicator);
    setCurrentView('chart');
  };

  const handleCategorySelect = (category: MacroCategory) => {
    setSelectedCategory(category);
    setCurrentView('categoryDashboard');
  };

  const handleDashboardSelect = (partialIndicator: Partial<MacroIndicator>) => {
    let fullIndicator: MacroIndicator | undefined;
    for (const cat of menuItems) {
      const found = cat.items.find(i => i.code === partialIndicator.code);
      if (found) { fullIndicator = found; break; }
    }

    if (fullIndicator) {
      setSelectedIndicator(fullIndicator);
      setCurrentView('chart');
    } else if (partialIndicator.code && partialIndicator.label) {
      const newInd = {
        code: partialIndicator.code,
        label: partialIndicator.label,
        defaultView: partialIndicator.defaultView || 'MENSAL',
        allowedViews: ['MENSAL'],
        unit: partialIndicator.unit || '',
        category: 'DASHBOARD'
      };
      setSelectedIndicator(newInd);
      setCurrentView('chart');
    }
  };

  const handleBackToDashboard = () => {
    setCurrentView('dashboard');
  }

  // Fullscreen mode check for terminal (No Sidebar)
  if (currentView === 'terminal') {
    return (
      <div className="flex flex-col h-[calc(100vh-64px)] w-full bg-[#09090b]">
        <div className="flex-1 overflow-hidden">
          <TerminalPro
            onBack={handleBackToDashboard}
            initialIndicator={selectedIndicator}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-64px)] font-sans bg-[#09090b] text-zinc-200 overflow-hidden">

      {/* SIDEBAR (MENU) */}
      <aside className={`${sidebarCollapsed ? 'w-0 opacity-0' : 'w-72 opacity-100'} bg-[#0c0c0e] border-r border-zinc-800 flex flex-col shrink-0 overflow-hidden transition-all duration-300 ease-in-out`}>
        <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-[#0c0c0e]">
          <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" onClick={handleBackToDashboard}>
            <Layers className="text-emerald-500" size={18} />
            <h1 className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
              TERMINAL <span className="text-emerald-500 font-mono">PRO</span>
            </h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={loadMenu}
              className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-500 hover:text-white transition-colors"
              title="Recarregar Menu (DB)"
            >
              <RefreshCw size={14} className={loadingMenu ? "animate-spin text-emerald-500" : ""} />
            </button>
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-500 hover:text-emerald-500 transition-colors"
              title="Ocultar Menu"
            >
              <PanelLeftClose size={14} />
            </button>
          </div>
        </div>

        {/* Busca */}
        <div className="p-3 border-b border-zinc-800 bg-zinc-900/30">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 text-zinc-500" size={14} />
            <input
              type="text"
              placeholder="Buscar série (Ex: IPCA)"
              className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 pl-8 pr-3 py-2 rounded text-xs focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-zinc-600 font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Lista de Navegação */}
        <nav className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-6">
          <div className="px-2 pb-2 space-y-1">
            <button
              onClick={handleBackToDashboard}
              className={`w-full text-left px-3 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${currentView === 'dashboard' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Activity size={12} /> Dashboard Executivo
            </button>
            <button
              onClick={() => setCurrentView('builder')}
              className={`w-full text-left px-3 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${currentView === 'builder' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <PenTool size={12} /> Studio Gráfico
            </button>
            <button
              onClick={() => setCurrentView('projection')}
              className={`w-full text-left px-3 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${currentView === 'projection' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Activity size={12} /> Projeções
            </button>
          </div>

          {filteredMenu.length === 0 && !loadingMenu ? (
            <div className="text-center p-4 text-xs text-zinc-500">Nenhum indicador encontrado.</div>
          ) : (
            filteredMenu.map((category, idx) => {
              const isExpanded = expandedCategories.has(category.category) || searchTerm.length > 0;
              return (
                <div key={idx} className="mb-1">
                  {/* Header da Categoria (Clicável para expandir) */}
                  <div
                    className="flex items-center justify-between px-3 py-2 group cursor-pointer hover:bg-zinc-800/50 rounded transition-colors"
                    onClick={() => toggleCategory(category.category)}
                  >
                    <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                      <ChevronRight size={12} className={`text-zinc-600 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`} />
                      <category.icon size={12} className="text-zinc-600" />
                      {category.category}
                      <span className="text-zinc-700 font-normal">({category.items.length})</span>
                    </h3>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleCategorySelect(category); }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-emerald-500 transition-all"
                      title={`Abrir Dashboard de ${category.category}`}
                    >
                      <LayoutDashboard size={12} />
                    </button>
                  </div>

                  {/* Lista de Indicadores (Colapsável) */}
                  <div className={`overflow-hidden transition-all duration-200 ${isExpanded ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <ul className="space-y-0.5 pl-2">
                      {category.items.map((item) => (
                        <li key={item.code}>
                          <button
                            onClick={() => handleIndicatorSelect(item)}
                            className={`w-full text-left px-3 py-2 rounded text-xs font-medium transition-all flex items-center justify-between group ${selectedIndicator?.code === item.code && currentView === 'chart'
                              ? "bg-emerald-900/20 text-emerald-400 border-l-2 border-emerald-500 pl-2.5"
                              : "text-zinc-400 hover:bg-zinc-800 hover:text-white border-l-2 border-transparent pl-2.5"
                              }`}
                          >
                            <span className="truncate">{item.label}</span>
                            {selectedIndicator?.code === item.code && currentView === 'chart' && <ChevronRight size={12} />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })
          )}
        </nav>

        <div className="p-3 border-t border-zinc-800 text-[9px] text-zinc-600 text-center font-mono bg-zinc-900/30">
          FONTE: SUPABASE DB • {menuItems.reduce((acc, cat) => acc + cat.items.length, 0)} SÉRIES
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 overflow-hidden flex flex-col min-w-0 bg-[#09090b] relative">
        {/* Botão para reabrir sidebar */}
        {sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(false)}
            className="absolute top-3 left-3 z-50 p-2 bg-zinc-900 border border-zinc-700 rounded-lg hover:bg-zinc-800 hover:border-emerald-500 text-zinc-400 hover:text-emerald-500 transition-all shadow-lg"
            title="Mostrar Menu"
          >
            <PanelLeft size={16} />
          </button>
        )}
        <div className="w-full h-full flex flex-col">
          {currentView === 'dashboard' && (
            <EconomicDashboard
              onSelectIndicator={handleDashboardSelect}
              onNavigate={(view: any) => setCurrentView(view)}
            />
          )}

          {currentView === 'categoryDashboard' && selectedCategory && (
            <CategoryDashboard
              category={selectedCategory}
              onSelectIndicator={handleIndicatorSelect}
              onBack={handleBackToDashboard}
              allIndicators={menuItems.flatMap(cat => cat.items.map(i => ({ ...i, category: cat.category })))}
            />
          )}

          {currentView === 'builder' && (
            <ChartBuilder />
          )}

          {currentView === 'chart' && selectedIndicator && (
            <ChartArea
              indicator={selectedIndicator}
              onBack={handleBackToDashboard}
              onCompare={() => setCurrentView('terminal')}
            />
          )}


          {currentView === 'projection' && (
            <ProjectionsHub />
          )}


          {currentView === 'portfolio' && (
            <PortfolioSimulator />
          )}
        </div>
      </main>
    </div>
  );
};
