/**
 * ==============================================================================
 * DRAWINGPROPERTIESPANEL.TSX - Painel de Propriedades para Elementos
 * ==============================================================================
 * 
 * Painel flutuante estilo Bloomberg para editar propriedades de elementos:
 * - Cor
 * - Espessura da linha
 * - Estilo (sólido, tracejado, pontilhado)
 * - Opacidade
 * - Deletar
 * ==============================================================================
 */

import React from 'react';
import { Trash2, Minus } from 'lucide-react';
import type { DrawingElement } from './DrawingOverlay';

const COLORS = [
    '#f59e0b', // Amber
    '#ef4444', // Vermelho
    '#22c55e', // Verde
    '#3b82f6', // Azul
    '#a855f7', // Roxo
    '#ec4899', // Rosa
    '#06b6d4', // Cyan
    '#ffffff', // Branco
];

const STROKE_WIDTHS = [1, 2, 3, 4, 6];

const STROKE_STYLES: { id: string; label: string; dasharray?: string }[] = [
    { id: 'solid', label: '—' },
    { id: 'dashed', label: '- -' },
    { id: 'dotted', label: '···' },
];

interface DrawingPropertiesPanelProps {
    element: DrawingElement | null;
    onUpdate: (updates: Partial<DrawingElement>) => void;
    onDelete: () => void;
    position?: { x: number; y: number };
}

export const DrawingPropertiesPanel: React.FC<DrawingPropertiesPanelProps> = ({
    element,
    onUpdate,
    onDelete,
    position
}) => {
    if (!element) return null;

    const currentColor = element.stroke || element.fill || '#f59e0b';
    const currentWidth = element.strokeWidth || 2;
    const currentDash = element.strokeDasharray;
    const currentStyle = currentDash === '8,4' ? 'dashed' : currentDash === '2,2' ? 'dotted' : 'solid';

    const getDashArray = (style: string) => {
        switch (style) {
            case 'dashed': return '8,4';
            case 'dotted': return '2,2';
            default: return undefined;
        }
    };

    return (
        <div
            className="absolute z-30 bg-zinc-900/95 border border-zinc-700 rounded-lg shadow-2xl backdrop-blur-sm p-2 flex items-center gap-2 animate-in fade-in zoom-in-95 duration-150"
            style={{
                left: position?.x ?? 0,
                top: (position?.y ?? 0) + 10,
                transform: 'translateX(-50%)'
            }}
            onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Cores */}
            <div className="flex items-center gap-1 pr-2 border-r border-zinc-700">
                {COLORS.map(color => (
                    <button
                        key={color}
                        onClick={() => onUpdate({
                            stroke: element.type !== 'text' ? color : element.stroke,
                            fill: element.type === 'text' ? color : element.fill
                        })}
                        className={`w-4 h-4 rounded-sm border transition-all hover:scale-110 ${currentColor === color
                                ? 'ring-1 ring-white ring-offset-1 ring-offset-zinc-900 border-white'
                                : 'border-zinc-600 hover:border-zinc-400'
                            }`}
                        style={{ backgroundColor: color }}
                        title={color}
                    />
                ))}
            </div>

            {/* Espessura (só para não-texto) */}
            {element.type !== 'text' && (
                <div className="flex items-center gap-1 pr-2 border-r border-zinc-700">
                    {STROKE_WIDTHS.map(width => (
                        <button
                            key={width}
                            onClick={() => onUpdate({ strokeWidth: width })}
                            className={`w-6 h-6 rounded flex items-center justify-center transition-all ${currentWidth === width
                                    ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/50'
                                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                                }`}
                            title={`${width}px`}
                        >
                            <Minus size={width * 2 + 6} strokeWidth={width} />
                        </button>
                    ))}
                </div>
            )}

            {/* Estilo da linha (só para não-texto) */}
            {element.type !== 'text' && (
                <div className="flex items-center gap-1 pr-2 border-r border-zinc-700">
                    {STROKE_STYLES.map(style => (
                        <button
                            key={style.id}
                            onClick={() => onUpdate({ strokeDasharray: getDashArray(style.id) })}
                            className={`px-2 py-1 rounded text-[10px] font-mono transition-all ${currentStyle === style.id
                                    ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/50'
                                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                                }`}
                            title={style.id}
                        >
                            {style.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Deletar */}
            <button
                onClick={onDelete}
                className="p-1.5 rounded text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all"
                title="Deletar (Del)"
            >
                <Trash2 size={14} />
            </button>
        </div>
    );
};

export default DrawingPropertiesPanel;
