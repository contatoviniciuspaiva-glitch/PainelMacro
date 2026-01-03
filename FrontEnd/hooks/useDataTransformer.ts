/**
 * useDataTransformer - Client-side Data Transformation Hook
 * 
 * Applies mathematical transformations to time series data for visualization:
 * - original: Raw values (level)
 * - mom: Month-over-Month variation %
 * - yoy: Year-over-Year accumulated (12-period rolling)
 * - ytd: Year-to-Date cumulative (resets every January)
 */

import { useMemo } from 'react';

export type DataViewMode = 'original' | 'mom' | 'yoy' | 'ytd';

export interface DataPoint {
    date: string;
    value: number;
    [key: string]: any;
}

export interface TransformResult {
    transformedData: DataPoint[];
    yAxisUnit: string;
    yAxisFormatter: (value: number) => string;
}

/**
 * Get smart default view mode based on indicator category
 */
export const getDefaultViewMode = (category?: string, indicatorName?: string): DataViewMode => {
    if (!category && !indicatorName) return 'original';

    const text = `${category || ''} ${indicatorName || ''}`.toLowerCase();

    // Inflation indicators → YoY
    if (text.includes('inflação') || text.includes('ipca') || text.includes('igp')) {
        return 'yoy';
    }

    // Activity/GDP → MoM variation
    if (text.includes('pib') || text.includes('atividade') || text.includes('ibc')) {
        return 'mom';
    }

    // FX → Original
    if (text.includes('câmbio') || text.includes('dolar') || text.includes('dólar')) {
        return 'original';
    }

    return 'original';
};

/**
 * Calculate MoM (Month-over-Month) percentage change
 */
const calculateMoM = (data: DataPoint[]): DataPoint[] => {
    if (data.length < 2) return data;

    return data.map((point, index) => {
        if (index === 0) {
            return { ...point, value: 0 };
        }
        const prevValue = data[index - 1].value;
        if (prevValue === 0 || prevValue === null || prevValue === undefined) {
            return { ...point, value: 0 };
        }
        const variation = ((point.value - prevValue) / Math.abs(prevValue)) * 100;
        return { ...point, value: parseFloat(variation.toFixed(2)) };
    }).slice(1); // Remove first point (no prior value)
};

/**
 * Calculate YoY (Year-over-Year) - 12-period rolling sum or % change
 * 
 * CRITICAL: For forecasts, must concatenate history + forecast first to ensure
 * continuity (line doesn't start from 0)
 */
const calculateYoY = (data: DataPoint[]): DataPoint[] => {
    if (data.length < 13) return data;

    return data.map((point, index) => {
        if (index < 12) {
            return { ...point, value: NaN }; // Not enough data
        }

        // Compound 12-month calculation (for percentage data like IPCA)
        // Formula: ((1+m1/100) * (1+m2/100) * ... * (1+m12/100) - 1) * 100
        let product = 1;
        for (let i = index - 11; i <= index; i++) {
            const monthlyRate = data[i].value || 0;
            product *= (1 + monthlyRate / 100);
        }
        const accum12m = (product - 1) * 100;

        return { ...point, value: parseFloat(accum12m.toFixed(2)) };
    }).filter(p => !isNaN(p.value));
};

/**
 * Calculate YTD (Year-to-Date) - Cumulative sum that resets each January
 */
const calculateYTD = (data: DataPoint[]): DataPoint[] => {
    if (data.length === 0) return data;

    let ytdSum = 0;
    let currentYear: number | null = null;

    return data.map(point => {
        const date = new Date(point.date);
        const year = date.getFullYear();
        const month = date.getMonth(); // 0 = January

        // Reset at January
        if (year !== currentYear || month === 0) {
            currentYear = year;
            ytdSum = point.value || 0;
        } else {
            ytdSum += point.value || 0;
        }

        return { ...point, value: parseFloat(ytdSum.toFixed(2)) };
    });
};

/**
 * Main hook: Transforms data based on selected view mode
 */
export function useDataTransformer(
    historyData: DataPoint[],
    forecastData: DataPoint[] = [],
    viewMode: DataViewMode
): TransformResult {

    const result = useMemo(() => {
        // Combine history and forecast for calculations (YoY needs continuity)
        const combinedData = [...historyData, ...forecastData];

        let transformedCombined: DataPoint[];
        let yAxisUnit: string;
        let yAxisFormatter: (value: number) => string;

        switch (viewMode) {
            case 'mom':
                transformedCombined = calculateMoM(combinedData);
                yAxisUnit = '%';
                yAxisFormatter = (val: number) => `${val.toFixed(1)}%`;
                break;

            case 'yoy':
                transformedCombined = calculateYoY(combinedData);
                yAxisUnit = '%';
                yAxisFormatter = (val: number) => `${val.toFixed(1)}%`;
                break;

            case 'ytd':
                transformedCombined = calculateYTD(combinedData);
                yAxisUnit = '%';
                yAxisFormatter = (val: number) => `${val.toFixed(1)}%`;
                break;

            case 'original':
            default:
                transformedCombined = combinedData;
                yAxisUnit = '';
                yAxisFormatter = (val: number) => val.toFixed(2);
                break;
        }

        return {
            transformedData: transformedCombined,
            yAxisUnit,
            yAxisFormatter
        };
    }, [historyData, forecastData, viewMode]);

    return result;
}

export default useDataTransformer;
