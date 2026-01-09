/**
 * ==============================================================================
 * PROJECTIONSHUB.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to ProjectionsHub.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState } from 'react';
import { EconometricLab } from './EconometricLab';
import { QuantLab } from './QuantLab';
import { Calculator, LineChart, Activity } from 'lucide-react';

export const ProjectionsHub: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'econometric' | 'quant'>('econometric');

    return (
        <div className="flex flex-col h-full bg-[#09090b]">
            {/* Header / Tab Navigation */}
            <div className="border-b border-zinc-800 bg-zinc-950/50">
                <div className="px-6">
                    <div className="flex items-center gap-8 h-16">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-500/10 rounded-lg">
                                <Calculator className="text-emerald-500" size={20} />
                            </div>
                            <h2 className="text-lg font-bold text-white uppercase tracking-wider">
                                Projeções
                            </h2>
                        </div>

                        <div className="h-6 w-px bg-zinc-800" />

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setActiveTab('econometric')}
                                className={`
                                    flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all
                                    ${activeTab === 'econometric'
                                        ? 'bg-zinc-800 text-white shadow-lg'
                                        : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50'}
                                `}
                            >
                                <LineChart size={16} />
                                Lab Econométrico
                            </button>

                            <button
                                onClick={() => setActiveTab('quant')}
                                className={`
                                    flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all
                                    ${activeTab === 'quant'
                                        ? 'bg-zinc-800 text-white shadow-lg'
                                        : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50'}
                                `}
                            >
                                <Activity size={16} />
                                Quant Lab (AI)
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden relative">
                {activeTab === 'econometric' ? (
                    <EconometricLab />
                ) : (
                    <QuantLab />
                )}
            </div>
        </div>
    );
};


