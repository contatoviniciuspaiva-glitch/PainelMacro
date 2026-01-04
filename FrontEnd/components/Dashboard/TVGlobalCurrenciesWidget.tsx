/**
 * ==============================================================================
 * TVGLOBALCURRENCIESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVGlobalCurrenciesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVGlobalCurrenciesWidget = () => (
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
        name: "Composição DXY",
        symbols: [
          { name: "FXOPEN:DXY", displayName: "DXY (DXY)" },
          { name: "FX:EURUSD", displayName: "Euro (EURUSD)" },
          { name: "FX_IDC:JPYUSD", displayName: "Yene (JPYUSD)" },
          { name: "FX:GBPUSD", displayName: "Libra (GBPUSD)" },
          { name: "FX_IDC:CADUSD", displayName: "Dólar Canadense (CADUSD)" },
          { name: "FX_IDC:SEKUSD", displayName: "Coroa Sueca (SEKUSD)" },
          { name: "FX_IDC:CHFUSD", displayName: "Franco Suiço (CHFUSD)" }
        ]
      }]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVGlobalCurrenciesWidget);