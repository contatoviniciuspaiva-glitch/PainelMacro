/**
 * ==============================================================================
 * TVSECTORSWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVSectorsWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVSectorsWidget = () => (
  <BaseTradingViewWidget
    scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js"
    config={{
      colorTheme: "dark",
      locale: "en",
      largeChartUrl: "",
      isTransparent: false,
      showSymbolLogo: true,
      backgroundColor: "#0F0F0F",
      width: "100%",
      height: "100%",
      symbolsGroups: [
        {
          name: "Setores Cíclicos",
          symbols: [
            { name: "AMEX:XLK", displayName: "Technologia (XLK)" },
            { name: "AMEX:XLE", displayName: "Energia (XLE)" },
            { name: "AMEX:XLF", displayName: "Financeiro (XLF)" },
            { name: "AMEX:XLRE", displayName: "Imobiliário (XLRE)" },
            { name: "AMEX:XLY", displayName: "Consumo discricionário" },
            { name: "AMEX:XLC", displayName: "Comunicação (XLC)" },
            { name: "AMEX:XLB", displayName: "Materiais Básicos (XLB)" },
            { name: "AMEX:XLI", displayName: "Industrial (XLI)" }
          ]
        },
        {
          name: "Setores Defensivos",
          symbols: [
            { name: "AMEX:XLP", displayName: "Consumo Básico (XLP)" },
            { name: "AMEX:XLU", displayName: "Utilidade Pública (XLU)" },
            { name: "AMEX:XLV", displayName: "Saúde (XLV)" }
          ]
        }
      ]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVSectorsWidget);