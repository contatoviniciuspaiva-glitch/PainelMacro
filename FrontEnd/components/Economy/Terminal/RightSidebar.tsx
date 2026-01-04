/**
 * ==============================================================================
 * RIGHTSIDEBAR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TERMINAL module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to RightSidebar.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useMemo, useEffect } from 'react';
import { MoreHorizontal, Plus, List, Layers, Bell, EyeOff, Lock, Trash, Sliders, X, StickyNote, Save } from 'lucide-react';
import { MacroIndicator } from '../../../config/indicators';
import { ActiveIndicator } from './TerminalPro';

interface RightSidebarProps {
  indicators: MacroIndicator[]; 
  selectedCode: number | undefined;
  onSelect: (indicator: MacroIndicator) => void;
  activeIndicators?: ActiveIndicator[];
  onRemoveIndicator?: (indicator: ActiveIndicator) => void; 
  onUpdateIndicatorColor?: (indicator: ActiveIndicator, color: string) => void;
  onOpenSearch?: () => void;
  onRemoveFavorite?: (code: number) => void;
}

const TabButton = ({ icon: Icon, active, onClick, title }: { icon: React.ElementType, active: boolean, onClick: () => void, title?: string }) => (
  <button 
    onClick={onClick}
    title={title}
    className={`p-3 flex items-center justify-center transition-colors border-r-2 w-full ${
      active ? 'text-[#10B981] border-[#10B981] bg-zinc-800/50' : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-800'
    }`}
  >
    <Icon size={20} strokeWidth={1.5} />
  </button>
);

export const RightSidebar: React.FC<RightSidebarProps> = ({ 
    indicators, selectedCode, onSelect, 
    activeIndicators = [], onRemoveIndicator, onUpdateIndicatorColor,
    onOpenSearch, onRemoveFavorite
}) => {
  const [activeTab, setActiveTab] = useState<'watchlist' | 'notes' | 'objects'>('notes'); // Default explicitly set to 'notes'
  const [search, setSearch] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // Load notes for selected asset
  useEffect(() => {
      if (selectedCode) {
          const saved = localStorage.getItem(`terminal_notes_${selectedCode}`);
          setNoteContent(saved || '');
      }
  }, [selectedCode]);

  // Auto-save notes
  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      setNoteContent(val);
      if (selectedCode) {
          localStorage.setItem(`terminal_notes_${selectedCode}`, val);
      }
  };

  const filtered = useMemo(() => {
      if (!search) return indicators;
      return indicators.filter(i => 
          i.label.toLowerCase().includes(search.toLowerCase()) || 
          i.code.toString().includes(search)
      );
  }, [indicators, search]);

  return (
    <div className="flex h-full bg-[#09090b] border-l border-zinc-800">
      
      {/* Conteúdo da Aba */}
      <div className="w-[280px] flex flex-col bg-[#09090b]">
         
         {/* TAB: NOTES (Anotações) */}
         {activeTab === 'notes' && (
             <div className="flex flex-col h-full animate-in fade-in duration-200">
                 <div className="h-[46px] border-b border-zinc-800 flex items-center justify-between px-3 shrink-0 bg-zinc-900/50">
                    <span className="text-xs font-bold text-zinc-300 uppercase tracking-wide flex items-center gap-2">
                        <StickyNote size={14} className="text-[#10B981]"/> Anotações
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono">ID: {selectedCode || '--'}</span>
                 </div>
                 <div className="flex-1 p-0 relative">
                     <textarea 
                        className="w-full h-full bg-[#09090b] text-zinc-300 p-4 text-xs font-mono focus:outline-none resize-none leading-relaxed"
                        placeholder="Escreva suas análises sobre este ativo aqui... (Salvo automaticamente)"
                        value={noteContent}
                        onChange={handleNoteChange}
                        spellCheck={false}
                     />
                     <div className="absolute bottom-2 right-2 text-[9px] text-zinc-600 flex items-center gap-1 opacity-50">
                         <Save size={10} /> Auto-Save
                     </div>
                 </div>
             </div>
         )}

         {/* TAB: WATCHLIST */}
         {activeTab === 'watchlist' && (
            <div className="flex flex-col h-full animate-in fade-in duration-200">
                <div className="h-[46px] border-b border-zinc-800 flex items-center justify-between px-3 shrink-0">
                    <span className="text-xs font-bold text-zinc-300 uppercase tracking-wide">Favoritos</span>
                    <div className="flex gap-1">
                    <button onClick={onOpenSearch} className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-white transition-colors" title="Adicionar Favorito"><Plus size={16} /></button>
                    </div>
                </div>
                <div className="px-2 py-2 border-b border-zinc-800">
                    <input 
                        type="text" placeholder="Filtrar..." 
                        className="w-full bg-zinc-900 text-zinc-300 text-xs px-2 py-1.5 rounded border border-zinc-800 focus:outline-none focus:border-[#10B981]"
                        value={search} onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {filtered.map((item) => (
                        <div 
                            key={item.code} onClick={() => onSelect(item)}
                            className={`flex justify-between items-center px-3 py-2.5 hover:bg-zinc-800 cursor-pointer border-b border-zinc-800/30 group transition-colors relative ${selectedCode === item.code ? 'bg-zinc-800 border-l-2 border-l-[#10B981]' : ''}`}
                        >
                            <div className="flex flex-col overflow-hidden max-w-[160px]">
                                <span className={`text-xs font-bold truncate ${selectedCode === item.code ? 'text-[#10B981]' : 'text-zinc-300'}`}>{item.label}</span>
                                <span className="text-[9px] text-zinc-500 font-mono">{item.category || 'GERAL'}</span>
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); onRemoveFavorite && onRemoveFavorite(item.code); }} className="p-1 text-zinc-600 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"><X size={12} /></button>
                        </div>
                    ))}
                </div>
            </div>
         )}

         {/* TAB: OBJECTS */}
         {activeTab === 'objects' && (
             <div className="flex-1 p-4 text-sm text-zinc-500 overflow-y-auto custom-scrollbar animate-in fade-in duration-200">
                <div className="mb-3 font-bold text-zinc-300 uppercase text-xs tracking-wider flex items-center gap-2">
                    <Layers size={14} className="text-[#10B981]"/> Camadas
                </div>
                {activeIndicators.length === 0 ? <p className="text-xs italic text-zinc-600">Vazio.</p> : (
                    <div className="space-y-1">
                        {activeIndicators.map((ind, idx) => (
                            <div key={idx} className="flex items-center justify-between bg-zinc-900 p-2 rounded border border-zinc-800">
                                <span className="text-xs font-bold text-zinc-300 truncate w-32" title={ind.name}>{ind.name}</span>
                                <div className="flex items-center gap-1">
                                    <input type="color" className="w-4 h-4 cursor-pointer bg-transparent border-none" onChange={(e) => onUpdateIndicatorColor && onUpdateIndicatorColor(ind, e.target.value)} />
                                    <button onClick={() => onRemoveIndicator && onRemoveIndicator(ind)} className="p-1 hover:text-rose-500"><Trash size={12} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
             </div>
         )}

      </div>

      {/* Barra Vertical de Navegação Direita */}
      <div className="w-[40px] border-l border-zinc-800 flex flex-col bg-[#09090b] items-center">
         <TabButton icon={StickyNote} active={activeTab === 'notes'} onClick={() => setActiveTab('notes')} title="Anotações" />
         <TabButton icon={List} active={activeTab === 'watchlist'} onClick={() => setActiveTab('watchlist')} title="Favoritos" />
         <TabButton icon={Layers} active={activeTab === 'objects'} onClick={() => setActiveTab('objects')} title="Camadas" />
      </div>
    </div>
  );
};
