/**
 * ==============================================================================
 * API.TS - CLIENTE API PRINCIPAL DO FRONTEND
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Módulo que centraliza todas as chamadas à API do backend e ao Supabase.
 * Fornece funções async para obter dados de mercado, economia e calendário.
 * 
 * ENDPOINTS BACKEND (BACKEND_BASE_URL):
 * ------------------------------------
 * /painel          → getMarketSummary()      → Resumo do mercado
 * /api/radar-fed   → getFedRadar()           → Dados do Federal Reserve
 * /api/news        → getNews()               → Notícias agregadas
 * /api/calendar    → getCalendarEvents()     → Calendário econômico
 * /api/indicadores → getEconomicIndicators() → Indicadores econômicos
 * 
 * FUNÇÕES SUPABASE:
 * -----------------
 * fetchAllIndicatorsMetadata() → Lista de indicadores disponíveis
 * fetchIndicatorData(code)     → Dados históricos de um indicador
 * fetchRecessions()            → Períodos de recessão (para gráficos)
 * fetchScatterData()           → Dados para gráfico de dispersão
 * fetchScatterAnnualData()     → Dados anuais pré-computados
 * 
 * MAPPERS (Transformação de dados):
 * ---------------------------------
 * mapSupabaseViewData() → Converte dados do Supabase para formato interno
 * mapApiMetadata()      → Converte metadata da API para MacroIndicator[]
 * mapApiData()          → Converte dados da API para formato padronizado
 * 
 * MANUTENÇÃO:
 * -----------
 * 1. NOVO ENDPOINT: Criar função async com fetch() e exportar
 * 2. MUDAR URL BASE: Editar BACKEND_BASE_URL ou variável VITE_API_BASE_URL
 * 3. NOVO MAPPER: Adicionar função de conversão se formato de dados mudar
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-02
 * ==============================================================================
 */

import { CalendarEvent, NewsItem, FedData, MarketSummary, InterestRateMonitor, MarketOverview, Product, Asset, MarketMood, MarketTicker, DynamicPanelResponse, MorningCallData, EconomicIndicator, EconomicData } from '../types';
import { MacroIndicator, MENU_STRUCTURE } from '../config/indicators';
import { supabase } from './supabaseClient';

const BACKEND_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:10000';

// Helper para fazer fetch com headers de autenticação obrigatórios
// O backend requer X-Requested-With para proteção contra acesso direto via curl/Postman
const fetchWithAuth = async (url: string, options: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(options.headers || {});
    headers.set('X-Requested-With', 'XMLHttpRequest');

    return fetch(url, {
        ...options,
        headers
    });
};

// --- UTILITÁRIO DE MAPEAMENTO ---
const extractAssetFromObject = (key: string, data: any): Asset | null => {
    if (!data || typeof data !== 'object') return null;

    const ticker = data.symbol || data.ticker || data.s || data.symbol_display;
    if (!ticker) return null;

    const priceRaw = data.price ?? data.last ?? data.regularMarketPrice ?? data.value ?? data.p;
    const price = parseFloat(priceRaw) || 0;

    const chgRaw = data.chg_pct ?? data.change_percent ?? data.change ?? data.cp ?? data.pct_change;
    const chg_pct = parseFloat(chgRaw) || 0;

    const name = data.name || data.description || data.longName || key || ticker;

    return {
        ticker: ticker,
        name: name,
        price: price,
        change: price * (chg_pct / 100),
        chg_pct: chg_pct,
        updated: new Date().toISOString(),
        z_score_3m: data.z_score_3m ? parseFloat(data.z_score_3m) : undefined
    };
};

const calculateMarketMood = (assets: Asset[]): MarketMood => {
    const spx = assets.find(a => a.ticker === '^GSPC' || a.ticker === 'SPX' || a.ticker === 'ES=F');
    const vix = assets.find(a => a.ticker === '^VIX' || a.ticker === 'VIX');
    let totalScore = 0;
    const drivers: { name: string, contribution: number }[] = [];

    if (spx) {
        const s = spx.chg_pct > 0.3 ? 1 : spx.chg_pct < -0.3 ? -1 : 0;
        totalScore += s * 0.4;
        drivers.push({ name: 'S&P 500', contribution: s });
    }
    if (vix) {
        const s = vix.chg_pct > 5 ? -1 : vix.chg_pct < -5 ? 1 : 0;
        totalScore += s * 0.4;
        drivers.push({ name: 'VIX', contribution: s });
    }

    let label: MarketMood['label'] = 'Neutro';
    if (totalScore >= 0.3) label = 'Risk-On';
    else if (totalScore <= -0.3) label = 'Risk-Off';
    return { score: totalScore, label, drivers };
};

const EMPTY_MARKET_SUMMARY: MarketSummary = {
    timestamp: new Date().toISOString(),
    sentiment: 'neutral',
    curve_status: { status: 'Normal', color_code: 'green', spread: '0.50' },
    mood: { score: 0.2, label: 'Neutro', drivers: [] },
    blocks: {
        headline: [],
        treasuries: [],
        br_rf: [],
        br_setores: [],
        us_setores: [],
        comparativos: [],
        fatores: [],
        fx: [],
        commodities: [],
        crypto: [],
        futuros: [],
        risk_indexes: []
    }
};

export const getMarketSummary = async (): Promise<MarketSummary | null> => {
    try {
        const response = await fetchWithAuth(`${BACKEND_BASE_URL}/painel`);
        if (!response.ok) throw new Error('Failed to fetch panel data');
        const json = await response.json();

        const allExtractedAssets: Asset[] = [];
        const seenTickers = new Set<string>();

        const deepSearch = (obj: any, parentKey: string = '') => {
            if (!obj || typeof obj !== 'object') return;

            if ((obj.symbol || obj.ticker) && (obj.price !== undefined || obj.last !== undefined || obj.regularMarketPrice !== undefined)) {
                const asset = extractAssetFromObject(parentKey, obj);
                if (asset && !seenTickers.has(asset.ticker)) {
                    allExtractedAssets.push(asset);
                    seenTickers.add(asset.ticker);
                }
            }

            Object.entries(obj).forEach(([key, value]) => {
                if (value && typeof value === 'object') {
                    deepSearch(value, key);
                }
            });
        };

        deepSearch(json);


        const blocks = {
            headline: allExtractedAssets.filter(a => [
                '^BVSP', '^GSPC', 'RSP', '^IXIC', '^NDX', '^DJI', '^RUT', 'DX-F', '^N225', 'DX-Y.NYB',
                '^STOXX50E', '^FTSE', '^STOXX', 'DAX', '^GDAXI', 'JPXGY', '^HSI', '000001.SS', '^NSEI', 'ESG1N.AS'
            ].includes(a.ticker)),
            treasuries: allExtractedAssets.filter(a => (a.ticker.startsWith('^') || a.ticker.includes('US')) && (a.ticker.includes('VX') || a.ticker.includes('TNX') || a.ticker.includes('TYX') || a.ticker.includes('02Y') || a.ticker.includes('IRX') || a.ticker.includes('FVX'))),
            br_rf: allExtractedAssets.filter(a => a.ticker.includes('11.SA') && (a.ticker.startsWith('IMAB') || a.ticker.startsWith('IRFM') || a.ticker.startsWith('B5P2') || a.ticker.startsWith('FIXA'))),
            br_setores: allExtractedAssets.filter(a => a.ticker.includes('11.SA') || a.ticker === 'IFIX.SA' || a.ticker === 'IBHB.SA' || a.ticker === 'IBLV.SA' || a.ticker.includes('FIND') || a.ticker.includes('MATB') || a.ticker.includes('SMAL')),
            us_setores: allExtractedAssets.filter(a => ['XLK', 'XLE', 'XLF', 'XLRE', 'XLY', 'XLC', 'XLB', 'XLI', 'XLP', 'XLU', 'XLV'].some(s => a.ticker.includes(s))),
            comparativos: allExtractedAssets.filter(a => ['EEM', 'EMXC', 'VNQI', 'ACWI', 'VEU', 'URTH'].some(s => a.ticker === s)),
            fatores: allExtractedAssets.filter(a => ['VTV', 'VUG', 'USMV', 'MTUM', 'QUAL'].some(s => a.ticker === s)),
            fx: allExtractedAssets.filter(a => !a.ticker.startsWith('^') && (a.ticker.includes('=X') || a.ticker.includes('DX') || a.ticker === 'BRL=X')),
            commodities: allExtractedAssets.filter(a => ['CL=F', 'BZ=F', 'GC=F', 'SI=F', 'HG=F', 'NG=F', 'BZ1!', 'CL1!', 'GC1!'].some(s => a.ticker.includes(s))),
            crypto: allExtractedAssets.filter(a => a.ticker.includes('-USD')),
            futuros: allExtractedAssets.filter(a => a.ticker.includes('=F') || a.ticker.includes('1!') || a.ticker.includes('DX') || ['ES=F', 'NQ=F', 'RTY=F', 'YM=F'].includes(a.ticker)),
            risk_indexes: allExtractedAssets.filter(a => ['^VIX', '^MOVE', 'VIX'].includes(a.ticker))
        };

        return {
            timestamp: json.timestamp || new Date().toISOString(),
            sentiment: (json.sentiment?.toLowerCase() as any) || 'neutral',
            calendar: json.calendar || [],
            curve_status: json.curve_status,
            mood: calculateMarketMood(allExtractedAssets),
            blocks
        };

    } catch (error) {
        return EMPTY_MARKET_SUMMARY;
    }
};

export const getFedRadar = async (): Promise<FedData | null> => {
    try {
        const response = await fetchWithAuth(`${BACKEND_BASE_URL}/api/radar-fed`);
        return await response.json();
    } catch (error) {
        return null;
    }
};

export const getNews = async (): Promise<{ items: NewsItem[], isLive: boolean }> => {
    try {
        const response = await fetchWithAuth(`${BACKEND_BASE_URL}/api/news`);
        const json = await response.json();
        const rawItems = Array.isArray(json) ? json : (json.items || []);

        const mappedItems: NewsItem[] = rawItems.map((item: any) => ({
            id: item.id || item.guid || Math.random().toString(36).substr(2, 9),
            time: item.time || (item.timestamp ? new Date(item.timestamp * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '--:--'),
            timestamp: item.timestamp || Date.now(),
            source: item.source || 'Bloomberg',
            headline: item.headline || item.title || item.text || item.summary || 'Sem Manchete',
            url: item.url || item.link || '#',
            category: item.category || item.topic || 'Mercados',
            sentiment: item.sentiment || 'neutral'
        }));

        return { items: mappedItems, isLive: mappedItems.length > 0 };
    } catch (e) {
        return { items: [], isLive: false };
    }
};

export const getCalendarEvents = async (): Promise<CalendarEvent[]> => {
    try {
        const response = await fetchWithAuth(`${BACKEND_BASE_URL}/api/calendar`);
        if (!response.ok) throw new Error("Erro ao buscar calendário");
        return await response.json();
    } catch (e) {
        return [];
    }
};

export const getMorningCall = async (): Promise<MorningCallData | null> => {
    try {
        const response = await fetchWithAuth(`${BACKEND_BASE_URL}/api/morning-call`);
        return await response.json();
    } catch (e) {
        return null;
    }
};

export const getInterestRateMonitor = async (): Promise<InterestRateMonitor | null> => {
    const fed = await getFedRadar();
    if (!fed) return null;
    return {
        taxa_atual: fed.taxa_effr_base || fed.taxa_atual_banda,
        intervalo_estimado: fed.intervalo_estimado || fed.taxa_precificada_banda,
        sinal: fed.sinal as any,
        movimento: fed.expectativa_movimento || fed.tarja_sinal,
        contrato: fed.contrato_futuro || "ZQ",
        lastUpdate: new Date().toLocaleTimeString()
    };
};

export const getMarketOverview = async (): Promise<MarketOverview | null> => {
    const summary = await getMarketSummary();
    if (!summary) return null;
    const toT = (a: Asset) => ({ symbol: a.ticker, name: a.name, value: a.price.toFixed(2), change: a.chg_pct });
    return {
        usa: {
            indices: summary.blocks.headline.map(toT),
            futures: summary.blocks.futuros.map(toT),
            treasurys: summary.blocks.treasuries.map(toT),
            sectors: summary.blocks.us_setores.map(toT)
        },
        brazil: summary.blocks.br_setores.map(toT),
        world: summary.blocks.fx.map(toT)
    };
};

export const getEconomicIndicators = async (filter: { categoria?: string, code?: number, freq?: string }): Promise<EconomicIndicator[]> => {
    try {
        const params = new URLSearchParams();
        if (filter.categoria) params.append('categoria', filter.categoria);
        if (filter.code) params.append('code', filter.code.toString());
        if (filter.freq) params.append('freq', filter.freq);

        const response = await fetchWithAuth(`${BACKEND_BASE_URL}/api/indicadores?${params.toString()}`);
        if (!response.ok) throw new Error('API Error');
        return await response.json().then(json => json.data || []);
    } catch (e) {
        return [];
    }
};

// --- DATA FETCHING (ARQUITETURA DE DADOS ROBUSTA) ---

export const fetchAllIndicatorsMetadata = async (): Promise<MacroIndicator[]> => {
    // 1. Tenta API Python
    try {
        const url = `${BACKEND_BASE_URL}/api/indicadores`;
        const response = await fetchWithAuth(url);
        if (response.ok) {
            const json = await response.json();
            const rawData = json.data || json;
            if (Array.isArray(rawData) && rawData.length > 0) {
                return mapApiMetadata(rawData);
            }
        }
    } catch (error) { }

    // 2. Tenta Supabase (Metadata)
    try {
        const { data, error } = await supabase
            .from('series_metadata')
            .select('*')
            .eq('active', true)
            .order('category', { ascending: true });

        if (data && data.length > 0) {
            return data
                .filter((item: any) => item.series_code !== null && item.series_code !== undefined) // GUARD
                .map((item: any) => ({
                    label: item.display_name || item.name,
                    code: item.series_code,  // Map series_code to code for frontend compatibility
                    defaultView: item.default_view || 'MENSAL',
                    allowedViews: item.allowed_views || ['MENSAL'],
                    unit: item.unit || '',
                    category: item.category || 'GERAL',
                    source: item.source,
                    frequency: item.frequency
                })).sort((a: any, b: any) => a.label.localeCompare(b.label));
        }
    } catch (e) { }

    return MENU_STRUCTURE.flatMap(c => c.items.map(i => ({ ...i, category: c.category })));
};

export async function fetchIndicatorData(code: number, viewType: string) {
    // CRITICAL GUARD: Ensure code is valid.
    const numericCode = Number(code);

    if (code === undefined || code === null || isNaN(numericCode)) {
        console.warn("fetchIndicatorData aborted: invalid code", code);
        return [];
    }

    // 1. API Python (Cache/Legacy)
    try {
        const url = `${BACKEND_BASE_URL}/api/indicadores?code=${numericCode}&view_type=${viewType}`;
        const response = await fetchWithAuth(url);
        if (response.ok) {
            const json = await response.json();
            if (json.data && Array.isArray(json.data) && json.data.length > 0) {
                return mapApiData(json.data);
            }
        }
    } catch (e) { }

    // 2. Supabase VIEW (Primary Source)
    try {
        const { data, error } = await supabase
            .from('economic_data')
            .select('*, three_month_annualized, six_month_annualized')
            .eq('series_code', numericCode)
            .order('date', { ascending: true })
            .limit(5000);

        if (error) {
            console.error("Erro Supabase (view_dashboard_v2):", error.message);
            return [];
        }

        if (data && data.length > 0) {
            return mapSupabaseViewData(data);
        }
    } catch (e) {
        console.error("Exceção no fetchIndicatorData:", e);
    }

    return [];
}

// --- RECESSION HANDLING (NOVO) ---

export interface RecessionRange {
    start: string;
    end: string;
}

export const fetchRecessions = async (): Promise<any[]> => {
    try {
        const { data, error } = await supabase
            .from('recessions')
            .select('*')
            .eq('value', 1)
            .order('date', { ascending: true });

        if (error) throw error;
        return data || [];
    } catch (e) {
        console.error("Error fetching recessions:", e);
        return [];
    }
};

// Algoritmo de Clusterização de Datas
export const getRecessionClusters = (data: any[]): RecessionRange[] => {
    if (!data || data.length === 0) return [];

    const clusters: RecessionRange[] = [];
    let currentStart = data[0].date;
    let prevDate = new Date(data[0].date);

    for (let i = 1; i < data.length; i++) {
        const currentDate = new Date(data[i].date);

        // Verifica se a diferença é maior que ~35 dias (permitindo pequena margem para meses longos/curtos)
        const diffTime = Math.abs(currentDate.getTime() - prevDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 35) {
            // Fim do cluster anterior
            clusters.push({
                start: currentStart,
                end: prevDate.toISOString().split('T')[0]
            });
            // Novo cluster começa
            currentStart = data[i].date;
        }

        prevDate = currentDate;
    }

    // Adiciona o último cluster
    clusters.push({
        start: currentStart,
        end: prevDate.toISOString().split('T')[0]
    });

    return clusters;
};

// --- SCATTER DATA (NOVO) ---
export interface ScatterDataPoint {
    periodo: string;
    valor_x: number;
    valor_y: number;
}

export const fetchScatterData = async (xId: number, yId: number, view: 'mensal' | 'anual'): Promise<ScatterDataPoint[]> => {
    try {
        const { data, error } = await supabase.rpc('get_dados_dispersao', {
            p_indicador_x_id: xId,
            p_indicador_y_id: yId,
            p_visao: view
        });

        if (error) {
            console.error('Erro ao buscar dados dispersão:', error);
            throw error;
        }

        return data || [];
    } catch (e) {
        console.error("Exceção no fetchScatterData:", e);
        return [];
    }
};

// --- SCATTER ANNUAL (CONSOLIDATED PRE-COMPUTED) ---
export interface ScatterAnnualIndicator {
    column: string;
    label: string;
    unit: string;
}

export const SCATTER_ANNUAL_INDICATORS: ScatterAnnualIndicator[] = [
    { column: 'ibcbr_crescimento', label: 'IBC-Br (Crescimento %)', unit: '%' },
    { column: 'ipca_anual', label: 'IPCA Anual', unit: '%' },
    { column: 'igpm_anual', label: 'IGPM Anual', unit: '%' },
    { column: 'desemprego_media', label: 'Desemprego Média', unit: '%' },
    { column: 'desemprego_variacao', label: 'Desemprego Δ (Okun)', unit: 'p.p.' },
    { column: 'caged_acumulado', label: 'CAGED Saldo Anual', unit: 'mil' },
    { column: 'fiscal_pib', label: 'Resultado Primário/PIB', unit: '%' },
    { column: 'selic_media', label: 'Selic Média', unit: '%' },
    { column: 'commodities_var', label: 'IC-Br Commodities Var.', unit: '%' },
    { column: 'inadimplencia_pf', label: 'Inadimplência PF', unit: '%' },
    { column: 'varejo_crescimento', label: 'Varejo Crescimento', unit: '%' },
    { column: 'usd_variacao', label: 'Dólar Variação Anual', unit: '%' },
];

export const fetchScatterAnnualData = async (xColumn: string, yColumn: string): Promise<ScatterDataPoint[]> => {
    try {
        console.log('[fetchScatterAnnualData] Buscando dados:', { xColumn, yColumn });

        // Query direta à tabela materializada (contorna problemas de cache do RPC)
        const { data, error } = await supabase
            .from('analytics_scatter_annual')
            .select(`ano, ${xColumn}, ${yColumn}`)
            .not(xColumn, 'is', null)
            .not(yColumn, 'is', null)
            .order('ano', { ascending: true });

        if (error) {
            console.error('[fetchScatterAnnualData] Erro Supabase:', error);
            throw error;
        }

        console.log('[fetchScatterAnnualData] Dados recebidos:', data?.length || 0, 'registros');

        // Mapeia para o formato esperado
        const result = (data || []).map((row: any) => ({
            periodo: String(row.ano),
            valor_x: row[xColumn] as number,
            valor_y: row[yColumn] as number
        }));

        console.log('[fetchScatterAnnualData] Resultado mapeado:', result);
        return result;
    } catch (e) {
        console.error('[fetchScatterAnnualData] Exceção:', e);
        return [];
    }
};

// --- MAPPERS ---

const mapSupabaseViewData = (data: any[]) => {
    return data.map((d: any) => {
        const dateStr = d.date ? String(d.date).split('T')[0] : new Date().toISOString().split('T')[0];

        // Helper to safely parse float
        const pFloat = (val: any) => {
            if (val === null || val === undefined) return null;
            const parsed = parseFloat(val);
            return isNaN(parsed) ? null : parsed;
        };

        return {
            date: dateStr,
            series_code: d.series_code || d.code || 0,
            value: pFloat(d.value ?? d.valor),
            mom: pFloat(d.mom),
            yoy: pFloat(d.yoy),
            acum_3m: pFloat(d.acum_3m),
            acum_6m: pFloat(d.acum_6m),
            acum_12m: pFloat(d.acum_12m),
            base_100: pFloat(d.base_100),
            saar_3m: pFloat(d.saar_3m),
            gap_hist: pFloat(d.gap_hist),
            z_score_3m: pFloat(d.z_score_3m),
            three_month_annualized: pFloat(d.three_month_annualized),
            six_month_annualized: pFloat(d.six_month_annualized),
            display_name: d.display_name,
            color: d.color,
            unit: d.unit
        };
    });
};

const mapApiMetadata = (rawData: any[]): MacroIndicator[] => {
    const uniqueMap = new Map<number, MacroIndicator>();
    rawData.forEach((item: any) => {
        const codigo = item.codigo || item.id;
        if (!codigo) return;
        if (!uniqueMap.has(codigo)) {
            uniqueMap.set(codigo, {
                label: item.nome || item.name || `Indicador ${codigo}`,
                code: codigo,
                defaultView: 'MENSAL',
                allowedViews: ['MENSAL'],
                unit: item.unidade_medida || item.unit || 'pts',
                category: item.categoria || item.category || 'GERAL'
            });
        }
    });
    return Array.from(uniqueMap.values());
};

const mapApiData = (data: any[]) => {
    return data.map((d: any) => {
        const rawDate = d.date || d.data || new Date().toISOString();
        const dateStr = String(rawDate).includes('T') ? String(rawDate).split('T')[0] : String(rawDate);
        return {
            date: dateStr,
            series_code: d.series_code || d.codigo || 0,
            value: parseFloat(d.value ?? d.valor ?? 0),
            mom: d.mom ? parseFloat(d.mom) : null,
            yoy: d.yoy ? parseFloat(d.yoy) : null,
            acum_12m: d.acum_12m ? parseFloat(d.acum_12m) : null,
            acum_3m: d.acum_3m ? parseFloat(d.acum_3m) : null,
            acum_6m: d.acum_6m ? parseFloat(d.acum_6m) : null,
            three_month_annualized: d.three_month_annualized ? parseFloat(d.three_month_annualized) : null,
            six_month_annualized: d.six_month_annualized ? parseFloat(d.six_month_annualized) : null,
            unit: d.unit,
            display_name: d.display_name
        };
    }).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

export const getMarketSnapshot = async () => getMarketSummary();
export const getSiteContextData = async () => "";
export const getProducts = async () => [];
export const searchFunds = async (q: string) => [];
export const getFundDetails = async (u: string) => null;
export const getFundHistory = async (id: string) => [];
export const getDynamicPanel = async () => null;
