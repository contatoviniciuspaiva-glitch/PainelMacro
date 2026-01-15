/**
 * ==============================================================================
 * HOMEVIEW.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the HOME module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to HomeView.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState } from 'react';
import { getMarketSummary } from '@/services/api';
import { MarketSummary } from '@/types';
import { CustomSentimentCard } from '../Dashboard/CustomSentimentCard';
import { MacroDashboard } from '../Dashboard/MacroDashboard';
import { MorningCall } from '../Dashboard/MorningCall';

export const HomeView: React.FC = () => {
    const [marketSummary, setMarketSummary] = useState<MarketSummary | null>(null);
    const [greeting, setGreeting] = useState('');
    const [currentDate, setCurrentDate] = useState('');

    useEffect(() => {
        // 1. Dados de Mercado
        getMarketSummary().then(setMarketSummary);

        // 2. Saudação e Data
        const now = new Date();
        const hour = now.getHours();
        if (hour < 12) setGreeting('Bom dia');
        else if (hour < 18) setGreeting('Boa tarde');
        else setGreeting('Boa noite');

        setCurrentDate(now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
    }, []);

    if (!marketSummary) return <div className="p-10 text-center animate-pulse text-zinc-500">Carregando Cockpit...</div>;

    return (
        <div className="max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500 pb-10">

            {/* 1. Header & Data */}
            <section className="flex flex-col md:flex-row items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1 tracking-tight">
                        {greeting}, Investidor.
                    </h1>
                    <p className="text-zinc-400 text-sm capitalize">{currentDate}</p>
                </div>
            </section>

            {/* 2. TOP SECTION: MONITOR FED & SENTIMENTO */}
            <section className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[220px]">
                <div className="lg:col-span-3 h-full">
                    <MacroDashboard />
                </div>
                <div className="lg:col-span-1 h-full">
                    <CustomSentimentCard />
                </div>
            </section>

            {/* 4. RESUMO DE MERCADO (MORNING CALL) - Full Width Row */}
            <section className="w-full">
                <MorningCall />
            </section>

        </div>
    );
};


