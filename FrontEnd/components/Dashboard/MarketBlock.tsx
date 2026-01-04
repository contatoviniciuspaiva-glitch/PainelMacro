/**
 * ==============================================================================
 * MARKETBLOCK.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MarketBlock.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React from 'react';
import { MarketTicker } from '../../types';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface MarketBlockProps {
  title: string;
  tickers: MarketTicker[];
  color: 'blue' | 'orange' | 'purple' | 'gray';
  icon?: React.ReactNode;
}

const colorMap = {
  blue: 'border-t-blue-500',
  orange: 'border-t-orange-500',
  purple: 'border-t-purple-500',
  gray: 'border-t-slate-500',
};

const textMap = {
  blue: 'text-blue-500',
  orange: 'text-orange-500',
  purple: 'text-purple-500',
  gray: 'text-slate-500',
};

export const MarketBlock: React.FC<MarketBlockProps> = ({ title, tickers, color, icon }) => {
  return (
    <div className={`bg-slate-900 rounded-lg border border-slate-800 border-t-4 ${colorMap[color]} flex flex-col h-full`}>
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
        <h3 className={`font-bold tracking-tight ${textMap[color]}`}>{title}</h3>
        {icon && <span className="text-slate-600">{icon}</span>}
      </div>
      
      <div className="divide-y divide-slate-800/50 flex-1">
        {tickers.map((ticker) => (
          <div key={ticker.symbol} className="p-3 flex items-center justify-between hover:bg-slate-800/30 transition-colors">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-200">{ticker.symbol}</span>
              <span className="text-[10px] text-slate-500 uppercase truncate max-w-[100px]">{ticker.name}</span>
            </div>
            
            <div className="flex flex-col items-end">
              <span className="text-sm font-mono text-slate-300">{ticker.value}</span>
              <div className={`flex items-center gap-1 text-xs font-medium ${ticker.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {ticker.change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {Math.abs(ticker.change).toFixed(2)}%
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};