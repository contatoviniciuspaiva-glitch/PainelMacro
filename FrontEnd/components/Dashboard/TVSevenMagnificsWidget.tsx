/**
 * ==============================================================================
 * TVSEVENMAGNIFICSWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVSevenMagnificsWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVSevenMagnificsWidget = () => (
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
          { name: "NASDAQ:NVDA", displayName: "NVIDIA (NVDA)" },
          { name: "NASDAQ:MSFT", displayName: "MICROSOFT (MSFT)" },
          { name: "NASDAQ:META", displayName: "META (META)" },
          { name: "NASDAQ:TSLA", displayName: "TESLA (TSLA)" },
          { name: "NASDAQ:GOOGL", displayName: "GOOGLE (GOOGL)" },
          { name: "NASDAQ:AMZN", displayName: "AMAZON (AMZN)" },
          { name: "NASDAQ:AAPL", displayName: "APPLE (AAPL)" }
        ]
      }]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVSevenMagnificsWidget);