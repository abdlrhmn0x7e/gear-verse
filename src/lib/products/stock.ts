const LOW_STOCK_THRESHOLD = 4;

export type StockState =
  | { kind: "in-stock"; count: number }
  | { kind: "low"; count: number }
  | { kind: "out" }
  /** out of stock, but the product takes backorders, so it can still be bought */
  | { kind: "backorder" }
  /** the product has variants but the chosen option combination matches none */
  | { kind: "unselected" };

export function getStockState(
  stock: number,
  allowBackorder: boolean,
): StockState {
  if (stock <= 0) return { kind: allowBackorder ? "backorder" : "out" };
  if (stock < LOW_STOCK_THRESHOLD) return { kind: "low", count: stock };
  return { kind: "in-stock", count: stock };
}

export function canPurchase(state: StockState) {
  return (
    state.kind === "in-stock" ||
    state.kind === "low" ||
    state.kind === "backorder"
  );
}

/** The share of the old price taken off, rounded; 0 unless `strikeThroughPrice` is really above `price`. */
export function getDiscountPercentage(
  price: number,
  strikeThroughPrice: number | null | undefined,
) {
  if (!strikeThroughPrice || strikeThroughPrice <= price) return 0;
  return Math.round(((strikeThroughPrice - price) / strikeThroughPrice) * 100);
}
