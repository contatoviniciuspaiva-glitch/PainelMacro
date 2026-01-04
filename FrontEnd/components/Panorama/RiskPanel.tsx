/**
 * ==============================================================================
 * RISKPANEL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to RiskPanel.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';
import { AlertTriangle } from 'lucide-react';

interface RiskPanelProps {
    assets: Asset[];
}

export const RiskPanel: React.FC<RiskPanelProps> = ({ assets }) => {
    // Tenta encontrar MOVE e VIX
    const move = assets.find(a => a.ticker.includes('MOVE'));
    const vix = assets.find(a => a.ticker.includes('VIX'));

    const getRiskLevel = (val: number, type: 'vix' | 'move') => {
        if (type === 'vix') {
            if (val > 25) return { label: 'ALTO', color: 'text-rose-500' };
            if (val < 15) return { label: 'BAIXO', color: 'text-emerald-500' };
            return { label: 'NORMAL', color: 'text-amber-500' };
        }
        // MOVE Logic (Volatilidade Bonds)
        if (val > 120) return { label: 'STRESS', color: 'text-rose-500' };
        if (val < 90) return { label: 'CALMO', color: 'text-emerald-500' };
        return { label: 'ATENTO', color: 'text-amber-500' };
    };

    const RiskRow = ({ label, value, level }: { label: string, value: string, level?: { label: string, color: string } }) => (
        <div className="flex items-center justify-between p-2 border-b border-zinc-800/50 last:border-0">
            <span className="text-[10px] font-bold text-zinc-400 uppercase">{label}</span>
            <div className="text-right">
                <span className="block text-sm font-mono font-bold text-zinc-200">{value}</span>
                {level && <span className={`text-[8px] font-bold ${level.color}`}>{level.label}</span>}
            </div>
        </div>
    );

    return (
        <div className="bg-[#09090b] border border-zinc-800 rounded-lg p-3 h-full flex flex-col">
            <div className="flex items-center gap-2 mb-3 border-b border-zinc-800 pb-2 grid-drag-handle cursor-grab active:cursor-grabbing">
                <AlertTriangle size={14} className="text-rose-500" />
                <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest select-none">Painel de Risco</h3>
            </div>

            <div className="flex-1 flex flex-col justify-center gap-1">
                <RiskRow
                    label="Volatilidade (VIX)"
                    value={vix?.price.toFixed(2) || '--'}
                    level={vix ? getRiskLevel(vix.price, 'vix') : undefined}
                />
                <RiskRow
                    label="Risco Bonds (MOVE)"
                    value={move?.price.toFixed(2) || '--'}
                    level={move ? getRiskLevel(move.price, 'move') : undefined}
                />
            </div>
        </div>
    );
};
