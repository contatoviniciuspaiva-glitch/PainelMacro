/**
 * ==============================================================================
 * TVBRAZILRATESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVBrazilRatesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVBrazilRatesWidget = () => (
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
          { name: "BMFBOVESPA:DI11!", displayName: "Taxa DI (DI1)" },
          { name: "BMFBOVESPA:DI1Z2026", displayName: "Taxa DI 26 (DI1Z2026)" },
          { name: "BMFBOVESPA:DI1V2029", displayName: "Taxa DI 29 (DI1V2029)" },
          { name: "BMFBOVESPA:DI1F2035", displayName: "Taxa DI 35 (DI1F2035)" },
          { name: "BMFBOVESPA:DI1F2039", displayName: "Taxa DI 39 (DI1F2039)" }
        ]
      }]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVBrazilRatesWidget);