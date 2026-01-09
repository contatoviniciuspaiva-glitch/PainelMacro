/**
 * ==============================================================================
 * CHARTTOOLBAR.TSX - Barra de Ferramentas de Anotação
 * ==============================================================================
 * 
 * Componente de ferramentas para desenhar em gráficos ECharts.
 * Suporta linhas, textos, retângulos e outras formas.
 * 
 * Autor: PainelMacro Team
 * Última Atualização: 2026-01-07
 * ==============================================================================
 */

import React from 'react';
import {
    MousePointer2,
    Minus,
    MoveVertical,
    TrendingUp,
    Type,
    Square,
    Trash2,
    XCircle,
    Crosshair
} from 'lucide-react';

export type AnnotationTool =
    | 'select'        // Selecionar/mover anotação
    | 'hline'         // Linha horizontal
    | 'vline'         // Linha vertical
    | 'trendline'     // Linha de tendência (2 pontos)
    | 'text'          // Texto/anotação
    | 'rectangle'     // Retângulo/área
    | 'crosshair';    // Mira de precisão

export interface ChartAnnotation {
    id: string;
    type: AnnotationTool;
    widgetId: string;
    // Coordenadas em valores do gráfico (não pixels)
    data: {
        // Para hline
        yValue?: number;
        // Para vline
        xValue?: number | string;
        // Para trendline/rectangle
        x1?: number | string;
        y1?: number;
        x2?: number | string;
        y2?: number;
        // Para text
        text?: string;
        x?: number | string;
        y?: number;
        // Flag para indicar que coordenadas são em pixels (fallback)
        isPixel?: boolean;
    };
    style?: {
        color?: string;
        lineWidth?: number;
        lineDash?: number[];
        fontSize?: number;
        backgroundColor?: string;
    };
    createdAt: string;
}

interface ChartToolbarProps {
    activeTool: AnnotationTool;
    onToolChange: (tool: AnnotationTool) => void;
    onClearAll: () => void;
    onDeleteSelected: () => void;
    hasSelection?: boolean;
    annotationCount?: number;
    compact?: boolean;
}

const TOOLS: { id: AnnotationTool; icon: React.ElementType; label: string; shortcut?: string }[] = [
    { id: 'select', icon: MousePointer2, label: 'Selecionar', shortcut: 'V' },
    { id: 'crosshair', icon: Crosshair, label: 'Mira', shortcut: 'C' },
    { id: 'hline', icon: Minus, label: 'Linha Horizontal', shortcut: 'H' },
    { id: 'vline', icon: MoveVertical, label: 'Linha Vertical', shortcut: 'L' },
    { id: 'trendline', icon: TrendingUp, label: 'Linha de Tendência', shortcut: 'T' },
    { id: 'text', icon: Type, label: 'Texto', shortcut: 'X' },
    { id: 'rectangle', icon: Square, label: 'Retângulo', shortcut: 'R' },
];

export const ChartToolbar: React.FC<ChartToolbarProps> = ({
    activeTool,
    onToolChange,
    onClearAll,
    onDeleteSelected,
    hasSelection = false,
    annotationCount = 0,
    compact = false
}) => {
    return (
        <div className={`flex items-center gap-1 ${compact ? 'p-1' : 'p-2'} bg-zinc-900/95 backdrop-blur border border-zinc-800 rounded-lg shadow-xl`}>
            {/* Ferramentas de desenho */}
            {TOOLS.map(tool => (
                <button
                    key={tool.id}
                    onClick={() => onToolChange(tool.id)}
                    title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ''}`}
                    className={`
                        ${compact ? 'w-7 h-7' : 'w-8 h-8'} 
                        flex items-center justify-center rounded transition-all
                        ${activeTool === tool.id
                            ? 'bg-emerald-600 text-white shadow-lg'
                            : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                        }
                    `}
                >
                    <tool.icon size={compact ? 14 : 16} />
                </button>
            ))}

            {/* Separador */}
            <div className="w-px h-5 bg-zinc-700 mx-1" />

            {/* Ações */}
            <button
                onClick={onDeleteSelected}
                disabled={!hasSelection}
                title="Apagar selecionado (Del)"
                className={`
                    ${compact ? 'w-7 h-7' : 'w-8 h-8'} 
                    flex items-center justify-center rounded transition-all
                    ${hasSelection
                        ? 'text-rose-400 hover:text-rose-300 hover:bg-rose-500/20'
                        : 'text-zinc-600 cursor-not-allowed'
                    }
                `}
            >
                <Trash2 size={compact ? 14 : 16} />
            </button>

            <button
                onClick={onClearAll}
                disabled={annotationCount === 0}
                title="Limpar todas anotações"
                className={`
                    ${compact ? 'w-7 h-7' : 'w-8 h-8'} 
                    flex items-center justify-center rounded transition-all
                    ${annotationCount > 0
                        ? 'text-zinc-400 hover:text-rose-400 hover:bg-rose-500/20'
                        : 'text-zinc-600 cursor-not-allowed'
                    }
                `}
            >
                <XCircle size={compact ? 14 : 16} />
            </button>

            {/* Contador */}
            {annotationCount > 0 && (
                <span className="text-[10px] text-zinc-500 font-mono ml-1">
                    {annotationCount}
                </span>
            )}
        </div>
    );
};

export default ChartToolbar;
