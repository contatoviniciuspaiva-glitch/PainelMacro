/**
 * ==============================================================================
 * TVETFSWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVETFsWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVETFsWidget = () => (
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
          name: "Classificação",
          symbols: [
            { name: "AMEX:VTV", displayName: "Empresas de Valor (VTV)" },
            { name: "AMEX:VUG", displayName: "Empresas de Crescimento" },
            { name: "CBOE:VFQY", displayName: "Empresas de Qualidade" },
            { name: "CBOE:VFMO", displayName: "Empresas de Momento" }
          ]
        },
        {
          name: "Capitalização",
          symbols: [
            { name: "AMEX:MGC", displayName: "Mega Caps (MGC)" },
            { name: "AMEX:VV", displayName: "Large Cap (VV)" },
            { name: "AMEX:VO", displayName: "Mid Cap (VO)" },
            { name: "AMEX:VB", displayName: "Small Cap (VB)" }
          ]
        }
      ]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVETFsWidget);