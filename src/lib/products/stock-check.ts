// Self-check for stock.ts and cart-stock.ts: `bun src/lib/products/stock-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import {
  blocksCheckout,
  canAddUnit,
  getStockIssue,
} from "#lib/utils/cart-stock.ts";
import {
  canPurchase,
  getStockState,
  openingOffer,
  openingVariant,
} from "./stock.ts";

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
    allowBackorder: false,
    comingSoon: false,
    options,
    variants: [
      variant(1, "3.5mm", "No", 1200, 5),
      variant(2, "Type-C", "No", 900, 0),
    ],
  }),
  { price: 900, inStock: false, allowBackorder: false },
);
const simple = {
  price: 1000,
  stock: 3,
  allowBackorder: true,
  comingSoon: false,
  options: [],
  variants: [],
};
assert.deepEqual(openingOffer(simple), {
  price: 1000,
  inStock: true,
  allowBackorder: true,
});
// An incoming shipment is reservable but never advertised as on hand.
assert.deepEqual(
  openingOffer({ ...simple, allowBackorder: false, comingSoon: true }),
  {
    price: 1000,
    inStock: false,
    allowBackorder: true,
  },
);

assert.equal(canPurchase({ kind: "unselected" }), false);
assert.equal(canPurchase({ kind: "out" }), false);
// Reservations work independently of on-hand stock and ordinary backorder settings.
for (const stock of [0, 1, 5]) {
  for (const allowBackorder of [true, false]) {
    const line = { quantity: 2, stock, allowBackorder, comingSoon: true };
    assert.equal(getStockIssue(line), "coming-soon");
    const state = getStockState(stock, allowBackorder, true);
    assert.equal(state.kind, "coming-soon");
    assert.equal(canPurchase(state), true);
    assert.equal(blocksCheckout(line), false);
    assert.equal(canAddUnit(line), true);
    const archived = { ...line, available: false };
    assert.equal(canAddUnit(archived), false);
    assert.equal(blocksCheckout(archived), true);
    const onSale = { ...line, comingSoon: false };
    assert.equal(
      getStockIssue(onSale),
      stock >= 2
        ? null
        : allowBackorder
          ? "backorder"
          : stock
            ? "short"
            : "out",
    );
    assert.equal(canAddUnit(onSale), allowBackorder || stock > 2);
    assert.equal(blocksCheckout(onSale), stock < 2 && !allowBackorder);
  }
}

console.log("stock-check: ok");
