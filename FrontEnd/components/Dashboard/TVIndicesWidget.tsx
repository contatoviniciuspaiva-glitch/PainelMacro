import React, { memo } from 'react';
import BaseTradingViewWidget from './BaseTradingViewWidget';

const TVIndicesWidget = () => (
  <BaseTradingViewWidget
    scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js"
    config={{
      colorTheme: "dark",
      locale: "en",
      largeChartUrl: "",
      isTransparent: false,
      showSymbolLogo: true,
      backgroundColor: "#0F0F0F",
      width: "100%",
      height: "100%",
      symbolsGroups: [{
        name: "",
        symbols: [
          { name: "SPX500", displayName: "S&P 500" },
          { name: "OANDA:NAS100USD", displayName: "Nasdaq" },
          { name: "US2000USD", displayName: "Russell 2000" },
          { name: "OANDA:US30USD", displayName: "DowJones" }
        ]
      }]
    }}
    copyrightText="Market summary"
    copyrightUrl="https://www.tradingview.com/markets/"
  />
);

export default memo(TVIndicesWidget);