/**
 * ==============================================================================
 * CHARTSETTINGSMODAL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to ChartSettingsModal.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState } from 'react';
import { X, Check, Sliders, Palette, Type } from 'lucide-react';
import { PriceScaleMode } from 'lightweight-charts';

export interface ChartConfig {
    priceScaleMode: PriceScaleMode;
    backgroundColor: string;
    textColor: string;
    gridColor: string;
    watermarkVisible: boolean;
    watermarkText: string;
    watermarkColor: string;
    fontSize: number;
}

interface ChartSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    config: ChartConfig;
    onApply: (newConfig: ChartConfig) => void;
    onResetScale: () => void;
}

type Tab = 'scales' | 'appearance' | 'watermark';

export const ChartSettingsModal: React.FC<ChartSettingsModalProps> = ({ isOpen, onClose, config, onApply, onResetScale }) => {
    const [localConfig, setLocalConfig] = useState<ChartConfig>(config);
    const [activeTab, setActiveTab] = useState<Tab>('scales');

    if (!isOpen) return null;

    const handleSave = () => {
        onApply(localConfig);
        onClose();
    };

    const updateConfig = (key: keyof ChartConfig, value: any) => {
        setLocalConfig(prev => ({ ...prev, [key]: value }));
    };

    const TabButton = ({ id, label, icon: Icon }: { id: Tab, label: string, icon: any }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
                activeTab === id 
                ? 'border-emerald-500 text-white bg-zinc-800/50' 
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'
            }`}
        >
            <Icon size={14} /> {label}
        </button>
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#121212] border border-zinc-800 w-[450px] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#18181b]">
                    <h3 className="text-sm font-bold text-white">Configurações do Gráfico</h3>
                    <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-zinc-800 bg-[#0c0c0e]">
                    <TabButton id="scales" label="Escalas" icon={Sliders} />
                    <TabButton id="appearance" label="Aparência" icon={Palette} />
                    <TabButton id="watermark" label="Marca d'água" icon={Type} />
                </div>

                {/* Content */}
                <div className="p-6 flex-1 bg-[#09090b] min-h-[300px]">
                    
                    {/* TAB: ESCALAS */}
                    {activeTab === 'scales' && (
                        <div className="space-y-6">
                            <div>
                                <label className="text-xs font-bold text-zinc-400 uppercase mb-3 block">Modo de Escala de Preço</label>
                                <div className="space-y-2">
                                    {[
                                        { label: 'Regular (Linear)', value: PriceScaleMode.Normal },
                                        { label: 'Percentual (%)', value: PriceScaleMode.Percentage },
                                        { label: 'Indexada em 100', value: PriceScaleMode.IndexedTo100 },
                                        { label: 'Logarítmica', value: PriceScaleMode.Logarithmic },
                                    ].map((opt) => (
                                        <label key={opt.value} className="flex items-center justify-between p-3 rounded border border-zinc-800 bg-zinc-900/50 cursor-pointer hover:border-zinc-700 transition-colors">
                                            <span className="text-sm text-zinc-300">{opt.label}</span>
                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${localConfig.priceScaleMode === opt.value ? 'border-emerald-500' : 'border-zinc-600'}`}>
                                                {localConfig.priceScaleMode === opt.value && <div className="w-2 h-2 bg-emerald-500 rounded-full" />}
                                            </div>
                                            <input 
                                                type="radio" 
                                                name="scaleMode" 
                                                className="hidden"
                                                checked={localConfig.priceScaleMode === opt.value}
                                                onChange={() => updateConfig('priceScaleMode', opt.value)}
                                            />
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <button 
                                onClick={onResetScale}
                                className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-bold uppercase tracking-wider border border-zinc-700 transition-colors"
                            >
                                Ajustar Automaticamente (Auto-Fit)
                            </button>
                        </div>
                    )}

                    {/* TAB: APARÊNCIA */}
                    {activeTab === 'appearance' && (
                        <div className="space-y-5">
                            <div className="flex items-center justify-between">
                                <label className="text-sm text-zinc-400">Cor de Fundo</label>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-mono text-zinc-600">{localConfig.backgroundColor}</span>
                                    <input 
                                        type="color" 
                                        value={localConfig.backgroundColor}
                                        onChange={(e) => updateConfig('backgroundColor', e.target.value)}
                                        className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <label className="text-sm text-zinc-400">Linhas de Grade</label>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-mono text-zinc-600">{localConfig.gridColor}</span>
                                    <input 
                                        type="color" 
                                        value={localConfig.gridColor}
                                        onChange={(e) => updateConfig('gridColor', e.target.value)}
                                        className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <label className="text-sm text-zinc-400">Texto dos Eixos</label>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-mono text-zinc-600">{localConfig.textColor}</span>
                                    <input 
                                        type="color" 
                                        value={localConfig.textColor}
                                        onChange={(e) => updateConfig('textColor', e.target.value)}
                                        className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
                                <label className="text-sm text-zinc-400">Tamanho da Fonte</label>
                                <input 
                                    type="number" 
                                    value={localConfig.fontSize}
                                    onChange={(e) => updateConfig('fontSize', parseInt(e.target.value))}
                                    className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-white w-16 text-center text-sm focus:border-emerald-500 outline-none"
                                    min="8" max="24"
                                />
                            </div>
                        </div>
                    )}

                    {/* TAB: MARCA D'ÁGUA */}
                    {activeTab === 'watermark' && (
                        <div className="space-y-6">
                            <label className="flex items-center gap-3 p-3 bg-zinc-900/50 border border-zinc-800 rounded cursor-pointer hover:bg-zinc-900">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center ${localConfig.watermarkVisible ? 'bg-emerald-600 border-emerald-600' : 'border-zinc-600'}`}>
                                    {localConfig.watermarkVisible && <Check size={14} className="text-white" />}
                                </div>
                                <span className="text-sm font-bold text-zinc-300">Exibir Marca d'água</span>
                                <input 
                                    type="checkbox" 
                                    className="hidden"
                                    checked={localConfig.watermarkVisible}
                                    onChange={(e) => updateConfig('watermarkVisible', e.target.checked)}
                                />
                            </label>

                            <div className={`space-y-4 transition-opacity ${localConfig.watermarkVisible ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                                <div>
                                    <label className="text-xs text-zinc-500 uppercase font-bold mb-1 block">Texto</label>
                                    <input 
                                        type="text" 
                                        value={localConfig.watermarkText}
                                        onChange={(e) => updateConfig('watermarkText', e.target.value)}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-white text-sm focus:border-emerald-500 outline-none"
                                        placeholder="Ex: PAINEL PRO"
                                    />
                                </div>

                                <div className="flex items-center justify-between">
                                    <label className="text-sm text-zinc-400">Cor do Texto</label>
                                    <input 
                                        type="color" 
                                        value={localConfig.watermarkColor}
                                        onChange={(e) => updateConfig('watermarkColor', e.target.value)}
                                        className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-zinc-800 bg-[#121212] flex justify-end gap-3">
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 rounded text-xs font-bold uppercase text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button 
                        onClick={handleSave}
                        className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider shadow-lg shadow-emerald-900/20 transition-all transform active:scale-95"
                    >
                        Aplicar Alterações
                    </button>
                </div>

            </div>
        </div>
    );
};


