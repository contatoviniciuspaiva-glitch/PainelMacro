/**
 * ==============================================================================
 * TERMINALSETTINGSMODAL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TERMINAL module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TerminalSettingsModal.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useEffect } from 'react';
import { X, Palette, Monitor, Hash, Grid, Plus, Minus, Check } from 'lucide-react';

export interface TerminalConfig {
  bgColor: string;
  gridColor: string;
  textColor: string;
  showWatermark: boolean;
  showRecessions: boolean;
  recessionColor: string;
  scaleType: 'normal' | 'log' | 'percentage';
  precision: number;
  showGrid: boolean;
}

interface TerminalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: TerminalConfig;
  onApply: (newConfig: TerminalConfig) => void;
}

export const TerminalSettingsModal: React.FC<TerminalSettingsModalProps> = ({ isOpen, onClose, config, onApply }) => {
  const [localConfig, setLocalConfig] = useState<TerminalConfig>(config);

  // Sincroniza estado local quando o modal abre ou config muda
  useEffect(() => {
    if (isOpen) {
        setLocalConfig(config);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleChange = (key: keyof TerminalConfig, val: any) => {
    setLocalConfig(prev => ({ ...prev, [key]: val }));
  };

  const handleSave = () => {
    onApply(localConfig);
    onClose();
  };

  const ColorInput = ({ label, propKey }: { label: string, propKey: keyof TerminalConfig }) => (
    <div className="flex items-center justify-between p-2.5 rounded hover:bg-[#2A2E39] transition-colors border border-transparent hover:border-[#2A2E39] group">
      <span className="text-sm text-[#D1D4DC] group-hover:text-white transition-colors">{label}</span>
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-mono text-[#787B86] uppercase">{String(localConfig[propKey])}</span>
        <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[#363A45] shadow-sm hover:scale-110 transition-transform">
            <input 
                type="color" 
                value={String(localConfig[propKey])}
                onChange={(e) => handleChange(propKey, e.target.value)}
                className="absolute -top-2 -left-2 w-12 h-12 p-0 border-0 cursor-pointer bg-transparent"
            />
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#1E222D] w-[420px] rounded-xl shadow-2xl border border-[#2A2E39] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#2A2E39] bg-[#232733]">
          <h3 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
             <Palette size={16} className="text-[#10B981]" /> Visual do Gráfico
          </h3>
          <button onClick={onClose} className="text-[#787B86] hover:text-white transition-colors"><X size={18}/></button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-6 bg-[#1E222D] max-h-[70vh] overflow-y-auto custom-scrollbar">
          
          {/* SEÇÃO 1: ESCALA E EIXOS */}
          <div>
            <h4 className="text-[10px] font-bold text-[#565961] mb-3 uppercase tracking-widest flex items-center gap-2 border-b border-[#2A2E39] pb-1">
                <Hash size={10}/> Escala e Eixos
            </h4>
            
            <div className="space-y-3">
                {/* Tipo de Escala */}
                <div>
                    <label className="text-xs text-[#D1D4DC] block mb-1.5 font-medium">Tipo de Escala</label>
                    <div className="flex bg-[#131722] p-1 rounded border border-[#2A2E39]">
                        {[
                            { id: 'normal', label: 'Linear' },
                            { id: 'log', label: 'Log' },
                            { id: 'percentage', label: '%' }
                        ].map((opt) => (
                            <button
                                key={opt.id}
                                onClick={() => handleChange('scaleType', opt.id)}
                                className={`flex-1 py-1.5 text-[10px] uppercase font-bold rounded transition-colors ${localConfig.scaleType === opt.id ? 'bg-[#2A2E39] text-white shadow-sm border border-[#363A45]' : 'text-[#787B86] hover:text-[#D1D4DC]'}`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Precisão Decimal */}
                <div className="flex items-center justify-between p-2.5 bg-[#131722] rounded border border-[#2A2E39]">
                    <label className="text-sm text-[#D1D4DC]">Casas Decimais</label>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => handleChange('precision', Math.max(0, localConfig.precision - 1))} 
                            className="w-6 h-6 flex items-center justify-center rounded bg-[#2A2E39] text-[#D1D4DC] hover:text-white hover:bg-[#363A45] transition-colors"
                        >
                            <Minus size={10}/>
                        </button>
                        <span className="text-sm font-mono text-white w-4 text-center font-bold">{localConfig.precision}</span>
                        <button 
                            onClick={() => handleChange('precision', Math.min(8, localConfig.precision + 1))} 
                            className="w-6 h-6 flex items-center justify-center rounded bg-[#2A2E39] text-[#D1D4DC] hover:text-white hover:bg-[#363A45] transition-colors"
                        >
                            <Plus size={10}/>
                        </button>
                    </div>
                </div>

                {/* Grid Lines Toggle */}
                <div className="flex items-center justify-between p-2.5 rounded hover:bg-[#2A2E39] transition-colors border border-transparent hover:border-[#2A2E39]">
                    <div className="flex items-center gap-2">
                        <Grid size={14} className="text-zinc-500" />
                        <span className="text-sm text-[#D1D4DC]">Linhas de Grade</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                            type="checkbox" 
                            className="sr-only peer" 
                            checked={localConfig.showGrid} 
                            onChange={(e) => handleChange('showGrid', e.target.checked)} 
                        />
                        <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10B981]"></div>
                    </label>
                </div>
            </div>
          </div>

          {/* SEÇÃO 2: AMBIENTE */}
          <div>
            <h4 className="text-[10px] font-bold text-[#565961] mb-3 uppercase tracking-widest flex items-center gap-2 border-b border-[#2A2E39] pb-1">
                <Monitor size={10}/> Ambiente
            </h4>
            <div className="space-y-1">
              <ColorInput label="Fundo do Terminal" propKey="bgColor" />
              <ColorInput label="Linhas de Grade" propKey="gridColor" />
              <ColorInput label="Texto (Eixos)" propKey="textColor" />
              
              {/* Toggle Watermark */}
              <div className="flex items-center justify-between p-2.5 rounded hover:bg-[#2A2E39] transition-colors border border-transparent hover:border-[#2A2E39] mt-2">
                  <div className="flex items-center gap-2">
                      <Hash size={14} className="text-zinc-500" />
                      <span className="text-sm text-[#D1D4DC]">Exibir Marca D'água</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={localConfig.showWatermark} 
                        onChange={(e) => handleChange('showWatermark', e.target.checked)} 
                    />
                    <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10B981]"></div>
                  </label>
              </div>

              {/* Toggle Recessões */}
              <div className="flex flex-col bg-[#131722] rounded border border-[#2A2E39] mt-2 overflow-hidden">
                  <div className="flex items-center justify-between p-3 hover:bg-[#2A2E39] transition-colors">
                      <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm bg-rose-500/20 border border-rose-500/50"></div>
                          <span className="text-sm text-[#D1D4DC]">Destacar Recessões</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                            type="checkbox" 
                            className="sr-only peer" 
                            checked={localConfig.showRecessions} 
                            onChange={(e) => handleChange('showRecessions', e.target.checked)} 
                        />
                        <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-500"></div>
                      </label>
                  </div>
                  
                  {/* Seletor de cor condicional */}
                  {localConfig.showRecessions && (
                      <div className="flex items-center justify-between px-3 pb-3 pt-1 animate-in slide-in-from-top-2">
                          <span className="text-xs text-[#787B86] pl-6">Cor do Destaque</span>
                          <div className="relative w-6 h-6 rounded-full overflow-hidden border border-[#363A45] hover:scale-110 transition-transform">
                              <input 
                                  type="color" 
                                  value={localConfig.recessionColor || '#ff5050'}
                                  onChange={(e) => handleChange('recessionColor', e.target.value)}
                                  className="absolute -top-2 -left-2 w-10 h-10 p-0 border-0 cursor-pointer bg-transparent"
                              />
                          </div>
                      </div>
                  )}
              </div>

            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#2A2E39] flex justify-between gap-3 bg-[#232733]">
          <button 
            onClick={onClose} 
            className="px-4 py-2 text-xs font-bold text-[#787B86] hover:text-white hover:bg-[#2A2E39] rounded transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSave} 
            className="flex-1 px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-white rounded text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 active:scale-95"
          >
            <Check size={14}/> Aplicar Alterações
          </button>
        </div>

      </div>
    </div>
  );
};


