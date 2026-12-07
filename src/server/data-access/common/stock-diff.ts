type StockLine = {
  productId: number;
  productVariantId: number | null;
  quantity: number;
};
type OrderLine = StockLine & { backorderedQuantity: number };

/**
 * Computes how much stock each product/variant gains when an order's items
 * are replaced. A positive diff returns units to stock, a negative diff takes
 * them out: removed lines give back the units they held from stock, new lines
 * take theirs and changed lines move by (old - new). Backordered units were
 * never taken, so they don't move.
 */
export const getStockDiff = (removed: OrderLine[], added: OrderLine[]) => {
  const diffs = new Map<string, StockLine>();
  const keyOf = (line: StockLine) =>
    `${line.productId}-${line.productVariantId ?? "none"}`;

  const apply = (line: OrderLine, sign: 1 | -1) => {
    const key = keyOf(line);
    const current = diffs.get(key);
    diffs.set(key, {
      productId: line.productId,
      productVariantId: line.productVariantId,
      quantity:
        (current?.quantity ?? 0) +
        sign * (line.quantity - line.backorderedQuantity),
    });
  };

  removed.forEach((line) => apply(line, 1));
  added.forEach((line) => apply(line, -1));

  return Array.from(diffs.values()).filter((line) => line.quantity !== 0);
};

/**
 * How many units a line leaves on backorder after an admin's edit. The units it held from stock stay held, so a lower
 * quantity drops backordered units first. Added units, and a new line, take what `stock` holds and backorder the
 * rest: an admin can put an item on an order before it arrives.
 */
export const backorderedAfterEdit = (
  previous: { quantity: number; backorderedQuantity: number } | undefined,
  quantity: number,
  stock: number,
) => {
  const ordered = previous?.quantity ?? 0;
  const backordered = previous?.backorderedQuantity ?? 0;
  const added = quantity - ordered;
  if (added > 0) return backordered + Math.max(0, added - Math.max(stock, 0));
  const held = ordered - backordered;
  return Math.max(0, Math.min(backordered, quantity - held));
};
