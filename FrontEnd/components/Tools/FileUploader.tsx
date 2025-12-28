import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertCircle, Loader2, X, AlertTriangle } from 'lucide-react';

export const FileUploader: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [responseMsg, setResponseMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const API_URL = 'https://patrick-oppositionless-saige.ngrok-free.dev/processar';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setStatus('idle');
      setResponseMsg('');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
      setStatus('idle');
    }
  };

  const clearFile = () => {
    setFile(null);
    setStatus('idle');
    setResponseMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setStatus('idle');
    setResponseMsg('');

    const formData = new FormData();
    formData.append('file', file); // O nome do campo é 'file', ajuste se seu backend esperar outro nome

    try {
      // Nota: O backend precisa estar configurado com CORS para aceitar requisições deste domínio
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
        // Não defina Content-Type aqui, o navegador define automaticamente com o boundary correto para FormData
      });

      if (!response.ok) {
        throw new Error(`Erro no servidor: ${response.statusText}`);
      }

      const data = await response.json(); // Assumindo que o backend retorna JSON
      setStatus('success');
      setResponseMsg(JSON.stringify(data, null, 2));

    } catch (error: any) {
      console.error('Upload failed:', error);
      setStatus('error');
      setResponseMsg(error.message || 'Falha ao conectar com o servidor.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div 
        className={`
          border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-colors
          ${file ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900/50'}
        `}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {!file ? (
          <>
            <div className="bg-zinc-800 p-4 rounded-full mb-4">
              <UploadCloud size={32} className="text-zinc-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">Arraste seu arquivo aqui</h3>
            <p className="text-sm text-zinc-500 mb-6">ou clique para selecionar do computador</p>
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange} 
              className="hidden" 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-bold transition-colors border border-zinc-700"
            >
              Selecionar Arquivo
            </button>
          </>
        ) : (
          <div className="w-full">
            <div className="flex items-center justify-between bg-zinc-800/50 p-4 rounded-lg border border-zinc-700 mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-500/20 p-2 rounded text-emerald-500">
                  <FileText size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{file.name}</p>
                  <p className="text-xs text-zinc-500">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
              </div>
              <button 
                onClick={clearFile}
                disabled={uploading}
                className="text-zinc-500 hover:text-rose-500 transition-colors p-2"
              >
                <X size={20} />
              </button>
            </div>

            <button
              onClick={handleUpload}
              disabled={uploading}
              className={`
                w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all
                ${uploading 
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'}
              `}
            >
              {uploading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Processando...
                </>
              ) : (
                <>
                  <UploadCloud size={18} /> Enviar para Processamento
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Feedback Area */}
      {status === 'success' && (
        <div className="mt-6 bg-emerald-900/10 border border-emerald-900/30 rounded-lg p-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2 text-emerald-500 mb-2">
            <CheckCircle size={18} />
            <h4 className="font-bold text-sm">Arquivo processado com sucesso!</h4>
          </div>
          {responseMsg && (
            <pre className="text-xs text-emerald-200/70 bg-black/20 p-3 rounded overflow-x-auto font-mono">
              {responseMsg}
            </pre>
          )}
        </div>
      )}

      {status === 'error' && (
        <div className="mt-6 bg-rose-900/10 border border-rose-900/30 rounded-lg p-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2 text-rose-500 mb-1">
            <AlertTriangle size={18} />
            <h4 className="font-bold text-sm">Erro no envio</h4>
          </div>
          <p className="text-xs text-rose-200/70 ml-6">{responseMsg}</p>
        </div>
      )}
    </div>
  );
};