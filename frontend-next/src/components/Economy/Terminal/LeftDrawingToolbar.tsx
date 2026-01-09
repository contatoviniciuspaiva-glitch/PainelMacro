/**
 * ==============================================================================
 * LEFTDRAWINGTOOLBAR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TERMINAL module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to LeftDrawingToolbar.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState } from 'react';
import { 
  MousePointer2, Minus, TrendingUp, Layers, Type, Trash2, 
  Hash, Circle, Square, PenTool, Move, Lock, Eraser
} from 'lucide-react';

interface LeftDrawingToolbarProps {
  onSelectTool: (toolName: string) => void;
}

// Configuração das Ferramentas
const toolGroups = [
  {
    id: 'cursor',
    icon: MousePointer2,
    items: [
      { name: 'cursor', label: 'Cursor (Navegar)', icon: MousePointer2 }
    ]
  },
  {
    id: 'lines',
    icon: TrendingUp,
    items: [
      { name: 'priceLine', label: 'Linha Horizontal', icon: Minus },
      { name: 'rayLine', label: 'Linha de Tendência', icon: TrendingUp },
      { name: 'straightLine', label: 'Linha Infinita', icon: Move },
      { name: 'segment', label: 'Segmento', icon: Minus },
      { name: 'parallelStraightLine', label: 'Canal Paralelo', icon: Hash }
    ]
  },
  {
    id: 'fibonacci',
    icon: Layers,
    items: [
      { name: 'fibonacciLine', label: 'Retração Fibo', icon: Layers },
      { name: 'fibonacciSegment', label: 'Segmento Fibo', icon: Layers },
      { name: 'fibonacciCircle', label: 'Círculos Fibo', icon: Circle }
    ]
  },
  {
    id: 'shapes',
    icon: Square,
    items: [
      { name: 'rect', label: 'Retângulo', icon: Square },
      { name: 'circle', label: 'Círculo', icon: Circle },
      { name: 'simpleAnnotation', label: 'Texto / Nota', icon: Type }
    ]
  }
];

export const LeftDrawingToolbar: React.FC<LeftDrawingToolbarProps> = ({ onSelectTool }) => {
  const [activeGroup, setActiveGroup] = useState<string | null>(null); // Qual menu pop-up está aberto
  const [selectedTool, setSelectedTool] = useState<string | null>('cursor'); // Qual ferramenta está em uso

  const handleToolClick = (toolName: string) => {
    setSelectedTool(toolName);
    onSelectTool(toolName);
    setActiveGroup(null); // Fecha o menu após selecionar
  };

  return (
    <div className="w-[52px] bg-[#09090b] border-r border-zinc-800 flex flex-col items-center py-4 gap-2 z-50 select-none">
      
      {toolGroups.map((group) => (
        <div key={group.id} className="relative w-full flex justify-center">
          {/* Botão Principal do Grupo */}
          <button
            onClick={() => setActiveGroup(activeGroup === group.id ? null : group.id)}
            className={`w-10 h-10 flex items-center justify-center rounded transition-colors relative group ${
              group.items.some(i => i.name === selectedTool) 
                ? 'text-[#10B981] bg-zinc-800' 
                : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
            }`}
          >
            <group.icon size={20} strokeWidth={1.5} />
            
            {/* Setinha indicando que tem mais opções */}
            {group.items.length > 1 && (
              <div className="absolute bottom-1 right-1">
                <div className="w-0 h-0 border-l-[3px] border-l-transparent border-t-[3px] border-t-zinc-500 border-r-[3px] border-r-transparent"></div>
              </div>
            )}
          </button>

          {/* Sub-Menu Flutuante (Pop-up) */}
          {activeGroup === group.id && (
            <div className="absolute left-12 top-0 bg-[#18181b] border border-zinc-800 rounded shadow-2xl flex flex-col w-48 py-1 z-[100] animate-in fade-in duration-200">
              {group.items.map((item) => (
                <button
                  key={item.name}
                  onClick={() => handleToolClick(item.name)}
                  className={`flex items-center gap-3 px-3 py-2 hover:bg-zinc-800 text-xs font-medium text-left transition-colors ${
                    selectedTool === item.name ? 'text-[#10B981] bg-zinc-800/50' : 'text-zinc-300'
                  }`}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ))}

      <div className="h-px w-8 bg-zinc-800 my-1"></div>

      <button 
        onClick={() => handleToolClick('pen')}
        className={`w-10 h-10 flex items-center justify-center rounded transition-colors ${selectedTool === 'pen' ? 'text-[#10B981] bg-zinc-800' : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'}`} 
        title="Pincel (Draw)"
      >
         <PenTool size={20} strokeWidth={1.5} />
      </button>
      <button className="w-10 h-10 flex items-center justify-center rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors" title="Travar">
         <Lock size={20} strokeWidth={1.5} />
      </button>

      {/* Botão de Limpar Tudo */}
      <button
        onClick={() => onSelectTool('clear')}
        className="w-10 h-10 flex items-center justify-center rounded text-zinc-500 hover:bg-zinc-800 hover:text-red-400 transition-colors"
        title="Apagar Todos os Desenhos"
      >
        <Trash2 size={20} strokeWidth={1.5} />
      </button>

    </div>
  );
};


