// Self-check for stock-diff.ts: `bun src/server/data-access/common/stock-diff-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import { backorderedAfterEdit, getStockDiff } from "./stock-diff.ts";

// a new line takes what stock holds and backorders the rest
assert.equal(backorderedAfterEdit(undefined, 1, 0), 1);
assert.equal(backorderedAfterEdit(undefined, 3, 2), 1);
assert.equal(backorderedAfterEdit(undefined, 2, 5), 0);
// added units do the same, on top of what the line already had on backorder
assert.equal(
  backorderedAfterEdit({ quantity: 2, backorderedQuantity: 1 }, 4, 1),
  2,
);
assert.equal(
  backorderedAfterEdit({ quantity: 2, backorderedQuantity: 0 }, 3, 4),
  0,
);
// a lower quantity drops backordered units before held ones
assert.equal(
  backorderedAfterEdit({ quantity: 3, backorderedQuantity: 2 }, 2, 9),
  1,
);
assert.equal(
  backorderedAfterEdit({ quantity: 3, backorderedQuantity: 2 }, 1, 0),
  0,
);
// an unchanged line keeps its split, whatever stock holds now
assert.equal(
  backorderedAfterEdit({ quantity: 2, backorderedQuantity: 2 }, 2, 7),
  2,
);

// swapping a held line for an out-of-stock one returns the held unit and takes nothing
const line = (
  productVariantId: number,
  quantity: number,
  backorderedQuantity: number,
) => ({
  productId: 1,
  productVariantId,
  quantity,
  backorderedQuantity,
});
assert.deepEqual(getStockDiff([line(8, 1, 0)], [line(9, 1, 1)]), [
  { productId: 1, productVariantId: 8, quantity: 1 },
]);

console.log("stock-diff-check: ok");
