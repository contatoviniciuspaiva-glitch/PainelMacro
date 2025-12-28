import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVSP500HeatmapWidget = () => (
  <BaseTradingViewWidget
    scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js"
    config={{
      dataSource: "SPX500",
      blockSize: "market_cap_basic",
      blockColor: "change",
      grouping: "sector",
      locale: "br",
      symbolUrl: "",
      colorTheme: "dark",
      exchanges: [],
      hasTopBar: false,
      isDataSetEnabled: false,
      isZoomEnabled: true,
      hasSymbolTooltip: true,
      isMonoSize: false,
      width: "100%",
      height: "100%"
    }}
    copyrightText="S&P 500 Heatmap"
    copyrightUrl="https://br.tradingview.com/heatmap/stock/"
  />
);

export default memo(TVSP500HeatmapWidget);