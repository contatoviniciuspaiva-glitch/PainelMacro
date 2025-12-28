
import React, { useState } from 'react';
import { Search, Plus, Trash2, Loader2, ExternalLink, AlertTriangle, ChevronDown, ChevronUp, Fingerprint, Layers, TrendingUp, PieChart, FileSpreadsheet } from 'lucide-react';
import { searchFunds, getFundDetails } from '../../services/api';
import { SearchFundResult, FundDetails } from '../../types';

export const FundsView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchFundResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  const [comparisonList, setComparisonList] = useState<FundDetails[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [expandedFundIndex, setExpandedFundIndex] = useState<number | null>(null);

  const handleSearch = async () => {
    if (query.length < 3) return;
    setIsSearching(true);
    setSearchResults([]);
    setHasSearched(false);
    
    try {
        const results = await searchFunds(query);
        setSearchResults(results);
        setHasSearched(true);
    } catch (e) {
        console.error(e);
    } finally {
        setIsSearching(false);
    }
  };

  const handleAddFund = async (fund: SearchFundResult) => {
    if (comparisonList.some(f => f.name === fund.name)) return;

    setLoadingDetails(true);
    setSearchResults([]); 
    setHasSearched(false);
    setQuery('');

    try {
        const details = await getFundDetails(fund.url);
        if (details) {
            setComparisonList(prev => [...prev, details]);
            setExpandedFundIndex(comparisonList.length);
        } else {
            alert('Não foi possível carregar os dados deste fundo. O site fonte pode estar bloqueando o acesso temporariamente.');
        }
    } catch (e) {
        console.error(e);
    } finally {
        setLoadingDetails(false);
    }
  };

  const removeFund = (index: number) => {
      setComparisonList(prev => prev.filter((_, i) => i !== index));
      if (expandedFundIndex === index) setExpandedFundIndex(null);
  };

  const toggleExpand = (index: number) => {
      setExpandedFundIndex(expandedFundIndex === index ? null : index);
  }

  const getRentColor = (val: string) => {
      if (!val) return 'text-zinc-500';
      if (val.includes('-')) return 'text-rose-400';
      if (val === '--' || val === 'N/D') return 'text-zinc-500';
      return 'text-emerald-400';
  };

  const val = (v: string | undefined) => (v && v !== '' && v !== 'null') ? v : '--';

  const DashboardCard = ({ title, value, subtext, type }: { title: string, value: string, subtext?: string, type: "patrimony" | "volatility" | "sharpe" | "general" }) => {
      const styles = {
          patrimony: "bg-[#0f2926]/50 border-[#134e48] text-emerald-400",
          volatility: "bg-[#2a1a0f]/50 border-[#593418] text-orange-400",
          sharpe: "bg-blue-950/20 border-blue-900/50 text-blue-400",
          general: "bg-zinc-900/50 border-zinc-800 text-zinc-300"
      };

      return (
        <div className={`p-4 md:p-5 rounded-lg border flex flex-col justify-between h-24 md:h-28 shadow-lg ${styles[type]}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1 truncate">{title}</span>
            <div>
                <span className="text-lg md:text-2xl font-bold text-white tracking-tight block truncate" title={value}>
                    {val(value)}
                </span>
                {subtext && <span className="text-[9px] opacity-60 mt-1 block truncate">{subtext}</span>}
            </div>
        </div>
      );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
         <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
               <PieChart className="text-purple-500" /> Comparador de Fundos
            </h2>
            <p className="text-zinc-400 text-sm mt-1">
                Busque pelo Nome ou CNPJ e compare rentabilidades reais extraídas do mercado.
            </p>
         </div>
      </div>

      {/* Área de Busca */}
      <div className="relative mb-8 max-w-2xl z-50">
         <div className="flex gap-2">
             <div className="relative flex-1">
                <Search className="absolute left-3 top-3 text-zinc-500" size={18} />
                <input 
                    type="text" 
                    placeholder="Digite o nome do fundo (ex: Alaska, Verde) ou CNPJ..." 
                    className="w-full bg-[#09090b] border border-zinc-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-purple-500 transition-colors"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                {isSearching && (
                    <div className="absolute right-3 top-3">
                        <Loader2 className="animate-spin text-purple-500" size={20} />
                    </div>
                )}
             </div>
             <button 
                onClick={handleSearch}
                disabled={isSearching}
                className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg font-bold transition-colors disabled:opacity-50"
             >
                Buscar
             </button>
         </div>

         {/* Resultados Dropdown */}
         {searchResults.length > 0 && (
             <div className="absolute top-full left-0 w-full mt-2 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl max-h-80 overflow-y-auto animate-in slide-in-from-top-2 fade-in z-50">
                 {searchResults.map((result, idx) => (
                     <button
                        key={idx}
                        onClick={() => handleAddFund(result)}
                        className="w-full text-left px-4 py-3 hover:bg-zinc-800 border-b border-zinc-800 last:border-0 flex items-center justify-between group transition-colors"
                     >
                        <div>
                            <span className="block font-bold text-zinc-200 text-sm group-hover:text-white">{result.name}</span>
                            <span className="block text-xs text-zinc-500">{result.type === 2 ? 'Fundo de Investimento' : 'Ativo Financeiro'}</span>
                        </div>
                        <Plus size={16} className="text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                     </button>
                 ))}
             </div>
         )}
         
         {hasSearched && searchResults.length === 0 && !isSearching && (
             <div className="absolute top-full left-0 w-full mt-2 bg-zinc-900 border border-zinc-700 rounded-lg p-3 z-50 text-center">
                <p className="text-sm text-zinc-400">Nenhum fundo encontrado com esse termo.</p>
             </div>
         )}
      </div>

      {loadingDetails && (
          <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center backdrop-blur-sm">
              <div className="bg-zinc-900 p-6 rounded-lg border border-zinc-700 flex flex-col items-center gap-4 shadow-xl">
                  <Loader2 size={40} className="text-purple-500 animate-spin" />
                  <p className="text-white font-medium">Extraindo dados do fundo...</p>
              </div>
          </div>
      )}

      {comparisonList.length > 0 ? (
          <div className="bg-[#09090b] border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                      <thead>
                          <tr className="bg-zinc-950 text-zinc-400 text-xs uppercase tracking-wider border-b border-zinc-800">
                              <th className="p-4 font-semibold w-1/3">Fundo</th>
                              <th className="p-4 font-semibold text-right">Cota Atual</th>
                              <th className="p-4 font-semibold text-right">Volatilidade (12m)</th>
                              <th className="p-4 font-semibold text-right">12 Meses</th>
                              <th className="p-4 font-semibold text-center">Detalhes</th>
                              <th className="p-4 font-semibold text-center"></th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/50">
                          {comparisonList.map((fund, idx) => (
                              <React.Fragment key={idx}>
                                  <tr 
                                    className={`transition-colors cursor-pointer group ${expandedFundIndex === idx ? 'bg-zinc-800/40' : 'hover:bg-zinc-800/20'}`}
                                    onClick={() => toggleExpand(idx)}
                                  >
                                      <td className="p-4">
                                          <div className="flex flex-col gap-1">
                                              <span className="font-bold text-zinc-200 text-sm truncate max-w-[200px] md:max-w-xs group-hover:text-purple-400 transition-colors">{fund.name}</span>
                                              <span className="text-[10px] text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded w-fit">{val(fund.category)}</span>
                                          </div>
                                      </td>
                                      <td className="p-4 text-right font-mono text-zinc-300">
                                          {val(fund.currentQuota) !== '--' ? `R$ ${val(fund.currentQuota)}` : '--'}
                                      </td>
                                      <td className={`p-4 text-right font-mono font-bold text-zinc-300`}>
                                          {val(fund.volatility)}
                                      </td>
                                      <td className={`p-4 text-right font-mono font-bold ${getRentColor(fund.rent12m)}`}>
                                          {val(fund.rent12m) !== '--' && !fund.rent12m.includes('-') ? '+' : ''}{val(fund.rent12m)}
                                      </td>
                                      <td className="p-4 text-center">
                                         <button 
                                            className="text-xs font-bold text-blue-400 hover:text-blue-300 border border-blue-500/30 hover:bg-blue-500/10 px-3 py-1.5 rounded-full transition-all flex items-center gap-1 mx-auto"
                                         >
                                             {expandedFundIndex === idx ? (
                                                 <>Menos <ChevronUp size={12}/></>
                                             ) : (
                                                 <>Mais Informações <ChevronDown size={12}/></>
                                             )}
                                         </button>
                                      </td>
                                      <td className="p-4 text-center">
                                          <button 
                                            onClick={(e) => { e.stopPropagation(); removeFund(idx); }}
                                            className="text-zinc-500 hover:text-rose-500 transition-colors p-2 hover:bg-rose-500/10 rounded-full"
                                            title="Remover da comparação"
                                          >
                                              <Trash2 size={16} />
                                          </button>
                                      </td>
                                  </tr>
                                  
                                  {expandedFundIndex === idx && (
                                      <tr>
                                          <td colSpan={6} className="p-0">
                                              <div className="bg-[#0c0c0e] border-t border-zinc-800 border-b border-zinc-800 p-6 animate-in slide-in-from-top-2 fade-in shadow-inner cursor-default">
                                                  
                                                  <div className="flex flex-col gap-6">
                                                      
                                                      {/* Cards de Métricas Principais */}
                                                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                          <DashboardCard 
                                                            title="Patrimônio Líquido" 
                                                            value={val(fund.patrimony) !== '--' ? `R$ ${val(fund.patrimony)}` : '--'} 
                                                            type="patrimony"
                                                          />
                                                          <DashboardCard 
                                                            title="Volatilidade (12m)" 
                                                            value={val(fund.volatility)} 
                                                            type="volatility"
                                                          />
                                                          <DashboardCard 
                                                            title="Índice Sharpe (6m)" 
                                                            value={val(fund.sharpe)} 
                                                            subtext="Retorno ajustado ao risco"
                                                            type="sharpe"
                                                          />
                                                          <DashboardCard 
                                                            title="Público Alvo" 
                                                            value={val(fund.targetAudience)} 
                                                            type="general"
                                                          />
                                                      </div>

                                                      {/* Dados Detalhados */}
                                                      <div className="bg-zinc-900/30 rounded-lg p-5 border border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-10">
                                                          <div>
                                                              <h4 className="flex items-center gap-2 text-white text-xs font-bold uppercase mb-4 border-b border-zinc-800 pb-2">
                                                                  <Fingerprint size={14} className="text-zinc-400"/> Dados Legais
                                                              </h4>
                                                              <ul className="space-y-4 text-sm">
                                                                  <li className="flex justify-between items-center border-b border-zinc-800/50 pb-2 last:border-0">
                                                                      <span className="text-zinc-500">Razão Social</span>
                                                                      <span className="text-zinc-300 font-medium text-right max-w-[250px] truncate" title={fund.legalName}>{val(fund.legalName)}</span>
                                                                  </li>
                                                                  <li className="flex justify-between items-center border-b border-zinc-800/50 pb-2 last:border-0">
                                                                      <span className="text-zinc-500">CNPJ</span>
                                                                      <span className="text-zinc-300 font-mono text-right">{val(fund.cnpj)}</span>
                                                                  </li>
                                                                  <li className="flex justify-between items-center border-b border-zinc-800/50 pb-2 last:border-0">
                                                                      <span className="text-zinc-500">Administrador</span>
                                                                      <span className="text-zinc-300 font-medium text-right max-w-[200px] truncate" title={fund.administrator}>{val(fund.administrator)}</span>
                                                                  </li>
                                                              </ul>
                                                          </div>
                                                          
                                                          <div>
                                                              <h4 className="flex items-center gap-2 text-white text-xs font-bold uppercase mb-4 border-b border-zinc-800 pb-2">
                                                                  <Layers size={14} className="text-zinc-400"/> Classificação
                                                              </h4>
                                                              <ul className="space-y-4 text-sm">
                                                                  <li className="flex justify-between items-center border-b border-zinc-800/50 pb-2 last:border-0">
                                                                      <span className="text-zinc-500">Classe ANBIMA</span>
                                                                      <span className="text-emerald-400 font-bold text-right">{val(fund.category)}</span>
                                                                  </li>
                                                                  <li className="flex justify-between items-center border-b border-zinc-800/50 pb-2 last:border-0">
                                                                      <span className="text-zinc-500">Tipo ANBIMA</span>
                                                                      <span className="text-zinc-300 font-medium text-right">{val(fund.typeAnbima)}</span>
                                                                  </li>
                                                                   <li className="flex justify-between items-center border-b border-zinc-800/50 pb-2 last:border-0">
                                                                      <span className="text-zinc-500">Subclasse CVM</span>
                                                                      <span className="text-zinc-300 font-medium text-right">{val(fund.cvmClass)}</span>
                                                                  </li>
                                                                  <li className="flex justify-between items-center mt-4 pt-2">
                                                                      <span className="text-zinc-500 text-xs">Fonte Oficial</span>
                                                                      <a href={fund.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-400 hover:text-white transition-colors border border-blue-500/30 px-2 py-1 rounded bg-blue-500/10">
                                                                         Abrir no StatusInvest <ExternalLink size={10} />
                                                                      </a>
                                                                  </li>
                                                              </ul>
                                                          </div>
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
          </div>
      ) : (
          <div className="bg-zinc-900/30 border border-zinc-800 border-dashed rounded-xl p-12 text-center flex flex-col items-center justify-center gap-4">
              <div className="bg-zinc-800 p-4 rounded-full">
                  <TrendingUp size={32} className="text-zinc-600" />
              </div>
              <div>
                  <h3 className="text-lg font-bold text-zinc-300">Sua lista de comparação está vazia</h3>
                  <p className="text-zinc-500 text-sm mt-1 max-w-md">
                      Use a barra de pesquisa acima para adicionar fundos. Os dados de rentabilidade serão extraídos automaticamente em tempo real.
                  </p>
              </div>
          </div>
      )}

      <div className="mt-6 flex items-start gap-2 text-[10px] text-zinc-500 bg-zinc-900/30 p-3 rounded border border-zinc-800/50">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <p>
              As informações exibidas são extraídas de fontes públicas (StatusInvest) em tempo real para fins de estudo e comparação. 
              Rentabilidade passada não representa garantia de resultados futuros. Verifique sempre o prospecto e lâmina oficial do fundo antes de investir.
          </p>
      </div>
    </div>
  );
};
