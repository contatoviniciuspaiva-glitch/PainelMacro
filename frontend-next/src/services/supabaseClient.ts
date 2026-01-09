/**
 * ==============================================================================
 * SUPABASECLIENT.TS - CLIENTE DE CONEXÃO COM SUPABASE (NEXT.JS SSR)
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Configura e exporta o cliente Supabase para uso em componentes client-side.
 * Usa @supabase/ssr para armazenamento via cookies (mais seguro que localStorage).
 * 
 * CREDENCIAIS:
 * ------------
 * - NEXT_PUBLIC_SUPABASE_URL: URL do projeto Supabase
 * - NEXT_PUBLIC_SUPABASE_ANON_KEY: Chave anônima (public) do Supabase
 * 
 * ⚠️ SEGURANÇA:
 * A chave anon é segura para uso no frontend (apenas leitura via RLS).
 * A service_role key NUNCA deve ser usada no frontend!
 * Sessões são armazenadas em cookies HttpOnly (não acessíveis via JS).
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-07
 * ==============================================================================
 */

import { createBrowserClient } from '@supabase/ssr'
import { SupabaseClient } from '@supabase/supabase-js'

// Singleton para reutilização do cliente
let browserClient: SupabaseClient | null = null

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Cria cliente singleton para componentes client-side
function getClient(): SupabaseClient {
    if (!browserClient) {
        // Validação em runtime para não quebrar build
        if (!supabaseUrl || !supabaseKey) {
            console.warn(
                '[Supabase] Variáveis de ambiente não configuradas. ' +
                'Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY em .env.local'
            )
        }
        browserClient = createBrowserClient(
            supabaseUrl || 'https://placeholder.supabase.co',
            supabaseKey || 'placeholder-key'
        )
    }
    return browserClient
}

// Export compatível com código anterior
export const supabase: SupabaseClient = getClient()

// Flag para verificar se cliente está configurado corretamente
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)
