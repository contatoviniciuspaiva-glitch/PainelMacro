/**
 * ==============================================================================
 * BASETRADINGVIEWWIDGET.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the DASHBOARD module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to BaseTradingViewWidget.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useRef, memo } from 'react';
import { Logo } from '../Layout/Logo';

interface BaseWidgetProps {
  scriptSrc: string;
  config: any;
  copyrightText?: string;
  copyrightUrl?: string;
}

const BaseTradingViewWidget: React.FC<BaseWidgetProps> = ({ 
  scriptSrc, 
  config
}) => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    
    // Evita injeção duplicada em re-renders
    if (container.current.querySelector('script')) return;

    const script = document.createElement("script");
    script.src = scriptSrc;
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify(config);
    container.current.appendChild(script);
  }, [scriptSrc, config]);

  return (
    <div className="tradingview-widget-container relative" ref={container} style={{ width: "100%", height: "100%" }}>
      <div className="tradingview-widget-container__widget" style={{ height: "100%", width: "100%" }}></div>
      
      {/* WHITE LABEL OVERLAY - Cobre a logo do TradingView */}
      <div className="absolute bottom-2 left-2 z-50 pointer-events-none bg-[#09090b] px-1 rounded-sm">
          <Logo height={18} showIcon={true} />
      </div>
    </div>
  );
};

// Memoização para evitar re-renderizações desnecessárias
export default memo(BaseTradingViewWidget);
