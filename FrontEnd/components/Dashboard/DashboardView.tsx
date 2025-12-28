
import React, { useEffect, useState, useRef } from 'react';
import { FedWatchCard } from './FedWatchCard';
import { USMarketSection } from './USMarketSection';
import { BrazilMarketSection } from './BrazilMarketSection'; 
import { WorldCommoditiesSection } from './WorldCommoditiesSection';
import { HeatmapSection } from './HeatmapSection';
import { CustomSentimentCard } from './CustomSentimentCard';
import TVVixWidget from './TVVixWidget';
import { NewsRadar } from './NewsRadar';
import { getMarketOverview } from '../../services/api';
import { MarketOverview } from '../../types';
import { GripHorizontal, LayoutList, LayoutGrid, RefreshCw } from 'lucide-react';

type LayoutType = 'macro' | 'grid';

export const DashboardView: React.FC = () => {
  const [markets, setMarkets] = useState<MarketOverview | null>(null);
  const [currentLayout, setCurrentLayout] = useState<LayoutType>('macro');
  const [loading, setLoading] = useState(true);
  
  const [sectionOrder, setSectionOrder] = useState<string[]>(['usa', 'brazil', 'world', 'heatmap']);
  
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  const updateMarkets = async () => {
    setLoading(true);
    try {
        const data = await getMarketOverview();
        if (data) setMarkets(data);
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    updateMarkets();
    const interval = setInterval(updateMarkets, 60000); // Revertido para 1 min
    return () => clearInterval(interval);
  }, []);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    dragItem.current = index;
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    dragOverItem.current = index;
  };

  const handleDragEnd = () => {
    const _sectionOrder = [...sectionOrder];
    if (dragItem.current !== null && dragOverItem.current !== null) {
        const draggedItemContent = _sectionOrder.splice(dragItem.current, 1)[0];
        _sectionOrder.splice(dragOverItem.current, 0, draggedItemContent);
        setSectionOrder(_sectionOrder);
    }
    dragItem.current = null;
    dragOverItem.current = null;
  };

  if (loading && !markets) {
      return (
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
            <RefreshCw size={32} className="animate-spin text-emerald-500" />
            <div className="text-zinc-500 text-xs font-mono uppercase tracking-[0.2em]">Carregando Cockpit...</div>
        </div>
      );
  }

  const renderSection = (key: string) => {
      if (!markets) return null;
      switch (key) {
          case 'usa':
              return <USMarketSection data={markets.usa} />;
          case 'brazil':
              return <BrazilMarketSection />;
          case 'world':
              return <WorldCommoditiesSection />;
          case 'heatmap':
              return <HeatmapSection />;
          default:
              return null;
      }
  };

  return (
    <div className="p-6 pb-20">
      <div className="w-full max-w-[1600px] mx-auto space-y-6">
        
        {/* --- TOP DRIVERS --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-full min-h-[220px]"><FedWatchCard /></div>
          <div className="h-full min-h-[220px]"><CustomSentimentCard /></div>
          <div className="h-full min-h-[220px]"><NewsRadar /></div>
          <div className="bg-[#0F0F0F] border border-zinc-800 rounded-lg overflow-hidden flex items-center justify-center h-full min-h-[220px] shadow-lg">
             <div className="w-full h-full"><TVVixWidget /></div>
          </div>
        </div>

        {/* --- CONTROLES DE LAYOUT --- */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4 pt-2">
            <h3 className="text-zinc-400 text-xs font-bold uppercase tracking-wider">Visualização</h3>
            <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800">
                <button
                    onClick={() => setCurrentLayout('macro')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-bold transition-all ${currentLayout === 'macro' ? 'bg-zinc-800 text-emerald-500' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    <LayoutList size={14} /> Macro
                </button>
                <button
                    onClick={() => setCurrentLayout('grid')}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-bold transition-all ${currentLayout === 'grid' ? 'bg-zinc-800 text-blue-500' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    <LayoutGrid size={14} /> Grade Pro
                </button>
            </div>
        </div>

        {/* --- LAYOUT RENDERING --- */}
        {currentLayout === 'macro' ? (
            <div className="space-y-6">
                {sectionOrder.map((key, index) => (
                    <div 
                        key={key} draggable onDragStart={(e) => handleDragStart(e, index)}
                        onDragEnter={(e) => handleDragEnter(e, index)} onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()} className="relative group rounded-lg"
                    >
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-50 opacity-0 group-hover:opacity-100 transition-opacity cursor-move">
                            <div className="bg-zinc-800 text-zinc-400 rounded-full px-4 py-1 shadow-lg border border-zinc-700 flex items-center gap-1">
                                <GripHorizontal size={16} />
                                <span className="text-[10px] font-bold uppercase">Mover</span>
                            </div>
                        </div>
                        <div className={loading ? "opacity-50 animate-pulse" : "opacity-100"}>
                            {renderSection(key)}
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            <div className={`grid grid-cols-1 2xl:grid-cols-2 gap-6 ${loading ? 'opacity-50' : ''}`}>
                <div className="flex flex-col gap-6">
                    <USMarketSection data={markets!.usa} />
                    <WorldCommoditiesSection />
                </div>
                <div className="flex flex-col gap-6">
                    <BrazilMarketSection />
                    <HeatmapSection />
                </div>
            </div>
        )}
      </div>
    </div>
  );
};
