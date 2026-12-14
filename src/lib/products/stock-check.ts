// Self-check for openingVariant: `bun src/lib/products/stock-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import { openingOffer, openingVariant } from "./stock.ts";

const options = [
  { name: "Plug", values: ["3.5mm", "Type-C"] },
  { name: "Mic", values: ["No", "Yes"] },
];
const variant = (
  id: number,
  plug: string,
  mic: string,
  overridePrice: number | null,
  stock: number,
) => ({
  id,
  overridePrice,
  stock,
  options: { Plug: { value: plug }, Mic: { value: mic } },
});
const opens = (variants: ReturnType<typeof variant>[]) =>
  openingVariant(variants, options, 1000)?.id;

// the card's price is the lowest one, so the page opens there even when a dearer variant comes first
assert.equal(
  opens([
    variant(1, "3.5mm", "No", 1200, 5),
    variant(2, "Type-C", "No", null, 5),
  ]),
  2,
);
// the lowest price wins over stock: the card showed it
assert.equal(
  opens([
    variant(1, "3.5mm", "No", 1200, 5),
    variant(2, "Type-C", "No", 900, 0),
  ]),
  2,
);
// one price for all: the first combination in the admin's option order, whatever order the rows arrive in
assert.equal(
  opens([
    variant(4, "Type-C", "Yes", null, 5),
    variant(3, "Type-C", "No", null, 5),
    variant(2, "3.5mm", "Yes", null, 5),
    variant(1, "3.5mm", "No", null, 5),
  ]),
  1,
);
// among equal prices, one in stock comes before one that is not
assert.equal(
  opens([
    variant(1, "3.5mm", "No", null, 0),
    variant(2, "3.5mm", "Yes", null, 3),
  ]),
  2,
);
assert.equal(opens([]), undefined);

assert.deepEqual(
  openingOffer({
    price: 1000,
    stock: 5,
    options,
    variants: [
      variant(1, "3.5mm", "No", 1200, 5),
      variant(2, "Type-C", "No", 900, 0),
    ],
  }),
  { price: 900, inStock: false },
);
assert.deepEqual(
  openingOffer({ price: 1000, stock: 3, options: [], variants: [] }),
  { price: 1000, inStock: true },
);

console.log("stock-check: ok");
