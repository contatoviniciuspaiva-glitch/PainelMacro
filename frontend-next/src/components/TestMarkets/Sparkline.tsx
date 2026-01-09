/**
 * ==============================================================================
 * SPARKLINE.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the TESTMARKETS module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to Sparkline.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */

import React from 'react';

interface SparklineProps {
    data: number[];
    color?: string; // Hex color or Tailwind class logic if implemented differently
    width?: number;
    height?: number;
}

export const Sparkline: React.FC<SparklineProps> = ({ data, color = "#10b981", width = 100, height = 30 }) => {
    if (!data || data.length < 2) return null;

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1; // Avoid division by zero

    // Normalize points to fit SVG dimensions
    const points = data.map((val, index) => {
        const x = (index / (data.length - 1)) * width;
        const y = height - ((val - min) / range) * height;
        return `${x},${y}`;
    }).join(' ');

    return (
        <svg width={width} height={height} className="overflow-visible">
            <polyline
                fill="none"
                stroke={color}
                strokeWidth="2"
                points={points}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            {/* Dot no final */}
            <circle 
                cx={width} 
                cy={height - ((data[data.length - 1] - min) / range) * height} 
                r="2" 
                fill={color} 
            />
        </svg>
    );
};

