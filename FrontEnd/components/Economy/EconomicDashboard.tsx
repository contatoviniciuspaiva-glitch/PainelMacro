
import React, { useEffect, useState } from 'react';
import { fetchIndicatorData } from '../../services/api';
import {
    TrendingUp, TrendingDown, Activity, Landmark, Scale,
    Thermometer, Gauge, Minus, Globe, Briefcase,
    CreditCard, DollarSign, Flag, ArrowRight, BarChart3, AlertTriangle, PenTool, Calculator, LineChart
} from 'lucide-react';
import { MacroIndicator } from '../../config/indicators';
import { MarketSignals } from './MarketSignals';
import { Zap, Wallet } from 'lucide-react';

interface DashboardProps {
    onSelectIndicator: (indicator: Partial<MacroIndicator>) => void;
    onNavigate: (view: 'projection' | 'terminal' | 'alphahunter' | 'portfolio') => void;
}

// Estrutura de dados
interface MacroData {
    // Coluna 1: Custo & Moeda
    ipca12m: number;
    ipcaMensal: number;
    ipcaServicos12m: number;
    selic: number;
    juroReal: number;
    transacoesCorrentes: number; // USD
    idp12m: number; // USD
    reservas: number; // USD

    // Coluna 2: Atividade
    ibcBrVal: number;
    ibcBrMom: number;
    desemprego: number;
    varejoAmpliadoYoy: number;
    servicosYoy: number;

    // Coluna 3: Fiscal & Crédito
    dividaBruta: number;
    primario12m: number; // % PIB
    inadimplencia: number;
    concessoesCredito: number; // Var YoY ou Mensal
}

export const EconomicDashboard: React.FC<DashboardProps> = ({ onSelectIndicator, onNavigate }) => {
    const [data, setData] = useState<MacroData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDashboard = async () => {
            setLoading(true);
            try {
                // Fetch Paralelo Otimizado
                const [
                    ipca, ipcaServicos, selic,
                    transacoes, idp, reservas,
                    ibc, desemprego, varejo, servicos,
                    divida, primario, inadimplencia, concessoes
                ] = await Promise.all([
                    // Col 1
                    fetchIndicatorData(433, 'mensal'),   // IPCA
                    fetchIndicatorData(10844, 'mensal'), // IPCA Serviços
                    fetchIndicatorData(4189, 'mensal'),  // Selic
                    fetchIndicatorData(22701, 'mensal'), // Transações Correntes
                    fetchIndicatorData(22885, 'mensal'), // IDP
                    fetchIndicatorData(3546, 'mensal'),  // Reservas Int.

                    // Col 2
                    fetchIndicatorData(24363, 'mensal'), // IBC-Br Dessazonalizado
                    fetchIndicatorData(24369, 'mensal'), // Desemprego
                    fetchIndicatorData(28473, 'mensal'), // Varejo Ampliado (Índice)
                    fetchIndicatorData(28485, 'mensal'), // Serviços (Índice)

                    // Col 3
                    fetchIndicatorData(13762, 'mensal'), // Dívida Bruta %
                    fetchIndicatorData(5793, 'mensal'),  // Primário % PIB
                    fetchIndicatorData(21082, 'mensal'), // Inadimplência PF
                    fetchIndicatorData(20631, 'mensal')  // Concessões Totais
                ]);

                // --- HELPER: Calc Accum 12m ---
                const calc12m = (series: any[]) => {
                    if (!series || series.length < 12) return 0;
                    const last12 = series.slice(-12);
                    return ((last12.reduce((acc, curr) => acc * (1 + (curr.value / 100)), 1) - 1) * 100);
                };

                // --- HELPER: Get Last ---
                const getLast = (series: any[]) => series && series.length > 0 ? series[series.length - 1].value : 0;

                // --- HELPER: Calc YoY (Growth) ---
                const calcYoY = (series: any[]) => {
                    if (!series || series.length < 13) return 0;
                    const current = series[series.length - 1].value;
                    const lastYear = series[series.length - 13].value;
                    return ((current / lastYear) - 1) * 100;
                };

                // --- HELPER: Calc MoM (Growth) ---
                const calcMoM = (series: any[]) => {
                    if (!series || series.length < 2) return 0;
                    const current = series[series.length - 1].value;
                    const prev = series[series.length - 2].value;
                    return ((current / prev) - 1) * 100;
                };

                // --- HELPER: Sum 12m (Absolute) ---
                const sum12m = (series: any[]) => {
                    if (!series || series.length < 12) return 0;
                    return series.slice(-12).reduce((acc, curr) => acc + curr.value, 0);
                }

                // Processamento
                const ipcaVal12m = calc12m(ipca);
                const selicVal = getLast(selic);
                const juroRealVal = (((1 + (selicVal / 100)) / (1 + (ipcaVal12m / 100))) - 1) * 100;

                setData({
                    // Col 1
                    ipca12m: ipcaVal12m,
                    ipcaMensal: getLast(ipca),
                    ipcaServicos12m: calc12m(ipcaServicos),
                    selic: selicVal,
                    juroReal: juroRealVal,
                    transacoesCorrentes: sum12m(transacoes), // Acumulado 12m USD
                    idp12m: sum12m(idp), // Acumulado 12m USD
                    reservas: getLast(reservas), // Estoque

                    // Col 2
                    ibcBrVal: getLast(ibc),
                    ibcBrMom: calcMoM(ibc),
                    desemprego: getLast(desemprego),
                    varejoAmpliadoYoy: calcYoY(varejo),
                    servicosYoy: calcYoY(servicos),

                    // Col 3
                    dividaBruta: getLast(divida),
                    primario12m: getLast(primario),
                    inadimplencia: getLast(inadimplencia),
                    concessoesCredito: calcYoY(concessoes) // Crescimento da concessão
                });

            } catch (e) {
                console.error("Erro dashboard", e);
            } finally {
                setLoading(false);
            }
        };
        loadDashboard();
    }, []);

    // --- COMPONENTES VISUAIS BLOOMBERG STYLE ---

    // 1. Linha de Tabela "Terminal"
    const TerminalRow = ({ label, value, unit = "", subtext, trend, onClick, highlight = false, colorOverride }: any) => {
        // Lógica de Cor: Se colorOverride existir, usa. Senão, calcula baseado em trend. Se não tiver trend, usa branco.
        let valColor = "text-zinc-200";
        if (colorOverride) valColor = colorOverride;
        else if (trend !== undefined) {
            valColor = trend > 0 ? "text-emerald-500" : trend < 0 ? "text-rose-500" : "text-zinc-400";
        }

        return (
            <div
                onClick={onClick}
                className={`
                    flex items-center justify-between py-2 px-3 border-b border-zinc-800/60 
                    hover:bg-zinc-800/40 cursor-pointer group transition-all
                    ${highlight ? 'bg-zinc-900/30' : ''}
                `}
            >
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        {highlight && <div className="w-1 h-1 bg-emerald-500 rounded-full"></div>}
                        <span className={`text-[10px] font-bold uppercase tracking-wider group-hover:text-white transition-colors ${highlight ? 'text-zinc-100' : 'text-zinc-400'}`}>
                            {label}
                        </span>
                    </div>
                    {subtext && <span className="text-[9px] text-zinc-600 font-medium mt-0.5">{subtext}</span>}
                </div>

                <div className="text-right">
                    <span className={`text-sm font-mono font-bold tracking-tight ${valColor}`}>
                        {loading ? "..." : value}{unit}
                    </span>
                </div>
            </div>
        );
    };

    // 2. Section Wrapper
    const SectionPanel = ({ title, icon, children, borderColor = "border-zinc-700" }: any) => (
        <div className={`bg-[#050505] border border-zinc-800 border-t-2 ${borderColor} rounded-sm flex flex-col shadow-lg h-full`}>
            <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900/20 flex items-center gap-2">
                {icon}
                <h3 className="text-[10px] font-black text-zinc-300 uppercase tracking-[0.15em]">{title}</h3>
            </div>
            <div className="flex-1 flex flex-col">
                {children}
            </div>
        </div>
    );

    // 3. Highlight Card (Topo)
    const HighlightCard = ({ label, value, unit, change, icon, color }: any) => (
        <div className="bg-[#09090b] border border-zinc-800 p-4 rounded-sm flex flex-col justify-between h-24 hover:border-zinc-700 transition-colors cursor-default relative overflow-hidden group">
            <div className={`absolute top-0 right-0 w-16 h-16 opacity-5 -mr-4 -mt-4 rounded-full ${color}`}></div>
            <div className="flex items-center gap-2 mb-2 z-10">
                <div className={`p-1 rounded bg-zinc-900/80 border border-zinc-800 ${color.replace('bg-', 'text-')}`}>
                    {icon}
                </div>
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{label}</span>
            </div>
            <div className="z-10">
                <span className="text-3xl font-mono font-bold text-white tracking-tighter leading-none block">
                    {loading ? "..." : value}<span className="text-sm text-zinc-500 ml-1">{unit}</span>
                </span>
                {change && (
                    <span className={`text-[9px] font-bold mt-1 block ${change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {change > 0 ? '+' : ''}{change}% (12m)
                    </span>
                )}
            </div>
        </div>
    );

    const formatBRL = (val: number) => val?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', notation: "compact" });
    const formatUSD = (val: number) => val?.toLocaleString('en-US', { style: 'currency', currency: 'USD', notation: "compact" });

    return (
        <div className="h-full overflow-y-auto custom-scrollbar p-6 bg-[#09090b] text-zinc-300 font-sans">
            <div className="max-w-[1800px] mx-auto pb-12 space-y-6">

                {/* --- HEADER PANORAMA --- */}
                <div className="flex flex-col md:flex-row items-end justify-between border-b border-zinc-800 pb-4 mb-2 gap-4">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <Flag className="text-emerald-500 fill-emerald-500/10" size={28} />
                            <h1 className="text-3xl font-black text-white uppercase tracking-tighter italic">
                                Panorama <span className="text-emerald-500">Brasil</span>
                            </h1>
                        </div>
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest pl-1">
                            Terminal Macroeconômico • Dados Oficiais (BCB/IBGE)
                        </p>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-mono font-bold bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-800">
                        <span className="flex items-center gap-1.5 text-emerald-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> SYSTEM ONLINE
                        </span>
                        <span className="text-zinc-600">|</span>
                        <span className="text-zinc-400">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}</span>
                    </div>
                </div>

                {/* --- HEAD-UP DISPLAY - MARKET SIGNALS --- */}
                <MarketSignals />

                {/* --- TOP HIGHLIGHTS --- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <HighlightCard
                        label="Taxa Selic"
                        value={data?.selic.toFixed(2)} unit="%"
                        icon={<Scale size={14} />}
                        color="bg-blue-500"
                    />
                    <HighlightCard
                        label="IPCA (12 Meses)"
                        value={data?.ipca12m.toFixed(2)} unit="%"
                        icon={<Thermometer size={14} />}
                        color={data?.ipca12m > 4.5 ? "bg-rose-500" : "bg-emerald-500"}
                    />
                    <HighlightCard
                        label="PIB (IBC-Br)"
                        value={data?.ibcBrVal.toFixed(1)} unit="pts"
                        icon={<BarChart3 size={14} />}
                        color="bg-amber-500"
                        change={null}
                    />
                    <HighlightCard
                        label="Dívida/PIB"
                        value={data?.dividaBruta.toFixed(1)} unit="%"
                        icon={<Landmark size={14} />}
                        color={data?.dividaBruta > 80 ? "bg-rose-500" : "bg-zinc-500"}
                    />
                </div>

                {/* --- MAIN GRID (3 COLUNAS) --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-auto">

                    {/* COL 1: PREÇOS & JUROS */}
                    <SectionPanel title="Política Monetária & Preços" icon={<Thermometer size={12} className="text-rose-500" />} borderColor="border-t-rose-500">
                        <TerminalRow
                            label="IPCA (Oficial)"
                            value={data?.ipca12m.toFixed(2)} unit="%"
                            subtext="Meta: 3.00% (+/- 1.5)"
                            colorOverride={data?.ipca12m > 4.5 ? "text-rose-500" : "text-emerald-500"}
                            highlight
                            onClick={() => onSelectIndicator({ code: 433, label: 'IPCA', defaultView: 'YOY' })}
                        />
                        <TerminalRow
                            label="IPCA Serviços"
                            value={data?.ipcaServicos12m.toFixed(2)} unit="%"
                            subtext="Inflação Inercial"
                            colorOverride="text-amber-500"
                            onClick={() => onSelectIndicator({ code: 10843, label: 'IPCA Serviços', defaultView: 'YOY' })}
                        />
                        <TerminalRow
                            label="Taxa Selic Meta"
                            value={data?.selic.toFixed(2)} unit="%"
                            subtext="Custo do Dinheiro"
                            colorOverride="text-blue-400"
                            onClick={() => onSelectIndicator({ code: 4189, label: 'Selic Meta', defaultView: 'MENSAL' })}
                        />
                        <div className="px-3 py-3 mt-2 bg-zinc-900/30 border-t border-zinc-800">
                            <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold text-zinc-500 uppercase">Juro Real (Ex-Post)</span>
                                <span className="text-xl font-mono font-bold text-emerald-400">~{data?.juroReal.toFixed(2)}%</span>
                            </div>
                            <div className="w-full h-1 bg-zinc-800 rounded-full mt-2 overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${Math.min(Math.max(data?.juroReal || 0, 0) * 10, 100)}%` }}></div>
                            </div>
                        </div>
                    </SectionPanel>

                    {/* COL 2: ATIVIDADE REAL */}
                    <SectionPanel title="Atividade Econômica Real" icon={<Gauge size={12} className="text-amber-500" />} borderColor="border-t-amber-500">
                        <TerminalRow
                            label="IBC-Br (Dessazonalizado)"
                            value={data?.ibcBrVal.toFixed(1)} unit=" pts"
                            trend={data?.ibcBrMom}
                            subtext={`Variação Mensal: ${data?.ibcBrMom > 0 ? '+' : ''}${data?.ibcBrMom.toFixed(2)}%`}
                            highlight
                            onClick={() => onSelectIndicator({ code: 24363, label: 'IBC-Br', defaultView: 'MENSAL' })}
                        />
                        <TerminalRow
                            label="Taxa de Desemprego"
                            value={data?.desemprego.toFixed(1)} unit="%"
                            subtext="PNAD Contínua"
                            colorOverride={data?.desemprego > 9 ? "text-amber-500" : "text-emerald-500"} // Menor melhor
                            onClick={() => onSelectIndicator({ code: 24369, label: 'Desemprego', defaultView: 'MENSAL' })}
                        />
                        <TerminalRow
                            label="Vendas Varejo Ampliado"
                            value={data?.varejoAmpliadoYoy > 0 ? `+${data?.varejoAmpliadoYoy.toFixed(1)}` : data?.varejoAmpliadoYoy.toFixed(1)} unit="%"
                            subtext="Variação Anual (YoY)"
                            trend={data?.varejoAmpliadoYoy}
                            onClick={() => onSelectIndicator({ code: 28473, label: 'Varejo Ampliado', defaultView: 'YOY' })}
                        />
                        <TerminalRow
                            label="Volume de Serviços"
                            value={data?.servicosYoy > 0 ? `+${data?.servicosYoy.toFixed(1)}` : data?.servicosYoy.toFixed(1)} unit="%"
                            subtext="Variação Anual (YoY)"
                            trend={data?.servicosYoy}
                            onClick={() => onSelectIndicator({ code: 28485, label: 'Volume de Serviços', defaultView: 'YOY' })}
                        />
                    </SectionPanel>

                    {/* COL 3: CONTAS NACIONAIS (Fiscal & Externo) */}
                    <SectionPanel title="Contas Nacionais & Risco" icon={<Landmark size={12} className="text-blue-500" />} borderColor="border-t-blue-500">
                        <TerminalRow
                            label="Dívida Bruta / PIB"
                            value={data?.dividaBruta.toFixed(1)} unit="%"
                            subtext="Solvência Soberana"
                            colorOverride={data?.dividaBruta > 78 ? "text-rose-500" : "text-zinc-300"}
                            highlight
                            onClick={() => onSelectIndicator({ code: 13762, label: 'Dívida Bruta', defaultView: 'MENSAL' })}
                        />
                        <TerminalRow
                            label="Resultado Primário (12m)"
                            value={data?.primario12m.toFixed(2)} unit="%"
                            subtext="Necessidade de Financiamento"
                            colorOverride={data?.primario12m >= 0 ? "text-emerald-500" : "text-rose-500"}
                            onClick={() => onSelectIndicator({ code: 5793, label: 'Resultado Primário', defaultView: 'MENSAL' })}
                        />
                        <div className="border-t border-zinc-800 my-1"></div>
                        <TerminalRow
                            label="Transações Correntes"
                            value={formatUSD(data?.transacoesCorrentes || 0)}
                            subtext="Fluxo de Dólares (12m)"
                            colorOverride={(data?.transacoesCorrentes || 0) >= 0 ? "text-emerald-500" : "text-rose-500"}
                            onClick={() => onSelectIndicator({ code: 22701, label: 'Transações Correntes', defaultView: '12M' })}
                        />
                        <TerminalRow
                            label="Inadimplência PF"
                            value={data?.inadimplencia.toFixed(1)} unit="%"
                            subtext="Risco de Crédito"
                            colorOverride={data?.inadimplencia > 4 ? "text-rose-500" : "text-zinc-300"}
                            onClick={() => onSelectIndicator({ code: 21082, label: 'Inadimplência PF', defaultView: 'MENSAL' })}
                        />
                    </SectionPanel>

                </div>

                {/* --- FERRAMENTAS AVANÇADAS --- */}
                <div>
                    <div className="flex items-center gap-2 mb-4 border-b border-zinc-800 pb-2">
                        <PenTool className="text-purple-500" size={18} />
                        <h3 className="text-sm font-bold text-zinc-200 uppercase tracking-widest">Ferramentas Avançadas</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                        {/* Botão Terminal PRO */}
                        <div
                            onClick={() => onNavigate('terminal')}
                            className="bg-[#0f0f11] border border-zinc-800 hover:border-blue-500 p-6 rounded-lg cursor-pointer group transition-all flex flex-col"
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                                    <LineChart size={24} />
                                </div>
                                <h4 className="text-white font-bold text-lg">Terminal PRO</h4>
                            </div>
                            <p className="text-zinc-500 text-xs">Análise técnica avançada com ferramentas de desenho.</p>
                        </div>

                        {/* Botão Projections */}
                        <div
                            onClick={() => onNavigate('projection')}
                            className="bg-[#0f0f11] border border-zinc-800 hover:border-emerald-500 p-6 rounded-lg cursor-pointer group transition-all flex flex-col"
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                                    <Calculator size={24} />
                                </div>
                                <h4 className="text-white font-bold text-lg">Projeções</h4>
                            </div>
                            <p className="text-zinc-500 text-xs">Estime cenários futuros com modelos econométricos.</p>
                        </div>

                        {/* Botão Alpha Hunter */}
                        <div
                            onClick={() => onNavigate('alphahunter')}
                            className="bg-[#0f0f11] border border-zinc-800 hover:border-amber-500 p-6 rounded-lg cursor-pointer group transition-all flex flex-col"
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                                    <Zap size={24} />
                                </div>
                                <h4 className="text-white font-bold text-lg">Alpha Hunter</h4>
                            </div>
                            <p className="text-zinc-500 text-xs">Encontre correlações entre seu CSV e dados macro.</p>
                        </div>

                        {/* Botão Efeito no Bolso */}
                        <div
                            onClick={() => onNavigate('portfolio')}
                            className="bg-[#0f0f11] border border-zinc-800 hover:border-purple-500 p-6 rounded-lg cursor-pointer group transition-all flex flex-col"
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                                    <Wallet size={24} />
                                </div>
                                <h4 className="text-white font-bold text-lg">Efeito no Bolso</h4>
                            </div>
                            <p className="text-zinc-500 text-xs">Simule impactos de choques macro na sua carteira.</p>
                        </div>

                    </div>
                </div>

                {/* --- FOOTER INFO --- */}
                <div className="flex items-center justify-between pt-6 border-t border-zinc-900 text-[10px] text-zinc-600 font-mono">
                    <div className="flex gap-4">
                        <span>FONTE: BACEN / IBGE / FGV</span>
                        <span>DELAY: D+1 (DIAS ÚTEIS)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <AlertTriangle size={10} className="text-amber-500" />
                        <span>DADOS SUJEITOS A REVISÃO</span>
                    </div>
                </div>

            </div>
        </div>
    );
};
