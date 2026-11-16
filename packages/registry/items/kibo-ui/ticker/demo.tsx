"use client";

import {
  Ticker,
  TickerIcon,
  TickerPrice,
  TickerPriceChange,
  TickerSymbol,
} from "./ticker";
import Image from "./next-image";

const ticker = "GOOG";

const Example = () => (
  <Ticker>
    <TickerIcon asChild>
      <Image
        alt={ticker}
        height={26}
        src={`https://www.google.com/s2/favicons?domain=${ticker.toLowerCase()}.com&sz=64`}
        width={26}
      />
    </TickerIcon>
    <TickerSymbol symbol={ticker} />
    <TickerPrice price={175.41} />
    <TickerPriceChange change={2.13} />
  </Ticker>
);

export default Example;
