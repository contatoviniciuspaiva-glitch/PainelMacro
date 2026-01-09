/**
 * ==============================================================================
 * FORMULABUILDERMODAL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to FormulaBuilderModal.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useEffect } from 'react';
import { X, Calculator, Check, ArrowRight, FunctionSquare, Trash2, Plus } from 'lucide-react';
import { SeriesConfig } from './AdvancedChartWidget';

interface FormulaBuilderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (config: Partial<SeriesConfig>) => void;
    existingSeries: SeriesConfig[];
    initialData?: Partial<SeriesConfig>;
}

export const FormulaBuilderModal: React.FC<FormulaBuilderModalProps> = ({ 
    isOpen, onClose, onSave, existingSeries, initialData 
}) => {
    const [mode, setMode] = useState<'visual' | 'advanced'>('visual');
    const [name, setName] = useState('');
    
    // Visual Mode State
    const [seriesA, setSeriesA] = useState('');
    const [operator, setOperator] = useState('+');
    const [seriesB, setSeriesB] = useState('');
    const [mult100, setMult100] = useState(false);

    // Advanced Mode State
    const [formula, setFormula] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setName(initialData.nameOverride || 'Novo Indicador');
                // Tenta restaurar estado se possível (simplificado)
                if (initialData.formula) setFormula(initialData.formula);
            } else {
                setName('');
                setSeriesA(existingSeries[0]?.id || '');
                setSeriesB(existingSeries[1]?.id || '');
                setOperator('+');
                setFormula('');
                setMult100(false);
            }
        }
    }, [isOpen, initialData, existingSeries]);

    if (!isOpen) return null;

    const handleSave = () => {
        if (!name) {
            alert("Defina um nome para o indicador.");
            return;
        }

        let finalFormula = '';
        let displayFormula = '';

        if (mode === 'visual') {
            if (!seriesA || !seriesB) {
                alert("Selecione as séries para o cálculo.");
                return;
            }
            // Syntax: #{seriesId}
            finalFormula = `#{${seriesA}} ${operator} #{${seriesB}}`;
            if (mult100) finalFormula = `(${finalFormula}) * 100`;
            
            const labelA = existingSeries.find(s => s.id === seriesA)?.indicator.label || 'A';
            const labelB = existingSeries.find(s => s.id === seriesB)?.indicator.label || 'B';
            displayFormula = `${labelA} ${operator} ${labelB} ${mult100 ? '* 100' : ''}`;
        } else {
            if (!formula) {
                alert("Digite a fórmula.");
                return;
            }
            finalFormula = formula;
            displayFormula = formula; // TODO: Parse readable names
        }

        const newSeries: Partial<SeriesConfig> = {
            id: initialData?.id || `calc-${Date.now()}`,
            isCalculated: true,
            nameOverride: name,
            formula: finalFormula,
            color: initialData?.color || '#F0B90B',
            type: 'line',
            indicator: {
                code: 0, // Virtual Code
                label: name,
                unit: mult100 ? '%' : 'pts',
                defaultView: 'value',
                allowedViews: ['value'],
                category: 'CALCULADO'
            } as any
        };

        onSave(newSeries);
        onClose();
    };

    const insertTag = (s: SeriesConfig) => {
        setFormula(prev => `${prev} #{${s.id}} `);
    };

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#121214] w-[600px] rounded-xl border border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
                
                {/* Header */}
                <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-[#18181b]">
                    <div className="flex items-center gap-3">
                        <div className="bg-emerald-500/10 p-2 rounded text-emerald-500 border border-emerald-500/20">
                            <Calculator size={20} />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide">Criar Indicador Calculado</h3>
                            <p className="text-[10px] text-zinc-500">Combine séries existentes para criar novos insights</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-zinc-500 hover:text-white"><X size={20}/></button>
                </div>

                {/* Body */}
                <div className="p-6 flex-1 flex flex-col gap-6">
                    
                    {/* Nome */}
                    <div>
                        <label className="text-xs font-bold text-zinc-400 uppercase mb-2 block">Nome do Indicador</label>
                        <input 
                            type="text" 
                            className="w-full bg-black border border-zinc-700 rounded px-3 py-2 text-white text-sm focus:border-emerald-500 outline-none"
                            placeholder="Ex: Razão Dívida/PIB Ajustada"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    {/* Tabs Mode */}
                    <div className="flex bg-zinc-900 rounded p-1 border border-zinc-800 w-fit">
                        <button 
                            onClick={() => setMode('visual')}
                            className={`px-4 py-1.5 rounded text-xs font-bold transition-all ${mode === 'visual' ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                            Modo Visual
                        </button>
                        <button 
                            onClick={() => setMode('advanced')}
                            className={`px-4 py-1.5 rounded text-xs font-bold transition-all ${mode === 'advanced' ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                            Avançado (Editor)
                        </button>
                    </div>

                    {/* Visual Mode */}
                    {mode === 'visual' && (
                        <div className="space-y-4 bg-zinc-900/50 p-4 rounded-lg border border-zinc-800">
                            <div className="flex items-center gap-3">
                                <div className="flex-1">
                                    <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">Série A</label>
                                    <select 
                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none"
                                        value={seriesA}
                                        onChange={(e) => setSeriesA(e.target.value)}
                                    >
                                        <option value="" disabled>Selecione...</option>
                                        {existingSeries.map(s => <option key={s.id} value={s.id}>{s.indicator.label}</option>)}
                                    </select>
                                </div>
                                <div className="w-20">
                                    <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">Operador</label>
                                    <select 
                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none text-center font-mono font-bold"
                                        value={operator}
                                        onChange={(e) => setOperator(e.target.value)}
                                    >
                                        <option value="+">+</option>
                                        <option value="-">-</option>
                                        <option value="*">x</option>
                                        <option value="/">÷</option>
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">Série B</label>
                                    <select 
                                        className="w-full bg-black border border-zinc-700 rounded px-2 py-2 text-xs text-white outline-none"
                                        value={seriesB}
                                        onChange={(e) => setSeriesB(e.target.value)}
                                    >
                                        <option value="" disabled>Selecione...</option>
                                        {existingSeries.map(s => <option key={s.id} value={s.id}>{s.indicator.label}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <input 
                                    type="checkbox" 
                                    id="mult100" 
                                    checked={mult100} 
                                    onChange={(e) => setMult100(e.target.checked)}
                                    className="accent-emerald-500 w-4 h-4 rounded"
                                />
                                <label htmlFor="mult100" className="text-xs text-zinc-400 select-none cursor-pointer">Multiplicar resultado por 100 (Transformar em %)</label>
                            </div>
                        </div>
                    )}

                    {/* Advanced Mode */}
                    {mode === 'advanced' && (
                        <div className="flex gap-4 h-[200px]">
                            <div className="flex-1 flex flex-col">
                                <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">Expressão</label>
                                <textarea 
                                    className="flex-1 w-full bg-black border border-zinc-700 rounded p-3 text-xs font-mono text-emerald-400 focus:outline-none focus:border-emerald-500 resize-none leading-relaxed"
                                    placeholder="Ex: (#{s-123} / #{s-456}) * 100"
                                    value={formula}
                                    onChange={(e) => setFormula(e.target.value)}
                                />
                                <p className="text-[9px] text-zinc-600 mt-1">Use a lista ao lado para inserir variáveis.</p>
                            </div>
                            <div className="w-48 flex flex-col border-l border-zinc-800 pl-4">
                                <label className="text-[10px] text-zinc-500 uppercase font-bold mb-2 block">Variáveis Disponíveis</label>
                                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1">
                                    {existingSeries.map(s => (
                                        <button 
                                            key={s.id} 
                                            onClick={() => insertTag(s)}
                                            className="w-full text-left text-[10px] text-zinc-400 hover:text-white hover:bg-zinc-800 px-2 py-1.5 rounded truncate flex items-center gap-1 group"
                                            title={s.indicator.label}
                                        >
                                            <FunctionSquare size={10} className="text-zinc-600 group-hover:text-emerald-500"/>
                                            {s.indicator.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                </div>

                {/* Footer */}
                <div className="p-4 border-t border-zinc-800 bg-[#18181b] flex justify-end gap-3">
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 rounded text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button 
                        onClick={handleSave}
                        className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider shadow-lg shadow-emerald-900/20 flex items-center gap-2"
                    >
                        <Check size={14}/> Salvar Indicador
                    </button>
                </div>

            </div>
        </div>
    );
};


