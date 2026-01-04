/**
 * ==============================================================================
 * TVBRAZILINDICESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVBrazilIndicesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVBrazilIndicesWidget = () => (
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
        name: "",
        symbols: [
          { name: "BMFBOVESPA:IBOV", displayName: "Ibovespa (IBOV)" },
          { name: "BMFBOVESPA:IFIX", displayName: "Fundos Imobiliário (IFIX)" },
          { name: "BMFBOVESPA:SMLL", displayName: "Small Caps (SMLL)" },
          { name: "FX_IDC:USDBRL", displayName: "Dólar/Real (USD/BRL)" }
        ]
      }]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVBrazilIndicesWidget);