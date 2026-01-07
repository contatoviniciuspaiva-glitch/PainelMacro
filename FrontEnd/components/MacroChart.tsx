/**
 * ==============================================================================
 * MACROCHART.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the COMPONENTS module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to MacroChart.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2, TrendingUp, TrendingDown } from 'lucide-react';

// Configuração da API (Pega do .env ou usa fallback)
const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:10000";

interface MacroChartProps {
  code: number;
  title: string;
  color?: string;
}

const MacroChart: React.FC<MacroChartProps> = ({ code, title, color = "#F0B90B" }) => {
  // --- ESTADOS ---
  const [data, setData] = useState<any[]>([]);
  const [meta, setMeta] = useState({ unidade: '', valor_atual: 0, variacao: 0 });
  const [loading, setLoading] = useState(true);

  // Filtros padrão: 1 Ano de dados, Agrupamento Mensal
  const [periodo, setPeriodo] = useState('1y');
  const [agrupamento, setAgrupamento] = useState('M');

  // --- BUSCA DE DADOS ---
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Monta a URL dinâmica
        const url = `${API_BASE}/api/indicadores?code=${code}&periodo=${periodo}&agrupamento=${agrupamento}`;
        const res = await fetch(url, {
          headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });
        const json = await res.json();

        if (json.status === 'success') {
          setData(json.data);

          // Lógica simples para pegar o último valor e unidade
          if (json.data.length > 0) {
            const ultimo = json.data[json.data.length - 1];
            const penultimo = json.data.length > 1 ? json.data[json.data.length - 2] : ultimo;

            setMeta({
              unidade: ultimo.unidade || '',
              valor_atual: ultimo.valor,
              variacao: ultimo.valor - penultimo.valor // Simples variação nominal
            });
          }
        }
      } catch (error) {
        console.error("Erro ao buscar dados:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [code, periodo, agrupamento]); // Recarrega sempre que mudar filtro ou código

  // --- FORMATADORES ---
  const formatCurrency = (val: number) => {
    if (meta.unidade === '%') return `${val.toFixed(2)}%`;
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    // Formata data baseado no agrupamento (ex: Jan/23 ou 2023)
    if (agrupamento === 'Y') return date.getFullYear().toString();
    return date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
  };

  // --- RENDERIZAÇÃO ---
  return (
    <div className="bg-[#121212] border border-[#333] rounded-lg p-5 w-full h-[450px] flex flex-col shadow-lg font-sans text-[#e0e0e0] transition-colors hover:border-[#444]">
      {/* 1. CABEÇALHO (Título e Valor Grande) */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-sm uppercase tracking-widest text-[#888] m-0 font-semibold">{title}</h3>
          <div className="flex items-baseline gap-2.5 mt-1.5">
            <span className="text-3xl font-bold text-white font-mono">
              {loading ? "..." : formatCurrency(meta.valor_atual)}
            </span>
            {/* Seta de Variação */}
            {!loading && (
              <span className={`flex items-center text-sm font-semibold px-1.5 py-0.5 rounded ${meta.variacao >= 0 ? 'text-[#00e676] bg-[rgba(0,230,118,0.1)]' : 'text-[#ff5252] bg-[rgba(255,82,82,0.1)]'}`}>
                {meta.variacao >= 0 ? <TrendingUp size={16} className="mr-1" /> : <TrendingDown size={16} className="mr-1" />}
                {Math.abs(meta.variacao).toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Loader no topo direito */}
        {loading && <Loader2 className="animate-spin text-[#F0B90B]" size={20} />}
      </div>

      {/* 2. BARRA DE FERRAMENTAS (Botões de Filtro) */}
      <div className="flex justify-between border-b border-[#333] pb-2 mb-4">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[#666] uppercase mr-1 font-bold">Agrupar:</span>
          {['M', 'Q', 'Y'].map((opt) => (
            <button
              key={opt}
              className={`bg-transparent border border-transparent px-2 py-1 text-xs rounded transition-colors ${agrupamento === opt ? 'bg-[#333] text-[#F0B90B] font-semibold border-[#444]' : 'text-[#888] hover:text-white hover:bg-[#222]'}`}
              onClick={() => setAgrupamento(opt)}
            >
              {opt === 'M' ? 'Mensal' : opt === 'Q' ? 'Trimestral' : 'Anual'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[#666] uppercase mr-1 font-bold">Período:</span>
          {['1y', '5y', 'all'].map((opt) => (
            <button
              key={opt}
              className={`bg-transparent border border-transparent px-2 py-1 text-xs rounded transition-colors ${periodo === opt ? 'bg-[#333] text-[#F0B90B] font-semibold border-[#444]' : 'text-[#888] hover:text-white hover:bg-[#222]'}`}
              onClick={() => setPeriodo(opt)}
            >
              {opt === '1y' ? '1A' : opt === '5y' ? '5A' : 'MAX'}
            </button>
          ))}
        </div>
      </div>

      {/* 3. GRÁFICO (Área Visual) */}
      <div className="flex-grow min-h-0 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`gradient-${code}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
            <XAxis
              dataKey="data"
              tickFormatter={formatDate}
              stroke="#666"
              tick={{ fill: '#888', fontSize: 10 }}
              minTickGap={30}
              axisLine={{ stroke: '#444' }}
              tickLine={{ stroke: '#444' }}
            />
            <YAxis
              stroke="#666"
              tickFormatter={(val) => val.toFixed(1)}
              tick={{ fill: '#888', fontSize: 10 }}
              domain={['auto', 'auto']} // Ajusta escala automaticamente
              axisLine={false}
              tickLine={false}
              width={35}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e1e1e', borderColor: '#333', color: '#fff', fontSize: '12px', borderRadius: '4px' }}
              itemStyle={{ color: color }}
              formatter={(value: any) => [formatCurrency(value), title]}
              labelFormatter={formatDate}
            />
            <Area
              type="monotone"
              dataKey="valor"
              stroke={color}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#gradient-${code})`}
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default MacroChart;
