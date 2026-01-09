/**
 * ==============================================================================
 * SIMPLEDRAWINGTOOLBAR.TSX - Barra de Ferramentas de Desenho Profissional
 * ==============================================================================
 * 
 * Toolbar estilo Bloomberg com ferramentas de desenho e controles rápidos
 * ==============================================================================
 */

import React, { useState } from 'react';
import { Type, Minus, Square, Circle, Trash2, MousePointer, Palette, X } from 'lucide-react';
import type { DrawingTool } from './DrawingOverlay';

// Paleta de cores predefinida
const COLOR_PALETTE = [
    '#f59e0b', // Amber (padrão)
    '#ef4444', // Vermelho
    '#22c55e', // Verde
    '#3b82f6', // Azul
    '#a855f7', // Roxo
    '#ec4899', // Rosa
    '#06b6d4', // Cyan
    '#ffffff', // Branco
];

const STROKE_WIDTHS = [1, 2, 3, 4];

interface SimpleDrawingToolbarProps {
    activeTool: DrawingTool;
    onToolChange: (tool: DrawingTool) => void;
    onClear: () => void;
    onDeleteSelected?: () => void;
    hasSelection?: boolean;
    elementCount: number;
    selectedColor: string;
    onColorChange: (color: string) => void;
    selectedWidth?: number;
    onWidthChange?: (width: number) => void;
    onClose?: () => void;
}

const tools: { id: DrawingTool; icon: React.ElementType; label: string; shortcut: string }[] = [
    { id: 'select', icon: MousePointer, label: 'Selecionar', shortcut: 'V' },
    { id: 'line', icon: Minus, label: 'Linha', shortcut: 'L' },
    { id: 'rectangle', icon: Square, label: 'Retângulo', shortcut: 'R' },
    { id: 'ellipse', icon: Circle, label: 'Elipse', shortcut: 'E' },
    { id: 'text', icon: Type, label: 'Texto', shortcut: 'T' },
];

export const SimpleDrawingToolbar: React.FC<SimpleDrawingToolbarProps> = ({
    activeTool,
    onToolChange,
    onClear,
    onDeleteSelected,
    hasSelection,
    elementCount,
    selectedColor,
    onColorChange,
    selectedWidth = 2,
    onWidthChange,
    onClose
}) => {
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [showWidthPicker, setShowWidthPicker] = useState(false);

    const handleClick = (e: React.MouseEvent, tool: DrawingTool) => {
        e.stopPropagation();
        e.preventDefault();
        onToolChange(tool);
    };

    const handleDeleteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        onDeleteSelected?.();
    };

    const handleClearClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.confirm('Limpar todos os desenhos?')) {
            onClear();
        }
    };

    const handleColorClick = (e: React.MouseEvent, color: string) => {
        e.stopPropagation();
        e.preventDefault();
        onColorChange(color);
        setShowColorPicker(false);
    };

    const handleWidthClick = (e: React.MouseEvent, width: number) => {
        e.stopPropagation();
        e.preventDefault();
        onWidthChange?.(width);
        setShowWidthPicker(false);
    };

    return (
        <div
            className="relative flex items-center gap-0.5 bg-[#18181b]/95 border border-zinc-700/50 rounded-xl px-1.5 py-1 shadow-2xl backdrop-blur-md"
            onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
            onClick={(e) => { e.stopPropagation(); }}
        >
            {/* Logo/Label */}
            <div className="px-2 py-1 text-[9px] font-bold text-zinc-500 uppercase tracking-wider border-r border-zinc-700/50 mr-1">
                Draw
            </div>

            {/* Ferramentas */}
            {tools.map(tool => {
                const Icon = tool.icon;
                const isActive = activeTool === tool.id;
                return (
                    <button
                        key={tool.id}
                        onClick={(e) => handleClick(e, tool.id)}
                        onMouseDown={(e) => { e.stopPropagation(); }}
                        className={`p-2 rounded-lg transition-all duration-150 ${isActive
                            ? 'bg-emerald-500/20 text-emerald-400 shadow-inner'
                            : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50'
                            }`}
                        title={`${tool.label} (${tool.shortcut})`}
                    >
                        <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
                    </button>
                );
            })}

            {/* Separador */}
            <div className="w-px h-5 bg-zinc-700/50 mx-1" />

            {/* Cor */}
            <div className="relative">
                <button
                    onClick={(e) => { e.stopPropagation(); setShowColorPicker(!showColorPicker); setShowWidthPicker(false); }}
                    onMouseDown={(e) => { e.stopPropagation(); }}
                    className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/50 transition-all flex items-center gap-1.5"
                    title="Cor"
                >
                    <div
                        className="w-4 h-4 rounded border-2 border-zinc-600"
                        style={{ backgroundColor: selectedColor }}
                    />
                </button>

                {showColorPicker && (
                    <div
                        className="absolute top-full left-1/2 -translate-x-1/2 mt-2 p-3 bg-[#18181b] border border-zinc-700 rounded-xl shadow-2xl z-[100] animate-in fade-in zoom-in-95 duration-150"
                        style={{ minWidth: '140px' }}
                        onMouseDown={(e) => { e.stopPropagation(); }}
                    >
                        <div className="flex flex-wrap gap-2 justify-center">
                            {COLOR_PALETTE.map(color => (
                                <button
                                    key={color}
                                    onClick={(e) => handleColorClick(e, color)}
                                    onMouseDown={(e) => { e.stopPropagation(); }}
                                    className={`w-7 h-7 rounded-lg border-2 transition-all hover:scale-110 flex-shrink-0 ${selectedColor === color
                                        ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-900 border-white'
                                        : 'border-zinc-600 hover:border-zinc-400'
                                        }`}
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Espessura */}
            <div className="relative">
                <button
                    onClick={(e) => { e.stopPropagation(); setShowWidthPicker(!showWidthPicker); setShowColorPicker(false); }}
                    onMouseDown={(e) => { e.stopPropagation(); }}
                    className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/50 transition-all flex items-center"
                    title="Espessura"
                >
                    <div className="w-4 flex items-center justify-center">
                        <div
                            className="rounded-full bg-current"
                            style={{ width: selectedWidth * 2 + 4, height: selectedWidth * 2 + 4 }}
                        />
                    </div>
                </button>

                {showWidthPicker && (
                    <div
                        className="absolute top-full left-1/2 -translate-x-1/2 mt-2 p-2 bg-[#18181b] border border-zinc-700 rounded-xl shadow-2xl z-50 flex gap-1.5 animate-in fade-in zoom-in-95 duration-150"
                        onMouseDown={(e) => { e.stopPropagation(); }}
                    >
                        {STROKE_WIDTHS.map(width => (
                            <button
                                key={width}
                                onClick={(e) => handleWidthClick(e, width)}
                                onMouseDown={(e) => { e.stopPropagation(); }}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${selectedWidth === width
                                    ? 'bg-emerald-500/20 ring-1 ring-emerald-500/50'
                                    : 'hover:bg-zinc-800'
                                    }`}
                                title={`${width}px`}
                            >
                                <div
                                    className="rounded-full bg-white"
                                    style={{ width: width * 2 + 4, height: width * 2 + 4 }}
                                />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Separador */}
            <div className="w-px h-5 bg-zinc-700/50 mx-1" />

            {/* Deletar selecionado */}
            {hasSelection && onDeleteSelected && (
                <button
                    onClick={handleDeleteClick}
                    onMouseDown={(e) => { e.stopPropagation(); }}
                    className="p-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all"
                    title="Deletar (Del)"
                >
                    <Trash2 size={16} />
                </button>
            )}

            {/* Limpar tudo */}
            {elementCount > 0 && (
                <button
                    onClick={handleClearClick}
                    onMouseDown={(e) => { e.stopPropagation(); }}
                    className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-800/50 transition-all"
                    title="Limpar Todos"
                >
                    <Trash2 size={14} />
                </button>
            )}

            {/* Contador */}
            {elementCount > 0 && (
                <span className="text-[10px] text-zinc-600 font-mono px-1">{elementCount}</span>
            )}

            {/* Fechar */}
            {onClose && (
                <>
                    <div className="w-px h-5 bg-zinc-700/50 mx-1" />
                    <button
                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                        onMouseDown={(e) => { e.stopPropagation(); }}
                        className="p-2 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800/50 transition-all"
                        title="Fechar"
                    >
                        <X size={14} />
                    </button>
                </>
            )}
        </div>
    );
};

export default SimpleDrawingToolbar;
