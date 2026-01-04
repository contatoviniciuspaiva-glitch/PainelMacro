/**
 * ==============================================================================
 * TVVIXWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TVVixWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVVixWidget = () => (
  <div className="h-full w-full bg-[#0F0F0F]">
    <BaseTradingViewWidget
      scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-single-quote.js"
      config={{
        symbol: "CAPITALCOM:VIX",
        colorTheme: "dark",
        isTransparent: false,
        locale: "br",
        width: "100%",
        height: "100%",
        backgroundColor: "#0F0F0F"
      }}
      copyrightText=""
      copyrightUrl="https://www.tradingview.com/"
    />
  </div>
);

export default memo(TVVixWidget);