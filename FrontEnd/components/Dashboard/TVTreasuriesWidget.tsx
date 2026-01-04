/**
 * ==============================================================================
 * TVTREASURIESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVTreasuriesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVTreasuriesWidget = () => (
  <BaseTradingViewWidget
    scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js"
    config={{
      colorTheme: "dark",
      locale: "br",
      largeChartUrl: "",
      isTransparent: false,
      showSymbolLogo: true,
      backgroundColor: "#0F0F0F",
      width: "100%",
      height: "100%",
      symbolsGroups: [{
        name: "",
        symbols: [
          { name: "PYTH:US02Y", displayName: "US02Y" },
          { name: "PYTH:US05Y", displayName: "US05Y" },
          { name: "PYTH:US10Y", displayName: "US10Y" },
          { name: "PYTH:US30Y", displayName: "US30Y" }
        ]
      }]
    }}
    copyrightText="Track all markets on TradingView"
    copyrightUrl="https://br.tradingview.com/markets/"
  />
);

export default memo(TVTreasuriesWidget);