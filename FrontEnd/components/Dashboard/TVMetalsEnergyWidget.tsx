/**
 * ==============================================================================
 * TVMETALSENERGYWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVMetalsEnergyWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVMetalsEnergyWidget = () => (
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
          name: "Energia",
          symbols: [
            { name: "TVC:UKOIL", displayName: "Petroleo Brent (UKOIL)" },
            { name: "TVC:USOIL", displayName: "Petroleo WTI (USOIL)" },
            { name: "PEPPERSTONE:NATGAS", displayName: "Gás Natural (NATGAS)" }
          ]
        },
        {
          name: "Metais Industriais",
          symbols: [
            { name: "CAPITALCOM:TSI", displayName: "Minério de Ferro (TSI)" },
            { name: "COPPER", displayName: "Minério de Cobre (HG1!)" }
          ]
        },
        {
          name: "Metais Preciosos",
          symbols: [
            { name: "OANDA:XAUUSD", displayName: "Ouro (XAUUSD)" },
            { name: "OANDA:XAGUSD", displayName: "Prata (XAGUSD)" }
          ]
        }
      ]
    }}
    copyrightText="Commodities"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVMetalsEnergyWidget);