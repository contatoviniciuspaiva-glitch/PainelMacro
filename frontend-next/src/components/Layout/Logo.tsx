/**
 * ==============================================================================
 * LOGO.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the LAYOUT module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to Logo.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React from 'react';

interface LogoProps {
  className?: string;
  height?: number;
  showIcon?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = "", height = 32, showIcon = true }) => {
  // Ajusta a largura base dependendo se o ícone é mostrado ou não
  // Com ícone: largura ~180px | Sem ícone: largura ~145px
  const baseWidth = showIcon ? 180 : 145;
  const width = height * (baseWidth / 32); 

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${baseWidth} 32`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Painel Macro Logo"
    >
      {showIcon && (
        <>
          {/* Ícone: Activity Pulse Estilizado */}
          <path
            d="M2 16H6L10 6L18 26L22 16H26"
            stroke="#10B981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Moldura sutil do ícone */}
          <rect 
            x="0.5" 
            y="0.5" 
            width="28" 
            height="31" 
            rx="4" 
            stroke="#10B981" 
            strokeOpacity="0.2" 
            strokeWidth="1"
          />
        </>
      )}

      {/* Texto: PAINEL */}
      <text
        x={showIcon ? "36" : "0"}
        y="23"
        fill="#F4F4F5"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        fontSize="20"
        fontWeight="800"
        letterSpacing="-0.5"
      >
        PAINEL
      </text>

      {/* Texto: MACRO */}
      <text
        x={showIcon ? "110" : "74"}
        y="23"
        fill="#10B981"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        fontSize="20"
        fontWeight="800"
        letterSpacing="-0.5"
      >
        MACRO
      </text>
    </svg>
  );
};


