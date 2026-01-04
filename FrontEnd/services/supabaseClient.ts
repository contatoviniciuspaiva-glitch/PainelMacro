/**
 * ==============================================================================
 * SUPABASECLIENT.TS - CLIENTE DE CONEXÃO COM SUPABASE
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Configura e exporta o cliente Supabase para acesso ao banco de dados.
 * Requer variáveis de ambiente para credenciais (não há mais fallback hardcoded).
 * 
 * CREDENCIAIS:
 * ------------
 * - VITE_SUPABASE_URL: URL do projeto Supabase
 * - VITE_SUPABASE_KEY: Chave anônima (public) do Supabase
 * 
 * ⚠️ SEGURANÇA:
 * A chave anon é segura para uso no frontend (apenas leitura via RLS).
 * A service_role key NUNCA deve ser usada no frontend!
 * 
 * MANUTENÇÃO:
 * -----------
 * 1. VARIÁVEIS ENV: Criar .env.local com VITE_SUPABASE_URL e VITE_SUPABASE_KEY
 * 2. Em produção: Configurar variáveis no painel do Vercel/Netlify
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-04
 * ==============================================================================
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// --- RESOLUÇÃO DE VARIÁVEIS DE AMBIENTE ---
// Não há mais fallback hardcoded por razões de segurança
const getEnv = (keyVite: string, keyReact: string): string => {
    let value = '';

    try {
        // Vite environment
        // @ts-ignore
        if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[keyVite]) {
            // @ts-ignore
            value = import.meta.env[keyVite];
        }
    } catch (e) { }

    if (!value) {
        try {
            // React/CRA environment
            // @ts-ignore
            if (typeof process !== 'undefined' && process.env && process.env[keyReact]) {
                // @ts-ignore
                value = process.env[keyReact];
            }
        } catch (e) { }
    }

    return value;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL', 'REACT_APP_SUPABASE_URL');
const supabaseKey = getEnv('VITE_SUPABASE_KEY', 'REACT_APP_SUPABASE_KEY');

// Validação: garante que as variáveis de ambiente foram configuradas
if (!supabaseUrl || !supabaseKey) {
    console.error(
        '[SECURITY ERROR] Variáveis de ambiente Supabase não configuradas!\n' +
        'Configure VITE_SUPABASE_URL e VITE_SUPABASE_KEY em .env.local'
    );
}

// Cria cliente apenas se as credenciais existirem
export const supabase: SupabaseClient = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseKey || 'placeholder-key'
);

// Flag para verificar se cliente está configurado corretamente
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

