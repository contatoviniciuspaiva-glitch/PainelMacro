import React from 'react';
import { Wrench, Server } from 'lucide-react';
import { FileUploader } from './FileUploader';

export const ToolsView: React.FC = () => {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
         <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
               <Wrench className="text-indigo-500" /> Ferramentas & Integrações
            </h2>
            <p className="text-zinc-400 text-sm mt-1">
                Utilitários de processamento de dados e conexão com backend.
            </p>
         </div>
         <div className="flex items-center gap-2 text-[10px] text-zinc-500 bg-zinc-900/50 px-3 py-1.5 rounded border border-zinc-800">
            <Server size={12} className="text-emerald-500"/>
            <span>Backend: <span className="font-mono text-zinc-300">ngrok-free.dev</span></span>
         </div>
      </div>

      <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-8 shadow-xl">
         <div className="mb-8 text-center">
            <h3 className="text-lg font-bold text-white mb-2">Importação de Dados</h3>
            <p className="text-zinc-500 text-sm max-w-md mx-auto">
               Envie arquivos (PDF, CSV, Excel) para processamento no servidor externo. 
               Os dados serão analisados e retornados em tempo real.
            </p>
         </div>
         
         <FileUploader />
      </div>
    </div>
  );
};
