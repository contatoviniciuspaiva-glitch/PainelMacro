import React, { useState, useCallback } from 'react';
import { Upload, Search, TrendingUp, TrendingDown, Loader2, FileSpreadsheet, Zap, ArrowRight, X } from 'lucide-react';

interface CorrelationResult {
    code: number;
    name: string;
    correlation: number;
    correlation_pct: number;
    lag: number;
    lag_text: string;
    p_value: number;
    confidence: number;
    direction: 'positive' | 'negative';
    relationship: string;
    is_leading: boolean;
}

interface ScanResult {
    user_series_name: string;
    user_series_length: number;
    indicators_scanned: number;
    correlations_found: number;
    main_insight: {
        indicator: string;
        correlation_pct: number;
        lag: number;
        text: string;
    } | null;
    results: CorrelationResult[];
}

const API_BASE = 'http://localhost:10000';

export const AlphaHunter: React.FC = () => {
    const [csvContent, setCsvContent] = useState<string>('');
    const [seriesName, setSeriesName] = useState<string>('Minha Série');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<ScanResult | null>(null);
    const [dragOver, setDragOver] = useState(false);

    const handleFileUpload = useCallback((file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target?.result as string;
            setCsvContent(content);
            setSeriesName(file.name.replace('.csv', ''));
        };
        reader.readAsText(file);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file && file.name.endsWith('.csv')) {
            handleFileUpload(file);
        }
    }, [handleFileUpload]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFileUpload(file);
    };

    const runScan = async () => {
        if (!csvContent) return;

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await fetch(`${API_BASE}/api/alpha-hunter/scan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    csv_content: csvContent,
                    series_name: seriesName
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || 'Erro no scan');
            }

            const data = await response.json();
            setResult(data);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const clearData = () => {
        setCsvContent('');
        setResult(null);
        setError(null);
    };

    return (
        <div className="h-full overflow-y-auto custom-scrollbar p-6 bg-[#09090b]">
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <Zap className="text-amber-500" size={28} />
                            <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                                Alpha <span className="text-amber-500">Hunter</span>
                            </h1>
                        </div>
                        <p className="text-xs text-zinc-500 font-mono">
                            Descubra quais indicadores macro antecedem seus dados
                        </p>
                    </div>
                </div>

                {/* Upload Area */}
                {!result && (
                    <div
                        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all
                            ${dragOver ? 'border-amber-500 bg-amber-500/10' : 'border-zinc-700 hover:border-zinc-600'}
                            ${csvContent ? 'border-emerald-500 bg-emerald-500/5' : ''}`}
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                    >
                        {!csvContent ? (
                            <>
                                <Upload className="mx-auto text-zinc-500 mb-4" size={48} />
                                <h3 className="text-lg font-bold text-zinc-300 mb-2">
                                    Arraste seu CSV aqui
                                </h3>
                                <p className="text-xs text-zinc-500 mb-4">
                                    ou clique para selecionar (mínimo 12 observações mensais)
                                </p>
                                <input
                                    type="file"
                                    accept=".csv"
                                    onChange={handleInputChange}
                                    className="hidden"
                                    id="csv-upload"
                                />
                                <label
                                    htmlFor="csv-upload"
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg cursor-pointer transition-colors"
                                >
                                    <FileSpreadsheet size={16} />
                                    Selecionar Arquivo
                                </label>
                            </>
                        ) : (
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-emerald-500/20 rounded-lg">
                                        <FileSpreadsheet className="text-emerald-500" size={24} />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-white font-bold">{seriesName}</p>
                                        <p className="text-xs text-zinc-500">
                                            {csvContent.split('\n').length - 1} linhas detectadas
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={clearData}
                                        className="p-2 text-zinc-500 hover:text-white transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                    <button
                                        onClick={runScan}
                                        disabled={loading}
                                        className="flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="animate-spin" size={18} />
                                                Escaneando...
                                            </>
                                        ) : (
                                            <>
                                                <Search size={18} />
                                                Buscar Correlações
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-sm">
                        ⚠️ {error}
                    </div>
                )}

                {/* Results */}
                {result && (
                    <div className="space-y-6">
                        {/* Main Insight */}
                        {result.main_insight && (
                            <div className="p-6 bg-gradient-to-r from-amber-900/30 to-zinc-900 border border-amber-500/30 rounded-xl">
                                <div className="flex items-start gap-4">
                                    <div className="p-3 bg-amber-500/20 rounded-lg shrink-0">
                                        <Zap className="text-amber-500" size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white mb-2">
                                            💡 Descoberta Principal
                                        </h3>
                                        <p className="text-zinc-300 text-sm leading-relaxed">
                                            {result.main_insight.text}
                                        </p>
                                        <div className="flex items-center gap-4 mt-4 text-xs">
                                            <span className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded">
                                                {result.main_insight.correlation_pct}% correlação
                                            </span>
                                            <span className="px-2 py-1 bg-zinc-800 text-zinc-400 rounded">
                                                {result.main_insight.lag > 0 ? `Antecipa em ${result.main_insight.lag} mês(es)` : 'Simultâneo'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg text-center">
                                <p className="text-2xl font-bold text-white">{result.user_series_length}</p>
                                <p className="text-[10px] text-zinc-500 uppercase">Observações</p>
                            </div>
                            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg text-center">
                                <p className="text-2xl font-bold text-white">{result.indicators_scanned}</p>
                                <p className="text-[10px] text-zinc-500 uppercase">Indicadores Testados</p>
                            </div>
                            <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg text-center">
                                <p className="text-2xl font-bold text-amber-500">{result.correlations_found}</p>
                                <p className="text-[10px] text-zinc-500 uppercase">Correlações Encontradas</p>
                            </div>
                        </div>

                        {/* Results Table */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                                <h4 className="text-sm font-bold text-zinc-300">Top Correlações</h4>
                                <button
                                    onClick={clearData}
                                    className="text-xs text-zinc-500 hover:text-white"
                                >
                                    Nova busca
                                </button>
                            </div>
                            <div className="divide-y divide-zinc-800">
                                {result.results.map((r, i) => (
                                    <div key={i} className="px-4 py-3 flex items-center justify-between hover:bg-zinc-800/50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <span className="text-zinc-600 font-mono text-sm w-6">#{i + 1}</span>
                                            <div>
                                                <p className="text-white font-medium">{r.name}</p>
                                                <p className="text-[10px] text-zinc-500">{r.relationship}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className={`flex items-center gap-1 ${r.direction === 'positive' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {r.direction === 'positive' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                                                <span className="font-mono font-bold">{r.correlation_pct}%</span>
                                            </div>
                                            <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-1 rounded">
                                                {r.lag_text}
                                            </span>
                                            {r.is_leading && (
                                                <span className="text-[9px] text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                                                    ANTECEDENTE
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AlphaHunter;
