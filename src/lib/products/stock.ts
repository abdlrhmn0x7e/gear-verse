const LOW_STOCK_THRESHOLD = 4;

export type StockState =
  | { kind: "in-stock"; count: number }
  | { kind: "low"; count: number }
  | { kind: "out" }
  /** out of stock, but the product takes backorders, so it can still be bought */
  | { kind: "backorder" }
  /** already in transit to Egypt, available to reserve */
  | { kind: "coming-soon" }
  /** the product has variants but the chosen option combination matches none */
  | { kind: "unselected" };

export function getStockState(
  stock: number,
  allowBackorder: boolean,
  comingSoon = false,
): StockState {
  if (comingSoon) return { kind: "coming-soon" };
  if (stock <= 0) return { kind: allowBackorder ? "backorder" : "out" };
  if (stock < LOW_STOCK_THRESHOLD) return { kind: "low", count: stock };
  return { kind: "in-stock", count: stock };
}

export function canPurchase(state: StockState) {
  return (
    state.kind === "in-stock" ||
    state.kind === "low" ||
    state.kind === "backorder" ||
    state.kind === "coming-soon"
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

type PricedVariant = {
  overridePrice: number | null;
  stock: number;
  options: Record<string, { value: string }>;
};

/**
 * The variant a product page opens on: the one at the price the store's card shows, which is the lowest. Among
 * variants at that price, the first in stock, else the first, in the admin's option order (variants arrive unordered).
 */
export function openingVariant<V extends PricedVariant>(
  variants: V[],
  options: { name: string; values: string[] }[],
  price: number,
): V | undefined {
  const priceOf = (variant: V) => variant.overridePrice ?? price;
  const lowest = Math.min(...variants.map(priceOf));
  // "0002.0000": each option's value index, so comparing the strings compares the combinations
  const order = (variant: V) =>
    options
      .map(({ name, values }) =>
        String(values.indexOf(variant.options[name]?.value ?? "")).padStart(
          4,
          "0",
        ),
      )
      .join(".");
  const cheapest = variants
    .filter((variant) => priceOf(variant) === lowest)
    .sort((a, b) => order(a).localeCompare(order(b)));
  return cheapest.find((variant) => variant.stock > 0) ?? cheapest[0];
}

export function openingOffer(product: {
  price: number;
  stock: number | null;
  allowBackorder: boolean;
  comingSoon: boolean;
  variants: PricedVariant[];
  options: Parameters<typeof openingVariant>[1];
}) {
  const variant = openingVariant(
    product.variants,
    product.options,
    product.price,
  );
  return {
    price: variant?.overridePrice ?? product.price,
    // Incoming stock can be reserved, but cannot ship from Egypt yet.
    inStock:
      !product.comingSoon &&
      ((variant ? variant.stock : product.stock) ?? 0) > 0,
    allowBackorder: product.comingSoon || product.allowBackorder,
  };
}
