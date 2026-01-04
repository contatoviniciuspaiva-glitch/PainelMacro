/**
 * ==============================================================================
 * TRADINGVIEWWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the CALENDAR module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to TradingViewWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, memo } from 'react';
import { Logo } from '../Layout/Logo';

function TradingViewWidget() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(
    () => {
      if (!container.current) return;
      
      // Prevent duplicate script injection during re-renders
      if (container.current.querySelector('script')) return;

      const script = document.createElement("script");
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-events.js";
      script.type = "text/javascript";
      script.async = true;
      script.innerHTML = `
        {
          "colorTheme": "dark",
          "isTransparent": false,
          "locale": "br",
          "countryFilter": "us,br,cn,eu,jp",
          "importanceFilter": "0,1",
          "width": "100%",
          "height": "100%"
        }`;
      container.current.appendChild(script);
    },
    []
  );

  return (
    <div className="tradingview-widget-container relative" ref={container} style={{ height: "100%", width: "100%" }}>
      <div className="tradingview-widget-container__widget" style={{ height: "100%", width: "100%" }}></div>
      
      {/* WHITE LABEL OVERLAY */}
      <div className="absolute bottom-3 left-3 z-50 pointer-events-none bg-[#0F0F0F] px-2 py-1 rounded">
          <Logo height={20} showIcon={true} />
      </div>
    </div>
  );
}

export default memo(TradingViewWidget);
