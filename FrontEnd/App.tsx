
import React, { useState } from 'react';
import { Header } from './components/Layout/Header';
import { NewsSidebar } from './components/Layout/NewsSidebar';
import { HomeView } from './components/Home/HomeView';
import { MarketPanoramaView } from './components/Panorama/MarketPanoramaView';
import { CalendarView } from './components/Calendar/CalendarView';
import { EconomyView } from './components/Economy/EconomyView';

function App() {
  const [activeTab, setActiveTab] = useState('home');

  // Na aba 'panorama' e 'economia', o layout controla sua própria estrutura
  const showGlobalSidebar = activeTab !== 'panorama' && activeTab !== 'economy';

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex relative">
        {/* Main Content Area */}
        <div className={`flex-1 ${showGlobalSidebar ? 'lg:mr-72' : ''} min-h-[calc(100vh-64px)] flex flex-col w-full`}>
           
           <div className={`w-full ${activeTab === 'economy' ? 'p-0' : 'p-4 md:p-6 space-y-8'}`}>
              
              {/* ROTA 1: INÍCIO (Cockpit) */}
              {activeTab === 'home' && (
                <div className="animate-in fade-in duration-500">
                   <HomeView />
                </div>
              )}

              {/* ROTA 2: PANORAMA (Terminal) */}
              {activeTab === 'panorama' && (
                <div className="animate-in fade-in duration-500">
                   <MarketPanoramaView setActiveTab={setActiveTab} />
                </div>
              )}

              {/* ROTA 3: ECONOMIA (Terminal PRO) */}
              {activeTab === 'economy' && (
                <div className="h-full animate-in fade-in duration-300">
                   <EconomyView />
                </div>
              )}

              {/* ROTA 4: CALENDÁRIO */}
              {activeTab === 'calendar' && (
                <div className="animate-in fade-in duration-300">
                   <CalendarView />
                </div>
              )}

           </div>
        </div>

        {/* Persistent Sidebar */}
        {showGlobalSidebar && <NewsSidebar />}
      </main>
    </div>
  );
}

export default App;
