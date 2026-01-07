/**
 * ==============================================================================
 * DAILYBRIEFING.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the CALENDAR module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to DailyBriefing.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState } from 'react';
import { Brain, Sparkles, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { getMarketSnapshot } from '../../services/api';

// Inicializa IA (opcional - não quebra app se chave não existir)
// @ts-ignore - Vite env
const geminiApiKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GEMINI_API_KEY : null;
const ai = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;

export const DailyBriefing: React.FC = () => {
  const [summary, setSummary] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    // 1. Configura Data Atual
    const today = new Date();
    const dateStr = today.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    setCurrentDate(dateStr);

    // 2. Verifica Cache (Simulando persistência de Banco de Dados)
    const cacheKey = `morning_call_${today.toISOString().split('T')[0]}`;
    const cachedSummary = localStorage.getItem(cacheKey);

    if (cachedSummary) {
      console.log("💾 Carregando Morning Call do Cache (Zero Latência)");
      setSummary(cachedSummary);
      setLoading(false);
    } else {
      console.log("🤖 Cache vazio. Iniciando geração IA...");
      generateBriefing(cacheKey);
    }
  }, []);

  const generateBriefing = async (cacheKey?: string) => {
    if (!ai) {
      console.warn('[DailyBriefing] IA desabilitada - VITE_GEMINI_API_KEY não configurado');
      setSummary('Configure VITE_GEMINI_API_KEY para ativar análises de IA.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setIsExpanded(false);

    try {
      // 1. Data Layer: Busca o Snapshot do Mercado
      const marketSnapshot = await getMarketSnapshot();

      // 2. AI Layer: Engenharia de Prompt (Robô Jornalista)
      const prompt = `
        Aja como um Estrategista Chefe de Investimentos do 'PainelMacro'.
        Hoje é ${new Date().toLocaleDateString('pt-BR')}.

        Analise os seguintes dados de mercado em tempo real (JSON):
        ${JSON.stringify(marketSnapshot, null, 2)}

        Contexto Adicional:
        - O Dólar (USDBRL) acima de 5.50 é pressão inflacionária.
        - S&P 500 (SPX) indica o humor global.
        - Preços de Commodities afetam Vale e Petrobras.

        Instruções de Saída:
        1. Crie um "Morning Call" curto, direto e profissional.
        2. Use formatação Markdown (negrito para números importantes).
        3. Comece com um Título Criativo e um Emoji.
        4. Estrutura: "Resumo Global", "Destaques Brasil" e "Sentimento para o dia".
        5. NÃO mencione "baseado nos dados JSON", fale como um humano analisando o mercado.
      `;

      // Fix: Replace prohibited 'gemini-2.5-flash' with 'gemini-3-flash-preview' for professional market summaries.
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          temperature: 0.4
        }
      });

      const text = response.text || "Análise indisponível no momento.";
      setSummary(text);

      // 3. Persistência: Salva no Cache
      if (cacheKey) {
        localStorage.setItem(cacheKey, text);
      }

    } catch (error) {
      console.error("Erro ao gerar briefing:", error);
      setSummary("Sistema offline. Tente novamente mais tarde.");
    } finally {
      setLoading(false);
    }
  };

  // Função para transformar Markdown em JSX Bonito
  const renderCleanText = (text: string) => {
    if (!text) return null;

    const lines = text.split('\n');

    return lines.map((line, index) => {
      // Processa Negrito (**texto**)
      const processBold = (content: string) => {
        const parts = content.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="text-white font-bold">{part.replace(/\*\*/g, '')}</strong>;
          }
          return part;
        });
      };

      // Títulos (###) ou Estrutura do Prompt
      if (line.trim().startsWith('###') || line.includes('Resumo Global') || line.includes('Destaques Brasil')) {
        return (
          <h4 key={index} className="text-emerald-400 font-bold uppercase text-xs tracking-wider mt-4 mb-2 border-b border-emerald-500/20 pb-1">
            {line.replace(/###/g, '').replace(/\*/g, '').trim()}
          </h4>
        );
      }

      // Título Principal (Emoji)
      if (index === 0 && (line.includes('🌞') || line.includes('☕') || line.includes('📊'))) {
        return <h3 key={index} className="text-lg font-bold text-white mb-3">{line}</h3>
      }

      // Listas (* ou -)
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        return (
          <li key={index} className="ml-4 text-slate-300 text-sm mb-1 list-disc marker:text-emerald-500 pl-1">
            {processBold(line.replace(/^[\*\-]\s/, ''))}
          </li>
        );
      }

      // Parágrafos vazios
      if (line.trim() === '') {
        return <div key={index} className="h-2"></div>;
      }

      // Texto normal (Parágrafos)
      return (
        <p key={index} className="text-slate-300 text-sm leading-relaxed mb-1">
          {processBold(line)}
        </p>
      );
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden shadow-lg w-full flex flex-col transition-all duration-300">

      {/* Cabeçalho Fixo */}
      <div className="bg-slate-950/50 p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-500">
            <Brain size={20} />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm flex items-center gap-2">
              Resumo do Dia <span className="text-xs font-normal text-slate-500">| {currentDate}</span>
            </h3>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Inteligência Artificial</p>
          </div>
        </div>

        <button
          onClick={() => {
            // Força regeração (limpa cache)
            const today = new Date().toISOString().split('T')[0];
            localStorage.removeItem(`morning_call_${today}`);
            generateBriefing(`morning_call_${today}`);
          }}
          disabled={loading}
          className="text-slate-500 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-full"
          title="Regerar Análise (Limpar Cache)"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Área de Conteúdo */}
      <div className={`
        relative px-5 py-4 transition-all duration-500 ease-in-out bg-slate-900
        ${isExpanded ? 'max-h-[1000px]' : 'max-h-[140px] overflow-hidden'}
      `}>
        {loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-4 bg-slate-800 rounded w-full"></div>
            <div className="h-4 bg-slate-800 rounded w-5/6"></div>
            <div className="h-4 bg-slate-800 rounded w-4/6"></div>
          </div>
        ) : (
          <div className="text-sm">
            {renderCleanText(summary)}
          </div>
        )}

        {/* Gradiente de Fade (só aparece se estiver fechado) */}
        {!isExpanded && !loading && (
          <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-slate-900 via-slate-900/90 to-transparent pointer-events-none flex items-end justify-center pb-2">
          </div>
        )}
      </div>

      {/* Botão de Expandir/Recolher */}
      {!loading && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full py-2 bg-slate-950 border-t border-slate-800 text-xs text-slate-400 hover:text-emerald-400 hover:bg-slate-900 transition-colors flex items-center justify-center gap-1 font-medium uppercase tracking-wide"
        >
          {isExpanded ? (
            <>Recolher Análise <ChevronUp size={12} /></>
          ) : (
            <>Ler Análise Completa <ChevronDown size={12} /></>
          )}
        </button>
      )}
    </div>
  );
};
