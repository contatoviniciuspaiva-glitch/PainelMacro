/**
 * ==============================================================================
 * INDEX.TSX - PONTO DE ENTRADA DA APLICAÇÃO REACT
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Arquivo de bootstrap que inicializa o React e monta a aplicação no DOM.
 * Envolve o componente raiz <App /> com <React.StrictMode> para desenvolvimento.
 * 
 * FUNÇÃO:
 * -------
 * 1. Localiza o elemento 'root' no HTML principal (index.html)
 * 2. Cria a raiz React (createRoot)
 * 3. Renderiza a árvore de componentes
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-04
 * ==============================================================================
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);