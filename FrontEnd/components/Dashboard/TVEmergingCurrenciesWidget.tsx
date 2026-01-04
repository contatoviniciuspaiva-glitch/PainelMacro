/**
 * ==============================================================================
 * TVEMERGINGCURRENCIESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVEmergingCurrenciesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVEmergingCurrenciesWidget = () => (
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
        name: "Emergentes",
        symbols: [
          { name: "FX_IDC:BRLUSD", displayName: "Brasil (USD/BRL)" },
          { name: "FX_IDC:USDMXN", displayName: "México (MXN/USD)" },
          { name: "FX_IDC:ZARUSD", displayName: "África do Sul (ZAR/USD)" },
          { name: "FX_IDC:TRYUSD", displayName: "Turquia (TRY/USD)" },
          { name: "FX_IDC:CNYUSD", displayName: "China (CNY/USD)" },
          { name: "FX_IDC:INRUSD", displayName: "Índia (INR/USD)" }
        ]
      }]
    }}
    copyrightText="Emerging FX"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVEmergingCurrenciesWidget);