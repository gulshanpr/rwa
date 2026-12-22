import type { DefiMarket } from "./schema/live";

/** Below this a market is a test or a leftover, not a place anyone borrows. */
export const TINY_MARKET_USD = 1000;

/** Largest first, with the nearly empty ones apart so pages can fold them away. */
export function splitMarkets(markets: DefiMarket[]): { real: DefiMarket[]; tiny: DefiMarket[] } {
  const sorted = [...markets].sort((a, b) => b.collateralUsd - a.collateralUsd);
  return {
    real: sorted.filter((m) => m.collateralUsd >= TINY_MARKET_USD),
    tiny: sorted.filter((m) => m.collateralUsd < TINY_MARKET_USD),
  };
}

/** The price a market goes by when it decides how much can be borrowed. */
export const PRICE_USED: Record<DefiMarket["oracle"]["type"], string> = {
  fixed: "Always $1",
  "nav-feed": "The token's price feed",
  market: "A market price",
};
