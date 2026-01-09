/**
 * ==============================================================================
 * PORTFOLIOSIMULATOR.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to PortfolioSimulator.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, TrendingUp, TrendingDown, Loader2, AlertTriangle, Percent, Activity, Plus, Trash2, DollarSign, Info, HelpCircle } from 'lucide-react';

interface AssetOption {
    key: string;
    label: string;
    description: string;
    sensitivities: Record<string, number>;
}

interface AssetCategories {
    [category: string]: AssetOption[];
}

interface PortfolioItem {
    id: string;
    asset_type: string;
    value: number;
    name: string;
}

interface AssetResult {
    name: string;
    type: string;
    type_label: string;
    invested: number;
    impact_pct: number;
    impact_brl: number;
    final_value: number;
    is_positive: boolean;
    tooltip: string;
}

interface StressResult {
    portfolio_summary: {
        total_invested: number;
        total_impact_brl: number;
        total_impact_pct: number;
        final_value: number;
        interpretation: string;
        sentiment: 'positive' | 'negative' | 'neutral';
    };
    shocks_applied: Record<string, string>;
    assets: AssetResult[];
    tooltip_geral: string;
}

const API_BASE = 'http://localhost:10000';

const SHOCK_CONFIG = [
    { key: 'selic', label: 'Taxa Selic', icon: Percent, color: 'purple' },
    { key: 'inflacao', label: 'Inflação (IPCA)', icon: TrendingUp, color: 'purple' },
    { key: 'dolar', label: 'Dólar', icon: DollarSign, color: 'purple' },
    { key: 'pib', label: 'PIB (Crescimento)', icon: Activity, color: 'purple' },
];

const CATEGORY_LABELS: Record<string, string> = {
    renda_fixa: '📊 Renda Fixa',
    renda_variavel: '📈 Renda Variável',
    internacional: '🌎 Internacional',
    fundos: '🏦 Fundos de Investimento',
};

export const PortfolioSimulator: React.FC = () => {
    const [assetCategories, setAssetCategories] = useState<AssetCategories>({});
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
    const [shocks, setShocks] = useState<Record<string, number>>({ selic: 0, inflacao: 0, dolar: 0, pib: 0 });
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<StressResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showTooltip, setShowTooltip] = useState<string | null>(null);

    // Load available assets on mount
    useEffect(() => {
        const loadAssets = async () => {
            try {
                const res = await fetch(`${API_BASE}/quant/stress-test/assets`, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' }
                });
                const data = await res.json();
                setAssetCategories(data);
            } catch (e) {
                console.error('Error loading assets:', e);
            }
        };
        loadAssets();
    }, []);

    const addPortfolioItem = () => {
        const firstCategory = Object.values(assetCategories)[0];
        const firstAsset = firstCategory?.[0];

        setPortfolio(prev => [...prev, {
            id: `item-${Date.now()}`,
            asset_type: firstAsset?.key || '',
            value: 0,
            name: ''
        }]);
    };

    const updatePortfolioItem = (id: string, field: keyof PortfolioItem, value: any) => {
        setPortfolio(prev => prev.map(item =>
            item.id === id ? { ...item, [field]: value } : item
        ));
    };

    const removePortfolioItem = (id: string) => {
        setPortfolio(prev => prev.filter(item => item.id !== id));
    };

    const updateShock = (key: string, value: number) => {
        setShocks(prev => ({ ...prev, [key]: value }));
    };

    const runStressTest = async () => {
        if (portfolio.length === 0 || portfolio.every(p => p.value <= 0)) {
            setError('Adicione pelo menos um ativo com valor > 0');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const res = await fetch(`${API_BASE}/quant/stress-test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                body: JSON.stringify({
                    portfolio: portfolio.filter(p => p.value > 0).map(p => ({
                        asset_type: p.asset_type,
                        value: p.value,
                        name: p.name || undefined
                    })),
                    shocks
                })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || 'Erro no cálculo');
            }

            const data = await res.json();
            setResult(data);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // Auto-run when shocks change and portfolio has items
    useEffect(() => {
        if (portfolio.some(p => p.value > 0)) {
            const timeout = setTimeout(runStressTest, 500);
            return () => clearTimeout(timeout);
        }
    }, [shocks]);

    const formatBRL = (value: number) => {
        return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };

    const getSentimentStyle = (sentiment: string) => {
        switch (sentiment) {
            case 'positive': return 'bg-emerald-500/10 border-emerald-500/30';
            case 'negative': return 'bg-rose-500/10 border-rose-500/30';
            default: return 'bg-zinc-500/10 border-zinc-500/30';
        }
    };

    const getSentimentTextColor = (sentiment: string) => {
        switch (sentiment) {
            case 'positive': return 'text-emerald-400';
            case 'negative': return 'text-rose-400';
            default: return 'text-zinc-400';
        }
    };

    const totalInvested = portfolio.reduce((sum, p) => sum + (p.value || 0), 0);

    return (
        <div className="h-full overflow-y-auto custom-scrollbar p-6 bg-[#0a0a0c]">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <Wallet className="text-purple-500" size={28} />
                            <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                                STRESS <span className="text-purple-500">TESTING</span>
                            </h1>
                        </div>
                        <p className="text-xs text-zinc-500">
                            Calcule o impacto de choques macroeconômicos na sua carteira (em R$)
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500 bg-zinc-900 px-3 py-1.5 rounded border border-zinc-800">
                        <Info size={10} />
                        Duration média do mercado brasileiro
                    </div>
                </div>

                {/* Main Grid: Shocks Left | Results Right */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* LEFT: Choques Macroeconômicos */}
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                        <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-6">
                            Choques Macroeconômicos
                        </h3>

                        <div className="space-y-6">
                            {SHOCK_CONFIG.map(({ key, label, icon: Icon }) => (
                                <div key={key} className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Icon size={14} className="text-zinc-500" />
                                            <span className="text-sm text-zinc-300">{label}</span>
                                        </div>
                                        <span className={`text-sm font-mono font-bold px-2 py-0.5 rounded ${shocks[key] > 0
                                            ? 'text-rose-400 bg-rose-500/10'
                                            : shocks[key] < 0
                                                ? 'text-emerald-400 bg-emerald-500/10'
                                                : 'text-zinc-500 bg-zinc-800'
                                            }`}>
                                            {shocks[key] > 0 ? '+' : ''}{shocks[key]}%
                                        </span>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type="range"
                                            min="-5"
                                            max="5"
                                            step="0.5"
                                            value={shocks[key]}
                                            onChange={(e) => updateShock(key, parseFloat(e.target.value))}
                                            className="w-full h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-purple-500"
                                            style={{
                                                background: `linear-gradient(to right, #a855f7 0%, #a855f7 ${(shocks[key] + 5) * 10}%, #27272a ${(shocks[key] + 5) * 10}%, #27272a 100%)`
                                            }}
                                        />
                                        {/* Slider thumb indicator */}
                                        <div
                                            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-purple-500 rounded-full shadow-lg pointer-events-none"
                                            style={{ left: `calc(${(shocks[key] + 5) * 10}% - 8px)` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Execute Button */}
                        <button
                            onClick={runStressTest}
                            disabled={loading || portfolio.length === 0}
                            className="w-full mt-8 py-4 bg-purple-600 hover:bg-purple-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin" size={18} />
                                    Calculando...
                                </>
                            ) : (
                                <>
                                    <AlertTriangle size={18} />
                                    Executar Stress Test
                                </>
                            )}
                        </button>

                        {/* Educational Footer */}
                        <p className="mt-4 text-[10px] text-zinc-600 flex items-center gap-2">
                            <Info size={10} />
                            Cálculo baseado na Duration média do mercado brasileiro e betas históricos.
                        </p>
                    </div>

                    {/* RIGHT: Results */}
                    <div className="space-y-4">

                        {/* Total Impact Card */}
                        {result ? (
                            <div className={`p-6 rounded-xl border ${getSentimentStyle(result.portfolio_summary.sentiment)}`}>
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <p className="text-[10px] uppercase font-bold text-zinc-500 mb-2">
                                            Impacto Total na Carteira
                                        </p>
                                        <p className={`text-4xl font-black font-mono ${getSentimentTextColor(result.portfolio_summary.sentiment)}`}>
                                            {formatBRL(result.portfolio_summary.total_impact_brl)}
                                        </p>
                                        <p className={`text-sm ${getSentimentTextColor(result.portfolio_summary.sentiment)} mt-1`}>
                                            ({result.portfolio_summary.total_impact_pct > 0 ? '+' : ''}{result.portfolio_summary.total_impact_pct}%)
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className={`text-sm font-semibold ${getSentimentTextColor(result.portfolio_summary.sentiment)}`}>
                                            {result.portfolio_summary.interpretation}
                                        </p>
                                        <p className="text-[11px] text-zinc-500 mt-1">
                                            Valor Final: {formatBRL(result.portfolio_summary.final_value)}
                                        </p>
                                    </div>
                                </div>

                                {/* Applied Shocks Badges */}
                                <div className="flex flex-wrap gap-2 pt-4 border-t border-zinc-800">
                                    {Object.entries(result.shocks_applied).map(([label, value]) => (
                                        <span key={label} className="px-2 py-1 bg-zinc-800/50 rounded text-[10px] text-zinc-400 font-mono">
                                            {label}: {value}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30">
                                <p className="text-[10px] uppercase font-bold text-zinc-600 mb-2">
                                    Impacto Total na Carteira
                                </p>
                                <p className="text-3xl font-mono text-zinc-700">R$ 0,00</p>
                                <p className="text-xs text-zinc-600 mt-2">Configure sua carteira abaixo</p>
                            </div>
                        )}

                        {/* Asset Breakdown */}
                        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden">
                            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                                <h4 className="text-sm font-bold text-zinc-300">Impacto por Ativo</h4>
                                <span className="text-[9px] text-zinc-600 flex items-center gap-1">
                                    <HelpCircle size={10} />
                                    Hover para detalhes
                                </span>
                            </div>

                            {result && result.assets.length > 0 ? (
                                <div className="divide-y divide-zinc-800 max-h-64 overflow-y-auto">
                                    {result.assets.map((asset, i) => (
                                        <div
                                            key={i}
                                            className="px-4 py-3 hover:bg-zinc-800/30 transition-colors relative group cursor-default"
                                            onMouseEnter={() => setShowTooltip(asset.name)}
                                            onMouseLeave={() => setShowTooltip(null)}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm text-zinc-200 font-medium">{asset.name}</p>
                                                    <p className="text-[10px] text-zinc-600">{asset.type_label}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className={`text-sm font-mono font-bold flex items-center gap-1 justify-end ${asset.is_positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                        {asset.is_positive ? '↗' : '↘'} {formatBRL(asset.impact_brl)}
                                                    </p>
                                                    <p className="text-[10px] text-zinc-500">
                                                        {asset.impact_pct > 0 ? '+' : ''}{asset.impact_pct}% | {formatBRL(asset.invested)}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Tooltip */}
                                            {showTooltip === asset.name && asset.tooltip && (
                                                <div className="absolute bottom-full left-4 right-4 mb-2 p-3 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-10">
                                                    <p className="text-[10px] text-zinc-300">💡 {asset.tooltip}</p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center text-zinc-600">
                                    <p className="text-sm">Adicione ativos e execute o stress test</p>
                                </div>
                            )}
                        </div>

                        {error && (
                            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs">
                                ⚠️ {error}
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom: Portfolio Input */}
                <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                            Sua Carteira <span className="ml-2 text-zinc-300 font-mono text-xs normal-case">{formatBRL(totalInvested)}</span>
                        </h3>
                        <button
                            onClick={addPortfolioItem}
                            className="flex items-center gap-1 px-3 py-1.5 bg-purple-500/20 text-purple-400 text-xs font-bold rounded-lg hover:bg-purple-500/30 transition-colors border border-purple-500/30"
                        >
                            <Plus size={14} /> Adicionar Ativo
                        </button>
                    </div>

                    {portfolio.length === 0 ? (
                        <div className="text-center py-8 text-zinc-600">
                            <Wallet size={32} className="mx-auto mb-2 opacity-30" />
                            <p className="text-sm">Clique em "Adicionar Ativo" para começar</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {portfolio.map((item) => (
                                <div key={item.id} className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 space-y-3">
                                    {/* Asset Type Dropdown */}
                                    <select
                                        value={item.asset_type}
                                        onChange={(e) => updatePortfolioItem(item.id, 'asset_type', e.target.value)}
                                        className="w-full bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm rounded-lg px-3 py-2.5 focus:border-purple-500 outline-none cursor-pointer"
                                    >
                                        {Object.entries(assetCategories).map(([cat, assets]) => (
                                            <optgroup key={cat} label={CATEGORY_LABELS[cat] || cat}>
                                                {assets.map((asset: AssetOption) => (
                                                    <option key={asset.key} value={asset.key}>
                                                        {asset.label}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        ))}
                                    </select>

                                    {/* Value Input */}
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">R$</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="1000"
                                            value={item.value || ''}
                                            onChange={(e) => updatePortfolioItem(item.id, 'value', parseFloat(e.target.value) || 0)}
                                            placeholder="0"
                                            className="w-full bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm rounded-lg pl-10 pr-3 py-2.5 focus:border-purple-500 outline-none font-mono"
                                        />
                                    </div>

                                    {/* Custom Name + Delete */}
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={item.name}
                                            onChange={(e) => updatePortfolioItem(item.id, 'name', e.target.value)}
                                            placeholder="Nome do ativo (opcional)"
                                            className="flex-1 bg-zinc-800 border border-zinc-700 text-zinc-400 text-xs rounded-lg px-3 py-2 focus:border-purple-500 outline-none"
                                        />
                                        <button
                                            onClick={() => removePortfolioItem(item.id)}
                                            className="p-2 text-zinc-600 hover:text-rose-500 hover:bg-zinc-800 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PortfolioSimulator;


