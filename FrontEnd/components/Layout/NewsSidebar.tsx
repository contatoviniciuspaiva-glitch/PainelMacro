/**
 * ==============================================================================
 * NEWSSIDEBAR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the LAYOUT module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to NewsSidebar.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


// ... existing imports ...
import React, { useEffect, useState, useMemo } from 'react';
import { Newspaper, RefreshCw, Loader2, Settings, X, Filter, Languages } from 'lucide-react';
import { getNews } from '../../services/api';
import { NewsItem } from '../../types';
import { GoogleGenAI } from "@google/genai";

// Inicializa IA para tradução (opcional - não quebra app se chave não existir)
// @ts-ignore - Vite env
const geminiApiKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GEMINI_API_KEY : null;
const ai = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;

const CONSOLIDATED_TOPICS = [
    'Todos',
    'Economia',
    'Mercados',
    'Politica'
];

const CATEGORY_MAP: Record<string, string> = {
    'Brasil': 'Mercados',
    'Estados Unidos': 'Mercados',
    'Resultados': 'Mercados',
    'MarketTrader': 'Mercados',
    'Mercados': 'Mercados',
    'Economia': 'Economia',
    'Macro': 'Economia',
    'Politica': 'Politica',
    'Governo': 'Politica'
};

export const NewsSidebar: React.FC = () => {
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isLive, setIsLive] = useState(false);
    const [activeFilter, setActiveFilter] = useState('Todos');
    const [showFilters, setShowFilters] = useState(false);
    const [translating, setTranslating] = useState(false);

    const fetchNews = async () => {
        try {
            const response = await getNews();
            setNews(response.items);
            setIsLive(response.isLive);
        } catch (error) {
            console.error("Erro ao atualizar sidebar de notícias:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        fetchNews();
        const interval = setInterval(fetchNews, 300000); // 5 min
        return () => clearInterval(interval);
    }, []);

    const handleTranslate = async () => {
        if (!ai) {
            console.warn('[NewsSidebar] Tradução desabilitada - VITE_GEMINI_API_KEY não configurado');
            return;
        }
        if (translating || news.length === 0) return;
        setTranslating(true);

        try {
            const itemsToTranslate = news.slice(0, 20);
            const prompt = `Translate the following financial news headlines to Portuguese (Brazil). Professional tone. Return ONLY a JSON array of strings: ${JSON.stringify(itemsToTranslate.map(n => n.headline))}`;

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt
            });

            // Safeguard: Ensure text exists and is a string
            let text = '';
            if (response && response.text) {
                text = String(response.text);
            }

            // STRICT CHECK: match only if string is valid
            const validText = (text && typeof text === 'string') ? text : '';
            const jsonMatch = validText.match(/\[.*\]/s);

            if (jsonMatch) {
                const translatedHeadlines = JSON.parse(jsonMatch[0]);
                const updatedNews = [...news];

                itemsToTranslate.forEach((item, index) => {
                    if (translatedHeadlines[index]) {
                        const foundIndex = updatedNews.findIndex(n => n.id === item.id);
                        if (foundIndex !== -1) {
                            updatedNews[foundIndex] = { ...updatedNews[foundIndex], headline: translatedHeadlines[index] };
                        }
                    }
                });
                setNews(updatedNews);
            }
        } catch (e) {
            console.error("Erro na tradução:", e);
        } finally {
            setTranslating(false);
        }
    };

    const filteredNews = useMemo(() => {
        if (activeFilter === 'Todos') return news;
        return news.filter(item => {
            const mapped = CATEGORY_MAP[item.category || ''] || 'Mercados';
            return mapped === activeFilter;
        });
    }, [news, activeFilter]);

    return (
        <aside className="hidden lg:flex flex-col w-72 bg-[#09090b] border-l border-zinc-800 fixed right-0 top-16 bottom-0 z-40">
            <div className="px-4 py-3 border-b border-zinc-800 bg-[#09090b] flex items-center justify-between shrink-0 h-[64px]">
                <div>
                    <div className="flex items-center gap-2 text-zinc-200 font-bold text-xs uppercase tracking-wider mb-0.5">
                        <Newspaper size={14} className="text-zinc-500" />
                        <h2>Radar Notícias</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        {isLive ? (
                            <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-500">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div> REALTIME
                            </span>
                        ) : (
                            <span className="flex items-center gap-1 text-[9px] font-bold text-rose-500">
                                <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div> OFFLINE
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        onClick={handleTranslate}
                        className={`p-1.5 rounded-md transition-colors ${translating ? 'text-emerald-500 animate-pulse' : 'text-zinc-500 hover:text-emerald-400 hover:bg-zinc-800'}`}
                        title="Traduzir Manchetes (IA)"
                    >
                        <Languages size={14} />
                    </button>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`p-1.5 rounded-md transition-colors ${showFilters ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white'}`}
                        title="Filtrar Tópicos"
                    >
                        <Settings size={14} />
                    </button>
                    <button onClick={() => { setLoading(true); fetchNews(); }} className="p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 rounded-md transition-colors">
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            {showFilters && (
                <div className="bg-zinc-900 border-b border-zinc-800 p-3 animate-in slide-in-from-top-2 shadow-lg">
                    <div className="flex flex-wrap gap-2">
                        {CONSOLIDATED_TOPICS.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setActiveFilter(cat)}
                                className={`px-2 py-1 rounded text-[9px] font-bold border transition-all ${activeFilter === cat ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-500'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                {loading && news.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 opacity-50">
                        <Loader2 size={24} className="animate-spin text-zinc-500 mb-2" />
                        <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Sincronizando...</span>
                    </div>
                ) : filteredNews.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 opacity-50 text-center px-4">
                        <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Nenhuma notícia neste filtro.</span>
                    </div>
                ) : (
                    filteredNews.map((item) => {
                        const mappedCat = CATEGORY_MAP[item.category || ''] || item.category || 'Geral';
                        return (
                            <div key={item.id} className="relative pl-4 border-l border-zinc-800 hover:border-zinc-600 transition-colors group h-auto">
                                <div className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-[#09090b] bg-zinc-600 group-hover:bg-emerald-500 transition-colors`}></div>
                                <div className="flex justify-between items-start mb-1">
                                    <span className="text-[10px] font-mono text-zinc-500">{item.time}</span>
                                    {mappedCat && mappedCat !== 'Geral' && (
                                        <span className="text-[8px] font-bold uppercase text-emerald-500 border border-emerald-500/20 px-1 rounded">{mappedCat}</span>
                                    )}
                                </div>
                                <a href={item.url} target="_blank" rel="noopener noreferrer" className="block">
                                    <h3 className="text-xs font-bold text-zinc-300 leading-snug hover:text-emerald-400 transition-colors">{item.headline}</h3>
                                </a>
                                <div className="mt-1">
                                    <span className="text-[9px] italic text-zinc-600 font-bold uppercase opacity-60">Fonte: {item.source}</span>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </aside>
    );
};
