
import React, { useState, useMemo } from 'react';
import { X, Search, Star, ChevronRight, Filter, PlusCircle, Layers, TrendingUp, Layout } from 'lucide-react';
import { MacroIndicator } from '../../../config/indicators';

interface AssetSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  indicators: MacroIndicator[];
  onSelect: (indicator: MacroIndicator, compareMode?: 'merge' | 'new_price' | 'new_pane') => void;
  favorites: number[];
  onToggleFavorite: (code: number) => void;
  mode?: 'main' | 'compare'; // Prop para saber se é busca simples ou comparação
}

export const AssetSearchModal: React.FC<AssetSearchModalProps> = ({ 
    isOpen, onClose, indicators, onSelect, favorites, onToggleFavorite, mode = 'main'
}) => {
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('Todos');
    const [activeCompareItem, setActiveCompareItem] = useState<number | null>(null); // ID do item com menu aberto

    // 1. Extrair categorias únicas dinamicamente
    const categories = useMemo(() => {
        const cats = new Set<string>();
        indicators.forEach(i => {
            if (i.category) cats.add(i.category);
        });
        const sortedCats = Array.from(cats).sort();
        return ['Todos', ...sortedCats];
    }, [indicators]);

    // 2. Lógica combinada de Filtro (Texto + Categoria)
    const filtered = useMemo(() => {
        let result = indicators;

        // Filtro de Categoria
        if (selectedCategory !== 'Todos') {
            result = result.filter(i => i.category === selectedCategory);
        }

        // Filtro de Texto
        if (search) {
            const lower = search.toLowerCase();
            result = result.filter(i => 
                i.label.toLowerCase().includes(lower) || 
                i.code.toString().includes(lower) ||
                (i.category || '').toLowerCase().includes(lower)
            );
        }

        return result;
    }, [indicators, search, selectedCategory]);

    const handleItemClick = (item: MacroIndicator) => {
        if (mode === 'compare') {
            // Em modo comparação, abre o menu de opções do item (Toggle)
            setActiveCompareItem(item.code === activeCompareItem ? null : item.code);
        } else {
            // Modo normal, seleciona direto
            onSelect(item);
            onClose();
        }
    };

    const handleCompareAction = (item: MacroIndicator, action: 'merge' | 'new_price' | 'new_pane') => {
        onSelect(item, action);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#18181b] w-[600px] h-[650px] rounded-xl shadow-2xl border border-zinc-800 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-[#202024]">
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        {mode === 'compare' ? <PlusCircle size={16} className="text-blue-500" /> : <Search size={16} className="text-emerald-500" />}
                        {mode === 'compare' ? 'Comparar Símbolos' : 'Selecionar Ativo'}
                    </h2>
                    <button onClick={onClose}><X className="text-zinc-500 hover:text-white" size={20} /></button>
                </div>
                
                <div className="p-4 border-b border-zinc-800 bg-[#18181b]">
                    {/* Campo de Busca */}
                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-2.5 text-zinc-500" size={16} />
                        <input 
                            autoFocus
                            type="text" 
                            placeholder="Buscar indicador por nome ou código..." 
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:border-emerald-500 outline-none placeholder:text-zinc-600 transition-all"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    {/* Filtros de Categoria */}
                    <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-2 mask-linear-fade">
                        <Filter size={14} className="text-zinc-600 shrink-0" />
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`
                                    px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap transition-all
                                    ${selectedCategory === cat 
                                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-900/20' 
                                        : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:text-zinc-300 hover:border-zinc-600'}
                                `}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 bg-[#0e0e10]">
                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-zinc-500 gap-2 opacity-60">
                            <Search size={32} />
                            <span className="text-xs">Nenhum ativo encontrado.</span>
                        </div>
                    ) : (
                        filtered.map((item) => {
                            const isFav = favorites.includes(item.code);
                            const isActive = activeCompareItem === item.code;

                            return (
                                <div key={item.code} className={`relative rounded-lg transition-all overflow-hidden ${isActive ? 'bg-[#2a2e39] border border-zinc-600 ring-1 ring-zinc-500/50' : 'hover:bg-zinc-800/80 border border-transparent hover:border-zinc-700/50'}`}>
                                    
                                    {/* Conteúdo Normal da Linha */}
                                    <div className={`flex items-center p-2 cursor-pointer ${isActive ? 'opacity-100 bg-[#2a2e39]' : ''}`} onClick={() => handleItemClick(item)}>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); onToggleFavorite(item.code); }}
                                            className={`p-2 rounded-md transition-colors ${isFav ? 'text-yellow-500' : 'text-zinc-600 hover:text-zinc-400'}`}
                                            title={isFav ? "Remover dos Favoritos" : "Adicionar aos Favoritos"}
                                        >
                                            <Star size={18} fill={isFav ? "currentColor" : "none"} />
                                        </button>
                                        
                                        <div className="flex-1 px-3">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-sm font-bold text-zinc-300 transition-colors">{item.label}</span>
                                                <span className="text-[9px] font-bold text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800 transition-colors uppercase tracking-tight">
                                                    {item.category || 'GERAL'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-mono">
                                                <span className="bg-zinc-900/50 px-1.5 rounded text-zinc-400">ID: {item.code}</span>
                                                <span>Unidade: {item.unit}</span>
                                            </div>
                                        </div>

                                        {!isActive && (
                                            <button className="p-2 text-zinc-600 transition-colors">
                                                <ChevronRight size={18} />
                                            </button>
                                        )}
                                    </div>

                                    {/* MENU DE OPÇÕES (OVERLAY) - Estilo TradingView */}
                                    {isActive && (
                                        <div className="absolute inset-y-0 right-0 flex items-center justify-end px-2 gap-2 bg-gradient-to-l from-[#2a2e39] via-[#2a2e39] to-transparent animate-in fade-in slide-in-from-right-4 duration-200 z-10 pl-12">
                                            
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleCompareAction(item, 'merge'); }}
                                                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-200 border border-zinc-700 hover:border-zinc-500 transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                                                title="Sobrepor no mesmo eixo (Escala %)"
                                            >
                                                <TrendingUp size={12} className="text-emerald-500" /> Mesma Escala
                                            </button>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleCompareAction(item, 'new_price'); }}
                                                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-200 border border-zinc-700 hover:border-zinc-500 transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                                                title="Adicionar com eixo de preço independente"
                                            >
                                                <Layers size={12} className="text-blue-500" /> Nova escala de preço
                                            </button>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleCompareAction(item, 'new_pane'); }}
                                                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-200 border border-zinc-700 hover:border-zinc-500 transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                                                title="Adicionar em um painel separado abaixo"
                                            >
                                                <Layout size={12} className="text-purple-500" /> Novo Painel
                                            </button>
                                            
                                            {/* Fechar Opções */}
                                            <button onClick={(e) => { e.stopPropagation(); setActiveCompareItem(null); }} className="ml-1 p-1.5 rounded-full hover:bg-zinc-700 text-zinc-500 hover:text-white transition-colors">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>
                
                <div className="p-2 bg-[#202024] border-t border-zinc-800 text-[10px] text-zinc-500 text-center font-mono">
                    {filtered.length} ativos encontrados
                </div>
            </div>
        </div>
    );
};
