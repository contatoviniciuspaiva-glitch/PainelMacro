
// ... existing imports ...
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Loader2, Search, TrendingUp, RefreshCw, DollarSign, Wifi, WifiOff, Filter, Building2, ChevronDown, ChevronUp, ShieldCheck, FileText, Hash, BadgeCheck, SlidersHorizontal, X, ArrowUpDown, Calendar, ExternalLink, Tag, Activity, Clock, Percent, BarChart3, Scale, ChevronLeft, ChevronRight, Database } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';

// Componente FilterPill definido internamente
interface FilterPillProps {
    label: string;
    selected: boolean;
    onClick: () => void;
}

const FilterPill: React.FC<FilterPillProps> = ({ label, selected, onClick }) => (
    <button
        onClick={onClick}
        className={`
            px-3 py-1.5 rounded-full text-xs font-bold transition-all border
            ${selected 
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-900/50' 
                : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:border-zinc-500 hover:text-zinc-200'}
        `}
    >
        {label}
    </button>
);

interface RealOffer {
  id: string;
  ticker: string; 
  emissor: string;
  produto: string; 
  taxa: string; 
  pu: string; 
  vencimento: string;
  linkAnbima: string; 
  daysToMaturity: number; 
  devedor: string; 
  
  // Dados Técnicos
  taxaCompra?: string;
  taxaVenda?: string;
  taxaIndicativa?: string;
  intervaloMin?: string; 
  intervaloMax?: string; 
  duration?: string;
  desvioPadrao?: string;
  referenciaNTNB?: string; 
  percentualPuPar?: string; 
  cnpjEmissor?: string;
}

export const ProductView: React.FC = () => {
  const [offers, setOffers] = useState<RealOffer[]>([]);
  const [filteredOffers, setFilteredOffers] = useState<RealOffer[]>([]);
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // --- STATES DOS FILTROS ---
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Todos']);
  const [selectedRates, setSelectedRates] = useState<string[]>(['Todos']); 
  const [selectedMaturity, setSelectedMaturity] = useState('Todos');
  
  // --- STATE DE PAGINAÇÃO ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const tableTopRef = useRef<HTMLDivElement>(null);
  
  // --- STATE DE ORDENAÇÃO ---
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const fetchBackendOffers = async () => {
    setLoading(true);
    setExpandedId(null);
    setCurrentPage(1);
    setErrorMsg(null);
    
    try {
      console.log("🔌 Conectando ao Banco de Dados (Supabase: ofertas)...");
      
      const { data, error } = await supabase
        .from('ofertas')
        .select('*')
        .limit(500); // Aumentei o limite

      if (error) {
          throw new Error(error.message);
      }

      if (!data || data.length === 0) {
          console.warn("Banco de dados conectado, mas tabela 'ofertas' está vazia.");
          setOffers([]);
          setIsConnected(true);
          setLoading(false);
          return;
      }

      const mappedOffers: RealOffer[] = data.map((item: any, index: number) => {
         // Tratamento de Vencimento
         const vencimentoStr = item.vencimento || item.Vencimento || '';
         let days = 9999;
         // Tenta parsear data YYYY-MM-DD (Padrão Supabase)
         const dateObj = new Date(vencimentoStr);
         if (!isNaN(dateObj.getTime())) {
             const today = new Date();
             const diffTime = dateObj.getTime() - today.getTime();
             days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
         }

         return {
             id: item.sys_id || item.id || `db-${index}`,
             ticker: item.ticker || item.Ticker || 'N/A', 
             emissor: item.emissor || item.Emissor || 'Desconhecido',
             produto: item.tipo || item.produto || item.Produto || 'Renda Fixa',
             taxa: item.taxa || item.Taxa || '--',
             pu: item.pu ? `R$ ${parseFloat(item.pu).toFixed(2)}` : (item.minimo ? `Min: R$ ${item.minimo}` : '--'), 
             vencimento: dateObj.toLocaleDateString('pt-BR'),
             linkAnbima: item.link_documentos || '',
             daysToMaturity: days,
             devedor: item.devedor || item.emissor || 'Não informado',
             cnpjEmissor: item.cnpj_emissor || '',

             // Campos Técnicos
             taxaCompra: item.taxa_compra,
             taxaVenda: item.taxa_venda,
             taxaIndicativa: item.taxa_indicativa,
             duration: item.duration,
             liquidez: item.liquidez
         };
      });

      setOffers(mappedOffers);
      setIsConnected(true);

    } catch (err: any) {
      console.error("ERRO REAL NO SUPABASE:", err);
      setIsConnected(false);
      setErrorMsg(err.message || "Erro de conexão com Supabase");
      setOffers([]); // Zera os dados, SEM MOCK
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackendOffers();
  }, []);

  // --- LÓGICA DE FILTRAGEM ---
  useEffect(() => {
      let result = offers;

      // 1. Busca Texto
      if (searchQuery.trim() !== '') {
          const term = searchQuery.toLowerCase();
          result = result.filter(o => 
              o.ticker.toLowerCase().includes(term) ||
              o.emissor.toLowerCase().includes(term) || 
              o.produto.toLowerCase().includes(term) ||
              o.devedor.toLowerCase().includes(term)
          );
      }

      // 2. Categoria
      if (!selectedCategories.includes('Todos')) {
          result = result.filter(o => selectedCategories.some(cat => o.produto.toUpperCase().includes(cat.toUpperCase())));
      }

      // 3. Indexador
      if (!selectedRates.includes('Todos')) {
          result = result.filter(o => {
              const rateUpper = o.taxa.toUpperCase();
              return selectedRates.some(r => {
                  if (r === 'CDI') return rateUpper.includes('CDI') || rateUpper.includes('%');
                  if (r === 'IPCA') return rateUpper.includes('IPCA');
                  if (r === 'IGP-M') return rateUpper.includes('IGP-M');
                  if (r === 'IGP-DI') return rateUpper.includes('IGP-DI');
                  return false;
              });
          });
      }

      // 4. Vencimento
      if (selectedMaturity !== 'Todos') {
          if (selectedMaturity === 'upto1') result = result.filter(o => o.daysToMaturity <= 365);
          else if (selectedMaturity === '1to2') result = result.filter(o => o.daysToMaturity > 365 && o.daysToMaturity <= 730);
          else if (selectedMaturity === '3to5') result = result.filter(o => o.daysToMaturity > 1095 && o.daysToMaturity <= 1825);
          else if (selectedMaturity === 'above5') result = result.filter(o => o.daysToMaturity > 1825);
      }

      setFilteredOffers(result);
      setCurrentPage(1); // Reset para página 1 ao filtrar
  }, [offers, searchQuery, selectedCategories, selectedRates, selectedMaturity]);

  // --- LÓGICA DE ORDENAÇÃO ---
  const sortedOffers = useMemo(() => {
      if (!sortConfig) return filteredOffers;

      return [...filteredOffers].sort((a, b) => {
          let aValue: any = '';
          let bValue: any = '';

          switch (sortConfig.key) {
              case 'emissor':
                  aValue = a.emissor;
                  bValue = b.emissor;
                  break;
              case 'ticker':
                  aValue = a.ticker;
                  bValue = b.ticker;
                  break;
              case 'taxa':
                  const getRate = (s: any) => {
                      try {
                          if (s === null || s === undefined) return 0;
                          const str = String(s);
                          if (!str) return 0;
                          const match = str.match(/(\d+[.,]?\d*)/);
                          return match ? parseFloat(match[0].replace(',', '.')) : 0;
                      } catch (e) {
                          return 0;
                      }
                  };
                  aValue = getRate(a.taxa);
                  bValue = getRate(b.taxa);
                  break;
              case 'pu':
                  // Remove R$ e converte
                  const getPu = (s: string) => {
                      if (!s) return 0;
                      return parseFloat(String(s).replace('R$', '').replace(/\./g, '').replace(',', '.')) || 0;
                  }
                  aValue = getPu(a.pu);
                  bValue = getPu(b.pu);
                  break;
              case 'vencimento':
                  aValue = a.daysToMaturity;
                  bValue = b.daysToMaturity;
                  break;
              case 'devedor':
                  aValue = a.devedor;
                  bValue = b.devedor;
                  break;
              default:
                  return 0;
          }

          if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
          if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
          return 0;
      });
  }, [filteredOffers, sortConfig]);

  // --- LÓGICA DE PAGINAÇÃO ---
  const totalPages = Math.ceil(sortedOffers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentOffers = sortedOffers.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
      if (page >= 1 && page <= totalPages) {
          setCurrentPage(page);
          setExpandedId(null); 
          if (tableTopRef.current) {
              tableTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
      }
  };

  const handleSort = (key: string) => {
      let direction: 'asc' | 'desc' = 'asc';
      if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
          direction = 'desc';
      }
      setSortConfig({ key, direction });
  };

  const toggleExpand = (id: string) => {
      setExpandedId(expandedId === id ? null : id);
  };

  const toggleCategory = (cat: string) => {
      if (cat === 'Todos') setSelectedCategories(['Todos']);
      else {
          let newCats = selectedCategories.filter(c => c !== 'Todos');
          if (newCats.includes(cat)) newCats = newCats.filter(c => c !== cat);
          else newCats = [...newCats, cat];
          if (newCats.length === 0) newCats = ['Todos'];
          setSelectedCategories(newCats);
      }
  };

  const toggleRate = (rate: string) => {
      if (rate === 'Todos') setSelectedRates(['Todos']);
      else {
          let newRates = selectedRates.filter(r => r !== 'Todos');
          if (newRates.includes(rate)) newRates = newRates.filter(r => r !== rate);
          else newRates = [...newRates, rate];
          if (newRates.length === 0) newRates = ['Todos'];
          setSelectedRates(newRates);
      }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-6 min-h-screen">
      
      {/* --- SIDEBAR DE FILTROS --- */}
      <aside className={`
          lg:w-72 flex-shrink-0 bg-[#09090b] border-r border-zinc-800 lg:border-none
          fixed inset-0 z-50 lg:static lg:bg-transparent p-6 lg:p-0 overflow-y-auto lg:overflow-visible transition-transform duration-300
          ${showFiltersMobile ? 'translate-x-0 bg-zinc-950' : '-translate-x-full lg:translate-x-0'}
      `}>
          <div className="flex items-center justify-between mb-6 lg:hidden">
              <h3 className="text-white font-bold">Filtros</h3>
              <button onClick={() => setShowFiltersMobile(false)} className="text-zinc-400"><X /></button>
          </div>

          <div className="space-y-8 pr-2">
              <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-zinc-500" size={14}/>
                  <input 
                      type="text" 
                      placeholder="Ticker, Emissor ou Devedor" 
                      className="w-full bg-zinc-900 border border-zinc-800 text-zinc-200 pl-9 pr-4 py-2 rounded-md text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-zinc-600"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                  />
              </div>

              <div>
                  <h4 className="text-sm font-bold text-white mb-3">Categoria</h4>
                  <div className="flex flex-wrap gap-2">
                      {['Todos', 'Debênture', 'CRI', 'CRA', 'CDB', 'LCI', 'LCA'].map(cat => (
                          <FilterPill key={cat} label={cat} selected={selectedCategories.includes(cat)} onClick={() => toggleCategory(cat)} />
                      ))}
                  </div>
              </div>

              <div>
                  <h4 className="text-sm font-bold text-white mb-3">Indexador</h4>
                  <div className="flex flex-wrap gap-2">
                      {['Todos', 'CDI', 'IPCA', 'IGP-M', 'IGP-DI'].map(rate => (
                          <FilterPill key={rate} label={rate} selected={selectedRates.includes(rate)} onClick={() => toggleRate(rate)} />
                      ))}
                  </div>
              </div>

              <div>
                  <h4 className="text-sm font-bold text-white mb-3">Vencimento</h4>
                  <div className="space-y-2">
                      {[
                          { label: 'Todos', val: 'Todos' },
                          { label: 'Até 1 anos', val: 'upto1' },
                          { label: 'De 1 a 2 anos', val: '1to2' },
                          { label: 'De 3 a 5 anos', val: '3to5' },
                          { label: 'Acima de 5 anos', val: 'above5' }
                      ].map(opt => (
                          <label key={opt.val} className="flex items-center gap-2 cursor-pointer group">
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${selectedMaturity === opt.val ? 'border-emerald-500' : 'border-zinc-700 group-hover:border-zinc-500'}`}>
                                  {selectedMaturity === opt.val && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
                              </div>
                              <span className={`text-sm ${selectedMaturity === opt.val ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-300'}`}>{opt.label}</span>
                              <input type="radio" name="maturity" className="hidden" checked={selectedMaturity === opt.val} onChange={() => setSelectedMaturity(opt.val)} />
                          </label>
                      ))}
                  </div>
              </div>

              <button 
                onClick={() => {
                    setSearchQuery('');
                    setSelectedCategories(['Todos']);
                    setSelectedRates(['Todos']);
                    setSelectedMaturity('Todos');
                }}
                className="w-full py-2 border border-zinc-700 text-zinc-400 text-xs uppercase font-bold tracking-wider hover:bg-zinc-800 rounded transition-colors"
              >
                  Limpar Filtros
              </button>
          </div>
      </aside>

      {/* --- CONTEÚDO PRINCIPAL --- */}
      <div className="flex-1 min-w-0">
          
          <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                  <button onClick={() => setShowFiltersMobile(true)} className="lg:hidden p-2 bg-zinc-800 rounded text-white">
                      <SlidersHorizontal size={18} />
                  </button>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <DollarSign className="text-emerald-500" /> Ofertas de Renda Fixa
                  </h2>
              </div>
              
              <div className="flex items-center gap-2">
                 {isConnected ? (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        <Database size={10} /> CONECTADO
                    </span>
                 ) : (
                    <span className="flex items-center gap-1 text-[10px] text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        <WifiOff size={10} /> FALHA CONEXÃO
                    </span>
                 )}
                 <button 
                    onClick={fetchBackendOffers}
                    disabled={loading}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 p-2 rounded transition-colors disabled:opacity-50"
                    title="Atualizar Lista"
                 >
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                 </button>
              </div>
          </div>

          <div className="bg-[#09090b] border border-zinc-800 rounded-xl overflow-hidden shadow-2xl min-h-[400px] flex flex-col">
             {loading && offers.length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-32 gap-3 flex-1">
                     <Loader2 size={32} className="text-emerald-500 animate-spin" />
                     <p className="text-zinc-400 animate-pulse text-sm">Buscando dados no Supabase...</p>
                 </div>
             ) : errorMsg && offers.length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-32 gap-4 flex-1 text-center px-6">
                     <div className="bg-rose-500/10 p-4 rounded-full border border-rose-500/20 text-rose-500">
                        <WifiOff size={48} />
                     </div>
                     <div>
                        <h3 className="text-white font-bold text-lg mb-1">Erro de Conexão</h3>
                        <p className="text-rose-400 text-sm font-mono bg-rose-900/10 px-4 py-2 rounded">{errorMsg}</p>
                     </div>
                     <button onClick={fetchBackendOffers} className="mt-4 bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2 rounded-lg text-sm font-bold border border-zinc-700 transition-colors">
                        Tentar Novamente
                     </button>
                 </div>
             ) : sortedOffers.length === 0 && !loading ? (
                 <div className="flex flex-col items-center justify-center py-32 gap-3 opacity-60 flex-1">
                     <Filter size={48} className="text-zinc-700" />
                     <p className="text-zinc-500">Nenhum produto encontrado no banco de dados.</p>
                 </div>
             ) : (
                <div className="flex flex-col flex-1" ref={tableTopRef}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-zinc-950 text-zinc-500 text-[10px] uppercase font-bold tracking-wider border-b border-zinc-800">
                                    <th className="p-4 pl-6 cursor-pointer hover:text-white transition-colors group" onClick={() => handleSort('ticker')}>
                                        <div className="flex items-center gap-1">Ticker / Emissor {sortConfig?.key === 'ticker' ? (sortConfig.direction === 'asc' ? <ChevronUp size={14}/> : <ChevronDown size={14}/>) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />}</div>
                                    </th>
                                    <th className="p-4 cursor-pointer hover:text-white transition-colors group" onClick={() => handleSort('taxa')}>
                                        <div className="flex items-center gap-1">Rentabilidade {sortConfig?.key === 'taxa' ? (sortConfig.direction === 'asc' ? <ChevronUp size={14}/> : <ChevronDown size={14}/>) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />}</div>
                                    </th>
                                    <th className="p-4 cursor-pointer hover:text-white transition-colors group" onClick={() => handleSort('pu')}>
                                        <div className="flex items-center gap-1">PU (Preço Unitário) {sortConfig?.key === 'pu' ? (sortConfig.direction === 'asc' ? <ChevronUp size={14}/> : <ChevronDown size={14}/>) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />}</div>
                                    </th>
                                    <th className="p-4 cursor-pointer hover:text-white transition-colors group" onClick={() => handleSort('vencimento')}>
                                        <div className="flex items-center gap-1">Vencimento {sortConfig?.key === 'vencimento' ? (sortConfig.direction === 'asc' ? <ChevronUp size={14}/> : <ChevronDown size={14}/>) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />}</div>
                                    </th>
                                    <th className="p-4 cursor-pointer hover:text-white transition-colors group" onClick={() => handleSort('devedor')}>
                                        <div className="flex items-center gap-1">Devedor {sortConfig?.key === 'devedor' ? (sortConfig.direction === 'asc' ? <ChevronUp size={14}/> : <ChevronDown size={14}/>) : <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />}</div>
                                    </th>
                                    <th className="p-4 text-center"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/50 text-sm">
                                {currentOffers.map((offer) => (
                                    <React.Fragment key={offer.id}>
                                        <tr className={`hover:bg-zinc-800/30 transition-colors group cursor-pointer ${expandedId === offer.id ? 'bg-zinc-800/20' : ''}`} onClick={() => toggleExpand(offer.id)}>
                                            <td className="p-4 pl-6">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="bg-zinc-800 text-white font-mono font-bold text-xs px-2 py-0.5 rounded border border-zinc-700">{offer.ticker}</span>
                                                    <span className="text-[10px] text-zinc-500 uppercase tracking-wide border border-zinc-800 px-1.5 rounded">{offer.produto}</span>
                                                </div>
                                                <div className="text-xs text-zinc-300 font-medium truncate max-w-[200px]" title={offer.emissor}>{offer.emissor}</div>
                                            </td>
                                            <td className="p-4">
                                                <span className={`font-bold px-2.5 py-1 rounded border text-xs ${offer.taxa.includes('IPCA') || offer.taxa.includes('IGP') ? 'text-orange-400 bg-orange-500/10 border-orange-500/20' : offer.taxa.includes('%') && !offer.taxa.includes('CDI') ? 'text-purple-400 bg-purple-500/10 border-purple-500/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'}`}>{offer.taxa}</span>
                                            </td>
                                            <td className="p-4">
                                                <span className="text-white font-mono font-bold text-xs block">{offer.pu}</span>
                                            </td>
                                            <td className="p-4 text-zinc-300 font-mono text-xs">
                                                {offer.vencimento.split('(')[0]}
                                                <span className="block text-[10px] text-zinc-500 mt-0.5">{offer.daysToMaturity < 9000 ? `${offer.daysToMaturity} dias` : ''}</span>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center gap-1.5">
                                                    <ShieldCheck size={14} className="text-zinc-500" />
                                                    <span className="text-xs font-medium text-zinc-400 max-w-[150px] truncate" title={offer.devedor}>{offer.devedor}</span>
                                                </div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <button className="text-zinc-500 hover:text-emerald-400 transition-colors p-2">{expandedId === offer.id ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</button>
                                            </td>
                                        </tr>
                                        {expandedId === offer.id && (
                                            <tr>
                                                <td colSpan={6} className="p-0"> 
                                                    <div className="bg-[#0c0c0e] border-t border-b border-zinc-800 p-6 animate-in slide-in-from-top-1 fade-in">
                                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm mb-6">
                                                            <div className="bg-zinc-900/30 p-4 rounded-lg border border-zinc-800">
                                                                <h4 className="text-emerald-500 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2"><TrendingUp size={14}/> Taxas de Mercado (Bid/Ask)</h4>
                                                                <div className="space-y-3">
                                                                    <div className="flex justify-between items-center border-b border-zinc-800/50 pb-2"><span className="text-zinc-500 text-xs">Taxa Compra</span><span className="text-emerald-400 font-bold font-mono">{offer.taxaCompra || '--'}</span></div>
                                                                    <div className="flex justify-between items-center border-b border-zinc-800/50 pb-2"><span className="text-zinc-500 text-xs">Taxa Venda</span><span className="text-rose-400 font-bold font-mono">{offer.taxaVenda || '--'}</span></div>
                                                                    <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs">Taxa Indicativa</span><span className="text-white font-bold font-mono">{offer.taxaIndicativa || '--'}</span></div>
                                                                </div>
                                                            </div>
                                                            <div className="bg-zinc-900/30 p-4 rounded-lg border border-zinc-800">
                                                                <h4 className="text-amber-500 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2"><Activity size={14}/> Risco & Duration</h4>
                                                                <div className="space-y-3">
                                                                    <div className="flex justify-between items-center border-b border-zinc-800/50 pb-2"><span className="text-zinc-500 text-xs">Duration (D.U)</span><span className="text-amber-400 font-bold font-mono flex items-center gap-1"><Clock size={12}/> {offer.duration || '--'}</span></div>
                                                                    <div className="flex justify-between items-center border-b border-zinc-800/50 pb-2"><span className="text-zinc-500 text-xs">Desvio Padrão</span><span className="text-zinc-300 font-mono">{offer.desvioPadrao || '--'}</span></div>
                                                                    <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs">Ref. NTN-B</span><span className="text-blue-400 font-mono text-xs px-2 py-0.5 bg-blue-500/10 rounded border border-blue-500/20">{offer.referenciaNTNB || 'N/A'}</span></div>
                                                                </div>
                                                            </div>
                                                            <div className="bg-zinc-900/30 p-4 rounded-lg border border-zinc-800">
                                                                <h4 className="text-blue-500 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2"><Scale size={14}/> Preço & PU</h4>
                                                                <div className="space-y-3">
                                                                    <div className="flex justify-between items-center border-b border-zinc-800/50 pb-2"><span className="text-zinc-500 text-xs">% do PU Par</span><span className="text-white font-bold font-mono flex items-center gap-1"><Percent size={12}/> {offer.percentualPuPar || '--'}</span></div>
                                                                    <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs">Preço Unitário (PU)</span><span className="text-zinc-200 font-mono">{offer.pu}</span></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="border-t border-zinc-800 pt-4 flex flex-col md:flex-row justify-between items-center gap-4">
                                                            <div className="flex items-center gap-6 text-xs text-zinc-500">
                                                                <div className="flex items-center gap-1"><Building2 size={12}/> <span>Emissor: <strong className="text-zinc-400">{offer.emissor}</strong></span></div>
                                                                {offer.cnpjEmissor && (<div className="flex items-center gap-1"><Hash size={12}/> <span>CNPJ: <span className="font-mono">{offer.cnpjEmissor}</span></span></div>)}
                                                            </div>
                                                            <div className="flex gap-3">
                                                                {offer.linkAnbima && (<a href={offer.linkAnbima} target="_blank" rel="noopener noreferrer" className="text-xs text-zinc-300 hover:text-white flex items-center gap-2 transition-colors border border-zinc-700 hover:border-zinc-500 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700"><FileText size={14} /> Documentos ANBIMA <ExternalLink size={12} /></a>)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800 bg-zinc-900/30">
                            <span className="text-xs text-zinc-500">Mostrando {startIndex + 1} a {Math.min(endIndex, sortedOffers.length)} de {sortedOffers.length} ofertas</span>
                            <div className="flex items-center gap-2">
                                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /></button>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let p = i + 1;
                                        if (totalPages > 5) { if (currentPage > 3) p = currentPage - 2 + i; if (p > totalPages) p = i + (totalPages - 4); }
                                        return (<button key={p} onClick={() => handlePageChange(p)} className={`px-3 py-1 text-xs font-bold rounded transition-colors ${p === currentPage ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}>{p}</button>);
                                    })}
                                </div>
                                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 disabled:opacity-30 transition-colors"><ChevronRight size={16} /></button>
                            </div>
                        </div>
                    )}
                </div>
             )}
          </div>
      </div>
    </div>
  );
};
