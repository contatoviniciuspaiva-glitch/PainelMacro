/**
 * ==============================================================================
 * TVBRAZILSECTORSWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVBrazilSectorsWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVBrazilSectorsWidget = () => (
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
          name: "Setores Defensivos",
          symbols: [
            { name: "BMFBOVESPA:UTIL", displayName: "Utilidade Pública (UTIL)" },
            { name: "BMFBOVESPA:IEEX", displayName: "Energia (IEEX)" }
          ]
        },
        {
          name: "Setores Ciclícos",
          symbols: [
            { name: "BMFBOVESPA:IFNC", displayName: "Financeiro (IFNC)" },
            { name: "BMFBOVESPA:ICON", displayName: "Consumo (ICON)" },
            { name: "BMFBOVESPA:IMOB", displayName: "Imobiliário (IMOB)" }
          ]
        },
        {
          name: "Setores Ciclícos Globais",
          symbols: [
            { name: "BMFBOVESPA:AGFS", displayName: "Agro (AGFS)" },
            { name: "BMFBOVESPA:IMAT", displayName: "Materiais Básicos (IMAT)" },
            { name: "BMFBOVESPA:INDX", displayName: "Industrial (INDX)" }
          ]
        }
      ]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVBrazilSectorsWidget);