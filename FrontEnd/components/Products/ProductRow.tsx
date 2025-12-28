
import React, { useState } from 'react';
import { Product } from '../../types';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';

interface ProductRowProps {
  product: Product;
}

export const ProductRow: React.FC<ProductRowProps> = ({ product }) => {
  const [isOpen, setIsOpen] = useState(false);

  // --- LÓGICA DE CÁLCULO "TEMPO REAL" ---
  const today = new Date();
  const maturityDate = new Date(product.maturity);
  
  // 1. Dias para o vencimento
  const diffTime = Math.abs(maturityDate.getTime() - today.getTime());
  const daysToMaturity = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // 2. Formatação de Moeda
  const toBRL = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  
  const toDate = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.toLocaleDateString('pt-BR');
  }

  // 3. Simulação de Retorno Financeiro
  const calculateForecast = () => {
    // Estimativa grosseira para visualização:
    // Pós-fixado: Assume CDI a 13.25%
    // Pré-fixado: Usa a taxa do ativo se possível, senão 13%
    // IPCA: Assume IPCA 4.5% + Taxa do ativo
    
    let annualRate = 0.12; // Base 12%
    
    // SAFEGUARD: Ensure rateStr is always a string and not null/undefined
    const rawRate = product?.rate;
    let rateStr = '';
    
    try {
        if (rawRate !== undefined && rawRate !== null) {
            rateStr = String(rawRate);
        }
    } catch (e) {
        rateStr = '';
    }

    // STRICT CHECK: Se não for string válida, retorna apenas o valor investido
    if (!rateStr || typeof rateStr !== 'string') return toBRL(product.minInvestment);

    // GUARANTEE: rateStr is string here, but let's be ultra-safe
    const safeRateStr = String(rateStr);

    try {
        if (product.rateType === 'PRE') {
            const rateMatch = safeRateStr.match(/(\d+[.,]?\d*)/);
            if (rateMatch) annualRate = parseFloat(rateMatch[0].replace(',', '.')) / 100;
        } else if (product.rateType === 'POS') {
            const rateMatch = safeRateStr.match(/(\d+)/);
            const percentCDI = rateMatch ? parseInt(rateMatch[0]) : 100;
            annualRate = 0.1325 * (percentCDI / 100); // CDI 13.25
        } else if (product.rateType === 'IPCA') {
            const rateMatch = safeRateStr.match(/(\d+[.,]?\d*)/);
            const fixedPart = rateMatch ? parseFloat(rateMatch[0].replace(',', '.')) : 6;
            annualRate = (0.045 + (fixedPart / 100)); // IPCA 4.5
        }
    } catch (e) {
        console.warn("Error parsing rate:", e);
        return toBRL(product.minInvestment);
    }

    const years = daysToMaturity / 365;
    const grossTotal = product.minInvestment * Math.pow((1 + annualRate), years);
    return toBRL(grossTotal);
  };

  return (
    <div className="border-b border-slate-800 transition-colors duration-200 hover:bg-[#162028]">
      
      {/* LINHA DE RESUMO (Sempre visível) */}
      <div 
        className="grid grid-cols-12 gap-4 p-4 items-center cursor-pointer group"
        onClick={() => setIsOpen(!isOpen)}
      >
        {/* Coluna 1: Ativo / Emissor */}
        <div className="col-span-3 flex flex-col gap-1.5">
          <span className="font-bold text-slate-100 uppercase text-xs tracking-wider truncate">
            {product.asset} {product.issuer.toUpperCase()}
          </span>
          <div className="flex gap-2 flex-wrap">
            {product.isSecondary && (
              <span className="bg-blue-900/40 text-blue-300 text-[10px] px-1.5 py-0.5 rounded border border-blue-800/50">
                Secundário
              </span>
            )}
            {product.hasFGC && (
              <span className="bg-slate-700/50 text-slate-300 text-[10px] px-1.5 py-0.5 rounded border border-slate-600/50">
                FGC
              </span>
            )}
            {!product.hasFGC && product.qualified && (
                 <span className="bg-amber-900/40 text-amber-500 text-[10px] px-1.5 py-0.5 rounded border border-amber-800/50">
                 Qualificado
               </span>
            )}
          </div>
        </div>

        {/* Coluna 2: Vencimento */}
        <div className="col-span-2 flex flex-col">
          <span className="font-medium text-white text-sm">{toDate(product.maturity)}</span>
          <span className="text-slate-500 text-[11px]">{daysToMaturity} dias</span>
        </div>

        {/* Coluna 3: Rentabilidade */}
        <div className="col-span-2">
            <span className={`text-sm font-bold tracking-wide ${
                product.rateType === 'IPCA' ? 'text-orange-400' :
                product.rateType === 'PRE' ? 'text-purple-400' :
                'text-emerald-400'
            }`}>
             {product.rate}
            </span>
        </div>

        {/* Coluna 4: Mínimo */}
        <div className="col-span-2 font-medium text-white text-sm">
          {toBRL(product.minInvestment)}
        </div>

        {/* Coluna 5: Qtd + Ação */}
        <div className="col-span-3 flex justify-between items-center pr-2">
          {/* Quantidade */}
          <div className="flex flex-col text-center w-16">
             <span className={`text-sm font-bold ${product.availableQty < 100 ? 'text-amber-500 animate-pulse' : 'text-slate-300'}`}>
               {product.availableQty < 1000 ? product.availableQty : `${(product.availableQty/1000).toFixed(0)}k`}
             </span>
             {product.availableQty < 100 && <span className="text-[9px] text-amber-500">Últimas</span>}
          </div>
          
          {/* IR */}
          <div className="w-16 text-center text-slate-400 text-[10px] uppercase font-bold">
            {product.taxType === 'Isento' ? <span className="text-emerald-500">Isento</span> : 'Regressivo'}
          </div>
          
          <div className="flex items-center gap-3">
            <button className="border border-emerald-500 text-emerald-500 hover:bg-emerald-500/10 px-3 py-1 rounded text-xs font-bold uppercase transition-all">
              Investir
            </button>
            {isOpen ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
          </div>
        </div>
      </div>

      {/* DETALHES EXPANDIDOS (Accordion) */}
      {isOpen && (
        <div className="bg-[#0b1216] p-6 border-t border-slate-800 animate-in slide-in-from-top-2 fade-in duration-300 cursor-default">
          <div className="flex items-center gap-2 mb-6 text-slate-100">
            <Info size={16} className="text-emerald-500" />
            <h3 className="font-bold text-sm uppercase tracking-wide">Detalhes da Oferta</h3>
          </div>

          <div className="grid grid-cols-2 gap-y-4 gap-x-12 text-sm max-w-3xl">
            <DetailRow label="Emissor" value={product.issuer} />
            <DetailRow label="Liquidez" value={product.liquidity} />
            <DetailRow label="Rating" value={product.rating} highlight />
            <DetailRow label="Código CETIP" value={product.cetipCode} />
            
            <div className="flex justify-between border-b border-slate-800 pb-2 items-center col-span-2 md:col-span-1">
              <span className="text-slate-400">Retorno Estimado (Bruto)</span>
              <div className="flex items-center gap-2">
                 <span className="text-emerald-400 font-bold text-lg">{calculateForecast()}</span>
                 <div className="group relative">
                    <Info size={14} className="text-slate-600 cursor-help" />
                    <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-800 text-xs text-slate-300 p-2 rounded w-48 text-center opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                        Projeção baseada na taxa atual mantida até o vencimento.
                    </span>
                 </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper para linhas de detalhe
const DetailRow = ({ label, value, highlight = false }: { label: string, value: string, highlight?: boolean }) => (
  <div className="flex justify-between border-b border-slate-800 pb-2">
    <span className="text-slate-400 font-medium">{label}</span>
    <span className={`font-bold ${highlight ? 'text-white bg-slate-800 px-2 rounded' : 'text-white'}`}>
      {value}
    </span>
  </div>
);
