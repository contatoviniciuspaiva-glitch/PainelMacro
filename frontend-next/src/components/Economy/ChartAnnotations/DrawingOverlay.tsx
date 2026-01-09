/**
 * ==============================================================================
 * DRAWINGOVERLAY.TSX - Overlay SVG Profissional para Desenho
 * ==============================================================================
 * 
 * Ferramentas de anotação estilo Bloomberg com:
 * - Desenho de formas (linha, seta, retângulo, elipse, texto)
 * - Linhas horizontais e verticais (1 clique)
 * - Canal (duas linhas paralelas)
 * - Handles de redimensionamento
 * - Arrastar elementos
 * ==============================================================================
 */

import React, { useCallback, useRef, useState, useEffect } from 'react';

export type DrawingTool = 'select' | 'line' | 'arrow' | 'hline' | 'vline' | 'channel' | 'rectangle' | 'ellipse' | 'text';

export interface DrawingElement {
    id: string;
    type: DrawingTool;
    x?: number;
    y?: number;
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
    width?: number;
    height?: number;
    text?: string;
    stroke?: string;
    strokeWidth?: number;
    strokeDasharray?: string;
    fill?: string;
    fontSize?: number;
    opacity?: number;
    // Para canal
    channelWidth?: number;
}

interface DrawingOverlayProps {
    width: number;
    height: number;
    activeTool: DrawingTool;
    elements: DrawingElement[];
    onElementsChange: (elements: DrawingElement[]) => void;
    onToolComplete?: () => void;
    selectedId?: string | null;
    onSelect?: (id: string | null) => void;
    strokeColor?: string;
    strokeWidth?: number;
    strokeStyle?: 'solid' | 'dashed' | 'dotted';
}

const generateId = () => `draw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

type HandlePosition = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'start' | 'end';

const HANDLE_SIZE = 8;

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({
    width,
    height,
    activeTool,
    elements,
    onElementsChange,
    onToolComplete,
    selectedId,
    onSelect,
    strokeColor = '#f59e0b',
    strokeWidth = 2,
    strokeStyle = 'solid'
}) => {
    const svgRef = useRef<SVGSVGElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
    const [currentElement, setCurrentElement] = useState<DrawingElement | null>(null);

    // Estados para arrastar elementos
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
    const [dragElementId, setDragElementId] = useState<string | null>(null);

    // Estados para resize
    const [isResizing, setIsResizing] = useState(false);
    const [resizeHandle, setResizeHandle] = useState<HandlePosition | null>(null);
    const [resizeStartPos, setResizeStartPos] = useState<{ x: number; y: number } | null>(null);
    const [resizeElementId, setResizeElementId] = useState<string | null>(null);

    // Estados para edição inline de texto
    const [isEditingText, setIsEditingText] = useState(false);
    const [textEditPosition, setTextEditPosition] = useState<{ x: number; y: number } | null>(null);
    const [textEditValue, setTextEditValue] = useState('');
    const [editingTextId, setEditingTextId] = useState<string | null>(null);
    const textInputRef = useRef<HTMLInputElement>(null);

    const getStrokeDasharray = () => {
        if (strokeStyle === 'dashed') return '8,4';
        if (strokeStyle === 'dotted') return '2,2';
        return undefined;
    };

    const getMousePosition = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        if (!svgRef.current) return { x: 0, y: 0 };
        const rect = svgRef.current.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }, []);

    const getCursor = () => {
        if (isResizing) return 'grabbing';
        if (isDragging) return 'grabbing';
        if (activeTool === 'select') return 'default';
        if (activeTool === 'text') return 'text';
        if (activeTool === 'hline') return 'row-resize';
        if (activeTool === 'vline') return 'col-resize';
        return 'crosshair';
    };

    // Teclado
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedId) {
                    onElementsChange(elements.filter(el => el.id !== selectedId));
                    onSelect?.(null);
                }
            }
            if (e.key === 'Escape') {
                onSelect?.(null);
                setIsDrawing(false);
                setCurrentElement(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedId, elements, onElementsChange, onSelect]);

    const handleElementMouseDown = useCallback((e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        e.preventDefault();

        if (activeTool === 'select') {
            onSelect?.(id);
            const pos = getMousePosition(e as any);
            setIsDragging(true);
            setDragStartPos(pos);
            setDragElementId(id);
        }
    }, [activeTool, onSelect, getMousePosition]);

    const handleMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        e.stopPropagation();
        e.preventDefault();

        if (activeTool === 'select') {
            onSelect?.(null);
            return;
        }

        const pos = getMousePosition(e);

        // Linha Vertical - 1 clique
        if (activeTool === 'vline') {
            const newElement: DrawingElement = {
                id: generateId(),
                type: 'vline',
                x1: pos.x,
                y1: 0,
                x2: pos.x,
                y2: height,
                stroke: strokeColor,
                strokeWidth: strokeWidth,
                strokeDasharray: getStrokeDasharray()
            };
            onElementsChange([...elements, newElement]);
            onSelect?.(newElement.id);
            onToolComplete?.();
            return;
        }

        // Linha Horizontal - 1 clique
        if (activeTool === 'hline') {
            const newElement: DrawingElement = {
                id: generateId(),
                type: 'hline',
                x1: 0,
                y1: pos.y,
                x2: width,
                y2: pos.y,
                stroke: strokeColor,
                strokeWidth: strokeWidth,
                strokeDasharray: getStrokeDasharray()
            };
            onElementsChange([...elements, newElement]);
            onSelect?.(newElement.id);
            onToolComplete?.();
            return;
        }

        // Texto - edição inline
        if (activeTool === 'text') {
            const newId = generateId();
            setTextEditPosition(pos);
            setTextEditValue('');
            setEditingTextId(newId);
            setIsEditingText(true);
            // Focus no input após renderização
            setTimeout(() => textInputRef.current?.focus(), 50);
            return;
        }

        // Desenhos com arraste
        setIsDrawing(true);
        setStartPoint(pos);

        const newElement: DrawingElement = {
            id: generateId(),
            type: activeTool,
            stroke: strokeColor,
            strokeWidth: strokeWidth,
            strokeDasharray: getStrokeDasharray()
        };

        if (activeTool === 'line' || activeTool === 'arrow' || activeTool === 'channel') {
            newElement.x1 = pos.x;
            newElement.y1 = pos.y;
            newElement.x2 = pos.x;
            newElement.y2 = pos.y;
            if (activeTool === 'channel') {
                newElement.channelWidth = 50;
            }
        } else {
            newElement.x = pos.x;
            newElement.y = pos.y;
            newElement.width = 0;
            newElement.height = 0;
        }

        setCurrentElement(newElement);
    }, [activeTool, elements, getMousePosition, onElementsChange, onToolComplete, strokeColor, strokeWidth, strokeStyle, onSelect, width, height]);

    const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        e.stopPropagation();

        // Resize
        if (isResizing && resizeHandle && resizeStartPos && resizeElementId) {
            const pos = getMousePosition(e);
            const dx = pos.x - resizeStartPos.x;
            const dy = pos.y - resizeStartPos.y;

            const updatedElements = elements.map(el => {
                if (el.id !== resizeElementId) return el;

                const updated = { ...el };

                if (el.type === 'line' || el.type === 'arrow' || el.type === 'channel') {
                    if (resizeHandle === 'start') {
                        updated.x1 = (el.x1 || 0) + dx;
                        updated.y1 = (el.y1 || 0) + dy;
                    } else if (resizeHandle === 'end') {
                        updated.x2 = (el.x2 || 0) + dx;
                        updated.y2 = (el.y2 || 0) + dy;
                    }
                } else if (el.type === 'hline') {
                    updated.y1 = (el.y1 || 0) + dy;
                    updated.y2 = (el.y2 || 0) + dy;
                } else if (el.type === 'vline') {
                    updated.x1 = (el.x1 || 0) + dx;
                    updated.x2 = (el.x2 || 0) + dx;
                } else {
                    // Rect/Ellipse resize
                    const x = el.x || 0;
                    const y = el.y || 0;
                    const w = el.width || 0;
                    const h = el.height || 0;

                    switch (resizeHandle) {
                        case 'nw':
                            updated.x = x + dx;
                            updated.y = y + dy;
                            updated.width = w - dx;
                            updated.height = h - dy;
                            break;
                        case 'n':
                            updated.y = y + dy;
                            updated.height = h - dy;
                            break;
                        case 'ne':
                            updated.y = y + dy;
                            updated.width = w + dx;
                            updated.height = h - dy;
                            break;
                        case 'e':
                            updated.width = w + dx;
                            break;
                        case 'se':
                            updated.width = w + dx;
                            updated.height = h + dy;
                            break;
                        case 's':
                            updated.height = h + dy;
                            break;
                        case 'sw':
                            updated.x = x + dx;
                            updated.width = w - dx;
                            updated.height = h + dy;
                            break;
                        case 'w':
                            updated.x = x + dx;
                            updated.width = w - dx;
                            break;
                    }

                    if ((updated.width || 0) < 10) updated.width = 10;
                    if ((updated.height || 0) < 10) updated.height = 10;
                }

                return updated;
            });

            onElementsChange(updatedElements);
            setResizeStartPos(pos);
            return;
        }

        // Drag
        if (isDragging && dragStartPos && dragElementId) {
            const pos = getMousePosition(e);
            const dx = pos.x - dragStartPos.x;
            const dy = pos.y - dragStartPos.y;

            const updatedElements = elements.map(el => {
                if (el.id !== dragElementId) return el;

                const updated = { ...el };
                if (el.type === 'line' || el.type === 'arrow' || el.type === 'channel') {
                    updated.x1 = (el.x1 || 0) + dx;
                    updated.y1 = (el.y1 || 0) + dy;
                    updated.x2 = (el.x2 || 0) + dx;
                    updated.y2 = (el.y2 || 0) + dy;
                } else if (el.type === 'hline') {
                    updated.y1 = (el.y1 || 0) + dy;
                    updated.y2 = (el.y2 || 0) + dy;
                } else if (el.type === 'vline') {
                    updated.x1 = (el.x1 || 0) + dx;
                    updated.x2 = (el.x2 || 0) + dx;
                } else {
                    updated.x = (el.x || 0) + dx;
                    updated.y = (el.y || 0) + dy;
                }
                return updated;
            });

            onElementsChange(updatedElements);
            setDragStartPos(pos);
            return;
        }

        // Desenho
        if (!isDrawing || !startPoint || !currentElement) return;

        const pos = getMousePosition(e);

        if (currentElement.type === 'line' || currentElement.type === 'arrow' || currentElement.type === 'channel') {
            setCurrentElement({
                ...currentElement,
                x2: pos.x,
                y2: pos.y
            });
        } else {
            setCurrentElement({
                ...currentElement,
                width: pos.x - startPoint.x,
                height: pos.y - startPoint.y
            });
        }
    }, [isDrawing, startPoint, currentElement, isDragging, dragStartPos, dragElementId, isResizing, resizeHandle, resizeStartPos, resizeElementId, getMousePosition, elements, onElementsChange]);

    const handleMouseUp = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        e.stopPropagation();

        // Stop resize
        if (isResizing) {
            setIsResizing(false);
            setResizeHandle(null);
            setResizeStartPos(null);
            setResizeElementId(null);
            return;
        }

        // Stop drag
        if (isDragging) {
            setIsDragging(false);
            setDragStartPos(null);
            setDragElementId(null);
            return;
        }

        if (!isDrawing || !currentElement) return;

        // Validate size
        let isValid = true;
        if (currentElement.type === 'line' || currentElement.type === 'arrow' || currentElement.type === 'channel') {
            const dx = Math.abs((currentElement.x2 || 0) - (currentElement.x1 || 0));
            const dy = Math.abs((currentElement.y2 || 0) - (currentElement.y1 || 0));
            isValid = dx > 5 || dy > 5;
        } else {
            isValid = Math.abs(currentElement.width || 0) > 5 && Math.abs(currentElement.height || 0) > 5;
        }

        if (isValid) {
            // Normalize rect
            if ((currentElement.type === 'rectangle' || currentElement.type === 'ellipse') && currentElement.width !== undefined && currentElement.height !== undefined) {
                const normalized = { ...currentElement };
                const w = normalized.width || 0;
                const h = normalized.height || 0;
                if (w < 0) {
                    normalized.x = (normalized.x || 0) + w;
                    normalized.width = Math.abs(w);
                }
                if (h < 0) {
                    normalized.y = (normalized.y || 0) + h;
                    normalized.height = Math.abs(h);
                }
                onElementsChange([...elements, normalized]);
                onSelect?.(normalized.id);
            } else {
                onElementsChange([...elements, currentElement]);
                onSelect?.(currentElement.id);
            }
        }

        setIsDrawing(false);
        setStartPoint(null);
        setCurrentElement(null);
        onToolComplete?.();
    }, [isDrawing, currentElement, isDragging, isResizing, elements, onElementsChange, onToolComplete, onSelect]);

    const handleResizeMouseDown = useCallback((e: React.MouseEvent, id: string, handle: HandlePosition) => {
        e.stopPropagation();
        e.preventDefault();
        const pos = getMousePosition(e as any);
        setIsResizing(true);
        setResizeHandle(handle);
        setResizeStartPos(pos);
        setResizeElementId(id);
    }, [getMousePosition]);

    // Renderizar handles
    const renderResizeHandles = (el: DrawingElement) => {
        if (selectedId !== el.id || activeTool !== 'select') return null;

        const handles: React.ReactNode[] = [];
        const handleStyle = "fill-white stroke-emerald-500 stroke-2 cursor-pointer";

        if (el.type === 'line' || el.type === 'arrow' || el.type === 'channel') {
            handles.push(
                <circle
                    key={`${el.id}-start`}
                    cx={el.x1}
                    cy={el.y1}
                    r={HANDLE_SIZE / 2}
                    className={handleStyle}
                    style={{ cursor: 'move' }}
                    onMouseDown={(e) => handleResizeMouseDown(e, el.id, 'start')}
                />,
                <circle
                    key={`${el.id}-end`}
                    cx={el.x2}
                    cy={el.y2}
                    r={HANDLE_SIZE / 2}
                    className={handleStyle}
                    style={{ cursor: 'move' }}
                    onMouseDown={(e) => handleResizeMouseDown(e, el.id, 'end')}
                />
            );
        } else if (el.type === 'hline') {
            const midX = ((el.x1 || 0) + (el.x2 || width)) / 2;
            handles.push(
                <circle
                    key={`${el.id}-mid`}
                    cx={midX}
                    cy={el.y1}
                    r={HANDLE_SIZE / 2}
                    className={handleStyle}
                    style={{ cursor: 'ns-resize' }}
                    onMouseDown={(e) => handleResizeMouseDown(e, el.id, 'n')}
                />
            );
        } else if (el.type === 'vline') {
            const midY = ((el.y1 || 0) + (el.y2 || height)) / 2;
            handles.push(
                <circle
                    key={`${el.id}-mid`}
                    cx={el.x1}
                    cy={midY}
                    r={HANDLE_SIZE / 2}
                    className={handleStyle}
                    style={{ cursor: 'ew-resize' }}
                    onMouseDown={(e) => handleResizeMouseDown(e, el.id, 'e')}
                />
            );
        } else if (el.type === 'rectangle' || el.type === 'ellipse') {
            const x = el.x || 0;
            const y = el.y || 0;
            const w = el.width || 0;
            const h = el.height || 0;

            const positions: { pos: HandlePosition; cx: number; cy: number; cursor: string }[] = [
                { pos: 'nw', cx: x, cy: y, cursor: 'nwse-resize' },
                { pos: 'n', cx: x + w / 2, cy: y, cursor: 'ns-resize' },
                { pos: 'ne', cx: x + w, cy: y, cursor: 'nesw-resize' },
                { pos: 'e', cx: x + w, cy: y + h / 2, cursor: 'ew-resize' },
                { pos: 'se', cx: x + w, cy: y + h, cursor: 'nwse-resize' },
                { pos: 's', cx: x + w / 2, cy: y + h, cursor: 'ns-resize' },
                { pos: 'sw', cx: x, cy: y + h, cursor: 'nesw-resize' },
                { pos: 'w', cx: x, cy: y + h / 2, cursor: 'ew-resize' }
            ];

            positions.forEach(({ pos, cx, cy, cursor }) => {
                handles.push(
                    <rect
                        key={`${el.id}-${pos}`}
                        x={cx - HANDLE_SIZE / 2}
                        y={cy - HANDLE_SIZE / 2}
                        width={HANDLE_SIZE}
                        height={HANDLE_SIZE}
                        className={handleStyle}
                        style={{ cursor }}
                        onMouseDown={(e) => handleResizeMouseDown(e, el.id, pos)}
                    />
                );
            });
        }

        return handles;
    };

    // Renderizar seta
    const renderArrowHead = (x1: number, y1: number, x2: number, y2: number, stroke: string, strokeWidth: number) => {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const arrowLength = 12 + strokeWidth * 2;
        const arrowAngle = Math.PI / 6;

        const p1x = x2 - arrowLength * Math.cos(angle - arrowAngle);
        const p1y = y2 - arrowLength * Math.sin(angle - arrowAngle);
        const p2x = x2 - arrowLength * Math.cos(angle + arrowAngle);
        const p2y = y2 - arrowLength * Math.sin(angle + arrowAngle);

        return (
            <polygon
                points={`${x2},${y2} ${p1x},${p1y} ${p2x},${p2y}`}
                fill={stroke}
            />
        );
    };

    // Renderizar canal
    const renderChannel = (el: DrawingElement, isSelected: boolean) => {
        const x1 = el.x1 || 0;
        const y1 = el.y1 || 0;
        const x2 = el.x2 || 0;
        const y2 = el.y2 || 0;
        const channelWidth = el.channelWidth || 50;

        // Calcular perpendicular
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy);
        const perpX = (-dy / len) * channelWidth / 2;
        const perpY = (dx / len) * channelWidth / 2;

        return (
            <g key={el.id}>
                {/* Área do canal */}
                <polygon
                    points={`${x1 + perpX},${y1 + perpY} ${x2 + perpX},${y2 + perpY} ${x2 - perpX},${y2 - perpY} ${x1 - perpX},${y1 - perpY}`}
                    fill={el.stroke}
                    fillOpacity={0.1}
                    stroke="none"
                />
                {/* Linha superior */}
                <line
                    x1={x1 + perpX}
                    y1={y1 + perpY}
                    x2={x2 + perpX}
                    y2={y2 + perpY}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                    strokeDasharray={el.strokeDasharray}
                />
                {/* Linha central */}
                <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={el.stroke}
                    strokeWidth={1}
                    strokeDasharray="4,4"
                    opacity={0.5}
                    onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    style={{ cursor: activeTool === 'select' ? 'move' : 'default' }}
                />
                {/* Linha inferior */}
                <line
                    x1={x1 - perpX}
                    y1={y1 - perpY}
                    x2={x2 - perpX}
                    y2={y2 - perpY}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                    strokeDasharray={el.strokeDasharray}
                />
                {isSelected && (
                    <rect
                        x={Math.min(x1, x2) - channelWidth / 2 - 2}
                        y={Math.min(y1, y2) - channelWidth / 2 - 2}
                        width={Math.abs(x2 - x1) + channelWidth + 4}
                        height={Math.abs(y2 - y1) + channelWidth + 4}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth={1}
                        strokeDasharray="4,4"
                    />
                )}
            </g>
        );
    };

    // Renderizar elemento
    const renderElement = (el: DrawingElement, isPreview = false) => {
        const isSelected = selectedId === el.id && !isPreview;
        const selectionFilter = isSelected ? 'drop-shadow(0 0 4px rgba(16, 185, 129, 0.5))' : undefined;

        if (el.type === 'channel') {
            return (
                <g key={el.id}>
                    {renderChannel(el, isSelected)}
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'line') {
            return (
                <g key={el.id}>
                    <line
                        x1={el.x1}
                        y1={el.y1}
                        x2={el.x2}
                        y2={el.y2}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth}
                        strokeDasharray={el.strokeDasharray}
                        opacity={el.opacity}
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'move' : 'default' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {/* Hit area*/}
                    <line
                        x1={el.x1}
                        y1={el.y1}
                        x2={el.x2}
                        y2={el.y2}
                        stroke="transparent"
                        strokeWidth={12}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'arrow') {
            return (
                <g key={el.id}>
                    <line
                        x1={el.x1}
                        y1={el.y1}
                        x2={el.x2}
                        y2={el.y2}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth}
                        opacity={el.opacity}
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'move' : 'default' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderArrowHead(el.x1 || 0, el.y1 || 0, el.x2 || 0, el.y2 || 0, el.stroke || '#f59e0b', el.strokeWidth || 2)}
                    <line
                        x1={el.x1}
                        y1={el.y1}
                        x2={el.x2}
                        y2={el.y2}
                        stroke="transparent"
                        strokeWidth={12}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'hline') {
            return (
                <g key={el.id}>
                    <line
                        x1={0}
                        y1={el.y1}
                        x2={width}
                        y2={el.y1}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth}
                        strokeDasharray={el.strokeDasharray}
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'ns-resize' : 'default' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    <line
                        x1={0}
                        y1={el.y1}
                        x2={width}
                        y2={el.y1}
                        stroke="transparent"
                        strokeWidth={12}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'vline') {
            return (
                <g key={el.id}>
                    <line
                        x1={el.x1}
                        y1={0}
                        x2={el.x1}
                        y2={height}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth}
                        strokeDasharray={el.strokeDasharray}
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'ew-resize' : 'default' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    <line
                        x1={el.x1}
                        y1={0}
                        x2={el.x1}
                        y2={height}
                        stroke="transparent"
                        strokeWidth={12}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'rectangle') {
            const x = el.x || 0;
            const y = el.y || 0;
            const w = el.width || 0;
            const h = el.height || 0;

            return (
                <g key={el.id}>
                    <rect
                        x={w >= 0 ? x : x + w}
                        y={h >= 0 ? y : y + h}
                        width={Math.abs(w)}
                        height={Math.abs(h)}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth}
                        strokeDasharray={el.strokeDasharray}
                        fill="transparent"
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'move' : 'default' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'ellipse') {
            const x = el.x || 0;
            const y = el.y || 0;
            const w = el.width || 0;
            const h = el.height || 0;
            const cx = w >= 0 ? x + w / 2 : x + w / 2;
            const cy = h >= 0 ? y + h / 2 : y + h / 2;

            return (
                <g key={el.id}>
                    <ellipse
                        cx={cx}
                        cy={cy}
                        rx={Math.abs(w) / 2}
                        ry={Math.abs(h) / 2}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth}
                        strokeDasharray={el.strokeDasharray}
                        fill="transparent"
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'move' : 'default' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    />
                    {renderResizeHandles(el)}
                </g>
            );
        }

        if (el.type === 'text') {
            return (
                <g key={el.id}>
                    <text
                        x={el.x}
                        y={el.y}
                        fill={el.fill}
                        fontSize={el.fontSize}
                        fontFamily="Inter, system-ui, sans-serif"
                        fontWeight="500"
                        style={{ filter: selectionFilter, cursor: activeTool === 'select' ? 'move' : 'text' }}
                        onMouseDown={(e) => handleElementMouseDown(e, el.id)}
                    >
                        {el.text}
                    </text>
                </g>
            );
        }

        return null;
    };

    // Confirmar texto inline
    const confirmTextEdit = useCallback(() => {
        if (textEditValue.trim() && textEditPosition && editingTextId) {
            const newElement: DrawingElement = {
                id: editingTextId,
                type: 'text',
                x: textEditPosition.x,
                y: textEditPosition.y,
                text: textEditValue.trim(),
                fill: strokeColor,
                fontSize: 14 + strokeWidth * 2
            };
            onElementsChange([...elements, newElement]);
            onSelect?.(newElement.id);
        }
        setIsEditingText(false);
        setTextEditPosition(null);
        setTextEditValue('');
        setEditingTextId(null);
        onToolComplete?.();
    }, [textEditValue, textEditPosition, editingTextId, strokeColor, strokeWidth, elements, onElementsChange, onSelect, onToolComplete]);

    // Cancelar edição de texto
    const cancelTextEdit = useCallback(() => {
        setIsEditingText(false);
        setTextEditPosition(null);
        setTextEditValue('');
        setEditingTextId(null);
        onToolComplete?.();
    }, [onToolComplete]);

    return (
        <div className="absolute inset-0 z-10" style={{ pointerEvents: 'auto' }}>
            <svg
                ref={svgRef}
                width={width}
                height={height}
                className="absolute inset-0"
                style={{ cursor: getCursor() }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                {/* Elementos salvos */}
                {elements.map(el => renderElement(el))}

                {/* Preview do elemento sendo desenhado */}
                {currentElement && renderElement(currentElement, true)}
            </svg>

            {/* Input inline para texto */}
            {isEditingText && textEditPosition && (
                <div
                    className="absolute z-20"
                    style={{
                        left: textEditPosition.x,
                        top: textEditPosition.y - 8,
                        transform: 'translateY(-100%)'
                    }}
                >
                    <div className="flex items-center gap-1 bg-zinc-900/95 border border-zinc-600 rounded-lg shadow-2xl backdrop-blur-sm p-1">
                        <input
                            ref={textInputRef}
                            type="text"
                            value={textEditValue}
                            onChange={(e) => setTextEditValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') confirmTextEdit();
                                if (e.key === 'Escape') cancelTextEdit();
                            }}
                            placeholder="Digite o texto..."
                            className="w-48 px-3 py-2 bg-transparent text-white text-sm font-medium placeholder-zinc-500 outline-none"
                            style={{ color: strokeColor }}
                            autoFocus
                        />
                        <button
                            onClick={confirmTextEdit}
                            className="px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded transition-colors"
                        >
                            OK
                        </button>
                        <button
                            onClick={cancelTextEdit}
                            className="px-2 py-2 text-xs text-zinc-400 hover:text-white transition-colors"
                        >
                            ✕
                        </button>
                    </div>
                    <div
                        className="w-0 h-0 ml-4 border-l-8 border-r-8 border-t-8 border-transparent border-t-zinc-600"
                        style={{ marginTop: -1 }}
                    />
                </div>
            )}
        </div>
    );
};

export default DrawingOverlay;
