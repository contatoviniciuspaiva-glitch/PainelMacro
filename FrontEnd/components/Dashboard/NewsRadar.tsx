/**
 * ==============================================================================
 * NEWSRADAR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to NewsRadar.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState, useMemo } from 'react';
import { Rss, Wifi, WifiOff, RefreshCw, ExternalLink, Globe, Filter } from 'lucide-react';
import { getNews } from '../../services/api';
import { NewsItem } from '../../types';

export const NewsRadar: React.FC = () => {
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isLive, setIsLive] = useState(false);
    const [activeFilter, setActiveFilter] = useState('Todos');

    const fetchNews = async () => {
        setLoading(true);
        try {
            const response = await getNews();
            setNews(response.items); 
            setIsLive(response.isLive);
        } catch (error) {
            console.error("News fetch error", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNews();
        const interval = setInterval(fetchNews, 60000); // 1 min update
        return () => clearInterval(interval);
    }, []);

    // Extrai categorias dinâmicas do JSON retornado pelo backend
    const uniqueCategories = useMemo(() => {
        const cats = new Set<string>();
        cats.add('Todos');
        news.forEach(item => {
            if (item.category) cats.add(item.category);
        });
        return Array.from(cats);
    }, [news]);

    // Filtra notícias
    const filteredNews = useMemo(() => {
        if (activeFilter === 'Todos') return news;
        return news.filter(item => item.category === activeFilter);
    }, [news, activeFilter]);

    return (
        <div className="bg-[#09090b] border border-zinc-800 rounded-lg flex flex-col h-full relative overflow-hidden shadow-lg group hover:border-zinc-700 transition-all">
            
            {/* Header */}
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <div className="flex items-center gap-2">
                    <div className="bg-emerald-500/10 p-1.5 rounded text-emerald-500 border border-emerald-500/20">
                        <Rss size={16} />
                    </div>
                    <div>
                        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wide group-hover:text-white transition-colors flex items-center gap-2">
                            Radar de Notícias
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                             {isLive ? (
                                <span className="flex items-center gap-1 text-[8px] font-bold text-emerald-500 uppercase tracking-widest">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Ao Vivo
                                </span>
                             ) : (
                                <span className="flex items-center gap-1 text-[8px] font-bold text-rose-500 uppercase tracking-widest">
                                    <WifiOff size={8} /> Offline
                                </span>
                             )}
                        </div>
                    </div>
                </div>
                
                <button 
                    onClick={fetchNews}
                    disabled={loading}
                    className="p-1.5 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-md transition-colors"
                    title="Atualizar"
                >
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                </button>
            </div>

            {/* Barra de Filtros Dinâmicos (Horizontal Scroll) */}
            <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-950/50 flex gap-2 overflow-x-auto custom-scrollbar whitespace-nowrap">
                {uniqueCategories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveFilter(cat)}
                        className={`
                            px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all border
                            ${activeFilter === cat 
                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm' 
                                : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:text-zinc-300 hover:border-zinc-600'}
                        `}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Lista de Notícias */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-0 bg-[#09090b]">
                {loading && news.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 gap-2 opacity-50">
                        <RefreshCw size={24} className="animate-spin text-zinc-600" />
                        <span className="text-xs text-zinc-500">Sincronizando feed...</span>
                    </div>
                ) : filteredNews.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 gap-2 opacity-50 p-4 text-center">
                        <Filter size={24} className="text-zinc-700" />
                        <span className="text-xs text-zinc-500">Nenhuma notícia encontrada nesta categoria.</span>
                    </div>
                ) : (
                    <div className="divide-y divide-zinc-800/50">
                        {filteredNews.map((item) => (
                            <a 
                                key={item.id} 
                                href={item.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="block px-4 py-3 hover:bg-zinc-800/30 transition-colors group/item"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1.5">
                                            <span className="text-[9px] font-mono text-zinc-500">
                                                {item.time}
                                            </span>
                                            {item.category && item.category !== 'Geral' && (
                                                <span className="text-[8px] font-bold uppercase text-emerald-500 bg-emerald-500/5 border border-emerald-500/10 px-1.5 rounded">
                                                    {item.category}
                                                </span>
                                            )}
                                        </div>
                                        
                                        <h4 className="text-xs font-medium text-zinc-200 leading-snug group-hover/item:text-emerald-400 transition-colors line-clamp-2">
                                            {item.headline}
                                        </h4>

                                        <div className="mt-1.5 flex items-center gap-1">
                                            <span className="text-[9px] italic text-zinc-500 group-hover/item:text-zinc-400">
                                                Fonte: {item.source}
                                            </span>
                                        </div>
                                    </div>
                                    <ExternalLink size={12} className="text-zinc-700 opacity-0 group-hover/item:opacity-100 transition-opacity mt-1 shrink-0" />
                                </div>
                            </a>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="px-3 py-2 bg-zinc-950 border-t border-zinc-800 flex justify-between items-center">
                <span className="text-[9px] text-zinc-600 flex items-center gap-1">
                    <Globe size={10} /> Dados Globais
                </span>
            </div>
        </div>
    );
};
