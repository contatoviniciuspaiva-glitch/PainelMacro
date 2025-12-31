
import React, { useState, useEffect } from 'react';
import {
    TrendingUp, Target, Clock, Sliders, Play, AlertCircle,
    CheckCircle2, ChevronUp, ChevronDown, Info, BarChart2
} from 'lucide-react';
import { fetchAllIndicatorsMetadata } from '../../services/api';
import { MacroIndicator } from '../../config/indicators';
import {
    ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';

// --- API CONFIG ---
const API_BASE = 'http://localhost:10000';

// --- API FETCHERS ---
const runARIMAForecast = async (code: number, periods: number) => {
    const res = await fetch(`${API_BASE}/api/forecast/arima`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, periods })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runBacktest = async (code: number, testSize: number) => {
    const res = await fetch(`${API_BASE}/api/forecast/backtest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, model_type: 'arima', test_size: testSize })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const runScenario = async (code: number, periods: number, shockFactor: number, shockType: string, scenarioName: string) => {
    const res = await fetch(`${API_BASE}/api/forecast/scenario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            periods,
            shock_factor: shockFactor,
            shock_type: shockType,
            scenario_name: scenarioName
        })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

const fetchHistoricalData = async (code: number) => {
    const res = await fetch(`${API_BASE}/api/indicadores?code=${code}`);
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return data.data || [];
};

// --- TYPES ---
type LabMode = 'forecast' | 'backtest' | 'scenario';

export const QuantLab: React.FC = () => {
    const [activeMode, setActiveMode] = useState<LabMode>('forecast');
    const [indicators, setIndicators] = useState<MacroIndicator[]>([]);

    // Common state
    const [selectedCode, setSelectedCode] = useState<number | null>(433); // IPCA default
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Forecast states
    const [forecastPeriods, setForecastPeriods] = useState(12);
    const [forecastResult, setForecastResult] = useState<any>(null);
    const [historicalData, setHistoricalData] = useState<any[]>([]);

    // Backtest states
    const [backtestSize, setBacktestSize] = useState(12);
    const [backtestResult, setBacktestResult] = useState<any>(null);

    // Scenario states
    const [shockPercent, setShockPercent] = useState(10); // +10% default
    const [scenarioResult, setScenarioResult] = useState<any>(null);

    useEffect(() => {
        const load = async () => {
            const data = await fetchAllIndicatorsMetadata();
            setIndicators(data);
        };
        load();
    }, []);

    // --- EXECUTION HANDLERS ---

    const executeForecast = async () => {
        if (!selectedCode) return;
        setLoading(true);
        setError(null);
        try {
            // Fetch historical + forecast
            const [historical, forecast] = await Promise.all([
                fetchHistoricalData(selectedCode),
                runARIMAForecast(selectedCode, forecastPeriods)
            ]);

            // Transform historical (last 36 months)
            const recentHistorical = historical.slice(-36).map((d: any) => ({
                date: d.data,
                value: d.value,
                type: 'historical'
            }));

            // Transform forecast
            const forecastDates = Object.keys(forecast.forecast || {});
            const forecastData = forecastDates.map(date => ({
                date,
                forecast: forecast.forecast[date],
                lower: forecast.lower[date],
                upper: forecast.upper[date],
                type: 'forecast'
            }));

            setHistoricalData(recentHistorical);
            setForecastResult(forecastData);

        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const executeBacktest = async () => {
        if (!selectedCode) return;
        setLoading(true);
        setError(null);
        try {
            const result = await runBacktest(selectedCode, backtestSize);
            if (result.error) throw new Error(result.error);

            // Transform for chart: combine dates, actual, predicted
            const chartData = result.dates.map((date: string, i: number) => ({
                date,
                actual: result.actual[i],
                predicted: result.predicted[i]
            }));

            setBacktestResult({
                chartData,
                rmse: result.rmse,
                mape: result.mape,
                accuracy: result.accuracy
            });

        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const executeScenario = async () => {
        if (!selectedCode) return;
        setLoading(true);
        setError(null);
        try {
            // shock_factor = 1 + (percent/100) for multiplicative
            const shockFactor = 1 + (shockPercent / 100);

            const scenario = await runScenario(selectedCode, forecastPeriods, shockFactor, 'multiplicative', 'stress');

            // Extrair dados acumulados (Boca de Jacaré)
            const dates = Object.keys(scenario.cumulative_base || scenario.forecast || {});
            const hasCumulative = scenario.cumulative_base && scenario.cumulative_stressed;

            const scenarioData = dates.map(date => ({
                date,
                // Dados brutos (para referência)
                base_raw: scenario.forecast?.[date] || 0,
                stressed_raw: scenario.forecast_stress?.[date] || 0,
                // Dados acumulados (visualização principal)
                cumulative_base: hasCumulative ? scenario.cumulative_base[date] : 0,
                cumulative_stressed: hasCumulative ? scenario.cumulative_stressed[date] : 0,
                spread: hasCumulative ? scenario.spread_pp[date] : 0
            }));

            setScenarioResult(scenarioData);

        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- COMBINED CHART DATA FOR FAN CHART ---
    const getFanChartData = () => {
        if (!forecastResult || forecastResult.length === 0) return [];

        // Merge historical and forecast (historical is optional)
        const combined = [
            ...historicalData.map(d => ({ ...d, forecast: null, lower: null, upper: null })),
            ...forecastResult.map((d: any) => ({ ...d, value: null }))
        ];

        return combined;
    };

    // --- RENDERERS ---

    const renderSidebarBtn = (id: LabMode, icon: any, label: string, desc: string) => (
        <button
            onClick={() => setActiveMode(id)}
            className={`w-full text-left px-4 py-4 border-b border-zinc-800 transition-colors flex items-start gap-3 group ${activeMode === id ? 'bg-zinc-800/50' : 'hover:bg-zinc-900'}`}
        >
            <div className={`mt-0.5 p-1.5 rounded ${activeMode === id ? 'bg-blue-500 text-white' : 'bg-zinc-800 text-zinc-400 group-hover:text-zinc-200'}`}>
                {icon}
            </div>
            <div>
                <h4 className={`font-bold text-sm ${activeMode === id ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-200'}`}>{label}</h4>
                <p className="text-[10px] text-zinc-500 leading-tight mt-1">{desc}</p>
            </div>
        </button>
    );

    const renderIndicatorSelect = () => (
        <div className="flex flex-col gap-1.5 mb-4">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Série Temporal</label>
            <select
                className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-blue-500"
                value={selectedCode || ''}
                onChange={(e) => setSelectedCode(Number(e.target.value))}
            >
                <option value="">Selecione um Indicador...</option>
                {indicators.map((ind) => (
                    <option key={ind.code} value={ind.code}>
                        {ind.code} - {ind.label || ind.name || 'Indicador'}
                    </option>
                ))}
            </select>
        </div>
    );

    return (
        <div className="flex h-full bg-[#050505] text-zinc-300 font-sans overflow-hidden">
            {/* SIDEBAR */}
            <div className="w-64 border-r border-zinc-800 bg-[#09090b] flex flex-col flex-shrink-0">
                <div className="p-4 border-b border-zinc-800">
                    <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                        <TrendingUp className="text-blue-500" size={16} />
                        Quant Lab
                    </h2>
                    <p className="text-[10px] text-zinc-500 mt-1">Projeções & Validação v1.0</p>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {renderSidebarBtn('forecast', <TrendingUp size={16} />, 'Previsão ARIMA', 'Fan Chart com Intervalos de Confiança')}
                    {renderSidebarBtn('backtest', <Clock size={16} />, 'Backtesting', 'Validação Walk-Forward (RMSE/MAPE)')}
                    {renderSidebarBtn('scenario', <Sliders size={16} />, 'Cenários', 'Simulação de Choques Econômicos')}
                </div>

                {/* LEGEND GUIDE */}
                <div className="p-4 border-t border-zinc-800 bg-zinc-900/30">
                    <h3 className="text-[10px] font-bold text-zinc-500 uppercase mb-2">Legenda</h3>
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 text-[10px]">
                            <div className="w-3 h-0.5 bg-zinc-400"></div>
                            <span className="text-zinc-500">Histórico</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px]">
                            <div className="w-3 h-0.5 bg-blue-500"></div>
                            <span className="text-zinc-500">Previsão Central</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px]">
                            <div className="w-3 h-2 bg-blue-500/20 border border-blue-500/50"></div>
                            <span className="text-zinc-500">Intervalo 95%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* TOOLBAR */}
                <div className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-[#09090b]/50">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-blue-500">
                            {activeMode === 'forecast' && 'AUTO-ARIMA FORECASTING'}
                            {activeMode === 'backtest' && 'WALK-FORWARD VALIDATION'}
                            {activeMode === 'scenario' && 'STRESS SCENARIO ANALYSIS'}
                        </span>
                    </div>
                </div>

                {/* WORKSPACE */}
                <div className="flex-1 p-6 overflow-y-auto bg-[#050505] custom-scrollbar">
                    <div className="grid grid-cols-12 gap-6 items-start h-full">

                        {/* LEFT PANEL: CONFIG */}
                        <div className="col-span-3 bg-[#09090b] border border-zinc-800 rounded-lg p-5">
                            <h3 className="text-xs font-bold text-white mb-4 flex items-center gap-2">
                                <AlertCircle size={14} className="text-zinc-500" />
                                Parâmetros
                            </h3>

                            {renderIndicatorSelect()}

                            {activeMode === 'forecast' && (
                                <>
                                    <div className="flex flex-col gap-1.5 mb-6">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Horizonte de Previsão</label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={36}
                                            className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:border-blue-500"
                                            value={forecastPeriods}
                                            onChange={(e) => setForecastPeriods(Number(e.target.value))}
                                        />
                                        <span className="text-[9px] text-zinc-600">Meses à frente (max 36)</span>
                                    </div>
                                    <button
                                        onClick={executeForecast}
                                        disabled={loading || !selectedCode}
                                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold text-xs rounded transition-colors flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Processando...' : <><Play size={12} fill="white" /> Gerar Previsão</>}
                                    </button>
                                </>
                            )}

                            {activeMode === 'backtest' && (
                                <>
                                    <div className="flex flex-col gap-1.5 mb-6">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Período de Teste</label>
                                        <input
                                            type="number"
                                            min={6}
                                            max={24}
                                            className="bg-[#0f0f12] border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-300 focus:border-blue-500"
                                            value={backtestSize}
                                            onChange={(e) => setBacktestSize(Number(e.target.value))}
                                        />
                                        <span className="text-[9px] text-zinc-600">Últimos N meses para validar</span>
                                    </div>
                                    <button
                                        onClick={executeBacktest}
                                        disabled={loading || !selectedCode}
                                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold text-xs rounded transition-colors flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Validando...' : <><Clock size={12} /> Executar Backtest</>}
                                    </button>
                                </>
                            )}

                            {activeMode === 'scenario' && (
                                <>
                                    <div className="flex flex-col gap-1.5 mb-4">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Choque (%)</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="range"
                                                min={-50}
                                                max={50}
                                                step={5}
                                                className="flex-1 accent-blue-500"
                                                value={shockPercent}
                                                onChange={(e) => setShockPercent(Number(e.target.value))}
                                            />
                                            <span className={`w-14 text-center text-sm font-mono ${shockPercent >= 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                                {shockPercent >= 0 ? '+' : ''}{shockPercent}%
                                            </span>
                                        </div>
                                        <span className="text-[9px] text-zinc-600">Positivo = Choque Pessimista | Negativo = Otimista</span>
                                    </div>

                                    <div className="p-3 bg-zinc-900/50 rounded mb-4 border border-zinc-800">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Info size={12} className="text-zinc-500" />
                                            <span className="text-[10px] text-zinc-400 font-bold">Exemplos de Cenário</span>
                                        </div>
                                        <ul className="text-[9px] text-zinc-500 space-y-1 pl-4 list-disc">
                                            <li>Choque Fiscal: +10% a +20%</li>
                                            <li>Alta do Dólar: +5% a +15%</li>
                                            <li>Corte de Juros: -5% a -10%</li>
                                        </ul>
                                    </div>

                                    <button
                                        onClick={executeScenario}
                                        disabled={loading || !selectedCode}
                                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold text-xs rounded transition-colors flex justify-center items-center gap-2"
                                    >
                                        {loading ? 'Simulando...' : <><Sliders size={12} /> Simular Cenário</>}
                                    </button>
                                </>
                            )}
                        </div>

                        {/* RIGHT PANEL: RESULTS */}
                        <div className="col-span-9 flex flex-col gap-4">
                            {error && (
                                <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded text-rose-400 text-xs flex items-center gap-2">
                                    <AlertCircle size={16} /> {error}
                                </div>
                            )}

                            {/* OUTPUT AREA */}
                            <div className="bg-[#09090b] border border-zinc-800 rounded-lg p-1 min-h-[500px] relative">

                                {/* EMPTY STATE */}
                                {!forecastResult && !backtestResult && !scenarioResult && !loading && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-600">
                                        <BarChart2 size={48} className="opacity-20 mb-4" />
                                        <p className="text-xs font-mono">Selecione os parâmetros e execute a análise.</p>
                                    </div>
                                )}

                                {/* FORECAST FAN CHART */}
                                {activeMode === 'forecast' && forecastResult && (
                                    <div className="h-[500px] w-full p-4">
                                        <h4 className="text-sm font-bold text-white mb-2">Previsão Auto-ARIMA (Fan Chart)</h4>
                                        <p className="text-[10px] text-zinc-500 mb-4">Linha sólida = histórico | Pontilhada = previsão | Área = intervalo de confiança 95%</p>
                                        <ResponsiveContainer width="100%" height="90%">
                                            <ComposedChart data={getFanChartData()}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#555" minTickGap={40} />
                                                <YAxis stroke="#3b82f6" fontSize={10} />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Legend />

                                                {/* Confidence Interval Area */}
                                                <Area
                                                    type="monotone"
                                                    dataKey="upper"
                                                    stroke="none"
                                                    fill="#3b82f6"
                                                    fillOpacity={0.1}
                                                    name="Limite Superior"
                                                />
                                                <Area
                                                    type="monotone"
                                                    dataKey="lower"
                                                    stroke="none"
                                                    fill="#050505"
                                                    fillOpacity={1}
                                                    name="Limite Inferior"
                                                />

                                                {/* Historical Line */}
                                                <Line
                                                    type="monotone"
                                                    dataKey="value"
                                                    stroke="#71717a"
                                                    strokeWidth={2}
                                                    dot={false}
                                                    name="Histórico"
                                                />

                                                {/* Forecast Line */}
                                                <Line
                                                    type="monotone"
                                                    dataKey="forecast"
                                                    stroke="#3b82f6"
                                                    strokeWidth={2}
                                                    strokeDasharray="5 5"
                                                    dot={false}
                                                    name="Previsão Central"
                                                />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                                {/* BACKTEST RESULTS */}
                                {activeMode === 'backtest' && backtestResult && (
                                    <div className="p-4">
                                        <h4 className="text-sm font-bold text-white mb-4">Resultado do Backtest</h4>

                                        {/* METRICS CARDS */}
                                        <div className="grid grid-cols-3 gap-4 mb-6">
                                            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded text-center">
                                                <span className="text-[10px] text-zinc-500 uppercase font-bold">RMSE</span>
                                                <div className="text-2xl font-mono text-white mt-1">{backtestResult.rmse?.toFixed(3)}</div>
                                                <span className="text-[9px] text-zinc-600">Erro Quadrático Médio</span>
                                            </div>
                                            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded text-center">
                                                <span className="text-[10px] text-zinc-500 uppercase font-bold">MAPE</span>
                                                <div className="text-2xl font-mono text-white mt-1">{backtestResult.mape?.toFixed(2)}%</div>
                                                <span className="text-[9px] text-zinc-600">Erro Percentual Médio</span>
                                            </div>
                                            <div className={`border p-4 rounded text-center ${backtestResult.accuracy >= 90 ? 'bg-emerald-500/10 border-emerald-500/30' : backtestResult.accuracy >= 80 ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-rose-500/10 border-rose-500/30'}`}>
                                                <span className="text-[10px] text-zinc-500 uppercase font-bold">Precisão</span>
                                                <div className={`text-2xl font-mono mt-1 ${backtestResult.accuracy >= 90 ? 'text-emerald-400' : backtestResult.accuracy >= 80 ? 'text-yellow-400' : 'text-rose-400'}`}>
                                                    {backtestResult.accuracy?.toFixed(1)}%
                                                </div>
                                                <span className="text-[9px] text-zinc-600">100 - MAPE</span>
                                            </div>
                                        </div>

                                        {/* COMPARISON CHART */}
                                        <div className="h-[350px]">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <ComposedChart data={backtestResult.chartData}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#555" />
                                                    <YAxis stroke="#666" fontSize={10} />
                                                    <Tooltip
                                                        contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    />
                                                    <Legend />
                                                    <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2} dot={true} name="Real" />
                                                    <Line type="monotone" dataKey="predicted" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={true} name="Previsto" />
                                                </ComposedChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                )}

                                {/* SCENARIO RESULTS - BOCA DE JACARÉ */}
                                {activeMode === 'scenario' && scenarioResult && (
                                    <div className="h-[500px] w-full p-4">
                                        <h4 className="text-sm font-bold text-white mb-2">Impacto Acumulado - "Boca de Jacaré"</h4>
                                        <p className="text-[10px] text-zinc-500 mb-2">Visualiza como pequenos choques mensais se amplificam exponencialmente ao longo do tempo</p>
                                        <div className="flex gap-4 mb-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-0.5 bg-blue-500"></div>
                                                <span className="text-[10px] text-zinc-400">Cenário Base (Acumulado)</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-0.5 bg-rose-500"></div>
                                                <span className="text-[10px] text-zinc-400">Cenário Estressado ({shockPercent >= 0 ? '+' : ''}{shockPercent}%)</span>
                                            </div>
                                            {scenarioResult.length > 0 && (
                                                <div className="ml-auto bg-zinc-900 px-3 py-1 rounded border border-zinc-700">
                                                    <span className="text-[10px] text-zinc-500">Spread Final: </span>
                                                    <span className={`text-xs font-mono font-bold ${scenarioResult[scenarioResult.length - 1]?.spread >= 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                                        {scenarioResult[scenarioResult.length - 1]?.spread?.toFixed(2)} p.p.
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <ResponsiveContainer width="100%" height="85%">
                                            <ComposedChart data={scenarioResult}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#555" minTickGap={40} />
                                                <YAxis
                                                    stroke="#666"
                                                    fontSize={10}
                                                    label={{ value: 'Variação Acumulada (%)', angle: -90, position: 'insideLeft', fill: '#666', fontSize: 10 }}
                                                />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', fontSize: '12px' }}
                                                    formatter={(value: any, name: string) => {
                                                        if (name === 'Base Acumulado') return [`${value?.toFixed(2)}%`, 'Base'];
                                                        if (name === 'Estressado Acumulado') return [`${value?.toFixed(2)}%`, 'Estressado'];
                                                        return [value, name];
                                                    }}
                                                    labelFormatter={(label) => `Período: ${label}`}
                                                />
                                                <Legend />
                                                <ReferenceLine y={0} stroke="#444" strokeDasharray="3 3" />

                                                {/* Area between lines for emphasis */}
                                                <Area
                                                    type="monotone"
                                                    dataKey="cumulative_stressed"
                                                    stroke="none"
                                                    fill="#ef4444"
                                                    fillOpacity={0.1}
                                                    name="Área de Risco"
                                                />

                                                {/* Base Forecast Line */}
                                                <Line
                                                    type="monotone"
                                                    dataKey="cumulative_base"
                                                    stroke="#3b82f6"
                                                    strokeWidth={3}
                                                    dot={{ fill: '#3b82f6', r: 4 }}
                                                    name="Base Acumulado"
                                                />

                                                {/* Stressed Forecast Line */}
                                                <Line
                                                    type="monotone"
                                                    dataKey="cumulative_stressed"
                                                    stroke="#ef4444"
                                                    strokeWidth={3}
                                                    dot={{ fill: '#ef4444', r: 4 }}
                                                    name="Estressado Acumulado"
                                                />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
