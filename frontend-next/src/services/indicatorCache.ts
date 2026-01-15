/**
 * ==============================================================================
 * INDICATORCACHE.TS - CACHE DE DADOS DE INDICADORES
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Serviço singleton que armazena dados de indicadores em memória para evitar
 * requisições HTTP duplicadas. Usado pelo CategoryDashboard para pré-carregar
 * dados de todos os widgets de uma vez e pelos AdvancedChartWidgets para
 * buscar dados do cache ao invés de fazer chamadas individuais.
 * 
 * CARACTERÍSTICAS:
 * ----------------
 * - Cache em memória (Map) com TTL de 5 minutos
 * - Prefetch em batch para múltiplos códigos
 * - Fallback automático se cache expirar
 * - Thread-safe com controle de requisições pendentes
 * 
 * Autor: PainelMacro Team
 * Última Atualização: 2026-01-14
 * ==============================================================================
 */

import { fetchIndicatorsBatch } from './api';

export interface CacheEntry {
    data: any[];
    timestamp: number;
}

// TTL padrão de 5 minutos (dados macro não mudam com frequência)
const DEFAULT_TTL_MS = 5 * 60 * 1000;

// Map principal do cache: chave = "code:viewType"
const cache = new Map<string, CacheEntry>();

// Controle de requisições em andamento para evitar duplicação
const pendingRequests = new Map<string, Promise<void>>();

/**
 * Gera chave única para o cache
 */
const getCacheKey = (code: number, viewType: string): string => `${code}:${viewType}`;

/**
 * Verifica se entrada do cache ainda é válida
 */
const isValid = (entry: CacheEntry, ttlMs: number = DEFAULT_TTL_MS): boolean => {
    return Date.now() - entry.timestamp < ttlMs;
};

/**
 * Obtém dados de um indicador do cache.
 * Retorna null se não existir ou expirou.
 */
export const getIndicatorFromCache = (code: number, viewType: string = 'mensal'): any[] | null => {
    const key = getCacheKey(code, viewType);
    const entry = cache.get(key);

    if (entry && isValid(entry)) {
        return entry.data;
    }

    // Limpa entrada expirada
    if (entry) {
        cache.delete(key);
    }

    return null;
};

/**
 * Verifica se indicador está no cache (e válido)
 */
export const hasIndicatorInCache = (code: number, viewType: string = 'mensal'): boolean => {
    return getIndicatorFromCache(code, viewType) !== null;
};

/**
 * Armazena dados de um indicador no cache
 */
export const setIndicatorInCache = (code: number, viewType: string, data: any[]): void => {
    const key = getCacheKey(code, viewType);
    cache.set(key, {
        data,
        timestamp: Date.now()
    });
};

/**
 * Pré-carrega múltiplos indicadores de uma vez usando batch endpoint.
 * Se já existirem no cache e forem válidos, não busca novamente.
 * 
 * @param codes - Lista de códigos de indicadores para pré-carregar
 * @param viewType - Tipo de visualização (default: 'mensal')
 * @returns Promise que resolve quando todos os dados estiverem em cache
 */
export const prefetchIndicators = async (
    codes: number[],
    viewType: string = 'mensal'
): Promise<void> => {
    // Filtra apenas códigos que não estão no cache
    const missingCodes = codes.filter(code => !hasIndicatorInCache(code, viewType));

    if (missingCodes.length === 0) {
        console.log('[indicatorCache] Todos os indicadores já estão em cache');
        return;
    }

    // Cria chave única para esta requisição batch
    const batchKey = `batch:${missingCodes.sort().join(',')}:${viewType}`;

    // Se já existe uma requisição idêntica em andamento, aguarda ela
    if (pendingRequests.has(batchKey)) {
        console.log('[indicatorCache] Aguardando requisição batch em andamento...');
        return pendingRequests.get(batchKey);
    }

    // Cria promise para a requisição
    const fetchPromise = (async () => {
        try {
            console.log(`[indicatorCache] Buscando ${missingCodes.length} indicadores via batch:`, missingCodes);

            const batchData = await fetchIndicatorsBatch(missingCodes, viewType);

            // Armazena cada indicador no cache
            Object.entries(batchData).forEach(([codeStr, data]) => {
                const code = parseInt(codeStr, 10);
                if (!isNaN(code) && Array.isArray(data)) {
                    setIndicatorInCache(code, viewType, data);
                }
            });

            console.log(`[indicatorCache] ${Object.keys(batchData).length} indicadores armazenados em cache`);
        } catch (error) {
            console.error('[indicatorCache] Erro no prefetch batch:', error);
            throw error;
        } finally {
            // Remove da lista de pendentes
            pendingRequests.delete(batchKey);
        }
    })();

    pendingRequests.set(batchKey, fetchPromise);
    return fetchPromise;
};

/**
 * Limpa todo o cache
 */
export const clearCache = (): void => {
    cache.clear();
    console.log('[indicatorCache] Cache limpo');
};

/**
 * Retorna estatísticas do cache
 */
export const getCacheStats = (): { size: number; entries: string[] } => {
    return {
        size: cache.size,
        entries: Array.from(cache.keys())
    };
};

// Exporta objeto agregado para conveniência
export const indicatorCache = {
    get: getIndicatorFromCache,
    has: hasIndicatorInCache,
    set: setIndicatorInCache,
    prefetch: prefetchIndicators,
    clear: clearCache,
    stats: getCacheStats
};
