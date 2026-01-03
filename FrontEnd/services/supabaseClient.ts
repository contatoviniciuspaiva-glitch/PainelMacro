/**
 * ==============================================================================
 * SUPABASECLIENT.TS - CLIENTE DE CONEXÃO COM SUPABASE
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Configura e exporta o cliente Supabase para acesso ao banco de dados.
 * Usa variáveis de ambiente com fallback para credenciais hardcoded.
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
 * 1. MUDAR PROJETO: Atualizar PROJECT_URL e PROJECT_ANON_KEY
 * 2. VARIÁVEIS ENV: Criar .env.local com VITE_SUPABASE_URL e VITE_SUPABASE_KEY
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-02
 * ==============================================================================
 */

import { createClient } from '@supabase/supabase-js';

// --- CREDENCIAIS DO PROJETO (MODO PRODUÇÃO) ---
// Utilizando a URL e a KEY (Anon) fornecidas.
// A string de conexão DB (postgresql://...) não é usada no frontend por segurança.

const PROJECT_URL = 'https://mjxklvwlughpoatwyzhm.supabase.co';
const PROJECT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qeGtsdndsdWdocG9hdHd5emhtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxNTkxNDAsImV4cCI6MjA4MTczNTE0MH0.u7TNUTgiaTVAhfoVcwJdWh6OcLGPpuUVZKw5a9DsoM8';

// --- RESOLUÇÃO DE VARIÁVEIS DE AMBIENTE ---
// Tenta ler do ambiente primeiro, mas usa as credenciais hardcoded como fallback garantido.
const getEnv = (keyVite: string, keyReact: string, fallback: string): string => {
    let value = '';
    try {
        // @ts-ignore
        if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[keyVite]) {
            // @ts-ignore
            value = import.meta.env[keyVite];
        }
    } catch (e) { }

    if (!value) {
        try {
            // @ts-ignore
            if (typeof process !== 'undefined' && process.env && process.env[keyReact]) {
                // @ts-ignore
                value = process.env[keyReact];
            }
        } catch (e) { }
    }

    return value || fallback;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL', 'REACT_APP_SUPABASE_URL', PROJECT_URL);
const supabaseKey = getEnv('VITE_SUPABASE_KEY', 'REACT_APP_SUPABASE_KEY', PROJECT_ANON_KEY);

export const supabase = createClient(supabaseUrl, supabaseKey);
