// bun src/lib/orders/order-edits-check.ts — pure checks, no database or API calls.
import assert from "node:assert/strict";
import { hasReceivedItems, productReviewPath } from "./review-links.ts";
import {
  defaultOrderMessageTemplates,
  orderMessageAmounts,
  orderMessageItems,
  orderMessageSampleValues,
  orderMessageVariant,
  renderOrderMessage,
  withDefaultTemplates,
} from "#lib/order-message.ts";
import { orderStatusEnum } from "#lib/schemas/entities/order.ts";
import { orderMessageTemplatesSchema } from "#lib/schemas/entities/store-settings.ts";
import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
import { canEditDeliveryAddress, editedShippingFee } from "./address.ts";

for (const status of orderStatusEnum.options) {
  assert.equal(
    canEditDeliveryAddress(status, [{ status: null }]),
    status === "PENDING" || status === "CONTACTED",
  );
  assert.equal(
    canEditDeliveryAddress(status, [{ status: null }, { status: "CONFIRMED" }]),
    false,
  );
}
assert.equal(editedShippingFee(80, "CAIRO", "CAIRO"), 80);
assert.equal(editedShippingFee(125, "CAIRO", "ASWAN"), SHIPPING_RATES.ASWAN);
assert.equal(editedShippingFee(null, "CAIRO", "ASWAN"), null);

assert.equal(productReviewPath("example-iem"), "/products/example-iem#review");
for (const status of orderStatusEnum.options) {
  assert.equal(
    hasReceivedItems({ status, items: [{ status: null }] }),
    status === "DELIVERED" || status === "REFUNDED",
  );
}
assert.equal(
  hasReceivedItems({
    status: "SHIPPED",
    items: [{ status: "DELIVERED" }, { status: null }],
  }),
  true,
);
assert.equal(
  hasReceivedItems({ status: "DELIVERED", items: [{ status: "SHIPPED" }] }),
  false,
);
assert.equal(
  hasReceivedItems({ status: "CANCELLED", items: [{ status: "DELIVERED" }] }),
  false,
);

const stock = { title: "A", quantity: 2, backorderedQuantity: 0 };
const waiting = { title: "B", quantity: 2, backorderedQuantity: 2 };
const partial = orderMessageItems([{ ...waiting, quantity: 3 }]);
assert.equal(partial.in_stock_items, "• 1x B");
assert.equal(partial.backordered_items, "• 2x B");
for (const method of ["COD", "ONLINE"] as const) {
  const base = method === "COD" ? "cod" : "online";
  assert.equal(orderMessageVariant(method, orderMessageItems([stock])), base);
  assert.equal(
    orderMessageVariant(method, orderMessageItems([stock, waiting])),
    base + "Backorder",
  );
  assert.equal(orderMessageVariant(method, partial), base + "Backorder");
  assert.equal(
    orderMessageVariant(method, orderMessageItems([waiting])),
    base + "BackorderOnly",
  );
}
const amounts = orderMessageAmounts(6458, 160);
assert.equal(
  renderOrderMessage("{{subtotal}} + {{shipping_fee}} = {{total}}", {
    ...orderMessageSampleValues("codBackorderOnly"),
    ...amounts,
  }),
  "6,298 + 160 = 6,458",
);
assert.equal(orderMessageAmounts(2500, 0).subtotal, "2,500");
assert.equal(
  orderMessageSampleValues("onlineBackorderOnly").in_stock_items,
  "",
);
assert.deepEqual(withDefaultTemplates(null), defaultOrderMessageTemplates);
const old = {
  codBackorder:
    "Hi\n\nمتوفر:\n{{in_stock_items}}\n\nبالطلب:\n{{backordered_items}}\nPay {{total}}",
  onlineBackorder: "Hello\n{{backordered_items}}\nPay {{total}}",
};
const split = withDefaultTemplates(old);
assert.equal(split.codBackorder, old.codBackorder);
assert.equal(
  split.codBackorderOnly,
  "Hi\n\nبالطلب:\n{{backordered_items}}\nPay {{total}}",
);
assert.equal(split.onlineBackorderOnly, old.onlineBackorder);
assert.ok(split.onlineBackorder.includes("{{in_stock_items}}"));
assert.deepEqual(
  withDefaultTemplates(orderMessageTemplatesSchema.parse(split)),
  split,
);
const edited = { ...split, codBackorderOnly: "Custom {{subtotal}}" };
assert.deepEqual(withDefaultTemplates(edited), edited);
console.log("Order address and message checks passed");
