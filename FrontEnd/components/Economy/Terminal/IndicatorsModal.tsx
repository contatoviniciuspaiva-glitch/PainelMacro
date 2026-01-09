/**
 * ==============================================================================
 * INDICATORSMODAL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TERMINAL module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to IndicatorsModal.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState } from 'react';
import { X, Search, Star, Activity } from 'lucide-react';

interface IndicatorsModalProps {
  onClose: () => void;
  onSelect: (name: string) => void;
}

const availableIndicators = [
  { name: 'MA', fullName: 'Média Móvel Simples (SMA)', type: 'Tendência' },
  { name: 'EMA', fullName: 'Média Móvel Exponencial', type: 'Tendência' },
  { name: 'BOLL', fullName: 'Bandas de Bollinger', type: 'Volatilidade' },
  { name: 'RSI', fullName: 'Índice de Força Relativa', type: 'Oscilador' },
  { name: 'MACD', fullName: 'MACD', type: 'Oscilador' },
  { name: 'KDJ', fullName: 'KDJ', type: 'Oscilador' },
  { name: 'ATR', fullName: 'Average True Range', type: 'Volatilidade' },
  { name: 'CCI', fullName: 'Commodity Channel Index', type: 'Oscilador' },
  { name: 'WR', fullName: 'Williams %R', type: 'Oscilador' }
];

export const IndicatorsModal: React.FC<IndicatorsModalProps> = ({ onClose, onSelect }) => {
  const [filter, setFilter] = useState('');

  const filtered = availableIndicators.filter(i => 
    i.name.toLowerCase().includes(filter.toLowerCase()) || 
    i.fullName.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#1E222D] w-[500px] max-h-[600px] rounded-lg shadow-2xl border border-[#2A2E39] flex flex-col overflow-hidden font-sans text-[#D1D4DC]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#2A2E39]">
          <h2 className="text-lg font-medium flex items-center gap-2">
            <Activity size={18} className="text-[#10B981]"/> Indicadores Técnicos
          </h2>
          <button onClick={onClose} className="hover:bg-[#2A2E39] p-1.5 rounded text-[#787B86] hover:text-[#D1D4DC] transition">
            <X size={20} />
          </button>
        </div>

        {/* Busca */}
        <div className="p-4 border-b border-[#2A2E39]">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-[#787B86]" size={16} />
            <input 
              autoFocus
              type="text" 
              placeholder="Buscar indicador (ex: RSI)" 
              className="w-full bg-[#131722] border border-[#2A2E39] rounded px-10 py-2 text-sm focus:outline-none focus:border-[#10B981] transition placeholder-[#50535E] text-[#D1D4DC]"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
          {filtered.map((ind) => (
            <div 
              key={ind.name}
              onClick={() => onSelect(ind.name)}
              className="flex items-center justify-between p-3 rounded cursor-pointer hover:bg-[#2A2E39] group transition border border-transparent hover:border-[#2A2E39]"
            >
              <div className="flex items-center gap-3">
                <Star size={16} className="text-[#363A45] group-hover:text-[#F0B90B] transition-colors" />
                <div>
                  <div className="font-bold text-sm text-[#E1E1E1]">{ind.fullName}</div>
                  <div className="text-[10px] text-[#787B86] font-mono tracking-wider">{ind.name}</div>
                </div>
              </div>
              <span className="text-[10px] bg-[#131722] px-2 py-1 rounded text-[#787B86] border border-[#2A2E39]">{ind.type}</span>
            </div>
          ))}
          {filtered.length === 0 && (
             <div className="p-8 text-center text-[#787B86] text-sm">Nenhum indicador encontrado.</div>
          )}
        </div>

      </div>
    </div>
  );
};


