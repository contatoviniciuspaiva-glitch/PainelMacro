/**
 * ==============================================================================
 * SECTORGRID.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the PANORAMA module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to SectorGrid.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';
import { Asset } from '../../types';

interface SectorGridProps {
    title: string;
    assets: Asset[];
    icon?: React.ReactNode;
}

export const SectorGrid: React.FC<SectorGridProps> = ({ title, assets, icon }) => {
    
    // Função de cor baseada em Z-Score (Desvio Padrão)
    // z > 0: Verde (acima da média, "bom" para ativos de risco, "ruim" para inflação mas aqui generalizamos)
    // z < 0: Vermelho (abaixo da média)
    // Intensidade: saturação baseada no valor absoluto do Z
    const getZScoreColor = (z: number | undefined) => {
        if (z === undefined || z === null) return 'bg-zinc-900 border-zinc-800 text-zinc-500';

        const intensity = Math.min(Math.abs(z), 2.5) / 2.5; // Normaliza até 2.5 desvios
        const alpha = Math.max(0.1, intensity * 0.8); // Min 10% opacity, max 80%

        if (z > 0) {
            return `border-emerald-500/50 text-emerald-400`;
        } else {
            return `border-rose-500/50 text-rose-400`;
        }
    };

    const getZScoreBg = (z: number | undefined) => {
        if (z === undefined || z === null) return 'rgba(24, 24, 27, 1)'; // Zinc-900

        const intensity = Math.min(Math.abs(z), 2.5) / 2.5;
        // Verde (16, 185, 129) | Vermelho (244, 63, 94)
        if (z > 0) return `rgba(16, 185, 129, ${0.1 + intensity * 0.5})`;
        return `rgba(244, 63, 94, ${0.1 + intensity * 0.5})`;
    }

    return (
        <div className="flex flex-col h-full bg-[#09090b] border border-zinc-800 rounded-lg p-3 shadow-lg overflow-hidden">
            <div className="flex items-center gap-2 mb-3 text-zinc-400 border-b border-zinc-800 pb-2 shrink-0">
                {icon}
                <h3 className="text-[10px] font-bold uppercase tracking-wider">{title}</h3>
                <span className="ml-auto text-[8px] text-zinc-600 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">Z-Score (3M)</span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 flex-1 auto-rows-fr">
                {assets.map((asset) => (
                    <div 
                        key={asset.ticker}
                        className={`
                            rounded border p-2 flex flex-col items-center justify-center text-center cursor-help transition-all hover:brightness-125
                            ${getZScoreColor(asset.z_score_3m)}
                        `}
                        style={{ backgroundColor: getZScoreBg(asset.z_score_3m) }}
                        title={`${asset.name}: ${asset.price} | Z-Score: ${asset.z_score_3m?.toFixed(2) || 'N/A'}`}
                    >
                        <span className="text-[10px] font-bold uppercase truncate w-full mb-0.5 opacity-90 leading-none text-white drop-shadow-md">
                            {asset.name.replace('S&P ', '').replace('B3 ', '').split('(')[0]}
                        </span>
                        
                        <div className="flex items-center gap-1 mt-1">
                            <span className="text-[9px] font-mono text-zinc-300 opacity-80">
                                σ: {asset.z_score_3m ? (asset.z_score_3m > 0 ? '+' : '') + asset.z_score_3m.toFixed(1) : '--'}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
