/**
 * ==============================================================================
 * TOPTOOLBAR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TERMINAL module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TopToolbar.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, Camera, List, Activity, Maximize, ChevronLeft, BarChart3, TrendingUp, Plus, SlidersHorizontal, Check, Download, Calculator } from 'lucide-react';
import { MacroIndicator } from '../../../config/indicators';
import { ActiveIndicator } from './TerminalPro';

interface TopToolbarProps {
    chartInstance: React.MutableRefObject<any>;
    selectedIndicator: MacroIndicator | null;
    activeType: string;
    onTypeChange: (type: string) => void;
    onOpenIndicators: () => void;
    onToggleFullscreen: () => void;
    onBack?: () => void;
    onOpenSearch?: () => void;
    onOpenCompare?: () => void;
    activeAnalysis?: string;
    onAnalysisChange?: (mode: string) => void;
    activeIndicators?: ActiveIndicator[];
    onDownloadCSV?: () => void;
    onOpenProjection?: () => void;
}

const Separator = () => <div className="h-5 w-[1px] bg-zinc-800 mx-2" />;

// Tickers trimestrais que devem exibir QoQ em vez de MoM
const QUARTERLY_TICKERS = [22099, 22108, 22109, 22107, 22114, 22115, 22105, 22106, 22110, 22111, 22113];

export const TopToolbar: React.FC<TopToolbarProps> = ({
    chartInstance, selectedIndicator, activeType, onTypeChange, onOpenIndicators, onToggleFullscreen, onBack, onOpenSearch, onOpenCompare, activeAnalysis = 'value', onAnalysisChange, activeIndicators = [], onDownloadCSV, onOpenProjection
}) => {
    const [showChartTypes, setShowChartTypes] = useState(false);
    const [showAnalysisMenu, setShowAnalysisMenu] = useState(false);

    // Detecta se o indicador selecionado é trimestral
    const isQuarterlyIndicator = useMemo(() => {
        if (selectedIndicator && QUARTERLY_TICKERS.includes(selectedIndicator.code)) return true;
        if (activeIndicators?.some(ind => QUARTERLY_TICKERS.includes(ind.code))) return true;
        return false;
    }, [selectedIndicator, activeIndicators]);

    // DB_COLUMNS dinamico: MoM → QoQ para trimestrais
    const DB_COLUMNS = useMemo(() => [
        { id: 'value', label: 'Nível / Índice', short: 'Nível' },
        { id: 'mom', label: isQuarterlyIndicator ? 'Margem % (QoQ)' : 'Margem % (MoM)', short: isQuarterlyIndicator ? 'QoQ %' : 'MoM %' },
        { id: 'yoy', label: 'Variação Anual %', short: 'YoY %' },
        { id: 'acum_12m', label: 'Acumulado 12M', short: '12M %' }
    ], [isQuarterlyIndicator]);

    const chartTypes = [
        { id: 'area', label: 'Área', icon: Activity },
        { id: 'line', label: 'Linha', icon: TrendingUp },
        { id: 'bar', label: 'Barras', icon: BarChart3 },
    ];

    const handleScreenshot = () => {
        // For ECharts: use getEchartsInstance().getDataURL()
        const echartsInstance = chartInstance.current?.getEchartsInstance?.();
        if (echartsInstance) {
            const url = echartsInstance.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#09090b' });
            const a = document.createElement('a');
            a.href = url;
            a.download = `chart_${selectedIndicator?.label}.png`;
            a.click();
        }
    };

    const ActiveIcon = () => { const current = chartTypes.find(t => t.id === activeType); const Icon = current ? current.icon : BarChart3; return <Icon size={18} />; };
    const getAnalysisLabel = (id: string) => DB_COLUMNS.find(o => o.id === id)?.short || 'Dados';


    return (
        <div className="flex items-center justify-between h-full px-3 bg-[#09090b] border-b border-zinc-800 select-none pr-4 relative">
            <div className="flex items-center">
                {onBack && <><button onClick={onBack} className="p-1.5 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300 mr-1"><ChevronLeft size={20} /></button><Separator /></>}

                <button onClick={onOpenSearch} className="flex items-center gap-2 hover:bg-zinc-800 px-2 py-1.5 rounded transition group mr-2 border border-transparent hover:border-zinc-700">
                    <div className="w-6 h-6 rounded bg-[#10B981] flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-emerald-900/50">{selectedIndicator?.label ? selectedIndicator.label[0] : 'A'}</div>
                    <div className="flex flex-col items-start"><span className="text-sm font-bold text-zinc-300 group-hover:text-white leading-none truncate max-w-[140px]">{selectedIndicator?.label || 'SELECIONE'}</span></div>
                    <ChevronDown size={12} className="text-zinc-500 ml-1" />
                </button>

                <Separator />

                {/* --- AÇÕES PRINCIPAIS (BOTÕES GRANDES) --- */}
                <button onClick={onOpenCompare} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/30 hover:border-blue-600/50 rounded text-blue-400 hover:text-blue-300 font-bold text-xs transition-colors mx-1">
                    <Plus size={14} /> COMPARAR
                </button>

                <button onClick={onOpenProjection} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600/10 hover:bg-amber-600/20 border border-amber-600/30 hover:border-amber-600/50 rounded text-amber-500 hover:text-amber-400 font-bold text-xs transition-colors mx-1">
                    <Calculator size={14} /> PROJEÇÃO
                </button>

                <Separator />

                {/* --- VIEW MODES --- */}
                <div className="relative">
                    <button onClick={() => setShowAnalysisMenu(!showAnalysisMenu)} className={`flex items-center gap-1.5 px-2 py-1 rounded transition ml-1 border ${showAnalysisMenu ? 'bg-zinc-800 border-zinc-700 text-white' : 'border-transparent text-zinc-400 hover:text-white hover:bg-zinc-800'}`}>
                        <SlidersHorizontal size={14} /> <span className="text-xs font-bold">{getAnalysisLabel(activeAnalysis)}</span> <ChevronDown size={10} />
                    </button>
                    {showAnalysisMenu && (
                        <>
                            <div className="fixed inset-0 z-30" onClick={() => setShowAnalysisMenu(false)}></div>
                            <div className="absolute top-full left-0 mt-1 w-56 bg-[#18181b] border border-zinc-700 rounded-lg shadow-xl z-40 py-1 flex flex-col">
                                {DB_COLUMNS.map((opt) => (
                                    <button key={opt.id} onClick={() => { onAnalysisChange && onAnalysisChange(opt.id); setShowAnalysisMenu(false); }} className={`flex items-center justify-between px-3 py-2 text-xs font-medium hover:bg-zinc-800 text-left ${activeAnalysis === opt.id ? 'text-[#10B981]' : 'text-zinc-300'}`}>
                                        <span>{opt.label}</span> {activeAnalysis === opt.id && <Check size={12} />}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                <div className="relative">
                    <button onClick={() => setShowChartTypes(!showChartTypes)} className="flex items-center gap-1 hover:bg-zinc-800 px-2 py-1 rounded text-zinc-400 hover:text-zinc-200 transition">
                        <ActiveIcon /> <ChevronDown size={10} />
                    </button>
                    {showChartTypes && (
                        <>
                            <div className="fixed inset-0 z-30" onClick={() => setShowChartTypes(false)}></div>
                            <div className="absolute top-full left-0 mt-1 w-32 bg-[#18181b] border border-zinc-700 rounded-lg shadow-xl z-40 py-1 flex flex-col">
                                {chartTypes.map((t) => (
                                    <button key={t.id} onClick={() => { onTypeChange(t.id); setShowChartTypes(false); }} className="flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-zinc-800 text-zinc-300">
                                        <t.icon size={14} /> {t.label}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                <button onClick={onOpenIndicators} className="flex items-center gap-1 hover:bg-zinc-800 px-2 py-1 rounded text-zinc-400 hover:text-zinc-200 ml-1 transition">
                    <span className="text-xs font-medium italic font-serif">fx</span> Indices
                </button>
            </div>

            <div className="flex items-center gap-1">
                <button onClick={onDownloadCSV} className="p-2 hover:bg-zinc-800 rounded text-zinc-500 hover:text-[#10B981] transition" title="Exportar Dados"><Download size={18} /></button>
                <button onClick={handleScreenshot} className="p-2 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300 transition" title="Capturar Tela"><Camera size={18} /></button>
                <button onClick={onToggleFullscreen} className="p-2 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300 transition" title="Barra Lateral"><List size={18} /></button>
            </div>
        </div>
    );
};
