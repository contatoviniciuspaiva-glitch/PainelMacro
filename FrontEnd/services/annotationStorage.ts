/**
 * ==============================================================================
 * ANNOTATIONSTORAGE.TS - Persistência de Anotações
 * ==============================================================================
 * 
 * Serviço para salvar/carregar anotações de gráficos.
 * Usa localStorage por padrão, com possibilidade de extensão para Supabase.
 * 
 * Autor: PainelMacro Team
 * Última Atualização: 2026-01-07
 * ==============================================================================
 */

import { ChartAnnotation } from '../components/Economy/ChartAnnotations/ChartToolbar';

const STORAGE_KEY = 'painel_chart_annotations';

/**
 * Obtém todas as anotações salvas
 */
export function getAllAnnotations(): Record<string, ChartAnnotation[]> {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        console.error('[AnnotationStorage] Erro ao carregar anotações:', e);
        return {};
    }
}

/**
 * Obtém anotações de um widget específico
 */
export function getAnnotationsForWidget(widgetId: string): ChartAnnotation[] {
    const all = getAllAnnotations();
    return all[widgetId] || [];
}

/**
 * Salva anotações de um widget
 */
export function saveAnnotationsForWidget(widgetId: string, annotations: ChartAnnotation[]): void {
    try {
        const all = getAllAnnotations();
        all[widgetId] = annotations;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (e) {
        console.error('[AnnotationStorage] Erro ao salvar anotações:', e);
    }
}

/**
 * Adiciona uma nova anotação a um widget
 */
export function addAnnotation(annotation: ChartAnnotation): void {
    const current = getAnnotationsForWidget(annotation.widgetId);
    current.push(annotation);
    saveAnnotationsForWidget(annotation.widgetId, current);
}

/**
 * Atualiza uma anotação existente
 */
export function updateAnnotation(annotation: ChartAnnotation): void {
    const current = getAnnotationsForWidget(annotation.widgetId);
    const index = current.findIndex(a => a.id === annotation.id);
    if (index >= 0) {
        current[index] = annotation;
        saveAnnotationsForWidget(annotation.widgetId, current);
    }
}

/**
 * Remove uma anotação por ID
 */
export function removeAnnotation(widgetId: string, annotationId: string): void {
    const current = getAnnotationsForWidget(widgetId);
    const filtered = current.filter(a => a.id !== annotationId);
    saveAnnotationsForWidget(widgetId, filtered);
}

/**
 * Remove todas as anotações de um widget
 */
export function clearAnnotationsForWidget(widgetId: string): void {
    saveAnnotationsForWidget(widgetId, []);
}

/**
 * Gera ID único para anotação
 */
export function generateAnnotationId(): string {
    return `ann-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Converte anotações para formato ECharts graphic
 */
export function annotationsToEChartsGraphic(
    annotations: ChartAnnotation[],
    chartInstance: any,
    onSelect?: (id: string | null) => void
): any[] {
    if (!chartInstance || annotations.length === 0) return [];

    const graphics: any[] = [];

    annotations.forEach(ann => {
        const baseStyle = {
            stroke: ann.style?.color || '#f59e0b',
            lineWidth: ann.style?.lineWidth || 2,
            lineDash: ann.style?.lineDash || undefined,
        };

        try {
            switch (ann.type) {
                case 'hline': {
                    if (ann.data.yValue === undefined) break;

                    // Converte valor Y para pixel
                    const yPixel = chartInstance.convertToPixel({ yAxisIndex: 0 }, [0, ann.data.yValue])?.[1];
                    const grid = chartInstance.getModel()?.getComponent('grid')?.coordinateSystem?.getRect?.();

                    if (yPixel !== undefined && grid) {
                        graphics.push({
                            type: 'line',
                            id: ann.id,
                            $action: 'merge',
                            shape: {
                                x1: grid.x,
                                y1: yPixel,
                                x2: grid.x + grid.width,
                                y2: yPixel
                            },
                            style: {
                                ...baseStyle,
                                lineDash: [5, 3]
                            },
                            cursor: 'pointer',
                            onclick: () => onSelect?.(ann.id),
                            z: 100
                        });

                        // Label do valor
                        graphics.push({
                            type: 'text',
                            id: `${ann.id}-label`,
                            $action: 'merge',
                            position: [grid.x + grid.width + 5, yPixel],
                            style: {
                                text: ann.data.yValue.toLocaleString('pt-BR', { maximumFractionDigits: 2 }),
                                fill: ann.style?.color || '#f59e0b',
                                fontSize: 10,
                                fontFamily: 'monospace',
                                textVerticalAlign: 'middle'
                            },
                            z: 100
                        });
                    }
                    break;
                }

                case 'vline': {
                    if (!ann.data.xValue) break;

                    const xPixel = chartInstance.convertToPixel({ xAxisIndex: 0 }, [ann.data.xValue, 0])?.[0];
                    const grid = chartInstance.getModel()?.getComponent('grid')?.coordinateSystem?.getRect?.();

                    if (xPixel !== undefined && grid) {
                        graphics.push({
                            type: 'line',
                            id: ann.id,
                            $action: 'merge',
                            shape: {
                                x1: xPixel,
                                y1: grid.y,
                                x2: xPixel,
                                y2: grid.y + grid.height
                            },
                            style: {
                                ...baseStyle,
                                lineDash: [5, 3]
                            },
                            cursor: 'pointer',
                            onclick: () => onSelect?.(ann.id),
                            z: 100
                        });
                    }
                    break;
                }

                case 'trendline': {
                    if (!ann.data.x1 || !ann.data.x2 || ann.data.y1 === undefined || ann.data.y2 === undefined) break;

                    const p1 = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [ann.data.x1, ann.data.y1]);
                    const p2 = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [ann.data.x2, ann.data.y2]);

                    if (p1 && p2) {
                        graphics.push({
                            type: 'line',
                            id: ann.id,
                            $action: 'merge',
                            shape: {
                                x1: p1[0],
                                y1: p1[1],
                                x2: p2[0],
                                y2: p2[1]
                            },
                            style: baseStyle,
                            cursor: 'pointer',
                            onclick: () => onSelect?.(ann.id),
                            z: 100
                        });
                    }
                    break;
                }

                case 'text': {
                    if (!ann.data.x || ann.data.y === undefined || !ann.data.text) break;

                    const pos = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [ann.data.x, ann.data.y]);

                    if (pos) {
                        graphics.push({
                            type: 'text',
                            id: ann.id,
                            $action: 'merge',
                            position: pos,
                            style: {
                                text: ann.data.text,
                                fill: ann.style?.color || '#f59e0b',
                                fontSize: ann.style?.fontSize || 12,
                                fontFamily: 'Inter, system-ui',
                                backgroundColor: ann.style?.backgroundColor || 'rgba(9, 9, 11, 0.8)',
                                padding: [4, 8],
                                borderRadius: 4
                            },
                            cursor: 'pointer',
                            onclick: () => onSelect?.(ann.id),
                            z: 100
                        });
                    }
                    break;
                }

                case 'rectangle': {
                    if (!ann.data.x1 || !ann.data.x2 || ann.data.y1 === undefined || ann.data.y2 === undefined) break;

                    const corner1 = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [ann.data.x1, ann.data.y1]);
                    const corner2 = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [ann.data.x2, ann.data.y2]);

                    if (corner1 && corner2) {
                        graphics.push({
                            type: 'rect',
                            id: ann.id,
                            $action: 'merge',
                            shape: {
                                x: Math.min(corner1[0], corner2[0]),
                                y: Math.min(corner1[1], corner2[1]),
                                width: Math.abs(corner2[0] - corner1[0]),
                                height: Math.abs(corner2[1] - corner1[1])
                            },
                            style: {
                                fill: (ann.style?.color || '#f59e0b') + '20',
                                stroke: ann.style?.color || '#f59e0b',
                                lineWidth: 1
                            },
                            cursor: 'pointer',
                            onclick: () => onSelect?.(ann.id),
                            z: 99
                        });
                    }
                    break;
                }
            }
        } catch (e) {
            console.warn('[AnnotationStorage] Erro ao converter anotação:', ann.id, e);
        }
    });

    return graphics;
}
