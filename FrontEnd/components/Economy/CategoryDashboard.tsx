/**
 * ==============================================================================
 * CATEGORYDASHBOARD.TSX
 * ==============================================================================
 * 
 * COMPONENT/MODULE:
 * -----------------
 * Part of the ECONOMY module.
 * 
 * SUMMARY:
 * --------
 * [Auto-Generated Summary]
 * This component handles logic or UI related to CategoryDashboard.
 * 
 * AUTHOR: PainelMacro Team
 * LAST UPDATE: 2026-01-04
 * ==============================================================================
 */


import React, { useEffect, useState, useCallback, useRef } from 'react';
import { MacroCategory, MacroIndicator } from '../../config/indicators';
import { AdvancedChartWidget, WidgetConfig } from './AdvancedChartWidget';
import { Plus, LayoutGrid, RotateCcw, ArrowLeft, Check, Code, ChevronDown, LayoutTemplate, Save, Trash2 } from 'lucide-react';
import { WidgetBuilderModal } from './WidgetBuilderModal';
import { fetchRecessions, getRecessionClusters, fetchAllIndicatorsMetadata } from '../../services/api';
import { Responsive } from 'react-grid-layout';

// Custom WidthProvider robusto para substituir o da lib que falhou
const ValidWidthProvider = (WrappedComponent: any) => {
  return (props: any) => {
    const [width, setWidth] = useState(1280);
    const elementRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!elementRef.current) return;

      const measure = () => {
        if (elementRef.current) {
          setWidth(elementRef.current.offsetWidth);
        }
      };

      measure();

      const resizeObserver = new ResizeObserver(() => measure());
      resizeObserver.observe(elementRef.current);

      window.addEventListener('resize', measure);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener('resize', measure);
      };
    }, []);

    return (
      <div ref={elementRef} style={{ width: '100%' }}>
        <WrappedComponent {...props} width={width} />
      </div>
    );
  };
};

const ResponsiveGridLayout = ValidWidthProvider(Responsive);

// Interface local para evitar conflitos de tipo com a exportação 'Layout' do react-grid-layout
interface GridItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  static?: boolean;
  moved?: boolean;
}

// --- PRESETS ---
const MUNDSTOCK_ACTIVITY_PRESET = {
  category: "ATIVIDADE",
  widgets: [
    {
      "id": "w-1766718888532",
      "series": [
        {
          "id": "s-1766718889732-23982",
          "indicator": {
            "label": "Volume de Serviços",
            "code": 23982,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "bar",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "mom",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Volume de Serviços",
          "showLabels": "all",
          "labelFontSize": 9,
          "labelFontWeight": "bold"
        }
      ],
      "chartType": "line",
      "showRecessions": false,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Volume de Serviços",
      "legendPosition": "top",
      "dateRange": {
        "start": "2021-12-02"
      },
      "leftAxisMin": -20,
      "leftAxisMax": 15
    },
    {
      "id": "w-1766718973580",
      "series": [
        {
          "id": "s-1766718977865-23982",
          "indicator": {
            "label": "Volume de Serviços",
            "code": 23982,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Volume de Serviços",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766718979184-21637",
          "indicator": {
            "label": "Volume Nominal de Serviços",
            "code": 21637,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 1,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Volume Nominal de Serviços",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Volume de Vendas - Serviços",
      "legendPosition": "top",
      "dateRange": {
        "start": "2011-12-02"
      },
      "leftAxisMin": 60,
      "leftAxisMax": 120,
      "rightAxisMin": 50,
      "rightAxisMax": 150
    },
    {
      "id": "w-1766719056700",
      "series": [
        {
          "id": "s-1766719060196-28503",
          "indicator": {
            "label": "Produção Industrial (Dessaz)",
            "code": 28503,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "area",
          "color": "#3dcf8d",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Produção Industrial (Dessaz.)",
          "showLabels": "minmax",
          "labelFontSize": 10,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Produção Industrial (Dessaz.)",
      "legendPosition": "top",
      "leftAxisMin": 75,
      "leftAxisMax": 125
    },
    {
      "id": "w-1766719168923",
      "series": [
        {
          "id": "s-1766719171677-28503",
          "indicator": {
            "label": "Produção Industrial (Dessaz)",
            "code": 28503,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "area",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Produção Industrial YoY",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Produção Industrial YoY",
      "legendPosition": "top",
      "dateRange": {
        "start": "2003-01-02"
      },
      "leftAxisMin": -30,
      "leftAxisMax": 35
    },
    {
      "id": "w-1766719309754",
      "series": [
        {
          "id": "s-1766719313626-28503",
          "indicator": {
            "label": "Produção Industrial (Dessaz)",
            "code": 28503,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "bar",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Produção Industrial (Dessaz)",
          "showLabels": "all",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": false,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Novo Gráfico",
      "legendPosition": "top",
      "dateRange": {
        "start": "2022-12-02"
      },
      "leftAxisMax": 6
    },
    {
      "id": "w-1766719438890",
      "series": [
        {
          "id": "s-1766719446251-28473",
          "indicator": {
            "label": "Vendas no Varejo (Dessaz)",
            "code": 28473,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Vendas no Varejo (Dessaz)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766719451287-28485",
          "indicator": {
            "label": "Comércio Ampliado (Dessaz)",
            "code": 28485,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Comércio Ampliado (Dessaz)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Vendas no Varejo",
      "legendPosition": "top",
      "dateRange": {
        "start": "2003-12-02"
      },
      "leftAxisMin": 40,
      "leftAxisMax": 120
    },
    {
      "id": "w-1766719549108",
      "series": [
        {
          "id": "s-1766719552270-28473",
          "indicator": {
            "label": "Vendas no Varejo (Dessaz)",
            "code": 28473,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Vendas no Varejo (Dessaz)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766719554695-28485",
          "indicator": {
            "label": "Comércio Ampliado (Dessaz)",
            "code": 28485,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Comércio Ampliado (Dessaz)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Varejo YoY",
      "legendPosition": "top",
      "dateRange": {
        "start": "2003-12-02"
      },
      "leftAxisMax": 50
    },
    {
      "id": "w-1766719646475",
      "series": [
        {
          "id": "s-1766719652773-28473",
          "indicator": {
            "label": "Vendas no Varejo (Dessaz)",
            "code": 28473,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "bar",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "mom",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Vendas no Varejo (Dessaz)",
          "showLabels": "all",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "bar",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Vendas no Varejo MoM",
      "legendPosition": "top",
      "dateRange": {
        "start": "2022-12-02"
      },
      "leftAxisMin": -1.5,
      "leftAxisMax": 1.5
    },
    {
      "id": "w-1766719749393",
      "series": [
        {
          "id": "s-1766719755259-24364",
          "indicator": {
            "label": "IBC-Br com Ajuste",
            "code": 24364,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "area",
          "color": "#3dcf8d",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "IBC-Br com Ajuste",
          "showLabels": "minmax",
          "labelFontSize": 10,
          "labelFontWeight": "bold"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "IBC-BR",
      "legendPosition": "top",
      "leftAxisMin": 65,
      "leftAxisMax": 120
    },
    {
      "id": "w-1766719823689",
      "series": [
        {
          "id": "s-1766719827825-24364",
          "indicator": {
            "label": "IBC-Br com Ajuste",
            "code": 24364,
            "defaultView": "MOM",
            "allowedViews": [
              "MOM",
              "YOY",
              "12M",
              "MENSAL"
            ],
            "unit": "pts"
          },
          "type": "bar",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "mom",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "IBC-Br com Ajuste",
          "showLabels": "all",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "bar",
      "showRecessions": false,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "IBC-BR MoM",
      "legendPosition": "top",
      "dateRange": {
        "start": "2022-12-02"
      },
      "leftAxisMax": 3.2
    },
    {
      "id": "w-1766719891758",
      "series": [
        {
          "id": "s-1766719896015-4393",
          "indicator": {
            "label": "Confiança Consumidor",
            "code": 4393,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "pts"
          },
          "type": "area",
          "color": "#39c084",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Confiança Consumidor",
          "showLabels": "minmax",
          "labelFontSize": 10,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Confiança do Consumidor",
      "legendPosition": "top",
      "dateRange": {},
      "leftAxisMin": 60
    },
    {
      "id": "w-1766720016730",
      "series": [
        {
          "id": "s-1766720047562-43999",
          "indicator": {
            "label": "Diferencial de Expectativas (FGV)",
            "code": 43999,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "pts"
          },
          "type": "area",
          "color": "#10b981",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Diferencial de Expectativas (FGV)",
          "showLabels": "minmax",
          "labelFontSize": 10,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Diferencial de Expectativas",
      "legendPosition": "top",
      "leftAxisMin": -30,
      "leftAxisMax": 90
    }
  ],
  layouts: {
    "lg": [
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 0,
        "i": "w-1766718888532",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 0,
        "i": "w-1766718973580",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 4,
        "h": 9,
        "x": 0,
        "y": 9,
        "i": "w-1766719056700",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 4,
        "h": 9,
        "x": 4,
        "y": 9,
        "i": "w-1766719168923",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 4,
        "h": 9,
        "x": 8,
        "y": 9,
        "i": "w-1766719309754",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 4,
        "h": 9,
        "x": 0,
        "y": 18,
        "i": "w-1766719438890",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 4,
        "h": 9,
        "x": 4,
        "y": 18,
        "i": "w-1766719549108",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 4,
        "h": 9,
        "x": 8,
        "y": 18,
        "i": "w-1766719646475",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 27,
        "i": "w-1766719749393",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 27,
        "i": "w-1766719823689",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 36,
        "i": "w-1766719891758",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 36,
        "i": "w-1766720016730",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      }
    ],
    "md": [
      {
        "i": "w-1766718882293-23982",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-21637",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-28503",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-28473",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-28485",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-24364",
        "x": 8,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ],
    "sm": [
      {
        "i": "w-1766718882293-23982",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-21637",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-28503",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-28473",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-28485",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766718882293-24364",
        "x": 8,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ]
  }
};

const MUNDSTOCK_PIB_PRESET = {
  category: "PIB",
  widgets: [
    {
      "id": "w-1766720771641",
      "series": [
        {
          "id": "s-1766720772374-22108",
          "indicator": {
            "label": "PIB (Valor Add.)",
            "code": 22108,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "PIB (Valor Add.)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766720773089-22109",
          "indicator": {
            "label": "PIB (Preços Mercado)",
            "code": 22109,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#fa6400",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "PIB (Preços Mercado)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "PIB",
      "legendPosition": "top",
      "leftAxisMin": 90
    },
    {
      "id": "w-1766720947445",
      "series": [
        {
          "id": "s-1766720955442-22105",
          "indicator": {
            "label": "Agropecuária",
            "code": 22105,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Agropecuária",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766720956761-22106",
          "indicator": {
            "label": "Indústria",
            "code": 22106,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#036346",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Indústria",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766720960526-22107",
          "indicator": {
            "label": "Serviços (PIB)",
            "code": 22107,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Serviços",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": true,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "PIB - Ótica da Oferta",
      "legendPosition": "top",
      "leftAxisMin": 90
    },
    {
      "id": "w-1766721111048",
      "series": [
        {
          "id": "s-1766721113058-22110",
          "indicator": {
            "label": "Consumo Famílias",
            "code": 22110,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Consumo Famílias",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766721116924-22113",
          "indicator": {
            "label": "FBCF (Investimento)",
            "code": 22113,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "FBCF (Investimento)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766721117924-22111",
          "indicator": {
            "label": "Gastos Governo",
            "code": 22111,
            "defaultView": "YOY",
            "allowedViews": [
              "YOY",
              "MENSAL",
              "YTD"
            ],
            "unit": "index"
          },
          "type": "line",
          "color": "#02694a",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Gastos Governo",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "PIB - Ótica da Demanda",
      "legendPosition": "top",
      "leftAxisMin": 85
    }
  ],
  "layouts": {
    "lg": [
      {
        "w": 12,
        "h": 8,
        "x": 0,
        "y": 0,
        "i": "w-1766720771641",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 8,
        "i": "w-1766720947445",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 8,
        "i": "w-1766721111048",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      }
    ],
    "md": [
      {
        "i": "w-1766720648342-22108",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22109",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22110",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22111",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22113",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22114",
        "x": 8,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ],
    "sm": [
      {
        "i": "w-1766720648342-22108",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22109",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22110",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22111",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22113",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766720648342-22114",
        "x": 8,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ]
  }
};

const MUNDSTOCK_LABOR_PRESET = {
  category: "TRABALHO",
  widgets: [
    {
      "id": "w-1766723844537",
      "series": [
        {
          "id": "s-1766723846809-24369",
          "indicator": {
            "label": "Taxa de Desemprego",
            "code": 24369,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%"
          },
          "type": "line",
          "color": "#0f0fff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Taxa de Desemprego",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766723850138-24369",
          "indicator": {
            "label": "Taxa de Desemprego",
            "code": 24369,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "12m",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Taxa de Desemprego (Acum. 12m)",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Taxa de Desemprego",
      "legendPosition": "top",
      "dateRange": {
        "start": "2013-12-02"
      },
      "leftAxisMin": 4
    },
    {
      "id": "w-1766724133384",
      "series": [
        {
          "id": "s-1766724135403-24379",
          "indicator": {
            "label": "Pessoas Ocupadas",
            "code": 24379,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "Mil"
          },
          "type": "area",
          "color": "#026e4e",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Pessoas Ocupadas",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Pessoas Ocupadas",
      "legendPosition": "top",
      "leftAxisMin": 80000
    },
    {
      "id": "w-1766724331104",
      "series": [
        {
          "id": "s-1766724334809-24382",
          "indicator": {
            "label": "Renda Real (Carteira)",
            "code": 24382,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "R$"
          },
          "type": "line",
          "color": "#f56200",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Renda Real com carteira",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766724337296-24385",
          "indicator": {
            "label": "Renda Setor Privado",
            "code": 24385,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "R$"
          },
          "type": "line",
          "color": "#0400ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Renda Setor Privado",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Renda Real ",
      "legendPosition": "top",
      "leftAxisMin": 2500,
      "leftAxisMax": 3500
    },
    {
      "id": "w-1766724423622",
      "series": [
        {
          "id": "s-1766724425181-24382",
          "indicator": {
            "label": "Renda Real (Carteira)",
            "code": 24382,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "R$"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Renda Real (Carteira)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766724425807-24385",
          "indicator": {
            "label": "Renda Setor Privado",
            "code": 24385,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "R$"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Renda Setor Privado",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Renda Real YoY",
      "legendPosition": "top",
      "leftAxisMin": -0.15
    }
  ],
  "layouts": {
    "lg": [
      {
        "w": 7,
        "h": 9,
        "x": 0,
        "y": 0,
        "i": "w-1766723844537",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 5,
        "h": 9,
        "x": 7,
        "y": 0,
        "i": "w-1766724133384",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 7,
        "h": 9,
        "x": 0,
        "y": 9,
        "i": "w-1766724331104",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 5,
        "h": 9,
        "x": 7,
        "y": 9,
        "i": "w-1766724423622",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      }
    ],
    "md": [
      {
        "w": 1,
        "h": 1,
        "x": 0,
        "y": 0,
        "i": "w-1766723844537",
        "moved": false,
        "static": false
      }
    ],
    "sm": [
      {
        "i": "w-1766723823464-24369",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766723823464-24379",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766723823464-28763",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766723823464-24382",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766723823464-24385",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ]
  }
};

const MUNDSTOCK_INFLATION_PRESET = {
  category: "INFLAÇÃO",
  widgets: [
    {
      "id": "w-META-INFLACAO-2025",
      "series": [
        {
          "id": "s-13522-IPCA",
          "indicator": {
            "label": "IPCA (12m)",
            "code": 13522,
            "defaultView": "MENSAL",
            "allowedViews": ["MENSAL"],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": true,
          "nameOverride": "IPCA (12m)",
          "showLabels": "last",
          "labelFontSize": 10,
          "labelFontWeight": "bold"
        },
        {
          "id": "s-13521-META",
          "indicator": {
            "label": "Meta",
            "code": 13521,
            "defaultView": "MENSAL",
            "allowedViews": ["MENSAL"],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#000000",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "dashed",
          "smooth": false,
          "nameOverride": "Meta Central",
          "showLabels": "none"
        },
        {
          "id": "s-93522-TETO",
          "indicator": {
            "label": "Teto da Meta",
            "code": 93522,
            "defaultView": "MENSAL",
            "allowedViews": ["MENSAL"],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#ff0000",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "dotted",
          "smooth": false,
          "nameOverride": "Teto",
          "showLabels": "none"
        },
        {
          "id": "s-93523-PISO",
          "indicator": {
            "label": "Piso da Meta",
            "code": 93523,
            "defaultView": "MENSAL",
            "allowedViews": ["MENSAL"],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#ff0000",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "dotted",
          "smooth": false,
          "nameOverride": "Piso",
          "showLabels": "none"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": true,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Regime de Metas de Inflação",
      "legendPosition": "top",
      "dateRange": {
        "start": "2005-01-01"
      },
      "leftAxisMin": 0,
      "leftAxisMax": 15
    },
    {
      "id": "w-1766764137313",
      "series": [
        {
          "id": "s-1766764139349-10843",
          "indicator": {
            "label": "IPCA Bens",
            "code": 10843,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY",
              "12M"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "IPCA Bens",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "IPCA de Bens YoY",
      "legendPosition": "top",
      "dateRange": {
        "start": "2001-12-02"
      },
      "leftAxisMin": -6,
      "leftAxisMax": 18
    },
    {
      "id": "w-1766764303495",
      "series": [
        {
          "id": "s-1766764308114-10844",
          "indicator": {
            "label": "IPCA Serviços",
            "code": 10844,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY",
              "12M"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "IPCA Serviços",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "IPCA Serviços YoY",
      "legendPosition": "top",
      "dateRange": {
        "start": "2001-12-02"
      }
    },
    {
      "id": "w-1766764368198",
      "series": [
        {
          "id": "s-1766764371261-21379",
          "indicator": {
            "label": "Índice de Difusão",
            "code": 21379,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Índice de Difusão",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Indice de Difusão",
      "legendPosition": "top",
      "dateRange": {
        "start": "2001-01-02"
      },
      "leftAxisMin": 40,
      "leftAxisMax": 90
    },
    {
      "id": "w-1766764449800",
      "series": [
        {
          "id": "s-1766764454061-21379",
          "indicator": {
            "label": "Índice de Difusão",
            "code": 21379,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "12m",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Índice de Difusão",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Indice de Difusão Acum. 12m",
      "legendPosition": "top",
      "dateRange": {
        "start": "2001-12-02"
      },
      "leftAxisMin": 50
    },
    {
      "id": "w-1766764580323",
      "series": [
        {
          "id": "s-1766764599834-43399",
          "indicator": {
            "label": "Média dos Núcleos IPCA",
            "code": 43399,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY",
              "12M"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Média dos Núcleos IPCA",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766764608273-4467",
          "indicator": {
            "label": "Núcleo IPC-Br (FGV)",
            "code": 4467,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Núcleo IPC-Br (FGV)",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Núcleos Inflação",
      "legendPosition": "top",
      "dateRange": {
        "start": "2001-12-02"
      },
      "scatterGranularity": "monthly",
      "leftAxisMin": 1,
      "leftAxisMax": 13
    },
    {
      "id": "w-1766764685289",
      "series": [
        {
          "id": "s-1766764689251-189",
          "indicator": {
            "label": "IGP-M",
            "code": 189,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL",
              "YOY",
              "12M"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "IGP-M",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766764692854-433",
          "indicator": {
            "label": "IPCA (Oficial)",
            "code": 433,
            "defaultView": "12M",
            "allowedViews": [
              "12M",
              "MENSAL",
              "YOY",
              "MOM"
            ],
            "unit": "%",
            "category": "INFLAÇÃO"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "yoy",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "IPCA (Oficial)",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "IGP-M (YoY) vs IPCA (YoY)",
      "legendPosition": "top",
      "dateRange": {
        "start": "2001-12-02"
      },
      "scatterGranularity": "monthly"
    }
  ],
  "layouts": {
    "lg": [
      {
        "w": 12,
        "h": 9,
        "x": 0,
        "y": 0,
        "i": "w-META-INFLACAO-2025",
        "minW": 6,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 0,
        "i": "w-1766764137313",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 0,
        "i": "w-1766764303495",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 9,
        "i": "w-1766764368198",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 9,
        "i": "w-1766764449800",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 18,
        "i": "w-1766764580323",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 18,
        "i": "w-1766764685289",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      }
    ],
    "md": [
      {
        "w": 12,
        "h": 9,
        "x": 0,
        "y": 0,
        "i": "w-META-INFLACAO-2025",
        "moved": false,
        "static": false
      },
      {
        "w": 1,
        "h": 1,
        "x": 0,
        "y": 0,
        "i": "w-1766764137313",
        "moved": false,
        "static": false
      }
    ],
    "sm": [
      {
        "i": "w-META-INFLACAO-2025",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766764129564-433",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766764129564-13521",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766764129564-93522",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766764129564-93523",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766764129564-7478",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766764129564-21379",
        "x": 8,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ]
  }
};

const MUNDSTOCK_FISCAL_PRESET = {
  category: "FISCAL",
  widgets: [
    {
      "id": "w-1766765246416",
      "series": [
        {
          "id": "s-1766765280134-13762",
          "indicator": {
            "label": "Dívida Bruta/PIB",
            "code": 13762,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%",
            "category": "FISCAL"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Dívida Bruta/PIB",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Dívida Bruta/PIB",
      "legendPosition": "top",
      "dateRange": {},
      "leftAxisMin": 50
    },
    {
      "id": "w-1766765335213",
      "series": [
        {
          "id": "s-1766765338794-13761",
          "indicator": {
            "label": "Dívida Bruta (R$)",
            "code": 13761,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "R$ Mi",
            "category": "FISCAL"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Dívida Bruta (R$)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Dívida Bruta (R$)",
      "legendPosition": "top",
      "dateRange": {},
      "leftAxisMin": 1000000
    },
    {
      "id": "w-1766765389905",
      "series": [
        {
          "id": "s-1766765396504-4144",
          "indicator": {
            "label": "Resultado Primário (R$)",
            "code": 4144,
            "defaultView": "12M",
            "allowedViews": [
              "MENSAL",
              "12M",
              "YTD"
            ],
            "unit": "R$ Mi",
            "category": "FISCAL"
          },
          "type": "area",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "12m",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Resultado Primário (R$)",
          "showLabels": "none",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "area",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Resultado Primário (R$)",
      "legendPosition": "top",
      "dateRange": {
        "start": "2002-11-02"
      },
      "leftAxisMin": -300000
    },
    {
      "id": "w-1766765460978",
      "series": [
        {
          "id": "s-1766765465171-4144",
          "indicator": {
            "label": "Resultado Primário (R$)",
            "code": 4144,
            "defaultView": "12M",
            "allowedViews": [
              "MENSAL",
              "12M",
              "YTD"
            ],
            "unit": "R$ Mi",
            "category": "FISCAL"
          },
          "type": "bar",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Resultado Primário (R$)",
          "showLabels": "all",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "bar",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Resultado Primário (Invertido)",
      "legendPosition": "top",
      "dateRange": {
        "start": "2023-01-02"
      },
      "leftAxisMin": -130000
    },
    {
      "id": "w-1766765565869",
      "series": [
        {
          "id": "s-1766765573782-5793",
          "indicator": {
            "label": "Resultado Primário/PIB",
            "code": 5793,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%",
            "category": "FISCAL"
          },
          "type": "line",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Resultado Primário/PIB",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        },
        {
          "id": "s-1766765576339-24369",
          "indicator": {
            "label": "Taxa de Desemprego",
            "code": 24369,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "%",
            "category": "TRABALHO"
          },
          "type": "line",
          "color": "#ff6600",
          "yAxisIndex": 1,
          "viewMode": "value",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Taxa de Desemprego",
          "showLabels": "minmax",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "line",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Relação Result. Primário & Tx Desemprego",
      "legendPosition": "top",
      "dateRange": {
        "start": "2012-03-02"
      },
      "scatterGranularity": "monthly"
    },
    {
      "id": "w-1766766314431",
      "series": [
        {
          "id": "s-1766766321419-13761",
          "indicator": {
            "label": "Dívida Bruta (R$)",
            "code": 13761,
            "defaultView": "MENSAL",
            "allowedViews": [
              "MENSAL"
            ],
            "unit": "R$ Mi",
            "category": "FISCAL"
          },
          "type": "bar",
          "color": "#0000ff",
          "yAxisIndex": 0,
          "viewMode": "mom",
          "lineStyle": "solid",
          "smooth": false,
          "nameOverride": "Dívida Bruta (R$)",
          "showLabels": "all",
          "labelFontSize": 9,
          "labelFontWeight": "normal"
        }
      ],
      "chartType": "bar",
      "showRecessions": true,
      "showGrid": false,
      "showDataZoom": false,
      "normalize": false,
      "leftAxisLog": false,
      "rightAxisLog": false,
      "themeColor": "#10b981",
      "title": "Dívida Bruta (MoM)",
      "legendPosition": "top",
      "dateRange": {
        "start": "2023-01-02"
      }
    }
  ],
  "layouts": {
    "lg": [
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 0,
        "i": "w-1766765246416",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 0,
        "i": "w-1766765335213",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 9,
        "i": "w-1766765389905",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 9,
        "i": "w-1766765460978",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 0,
        "y": 18,
        "i": "w-1766765565869",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      },
      {
        "w": 6,
        "h": 9,
        "x": 6,
        "y": 18,
        "i": "w-1766766314431",
        "minW": 3,
        "minH": 6,
        "moved": false,
        "static": false
      }
    ],
    "md": [
      {
        "i": "w-1766765239290-13761",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-13762",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-4513",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-4144",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-5793",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ],
    "sm": [
      {
        "i": "w-1766765239290-13761",
        "x": 0,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-13762",
        "x": 4,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-4513",
        "x": 8,
        "y": 0,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-4144",
        "x": 0,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      },
      {
        "i": "w-1766765239290-5793",
        "x": 4,
        "y": 6,
        "w": 4,
        "h": 9,
        "minW": 3,
        "minH": 6
      }
    ]
  }
};

const PRESETS: Record<string, any> = {
  "ATIVIDADE": MUNDSTOCK_ACTIVITY_PRESET,
  "PIB": MUNDSTOCK_PIB_PRESET,
  "TRABALHO": MUNDSTOCK_LABOR_PRESET,
  "INFLAÇÃO": MUNDSTOCK_INFLATION_PRESET,
  "FISCAL": MUNDSTOCK_FISCAL_PRESET
};

interface CategoryDashboardProps {
  category: MacroCategory;
  onSelectIndicator: (indicator: MacroIndicator) => void;
  onBack?: () => void;
  allIndicators?: MacroIndicator[];
}

export const CategoryDashboard: React.FC<CategoryDashboardProps> = ({ category, onSelectIndicator, onBack, allIndicators }) => {
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);
  const [layouts, setLayouts] = useState<{ [key: string]: GridItem[] }>({ lg: [], md: [], sm: [] });
  const [recessionData, setRecessionData] = useState<any[]>([]);

  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  // Layout Management
  const [currentLayoutName, setCurrentLayoutName] = useState('Personalizado');
  const [isLayoutMenuOpen, setIsLayoutMenuOpen] = useState(false);
  const [userPresets, setUserPresets] = useState<{ name: string, widgets: WidgetConfig[], layouts: any }[]>([]);

  const [builderIndicators, setBuilderIndicators] = useState<MacroIndicator[]>([]);

  // Load available indicators for Builder
  useEffect(() => {
    if (allIndicators && allIndicators.length > 0) {
      setBuilderIndicators(allIndicators);
    } else {
      import('../../services/api').then(({ fetchAllIndicatorsMetadata }) => {
        fetchAllIndicatorsMetadata().then(all => {
          if (all && all.length > 0) setBuilderIndicators(all);
          else setBuilderIndicators(category.items);
        });
      });
    }
  }, [allIndicators, category]);

  useEffect(() => {
    const loadRecessions = async () => {
      try {
        const recRaw = await fetchRecessions();
        const clusters = getRecessionClusters(recRaw);
        setRecessionData(clusters);
      } catch (e) {
        console.error("Erro ao carregar recessões", e);
      }
    };
    loadRecessions();
  }, []);

  // Load User Presets
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`dashboard_user_presets_${category.category}`);
      if (saved) {
        setUserPresets(JSON.parse(saved));
      }
    } catch (e) { console.error(e); }
  }, [category]);

  const applyPreset = (name: string, data: any) => {
    setWidgets(data.widgets);
    setLayouts(data.layouts);
    setCurrentLayoutName(name);
    setIsLayoutMenuOpen(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);

    // Save to local storage immediately to persist choice
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(data.widgets));
    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify(data.layouts));
    localStorage.setItem(`dashboard_preset_name_${category.category}`, name);
  };

  const handleSaveLayout = () => {
    const name = window.prompt("Nome para este layout:");
    if (!name) return;

    const newPreset = { name, widgets, layouts };
    const updated = [...userPresets, newPreset];
    setUserPresets(updated);
    localStorage.setItem(`dashboard_user_presets_${category.category}`, JSON.stringify(updated));

    setCurrentLayoutName(name);
    setIsLayoutMenuOpen(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const handleCreateNew = () => {
    if (widgets.length > 0 && !window.confirm("Isso limpará o painel atual para iniciar um novo. Continuar?")) return;

    setWidgets([]);
    setLayouts({ lg: [], md: [], sm: [] });
    setCurrentLayoutName('Novo Layout');
    setIsLayoutMenuOpen(false);

    // Reset storage for current view
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify([]));
    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify({ lg: [], md: [], sm: [] }));
    localStorage.setItem(`dashboard_preset_name_${category.category}`, 'Novo Layout');
  };

  const handleDeletePreset = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Excluir layout "${name}"?`)) {
      const updated = userPresets.filter(p => p.name !== name);
      setUserPresets(updated);
      localStorage.setItem(`dashboard_user_presets_${category.category}`, JSON.stringify(updated));
      if (currentLayoutName === name) setCurrentLayoutName('Personalizado');
    }
  };

  const createDefaultLayout = useCallback(() => {
    // --- MUNDSTOCK PRESET AUTO-LOAD ---
    if (category.category === 'ATIVIDADE') {
      applyPreset('Mundstock', MUNDSTOCK_ACTIVITY_PRESET);
      return;
    }
    if (category.category === 'PIB') {
      applyPreset('Mundstock', MUNDSTOCK_PIB_PRESET);
      return;
    }
    if (category.category === 'TRABALHO') {
      applyPreset('Mundstock', MUNDSTOCK_LABOR_PRESET);
      return;
    }
    if (category.category === 'INFLAÇÃO') {
      applyPreset('Mundstock', MUNDSTOCK_INFLATION_PRESET);
      return;
    }
    if (category.category === 'FISCAL') {
      applyPreset('Mundstock', MUNDSTOCK_FISCAL_PRESET);
      return;
    }

    const newWidgets = category.items.slice(0, 6).map((item, index) => ({
      id: `w-${Date.now()}-${item.code}`,
      series: [{
        id: `s-init-${item.code}`,
        indicator: item,
        type: 'line',
        color: '#10b981',
        yAxisIndex: 0,
        viewMode: item.defaultView === 'YOY' ? 'yoy' : 'value',
        lineStyle: 'solid',
        showLabels: 'none'
      }],
      chartType: 'line',
      showRecessions: false,
      showGrid: true,
      showDataZoom: false,
      normalize: false,
      leftAxisLog: false,
      rightAxisLog: false,
      themeColor: '#10b981',
      title: item.label
    } as WidgetConfig));

    setWidgets(newWidgets);

    const defaultLayout: GridItem[] = newWidgets.map((w, i) => ({
      i: w.id,
      x: (i % 3) * 4,
      y: Math.floor(i / 3) * 6,
      w: 4,
      h: 9,
      minW: 3,
      minH: 6
    }));

    const initialLayouts = { lg: defaultLayout, md: defaultLayout, sm: defaultLayout };
    setLayouts(initialLayouts);
    setCurrentLayoutName('Padrão (Auto)');

    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(newWidgets));
    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify(initialLayouts));
  }, [category]);

  // Load Initial Layout
  useEffect(() => {
    const storageKey = `dashboard_widgets_v5_${category.category}`;
    const layoutKey = `dashboard_layout_v5_${category.category}`;
    const nameKey = `dashboard_preset_name_${category.category}`;

    const savedWidgets = localStorage.getItem(storageKey);
    const savedLayout = localStorage.getItem(layoutKey);
    const savedName = localStorage.getItem(nameKey);

    if (savedWidgets && savedLayout) {
      try {
        setWidgets(JSON.parse(savedWidgets));
        setLayouts(JSON.parse(savedLayout));
        if (savedName) setCurrentLayoutName(savedName);
      } catch (e) { createDefaultLayout(); }
    } else {
      createDefaultLayout();
    }
  }, [category, createDefaultLayout]);

  const handleLayoutChange = (currentLayout: GridItem[], allLayouts: { [key: string]: GridItem[] }) => {
    setLayouts(allLayouts);
    // Only switch to "Personalizado" if not already on a specific preset that allows modification, 
    // but generally dragging implies customization.
    if (currentLayoutName !== 'Personalizado') setCurrentLayoutName('Personalizado');

    localStorage.setItem(`dashboard_layout_v5_${category.category}`, JSON.stringify(allLayouts));
  };

  const handleOpenBuilder = (widgetId?: string) => {
    setEditingWidgetId(widgetId || null);
    setIsBuilderOpen(true);
  };

  const handleSaveWidget = (config: WidgetConfig) => {
    let updatedWidgets;
    if (editingWidgetId) {
      updatedWidgets = widgets.map(w => w.id === editingWidgetId ? { ...config, id: editingWidgetId } : w);
    } else {
      updatedWidgets = [...widgets, config];
      const newLayoutItem: GridItem = { i: config.id, x: 0, y: Infinity, w: 4, h: 9, minW: 3, minH: 6 };
      setLayouts(prev => ({ ...prev, lg: [...(prev.lg || []), newLayoutItem] }));
    }
    setWidgets(updatedWidgets);
    setIsBuilderOpen(false);
    setEditingWidgetId(null);
    setCurrentLayoutName('Personalizado');
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(updatedWidgets));
  };

  const handleRemoveWidget = (id: string) => {
    const updated = widgets.filter(w => w.id !== id);
    setWidgets(updated);
    localStorage.setItem(`dashboard_widgets_v5_${category.category}`, JSON.stringify(updated));
  };

  const handleDevSave = async () => {
    const exportData = {
      category: category.category,
      widgets: widgets,
      layouts: layouts
    };
    const jsonStr = JSON.stringify(exportData, null, 2);
    try {
      await navigator.clipboard.writeText(jsonStr);
      alert("JSON copiado para o Clipboard! Cole no chat.");
    } catch (err) {
      alert("Erro ao copiar. Veja o Console (F12).");
    }
  };

  const getEditingConfig = () => widgets.find(w => w.id === editingWidgetId);

  return (
    <div className="flex flex-col h-full bg-[#09090b] p-6 overflow-hidden relative">
      {saveToast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[60] bg-emerald-600 text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-2 text-sm font-bold animate-in fade-in slide-in-from-top-2">
          <Check size={16} /> Layout Carregado!
        </div>
      )}

      <div className="flex items-center justify-between mb-6 shrink-0">
        <div className="flex items-center gap-4">
          {onBack && (
            <button onClick={onBack} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors">
              <ArrowLeft size={20} />
            </button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2 uppercase tracking-tight">
              <category.icon className="text-emerald-500" size={24} />
              {category.category}
            </h2>
            <p className="text-zinc-500 text-xs mt-1">Estúdio de Análise Dinâmica</p>
          </div>
        </div>

        <div className="flex items-center gap-2">

          {/* LAYOUT SELECTOR */}
          <div className="relative">
            <button
              onClick={() => setIsLayoutMenuOpen(!isLayoutMenuOpen)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-xs font-bold rounded transition-colors flex items-center gap-2 min-w-[140px] justify-between"
            >
              <span className="flex items-center gap-2"><LayoutTemplate size={14} className="text-emerald-500" /> Layout: {currentLayoutName}</span>
              <ChevronDown size={12} />
            </button>

            {isLayoutMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsLayoutMenuOpen(false)}></div>
                <div className="absolute top-full right-0 mt-2 w-56 bg-[#18181b] border border-zinc-700 rounded-lg shadow-xl z-50 py-1 flex flex-col animate-in fade-in zoom-in-95">
                  <span className="px-3 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-800 mb-1">Definições</span>

                  {(category.category === 'ATIVIDADE' || category.category === 'PIB' || category.category === 'TRABALHO' || category.category === 'INFLAÇÃO' || category.category === 'FISCAL') && (
                    <button
                      onClick={() => applyPreset('Mundstock',
                        category.category === 'ATIVIDADE' ? MUNDSTOCK_ACTIVITY_PRESET :
                          category.category === 'PIB' ? MUNDSTOCK_PIB_PRESET :
                            category.category === 'TRABALHO' ? MUNDSTOCK_LABOR_PRESET :
                              category.category === 'INFLAÇÃO' ? MUNDSTOCK_INFLATION_PRESET :
                                MUNDSTOCK_FISCAL_PRESET
                      )}
                      className={`px-3 py-2 text-xs font-bold text-left hover:bg-zinc-800 flex items-center justify-between ${currentLayoutName === 'Mundstock' ? 'text-emerald-500 bg-emerald-500/10' : 'text-zinc-300'}`}
                    >
                      Mundstock <span className="text-[9px] text-zinc-500 font-mono">PRO</span>
                    </button>
                  )}

                  <button
                    onClick={createDefaultLayout}
                    className="px-3 py-2 text-xs font-medium text-left text-zinc-300 hover:bg-zinc-800"
                  >
                    Padrão (Auto)
                  </button>

                  {/* User Presets */}
                  {userPresets.length > 0 && (
                    <>
                      <div className="h-px bg-zinc-800 my-1"></div>
                      <span className="px-3 py-1 text-[9px] font-bold text-zinc-600 uppercase tracking-wider">Meus Layouts</span>
                      {userPresets.map(preset => (
                        <button
                          key={preset.name}
                          onClick={() => applyPreset(preset.name, { widgets: preset.widgets, layouts: preset.layouts })}
                          className={`px-3 py-2 text-xs font-medium text-left hover:bg-zinc-800 flex items-center justify-between group ${currentLayoutName === preset.name ? 'text-emerald-500' : 'text-zinc-300'}`}
                        >
                          {preset.name}
                          <div
                            onClick={(e) => handleDeletePreset(preset.name, e)}
                            className="p-1 text-zinc-600 hover:text-rose-500 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={12} />
                          </div>
                        </button>
                      ))}
                    </>
                  )}

                  <div className="h-px bg-zinc-800 my-1"></div>

                  <button
                    onClick={handleSaveLayout}
                    className="px-3 py-2 text-xs font-bold text-left hover:bg-zinc-800 text-blue-400 flex items-center gap-2"
                  >
                    <Save size={14} /> Salvar Layout Atual
                  </button>

                  <button
                    onClick={handleCreateNew}
                    className="px-3 py-2 text-xs font-bold text-left hover:bg-zinc-800 text-emerald-500 flex items-center gap-2"
                  >
                    <Plus size={14} /> Criar Novo (Limpar)
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="h-6 w-px bg-zinc-800 mx-2"></div>

          <button
            onClick={handleDevSave}
            className="p-2 text-zinc-500 hover:text-amber-500 bg-zinc-900 hover:bg-amber-900/10 border border-zinc-800 hover:border-amber-500/30 rounded transition-colors"
            title="Exportar JSON (Dev)"
          >
            <Code size={16} />
          </button>

          <button onClick={() => handleOpenBuilder()} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors shadow-lg shadow-emerald-900/20">
            <Plus size={16} /> Novo Gráfico
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pb-20 pr-2">
        {widgets.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-4 border-2 border-dashed border-zinc-800 rounded-xl m-4">
            <LayoutGrid size={48} className="opacity-20" />
            <p className="text-sm">Seu dashboard está vazio.</p>
            <button onClick={() => handleOpenBuilder()} className="text-emerald-500 text-xs font-bold hover:underline">Adicionar Gráfico</button>
          </div>
        ) : (
          <ResponsiveGridLayout
            className="layout"
            layouts={layouts}
            breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
            cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
            rowHeight={30}
            draggableHandle=".drag-handle"
            onLayoutChange={handleLayoutChange}
            margin={[20, 20]}
          >
            {widgets.map(widget => (
              <div
                key={widget.id}
                onMouseDown={(e) => {
                  // Allow clicks on buttons to pass through without starting drag
                  if ((e.target as HTMLElement).closest('button')) {
                    e.stopPropagation();
                  }
                }}
              >
                <AdvancedChartWidget
                  config={widget}
                  recessionData={recessionData}
                  onRemove={() => handleRemoveWidget(widget.id)}
                  onEdit={() => handleOpenBuilder(widget.id)}
                  onMaximize={() => onSelectIndicator(widget.series[0]?.indicator)}
                />
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </div>

      <WidgetBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => { setIsBuilderOpen(false); setEditingWidgetId(null); }}
        onSave={handleSaveWidget}
        initialConfig={getEditingConfig()}
        availableIndicators={builderIndicators.length > 0 ? builderIndicators : category.items}
      />
    </div>
  );
};
