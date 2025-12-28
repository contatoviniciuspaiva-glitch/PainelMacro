
import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Cpu, AlertTriangle } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { getSiteContextData } from '../../services/api';

// Inicialização da API (assumindo variável de ambiente disponível conforme instrução)
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const MarketSummaryView: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Olá! Sou a IA analítica do PainelInvest PRO. Analisei todos os dados de cotações, produtos e notícias disponíveis no painel agora. O que gostaria de saber sobre o mercado hoje?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [contextData, setContextData] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Carrega o contexto do site ao montar o componente
  useEffect(() => {
    const loadContext = async () => {
      const data = await getSiteContextData();
      setContextData(data);
    };
    loadContext();
  }, []);

  // Auto-scroll para o fim do chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const systemInstruction = `
        Você é o Assistente Especialista do PainelInvest PRO.
        
        SUA MISSÃO:
        Responder perguntas dos usuários baseando-se ESTRITAMENTE nos dados contextuais fornecidos abaixo.
        
        REGRAS DE CONDUTA:
        1. Use tom profissional, direto e técnico (estilo Bloomberg/Reuters).
        2. Se o usuário perguntar algo que NÃO está nos dados fornecidos, diga explicitamente: "Não tenho essa informação nos dados atuais do painel."
        3. Para produtos de renda fixa, destaque sempre a Rentabilidade e o Emissor.
        4. Para notícias, cite a fonte (ex: Reuters, Bloomberg) se estiver disponível no contexto.
        5. Seja conciso. Evite textos longos. Use tópicos (bullet points) se necessário.
        
        ${contextData}
      `;

      // Fix: Use 'gemini-3-flash-preview' instead of prohibited or unlisted models for text generation tasks.
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: userMessage.content,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.2, // Baixa temperatura para respostas mais factuais
        }
      });

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text || "Não consegui analisar os dados no momento.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);

    } catch (err) {
      console.error("Erro na IA:", err);
      setError("Erro ao conectar com o serviço de inteligência. Verifique a chave de API.");
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Desculpe, ocorreu um erro técnico ao processar sua solicitação. Tente novamente em instantes.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="p-6 h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Cpu className="text-emerald-500" /> Inteligência de Mercado
        </h2>
      </div>

      <div className="flex-1 bg-slate-900 border border-slate-800 rounded-lg flex flex-col overflow-hidden shadow-xl">
        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`
                w-8 h-8 rounded-full flex items-center justify-center shrink-0
                ${msg.role === 'assistant' ? 'bg-emerald-600/20 text-emerald-500 border border-emerald-500/30' : 'bg-slate-700 text-slate-300'}
              `}>
                {msg.role === 'assistant' ? <Bot size={18} /> : <User size={18} />}
              </div>
              
              <div className={`
                max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap
                ${msg.role === 'assistant' 
                  ? 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700' 
                  : 'bg-emerald-600 text-white rounded-tr-none shadow-md'}
              `}>
                {msg.content}
                <div className={`text-[10px] mt-2 opacity-60 text-right ${msg.role === 'user' ? 'text-emerald-100' : 'text-slate-500'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
             <div className="flex gap-3">
               <div className="w-8 h-8 rounded-full bg-emerald-600/20 text-emerald-500 border border-emerald-500/30 flex items-center justify-center">
                 <Bot size={18} />
               </div>
               <div className="bg-slate-800 border border-slate-700 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-1">
                 <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></span>
                 <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-75"></span>
                 <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-150"></span>
               </div>
             </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-950 border-t border-slate-800">
           {error && (
             <div className="mb-2 flex items-center gap-2 text-rose-500 text-xs px-2">
                <AlertTriangle size={12}/> {error}
             </div>
           )}
          <div className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Pergunte sobre cotações, notícias ou oportunidades..."
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 pl-4 pr-12 py-3 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:text-slate-600"
              disabled={isLoading}
            />
            <button 
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="absolute right-2 top-2 p-1.5 bg-emerald-600 text-white rounded-md hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 transition-colors"
            >
              <Send size={18} />
            </button>
          </div>
          <div className="mt-2 text-center">
             <p className="text-[10px] text-slate-600">
               A IA analisa dados em tempo real do painel. Verifique sempre as informações críticas.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};
