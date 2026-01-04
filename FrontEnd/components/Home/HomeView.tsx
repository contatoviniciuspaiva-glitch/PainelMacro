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
import { getMarketSummary } from '../../services/api';
import { MarketSummary, Asset } from '../../types';
import { TrendingUp, ArrowRight, Zap, Globe, Wallet, PieChart, ArrowUpRight, ArrowDownRight } from 'lucide-react';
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

  // Helpers para extração segura de dados
  const getAsset = (ticker: string, list: Asset[] = []): Asset => {
      // Tenta encontrar match exato ou parcial
      return list.find(a => a.ticker === ticker || a.ticker.includes(ticker)) || { 
          ticker, name: ticker, price: 0, change: 0, chg_pct: 0, updated: '' 
      };
  };

  const AssetRow = ({ asset, nameOverride }: { asset: Asset, nameOverride?: string }) => (
    <div className="flex items-center justify-between py-2 border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/30 px-2 rounded transition-colors">
      <div>
        <div className="flex items-center gap-2">
            <span className="font-bold text-zinc-200 text-sm">{asset.ticker}</span>
            <span className="text-[10px] text-zinc-500 uppercase hidden sm:inline-block">
                {nameOverride || asset.name}
            </span>
        </div>
      </div>
      <div className="flex flex-col items-end">
        <span className="text-sm font-mono text-zinc-300">{asset.price.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}</span>
        <div className={`flex items-center gap-1 text-[10px] font-bold ${asset.chg_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
           {asset.chg_pct >= 0 ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
           {Math.abs(asset.chg_pct).toFixed(2)}%
        </div>
      </div>
    </div>
  );

  if (!marketSummary) return <div className="p-10 text-center animate-pulse text-zinc-500">Carregando Cockpit...</div>;

  // Extração de dados para os widgets
  const headlines = marketSummary.blocks.headline || [];
  const fx = marketSummary.blocks.fx || [];
  const commodities = marketSummary.blocks.commodities || []; 
  const sectorsBR = marketSummary.blocks.br_setores || [];
  const fiBrazil = marketSummary.blocks.br_rf || [];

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

      {/* 5. KPIs do Mercado & Oportunidades */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
         
         {/* O Que Move o Mundo */}
         <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col shadow-lg border-t-4 border-t-blue-600">
            <div className="flex items-center gap-2 mb-4">
                <Globe size={18} className="text-blue-500" />
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">O Que Move o Mundo</h3>
            </div>
            <div className="flex-1 flex flex-col justify-center gap-1">
                <AssetRow asset={getAsset('^GSPC', headlines)} nameOverride="S&P 500" />
                <AssetRow asset={getAsset('DX-Y.NYB', fx)} nameOverride="Dólar Index" />
                <AssetRow asset={getAsset('^TNX', fx)} nameOverride="Treasury 10Y" />
                <AssetRow asset={getAsset('CL=F', commodities)} nameOverride="Petróleo WTI" />
            </div>
         </div>

         {/* O Que Move o Brasil */}
         <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col shadow-lg border-t-4 border-t-emerald-600">
            <div className="flex items-center gap-2 mb-4">
                <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/50">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">O Que Move o Brasil</h3>
            </div>
            <div className="flex-1 flex flex-col justify-center gap-1">
                <AssetRow asset={getAsset('^BVSP', headlines)} nameOverride="Ibovespa" />
                <AssetRow asset={getAsset('BRL=X', fx)} nameOverride="Dólar Comercial" />
                <AssetRow asset={getAsset('IMAB11', fiBrazil)} nameOverride="IPCA+ (IMAB)" />
                <AssetRow asset={getAsset('SMAL11', sectorsBR)} nameOverride="Small Caps" />
            </div>
         </div>

         {/* Oportunidade do Dia (Visual Mock) */}
         <div className="bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 rounded-xl p-6 flex flex-col justify-between shadow-lg relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
            
            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-amber-500">
                        <Zap size={20} className="fill-amber-500/20" />
                        <h3 className="font-bold uppercase tracking-wider text-xs">Radar de Oportunidade</h3>
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <p className="text-zinc-500 text-xs mb-1">Destaque de Fluxo</p>
                        <h4 className="text-lg font-bold text-white leading-tight">NTN-B 2035</h4>
                        <p className="text-sm text-zinc-400">Tesouro IPCA+</p>
                    </div>
                    
                    <div className="bg-zinc-800/50 p-3 rounded-lg border border-zinc-700/50">
                        <p className="text-xs text-zinc-500 mb-1">Taxa Real Aproximada</p>
                        <p className="text-2xl font-mono font-bold text-emerald-400 tracking-tight">IPCA + 6.15%</p>
                    </div>
                </div>
            </div>

            <button className="w-full mt-4 bg-zinc-800 hover:bg-zinc-700 text-white py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors border border-zinc-700 flex items-center justify-center gap-2 group-hover:border-zinc-500">
                Ver Detalhes <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform"/>
            </button>
         </div>

      </section>

      {/* 6. Carteira (Visual Mock) */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-lg flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

        <div className="flex-1 space-y-4 relative z-10">
            <div className="flex items-center gap-2 text-emerald-500 mb-2">
                <Wallet size={20} />
                <h3 className="font-bold uppercase tracking-wider text-sm">Resumo da Carteira</h3>
            </div>
            <div>
                <p className="text-zinc-400 text-xs mb-1">Patrimônio Total Estimado</p>
                <h2 className="text-3xl font-bold text-white">R$ 1.250.430,00</h2>
                <span className="text-emerald-400 text-sm font-bold flex items-center gap-1 mt-1">
                    <TrendingUp size={14} /> +1.2% este mês
                </span>
            </div>
            <div className="flex gap-3 pt-2">
                <button className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors">
                    Ver Detalhes
                </button>
                <button className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-4 py-2 rounded-lg text-xs font-bold transition-colors border border-zinc-700">
                    Rebalancear
                </button>
            </div>
        </div>

        <div className="relative w-40 h-40 flex-none hidden md:block">
            <div className="w-full h-full rounded-full bg-zinc-800 relative flex items-center justify-center"
                    style={{
                    background: 'conic-gradient(#10b981 0% 60%, #3b82f6 60% 85%, #f59e0b 85% 100%)'
                    }}
            >
                <div className="w-32 h-32 bg-zinc-900 rounded-full flex flex-col items-center justify-center z-10">
                    <PieChart size={24} className="text-zinc-500 mb-1" />
                    <span className="text-[10px] text-zinc-400 font-bold">ALOCAÇÃO</span>
                </div>
            </div>
            <div className="absolute -bottom-4 -left-4 bg-zinc-800 text-[10px] px-2 py-1 rounded border border-zinc-700 shadow-lg flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div> RF (60%)
            </div>
            <div className="absolute -top-2 -right-2 bg-zinc-800 text-[10px] px-2 py-1 rounded border border-zinc-700 shadow-lg flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div> Ações (25%)
            </div>
        </div>
      </section>

    </div>
  );
};
