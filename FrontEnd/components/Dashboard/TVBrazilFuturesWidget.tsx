/**
 * ==============================================================================
 * TVBRAZILFUTURESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVBrazilFuturesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVBrazilFuturesWidget = () => (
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
          { name: "BMFBOVESPA:IND1!", displayName: "Bovespa Futures (IND1!)" },
          { name: "BMFBOVESPA:XFI1!", displayName: "Fundos Imobiliário Futures (XFI1!)" },
          { name: "BMFBOVESPA:SML1!", displayName: "Small Caps Futures (SML1!)" }
        ]
      }]
    }}
    copyrightText="B3 Futures"
    copyrightUrl="https://br.tradingview.com/markets/"
  />
);

export default memo(TVBrazilFuturesWidget);