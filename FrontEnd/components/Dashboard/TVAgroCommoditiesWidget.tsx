/**
 * ==============================================================================
 * TVAGROCOMMODITIESWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVAgroCommoditiesWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVAgroCommoditiesWidget = () => (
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
        name: "Commodities Agrícolas ",
        symbols: [
          { name: "CAPITALCOM:SOYBEAN", displayName: "Soja (SOYBEAN)" },
          { name: "CAPITALCOM:CORN", displayName: "Milho (CORN)" },
          { name: "CAPITALCOM:COFFE", displayName: "Café (COFFEEARABICA)" },
          { name: "BMFBOVESPA:BGI1!", displayName: "Boi Gordo (BGI1!)" }
        ]
      }]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVAgroCommoditiesWidget);