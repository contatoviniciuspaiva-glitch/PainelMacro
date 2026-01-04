/**
 * ==============================================================================
 * MORNINGCALL.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MorningCall.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { getMorningCall } from '../../services/api';
import { MorningCallData } from '../../types';
import { Sun, Calendar, Loader2, Sparkles, AlertCircle, Bot, ChevronDown, ChevronUp, Clock } from 'lucide-react';

// SECURITY: Configure DOMPurify to prevent XSS and DOM clobbering
DOMPurify.setConfig({
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onclick', 'onerror', 'onload', 'onmouseover', 'onfocus', 'onblur'],
    ALLOW_DATA_ATTR: false,
    USE_PROFILES: { html: true },
});

export const MorningCall: React.FC = () => {
    const [data, setData] = useState<MorningCallData | null>(null);
    const [loading, setLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(true);
    const [showFullContent, setShowFullContent] = useState(false);
    const [lastFetched, setLastFetched] = useState<string>('');

    const fetchBriefing = async () => {
        setLoading(true);
        try {
            const result = await getMorningCall();
            if (result) {
                setData(result);
                setLastFetched(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBriefing();
        const scheduler = setInterval(() => {
            const now = new Date();
            const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
            if (time === "12:15" || time === "18:30") fetchBriefing();
        }, 60000);
        return () => clearInterval(scheduler);
    }, []);

    const isProcessing = data?.titulo === 'Aguardando Análise';

    return (
        <div className={`w-full bg-[#09090b] border rounded-lg shadow-lg overflow-hidden transition-all ${isProcessing ? 'border-amber-500/30 shadow-amber-900/10' : 'border-zinc-800'}`}>
            <style dangerouslySetInnerHTML={{
                __html: `
                #mc-content { color: #d4d4d8; font-size: 14px; line-height: 1.6; width: 100% !important; }
                #mc-content p { margin-bottom: 12px !important; }
                #mc-content h1, #mc-content h2, #mc-content strong { color: #ffffff !important; font-size: 18px !important; margin-top: 24px !important; display: block !important; }
                #mc-content h3 { color: #34d399 !important; font-size: 16px !important; margin-top: 16px !important; }
                #mc-content ul { padding-left: 20px !important; margin-bottom: 16px !important; }
            `}} />

            <div className={`px-5 py-4 border-b flex items-center justify-between cursor-pointer hover:bg-zinc-900/80 ${isProcessing ? 'bg-amber-950/10' : 'bg-zinc-900/50'}`} onClick={() => setIsExpanded(!isExpanded)}>
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isProcessing ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        {isProcessing ? <Bot size={20} className="animate-pulse" /> : <Sun size={20} />}
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                            {loading && !data ? <div className="h-4 w-32 bg-zinc-800 rounded animate-pulse"></div> : data?.titulo || "Morning Call"}
                        </h2>
                        <div className="flex items-center gap-x-3 mt-1">
                            <span className="text-[10px] text-zinc-500 font-bold uppercase flex items-center gap-1"><Sparkles size={10} /> IA Análise</span>
                            {data && !loading && <span className="text-[10px] text-emerald-500/80 font-mono font-bold flex items-center gap-1 border-l border-zinc-800 pl-3"><Clock size={10} /> Ref. {lastFetched}</span>}
                        </div>
                    </div>
                </div>
                <div className="text-zinc-500">{isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
            </div>

            {isExpanded && (
                <div className="p-6 bg-[#09090b]">
                    {loading && !data ? (
                        <div className="space-y-3 animate-pulse"><div className="h-4 bg-zinc-800 rounded w-full"></div><div className="h-4 bg-zinc-800 rounded w-4/5"></div></div>
                    ) : loading ? (
                        <div className="flex flex-col items-center py-6 gap-3 text-center opacity-80"><Loader2 size={24} className="text-emerald-500 animate-spin" /><p className="text-sm text-zinc-400">Atualizando resumo do mercado...</p></div>
                    ) : isProcessing ? (
                        <div className="flex flex-col items-center py-6 gap-3 text-center opacity-80"><Loader2 size={24} className="text-amber-500 animate-spin" /><p className="text-sm text-zinc-400">Compilando dados de abertura...</p></div>
                    ) : data?.html_content ? (
                        <div>
                            <div className={`relative transition-all duration-500 ${showFullContent ? 'max-h-none' : 'max-h-[220px] overflow-hidden'}`}>
                                {/* SECURITY: Sanitize HTML to prevent XSS attacks */}
                                <div id="mc-content" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(data.html_content) }} />
                                {!showFullContent && <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[#09090b] to-transparent" />}
                            </div>
                            <button onClick={() => setShowFullContent(!showFullContent)} className="mx-auto mt-4 flex items-center gap-2 px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-full text-xs font-bold uppercase border border-zinc-700">
                                {showFullContent ? <>Recolher <ChevronUp size={14} /></> : <>Ver Análise Completa <ChevronDown size={14} /></>}
                            </button>
                        </div>
                    ) : <div className="text-zinc-500 text-sm flex items-center gap-2 bg-zinc-900/50 p-4 rounded border border-zinc-800"><AlertCircle size={16} /> Briefing não disponível.</div>}
                </div>
            )}
        </div>
    );
};
