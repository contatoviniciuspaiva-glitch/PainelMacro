/**
 * ==============================================================================
 * TYPES.TS - DEFINIÇÃO DE INTERFACES TYPESCRIPT DO PAINEL MACRO
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Este arquivo centraliza todas as interfaces TypeScript usadas na aplicação.
 * Define contratos de dados para API, componentes e estado da aplicação.
 * 
 * INTERFACES PRINCIPAIS:
 * ----------------------
 * NewsItem         - Item de notícia (título, fonte, timestamp)
 * CalendarEvent    - Evento do calendário econômico
 * FedData          - Dados do radar do Federal Reserve
 * Asset            - Ativo financeiro (preço, variação, ticker)
 * MarketSummary    - Resumo do mercado (cotações, mood, curva juros)
 * EconomicData     - Dados econômicos (series_code, value, mom, yoy, etc.)
 * EconomicIndicator- Indicador econômico com metadata
 * 
 * CATEGORIAS:
 * -----------
 * - Mercado: Asset, MarketTicker, MarketOverview, MarketMood
 * - Economia: EconomicData, EconomicIndicator, CalendarEvent
 * - Produtos: Product, FundDetails
 * - Gráficos: CandleData, AssetDetail
 * 
 * MANUTENÇÃO:
 * -----------
 * 1. NOVO TIPO: Adicionar interface e exportar
 * 2. NOVO CAMPO: Adicionar ao interface correspondente
 * 3. TIPO OPCIONAL: Usar "?" após o nome do campo (ex: campo?: string)
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-02
 * ==============================================================================
 */

export interface NewsItem {
  id: string;
  time: string;
  timestamp: number;
  source: string;
  headline: string;
  url: string;
  category?: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
}

export interface CalendarEvent {
  Date: string;
  Time: string;
  Currency: string;
  Impact: 'High' | 'Medium' | 'Low' | string;
  Event: string;
  Actual: string;
  Forecast: string;
  Previous: string;
}

export interface FedData {
  sucesso: boolean;
  ultima_atualizacao: string;
  contrato_futuro?: string;
  ano_referencia?: number;
  taxa_atual_banda: string;
  taxa_precificada_banda: string;
  quant_movimento: string;
  movimento_pontos?: string;
  sinal: string;
  tarja_sinal: string;
  probabilidade?: string;
  preco_zqz?: string;
  taxa_effr_base?: string;
  taxa_implicta_raw?: string;
  taxa_atual_ref?: string;
  intervalo_estimado?: string;
  expectativa_movimento?: string;
  cenario_predominante?: string;
}

export interface CurveStatus {
  status: string;
  color_code: string;
  spread: string;
  us10y?: number;
  us2y?: number;
}

export interface Asset {
  ticker: string;
  name: string;
  price: number;
  change: number;
  chg_pct: number;
  updated: string;
  status?: 'live' | 'delayed' | 'closed';
  // Novos campos estatísticos
  z_score_3m?: number;
  mom?: number;
  yoy?: number;
}

export interface MarketMood {
  score: number;
  label: 'Risk-On' | 'Risk-Off' | 'Neutro';
  drivers: {
    name: string;
    contribution: number;
  }[];
}

export interface MarketSummary {
  timestamp: string;
  sentiment?: 'risk-on' | 'risk-off' | 'neutral' | string;
  calendar?: CalendarEvent[];
  curve_status?: CurveStatus;
  mood: MarketMood;
  blocks: {
    headline: Asset[];
    treasuries: Asset[];
    br_rf: Asset[];
    br_setores: Asset[];
    us_setores: Asset[];
    comparativos: Asset[];
    fatores: Asset[];
    fx: Asset[];
    commodities: Asset[];
    crypto: Asset[];
    futuros: Asset[];
    risk_indexes: Asset[];
  };
}

export interface MorningCallData {
  titulo: string;
  data: string;
  html_content: string;
}

export interface MarketTicker {
  symbol: string;
  name: string;
  value: string;
  change: number;
}

export interface USMarketData {
  indices: MarketTicker[];
  futures: MarketTicker[];
  treasurys: MarketTicker[];
  sectors: MarketTicker[];
}

export interface MarketOverview {
  usa: USMarketData;
  brazil: MarketTicker[];
  world: MarketTicker[];
}

export interface InterestRateMonitor {
  taxa_atual: string;
  intervalo_estimado: string;
  sinal: 'Corte' | 'Aumento' | 'Manutenção';
  movimento: string;
  contrato: string;
  lastUpdate: string;
  fedData?: FedData;
}

export interface Product {
  id: string;
  asset: string;
  issuer: string;
  rate: string;
  rateType: 'PRE' | 'POS' | 'IPCA';
  maturity: string;
  minInvestment: number;
  availableQty: number;
  taxType: 'Isento' | 'Regressivo';
  liquidity: string;
  rating: string;
  cetipCode: string;
  isSecondary: boolean;
  hasFGC: boolean;
  qualified: boolean;
}

export interface SearchFundResult {
  name: string;
  url: string;
  type: number;
}

export interface FundDetails {
  name: string;
  category: string;
  currentQuota: string;
  volatility: string;
  rent12m: string;
  patrimony: string;
  sharpe: string;
  targetAudience: string;
  legalName: string;
  cnpj: string;
  administrator: string;
  typeAnbima: string;
  cvmClass: string;
  url: string;
}

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface AssetDetail {
  ticker: string;
  name: string;
  price: number;
  change: number;
  chg_pct: number;
  last_updated: string;
  candles: CandleData[];
}

export interface TestTickerData {
  ticker: string;
  name: string;
  price: number;
  change: number;
  chg_pct: number;
  updated: string;
  sparkline: number[];
}

export interface TestMarketSummary {
  timestamp: string;
  sentiment: 'risk-on' | 'risk-off' | 'neutral';
  blocks: {
    global: TestTickerData[];
    brazil: TestTickerData[];
    fx: TestTickerData[];
    commodities: TestTickerData[];
    rates: TestTickerData[];
  };
}

export interface DynamicPanelResponse {
  timestamp: string;
  sentiment: 'RISK-ON' | 'RISK-OFF' | 'NEUTRAL' | string;
  [category: string]: any;
}

export interface EconomicIndicator {
  codigo: number;
  nome: string;
  data: string;
  valor: number;
  categoria: string;
  freq: string;
}

// Interface "Burra" refletindo exatamente o banco de dados (view_dashboard_v2)
export interface EconomicData {
  date: string;
  series_code: number;

  // Colunas Pré-Calculadas pelo Backend
  value: number;        // Nível / Índice Original
  mom: number | null;   // Variação Período Anterior (MoM ou QoQ)
  yoy: number | null;   // Variação Mesmo Período Ano Anterior
  acum_12m: number | null; // Acumulado 12 Meses
  saar_3m: number | null;  // Trimestre Anualizado (Sazonal)
  gap_hist: number | null; // Diferença Nominal (R$ ou US$)

  // Metadados Opcionais da View
  display_name?: string;
  unit?: string;
  color?: string;
  z_score_3m?: number | null;
}
