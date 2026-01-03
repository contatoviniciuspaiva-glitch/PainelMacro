/**
 * ==============================================================================
 * APP.TSX - COMPONENTE RAIZ DA APLICAÇÃO PAINEL MACRO
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Componente principal que configura o roteamento e layout da aplicação.
 * Gerencia navegação entre páginas e exibe componentes globais (Header, Sidebar).
 * 
 * ROTAS:
 * ------
 * /           → Home (Dashboard principal)
 * /panorama   → Panorama de Mercado (visão global)
 * /economy    → Painel Econômico (indicadores, gráficos, Quant Lab)
 * /calendar   → Calendário Econômico
 * 
 * COMPONENTES FILHOS:
 * -------------------
 * - Header: Navegação principal (tabs)
 * - NewsSidebar: Sidebar de notícias (aparece em Home e Calendar)
 * - AppRoutes: Roteamento para cada página
 * 
 * MANUTENÇÃO:
 * -----------
 * 1. NOVA ROTA: Adicionar em src/routes.tsx e setActiveTab()
 * 2. MUDAR LAYOUT: Editar estrutura JSX (showGlobalSidebar controla sidebar)
 * 3. NOVA TAB: Adicionar em Header.tsx e mapear aqui
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-02
 * ==============================================================================
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, useLocation, useNavigate } from 'react-router-dom';
import { Header } from './components/Layout/Header';
import { NewsSidebar } from './components/Layout/NewsSidebar';
import { AppRoutes } from './src/routes';

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTabState] = useState('home');

  // Sync route with activeTab state for Header highlighting
  useEffect(() => {
    const path = location.pathname;
    if (path === '/') setActiveTabState('home');
    else if (path === '/panorama') setActiveTabState('panorama');
    else if (path === '/economy') setActiveTabState('economy');
    else if (path === '/calendar') setActiveTabState('calendar');
  }, [location]);

  // Wrapper to allow child components to change route
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    if (tab === 'home') navigate('/');
    else if (tab === 'panorama') navigate('/panorama');
    else if (tab === 'economy') navigate('/economy');
    else if (tab === 'calendar') navigate('/calendar');
  };

  const showGlobalSidebar = activeTab !== 'panorama' && activeTab !== 'economy';

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex relative">
        <div className={`flex-1 ${showGlobalSidebar ? 'lg:mr-72' : ''} min-h-[calc(100vh-64px)] flex flex-col w-full`}>
          <div className={`w-full ${activeTab === 'economy' ? 'p-0' : 'p-4 md:p-6 space-y-8'}`}>
            <AppRoutes setActiveTab={setActiveTab} />
          </div>
        </div>

        {showGlobalSidebar && <NewsSidebar />}
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
