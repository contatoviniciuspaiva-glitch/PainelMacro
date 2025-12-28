
import { ISeriesPrimitive, IPrimitivePaneRenderer, IPrimitivePaneView, PrimitivePaneViewZOrder, IChartApi } from 'lightweight-charts';

class RecessionPaneRenderer implements IPrimitivePaneRenderer {
    private _data: { x1: number, x2: number }[];
    private _color: string;

    constructor(data: { x1: number, x2: number }[], color: string) {
        this._data = data;
        this._color = color;
    }

    draw(target: any) {
        target.useBitmapCoordinateSpace((scope: any) => {
            const ctx = scope.context;
            const y = 0;
            const h = scope.mediaSize.height;
            
            ctx.fillStyle = this._color;

            this._data.forEach(rect => {
                // Ensure x1 is the smaller coordinate
                const xStart = Math.min(rect.x1, rect.x2);
                const xEnd = Math.max(rect.x1, rect.x2);
                const width = xEnd - xStart;
                
                // Allow drawing if it overlaps with the visible area
                if (width > 0 && xEnd > 0 && xStart < scope.mediaSize.width) {
                    ctx.fillRect(xStart, y, width, h);
                }
            });
        });
    }
}

export class RecessionPrimitive implements ISeriesPrimitive {
    private _chart: IChartApi;
    private _ranges: { start: string, end: string }[];
    private _color: string;

    constructor(chart: IChartApi, ranges: { start: string, end: string }[], color: string) {
        this._chart = chart;
        this._ranges = ranges;
        this._color = color;
    }

    paneViews(): readonly IPrimitivePaneView[] {
        const timeScale = this._chart.timeScale();
        
        const coordinates = this._ranges.map(range => {
            const x1 = timeScale.timeToCoordinate(range.start);
            const x2 = timeScale.timeToCoordinate(range.end);
            return { x1, x2 };
        }).filter(c => c.x1 !== null && c.x2 !== null) as { x1: number, x2: number }[];

        return [{
            renderer: () => new RecessionPaneRenderer(coordinates, this._color),
            zOrder: () => 'bottom' as PrimitivePaneViewZOrder,
        }];
    }
    
    updateColor(newColor: string) {
        this._color = newColor;
        this._chart.timeScale().applyOptions({}); // Trigger redraw
    }

    updateRanges(newRanges: { start: string, end: string }[]) {
        this._ranges = newRanges;
        this._chart.timeScale().applyOptions({}); // Trigger redraw
    }
}

// Helper para alinhar datas de recessão com datas disponíveis no gráfico
// Isso evita que timeToCoordinate retorne null se a data da recessão não existir exatamente na série
export function alignRecessions(recessions: {start: string, end: string}[], data: {time: string | number}[]): {start: string, end: string}[] {
    if (!data || data.length === 0) return [];
    
    // Converte tudo para string para comparação
    const dataDates = data.map(d => String(d.time)).sort();
    const aligned: {start: string, end: string}[] = [];
    
    for (const r of recessions) {
        // Encontra a primeira data no gráfico >= inicio da recessão
        const start = dataDates.find(d => d >= r.start);
        
        // Encontra a última data no gráfico <= fim da recessão
        // Itera de trás pra frente
        let end = undefined;
        for (let i = dataDates.length - 1; i >= 0; i--) {
            if (dataDates[i] <= r.end) {
                end = dataDates[i];
                break;
            }
        }

        // Se encontrou ambas e formam um range válido
        if (start && end && start <= end) {
            aligned.push({ start, end });
        }
    }
    return aligned;
}
