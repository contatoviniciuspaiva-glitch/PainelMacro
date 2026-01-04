/**
 * ==============================================================================
 * MARKETMOODCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketMoodCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */



import React from 'react';
import { MarketMood } from '../../types';
import { Gauge, Zap } from 'lucide-react';

interface MarketMoodCardProps {
    mood: MarketMood;
}

export const MarketMoodCard: React.FC<MarketMoodCardProps> = ({ mood }) => {
    const isRiskOn = mood.label === 'Risk-On';
    const isRiskOff = mood.label === 'Risk-Off';
    
    // Cores e Estilos Dinâmicos
    const colorClass = isRiskOn ? 'text-emerald-500' : isRiskOff ? 'text-rose-500' : 'text-zinc-400';
    const bgClass = isRiskOn 
        ? 'bg-gradient-to-br from-emerald-950/40 to-emerald-900/10 border-emerald-500/30' 
        : isRiskOff 
        ? 'bg-gradient-to-br from-rose-950/40 to-rose-900/10 border-rose-500/30' 
        : 'bg-zinc-900/50 border-zinc-800';

    // Barra de Progresso (-1 a 1 -> 0% a 100%)
    const progress = Math.min(Math.max(((mood.score + 1) / 2) * 100, 5), 95);

    return (
        <div className={`h-full rounded-lg border p-4 flex flex-col justify-between relative overflow-hidden shadow-lg ${bgClass}`}>
            
            {/* Header com Drag Handle */}
            <div className="flex justify-between items-start z-10 grid-drag-handle cursor-grab active:cursor-grabbing">
                <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded bg-black/20 ${colorClass}`}>
                        <Gauge size={18} />
                    </div>
                    <div>
                        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none select-none">Humor Global</h3>
                        <p className="text-[9px] text-zinc-500 mt-0.5 font-mono select-none">Algoritmo Quant</p>
                    </div>
                </div>
            </div>

            {/* Main Label */}
            <div className="text-center z-10 my-2 pointer-events-none">
                <h2 className={`text-2xl font-black italic tracking-tighter ${colorClass} drop-shadow-md`}>
                    {mood.label}
                </h2>
            </div>

            {/* Gauge Bar */}
            <div className="w-full h-1.5 bg-zinc-800 rounded-full relative overflow-hidden z-10 pointer-events-none">
                {/* Gradient Background for Bar */}
                <div className="absolute inset-0 bg-gradient-to-r from-rose-500 via-zinc-500 to-emerald-500 opacity-20"></div>
                
                {/* Marker */}
                <div 
                    className="absolute top-0 h-full w-1 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-all duration-1000 ease-out"
                    style={{ left: `${progress}%` }}
                ></div>
            </div>
            <div className="flex justify-between text-[8px] font-bold text-zinc-600 uppercase mt-1 z-10 pointer-events-none">
                <span>Risk-Off</span>
                <span>Neutro</span>
                <span>Risk-On</span>
            </div>

            {/* Background Effect */}
            {isRiskOn && <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-3xl rounded-full -mr-10 -mt-10 pointer-events-none"></div>}
            {isRiskOff && <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 blur-3xl rounded-full -mr-10 -mt-10 pointer-events-none"></div>}
        </div>
    );
};
