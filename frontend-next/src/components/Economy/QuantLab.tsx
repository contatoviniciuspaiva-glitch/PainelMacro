/**
 * ==============================================================================
 * QUANTLAB.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to QuantLab.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

'use client';

/**
 * QuantLab - Wrapper Component
 * 
 * Este componente agora importa o QuantPipeline que implementa o
 * Pipeline Profissional de 4 Fases para análise econométrica.
 * 
 * Fases:
 * 1. Diagnóstico (ADF, KPSS, PP, Quebras Estruturais)
 * 2. Estrutura (Cointegração de Johansen, VECM/VAR)
 * 3. Cenários (Local Projections, Markov Switching, ARIMA)
 * 4. Validação (Ljung-Box, Normalidade, Backtesting)
 */

import React from 'react';
import { QuantPipeline } from './QuantPipeline';

export const QuantLab: React.FC = () => {
    return <QuantPipeline />;
};

export default QuantLab;


