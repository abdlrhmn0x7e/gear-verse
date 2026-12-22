// Self-check for payment-breakdown.ts: `bun src/lib/checkout/payment-breakdown-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import { paymentBreakdown } from "./payment-breakdown.ts";

assert.deepEqual(paymentBreakdown(2500, 80, "COD"), {
  total: 2580,
  beforeDispatch: 80,
  onDelivery: 2500,
});
assert.deepEqual(paymentBreakdown(2500, 80, "ONLINE"), {
  total: 2580,
  beforeDispatch: 2580,
  onDelivery: 0,
});
// no governorate yet: what depends on the fee stays unknown, never 0
assert.deepEqual(paymentBreakdown(2500, null, "COD"), {
  total: null,
  beforeDispatch: null,
  onDelivery: 2500,
});
assert.deepEqual(paymentBreakdown(2500, null, "ONLINE"), {
  total: null,
  beforeDispatch: null,
  onDelivery: 0,
});
console.log("payment breakdown ok");
