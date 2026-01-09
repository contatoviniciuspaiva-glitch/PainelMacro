/**
 * ==============================================================================
 * HEADER.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the LAYOUT module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to Header.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Activity, CalendarDays, Menu, Home, Monitor, TrendingUp } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  return (
    <header className="h-16 bg-[#09090b] border-b border-zinc-800 flex items-center justify-between px-6 sticky top-0 z-50 shadow-sm">
      <div className="flex items-center gap-8">
        {/* Logo */}
        <div className="flex items-center gap-2 pr-6 border-r border-zinc-800 h-10 select-none cursor-pointer" onClick={() => setActiveTab('home')}>
          <Activity className="text-emerald-500 h-6 w-6" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-100 font-mono">
            PAINEL<span className="text-emerald-500">MACRO</span>
          </h1>
        </div>

        {/* Navegação Simplificada */}
        <nav className="hidden md:flex items-center gap-2">
          <NavButton 
            id="home" 
            label="INÍCIO" 
            icon={<Home size={18} />} 
            active={activeTab === 'home'} 
            onClick={setActiveTab} 
          />
          <NavButton 
            id="panorama" 
            label="TERMINAL" 
            icon={<Monitor size={18} />} 
            active={activeTab === 'panorama'} 
            onClick={setActiveTab} 
          />
          <NavButton 
            id="economy" 
            label="ECONOMIA" 
            icon={<TrendingUp size={18} />} 
            active={activeTab === 'economy'} 
            onClick={setActiveTab} 
          />
          <NavButton 
            id="calendar" 
            label="CALENDÁRIO" 
            icon={<CalendarDays size={18} />} 
            active={activeTab === 'calendar'} 
            onClick={setActiveTab} 
          />
        </nav>
      </div>

      {/* Status Indicator */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded-lg border border-zinc-800">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-mono font-bold text-emerald-500 tracking-widest">LIVE DATA</span>
        </div>
        <button className="md:hidden text-zinc-400 hover:text-white">
          <Menu size={24} />
        </button>
      </div>
    </header>
  );
};

interface NavButtonProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: (id: string) => void;
}

const NavButton: React.FC<NavButtonProps> = ({ id, label, icon, active, onClick }) => (
  <button
    onClick={() => onClick(id)}
    className={`
      flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold uppercase tracking-wider transition-all duration-200 border border-transparent
      ${active 
        ? 'bg-zinc-800 text-zinc-100 border-zinc-700 shadow-sm' 
        : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'}
    `}
  >
    {icon}
    {label}
  </button>
);


