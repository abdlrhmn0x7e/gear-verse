/** How long a backordered item takes to source on average, counted from when we confirm the order on WhatsApp. */
export const BACKORDER_LEAD_DAYS = 14;

export type CartLineStock = {
  quantity: number;
  stock: number | null;
  allowBackorder: boolean;
  comingSoon: boolean;
  available?: boolean;
};

/** "coming-soon" for a reservation from the shipment already on its way to Egypt.
 *  "out" when none is left, "short" when fewer are left than the line asks for, null when the line can be bought as is.
 *  "backorder" when it's out or short but the product takes backorders: it can still be bought, the missing units are
 *  sourced. Shared by the cart drawer and checkout, so both treat the same lines the same way. */
export function getStockIssue(
  line: CartLineStock,
): "coming-soon" | "out" | "short" | "backorder" | null {
  if (line.available === false) return "out";
  if (line.comingSoon) return "coming-soon";
  const stock = line.stock ?? 0;
  if (stock >= line.quantity) return null;
  if (line.allowBackorder) return "backorder";
  return stock <= 0 ? "out" : "short";
}

/** The lines checkout would reject; they have to be fixed before the customer can check out. */
export function blocksCheckout(line: CartLineStock) {
  const issue = getStockIssue(line);
  return issue === "out" || issue === "short";
}

export function canAddUnit(line: CartLineStock) {
  if (line.available === false) return false;
  return (
    line.comingSoon || line.allowBackorder || (line.stock ?? 0) > line.quantity
  );
}
