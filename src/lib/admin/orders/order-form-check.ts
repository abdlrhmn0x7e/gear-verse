// Self-check for order-form.ts: `bun src/lib/admin/orders/order-form-check.ts` exits non-zero on a regression.
// The cases are the edits checked in the browser against legacy's payloads.
import assert from "node:assert/strict";
import {
  changedFields,
  editOrderPayload,
  newOrderInput,
  validateOrderForm,
  type OrderFormInput,
} from "./order-form.ts";

const initial: OrderFormInput = {
  paymentMethod: "COD",
  status: "CONTACTED",
  userId: 5,
  addressId: 9,
  trackingNumber: null,
  items: [{ id: 63, productId: 24, productVariantId: 8, quantity: 1 }],
};

function edit(change: (values: OrderFormInput) => void) {
  const values = structuredClone(initial);
  change(values);
  const result = validateOrderForm(values, true);
  return result.success
    ? editOrderPayload(48, changedFields(result.data, values, initial))
    : result.errors;
}

assert.deepEqual(
  edit(() => {}),
  { id: 48 },
);
const addressEdit = {
  expectedAddressId: initial.addressId,
  address: {
    fullName: "Test Customer",
    phoneNumber: "01012345678",
    governorate: "CAIRO" as const,
    city: "Nasr City",
    address: "Test Street",
    buildingNameOrNumber: "12",
  },
};
assert.deepEqual(
  edit((values) => (values.addressEdit = addressEdit)),
  {
    id: 48,
    addressEdit: {
      ...addressEdit,
      address: { ...addressEdit.address, phoneNumber: "+201012345678" },
    },
  },
);
// items go whole, without the line ids, once any line changed
assert.deepEqual(
  edit((values) => (values.items[0]!.quantity = 2)),
  { id: 48, items: [{ productId: 24, productVariantId: 8, quantity: 2 }] },
);
assert.deepEqual(
  edit((values) => (values.trackingNumber = "  999 ")),
  { id: 48, trackingNumber: "999" },
);
assert.deepEqual(
  edit((values) => (values.trackingNumber = "")),
  { id: 48, trackingNumber: "" },
);
assert.deepEqual(
  edit((values) => (values.items[0]!.quantity = 0)),
  { "items.0.quantity": ["Enter 1 or more."] },
);
assert.deepEqual(
  edit((values) => (values.items = [])),
  { items: ["An order needs at least one item. Cancel the order instead."] },
);

const empty = validateOrderForm(newOrderInput(), false);
assert.deepEqual(!empty.success && empty.errors, {
  userId: ["Choose a customer."],
  addressId: ["Choose an address."],
  items: ["Add at least one item to the order."],
});

const created = validateOrderForm(
  {
    ...newOrderInput(),
    userId: 1507,
    addressId: 35,
    createdAt: new Date("2026-12-01T12:30:00.000Z"),
    items: [{ productId: 33, productVariantId: null, quantity: 3 }],
  },
  false,
);
assert.deepEqual(created.success && created.data, {
  paymentMethod: "COD",
  status: "PENDING",
  userId: 1507,
  addressId: 35,
  createdAt: new Date("2026-12-01T12:30:00.000Z"),
  items: [{ productId: 33, productVariantId: null, quantity: 3 }],
});

console.log("order-form: ok");
