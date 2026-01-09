/**
 * ==============================================================================
 * CUSTOMSENTIMENTCARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to CustomSentimentCard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, Loader2, Info, ExternalLink, Gauge } from 'lucide-react';

interface SentimentData {
  score: number;
  rating: string;
  timestamp: string;
}

export const CustomSentimentCard: React.FC = () => {
  const [data, setData] = useState<SentimentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const CNN_API_URL = 'https://production.dataviz.cnn.io/index/fearandgreed/graphdata';
  const PROXY_URL = 'https://corsproxy.io/?';
  const SOURCE_LINK = 'https://www.cnn.com/markets/fear-and-greed';

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const targetUrl = `${CNN_API_URL}?t=${new Date().getTime()}`;
      const response = await fetch(`${PROXY_URL}${encodeURIComponent(targetUrl)}`);

      if (!response.ok) throw new Error('Falha na conexão');

      const json = await response.json();
      if (!json.fear_and_greed) throw new Error('Dados inválidos');

      const info = json.fear_and_greed;

      setData({
        score: Math.round(info.score),
        rating: translateRating(info.rating),
        timestamp: info.timestamp
      });

    } catch (err: any) {
      setError("Indisponível");
    } finally {
      setLoading(false);
    }
  };

  const translateRating = (text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes('extreme greed')) return 'Ganância Extrema';
    if (lower.includes('greed')) return 'Ganância';
    if (lower.includes('neutral')) return 'Neutro';
    if (lower.includes('extreme fear')) return 'Medo Extremo';
    if (lower.includes('fear')) return 'Medo';
    return text;
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 600000); 
    return () => clearInterval(interval);
  }, []);

  const getScoreColor = (score: number) => {
    if (score < 25) return 'text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]';
    if (score < 45) return 'text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]';
    if (score < 55) return 'text-zinc-400';
    if (score < 75) return 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]';
    return 'text-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]';
  };

  return (
    <div className="bg-[#09090b] border border-zinc-800 rounded-lg p-3 flex flex-col relative overflow-hidden h-full group hover:border-zinc-700 transition-colors shadow-lg">
      
      {/* Header Compacto */}
      <div className="flex items-center justify-between mb-2 z-10 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
            <div className="bg-zinc-800 p-1 rounded text-zinc-400">
                <Gauge size={14} />
            </div>
            <h3 className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider">
            Sentimento Global
            </h3>
        </div>
        
        <a 
          href={SOURCE_LINK} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-[8px] text-zinc-500 border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 rounded flex items-center gap-1 hover:text-white hover:border-zinc-600 transition-colors" 
        >
            CNN <ExternalLink size={8}/>
        </a>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center w-full">
        
        {loading ? (
           <div className="flex flex-col items-center gap-1 animate-pulse opacity-70 my-auto">
             <Loader2 size={20} className="animate-spin text-emerald-500" />
             <span className="text-[9px] text-zinc-500">Sincronizando...</span>
           </div>
        ) : error || !data ? (
            <div className="text-center animate-in fade-in zoom-in duration-300 my-auto">
                <AlertTriangle size={20} className="text-rose-500 mx-auto mb-1 opacity-80"/>
                <span className="block text-[10px] font-bold text-rose-400 mb-1">{error}</span>
                <button 
                  onClick={fetchData} 
                  className="text-[9px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-1 rounded-full transition-colors flex items-center gap-1 mx-auto border border-zinc-700"
                >
                  <RefreshCw size={8}/> Retry
                </button>
            </div>
        ) : (
           <div className="flex flex-col items-center w-full animate-in fade-in slide-in-from-bottom-2 duration-700">
             
             {/* Score Big Number Compacto */}
             <div className="text-center mb-2 relative">
                <div className={`text-4xl font-mono font-bold tracking-tighter ${getScoreColor(data.score)} leading-none`}>
                    {data.score}
                </div>
                <div className="text-[9px] font-bold uppercase tracking-[0.1em] text-zinc-400 mt-1 bg-zinc-900/80 px-2 py-0.5 rounded border border-zinc-800/50 inline-block">
                    {data.rating}
                </div>
             </div>

             {/* Barra Linear High-Tech */}
             <div className="w-full px-1 relative group-hover:scale-[1.01] transition-transform duration-500">
                <div className="h-1.5 w-full rounded-full relative overflow-hidden bg-zinc-800 shadow-inner">
                    <div 
                        className="absolute top-0 left-0 w-full h-full opacity-80"
                        style={{
                            background: 'linear-gradient(90deg, #ef4444 0%, #f97316 25%, #52525b 50%, #34d399 75%, #10b981 100%)'
                        }}
                    ></div>
                </div>

                {/* Marcador Neon */}
                <div 
                    className="absolute top-1/2 -mt-[6px] w-0.5 h-3 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-all duration-1000 ease-out z-10"
                    style={{ 
                        left: `calc(${data.score}% + 2px)` 
                    }}
                ></div>
             </div>

             <div className="w-full flex justify-between px-1 mt-1 text-[7px] font-bold text-zinc-600 uppercase tracking-widest">
                <span className="text-rose-500/80">Medo</span>
                <span className="text-emerald-500/80">Ganância</span>
             </div>

             <div className="text-[8px] text-zinc-600 mt-2 font-mono">
                {new Date(data.timestamp).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}
             </div>

           </div>
        )}
      </div>
    </div>
  );
};


