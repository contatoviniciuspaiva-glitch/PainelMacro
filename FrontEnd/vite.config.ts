/**
 * ==============================================================================
 * VITE.CONFIG.TS - CONFIGURAÇÃO DO BUNDLER VITE
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Arquivo de configuração do Vite (ferramenta de build e dev server).
 * Define plugins (React), variáveis de ambiente e aliases de path.
 * 
 * CONFIGURAÇÕES PRINCIPAIS:
 * -------------------------
 * - Server: Porta 3000, host 0.0.0.0 (acesso externo permitido)
 * - Plugins: @vitejs/plugin-react (suporte a JSX/TSX)
 * - Define: Injeta variáveis de ambiente (API Key) no código client-side
 * - Alias: Mapeia '@' para a raiz do projeto '.'
 * 
 * VARIÁVEIS DE AMBIENTE:
 * ----------------------
 * Carrega variáveis de arquivos .env usando loadEnv.
 * Exponibiliza GEMINI_API_KEY para o frontend via process.env.
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-04
 * ==============================================================================
 */

import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react()],
    define: {
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
