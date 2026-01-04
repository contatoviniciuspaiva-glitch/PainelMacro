/**
 * ==============================================================================
 * TVBRAZILBLUECHIPSWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVBrazilBlueChipsWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVBrazilBlueChipsWidget = () => (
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
      symbolsGroups: [{
        name: "Top Acoes IBOV",
        symbols: [
          { name: "BMFBOVESPA:VALE3", displayName: "Vale (VALE3)" },
          { name: "BMFBOVESPA:PETR4", displayName: "Petrobras (PETR4)" },
          { name: "BMFBOVESPA:ITUB4", displayName: "Itaú Unibanco (ITUB4)" },
          { name: "BMFBOVESPA:BBDC4", displayName: "Bradesco (BBDC4)" },
          { name: "BMFBOVESPA:BBAS3", displayName: "Banco Do Brasil (BBAS3)" },
          { name: "BMFBOVESPA:B3SA3", displayName: "B3 (B3SA3)" },
          { name: "BMFBOVESPA:ABEV3", displayName: "Ambev (ABEV3)" },
          { name: "BMFBOVESPA:ELET3", displayName: "Eletrobras (ELET3)" },
          { name: "BMFBOVESPA:WEGE3", displayName: "WEG (WEGE3)" }
        ]
      }]
    }}
    copyrightText="Blue Chips"
    copyrightUrl="https://br.tradingview.com/markets/"
  />
);

export default memo(TVBrazilBlueChipsWidget);