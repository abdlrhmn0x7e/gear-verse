// bun src/server/data-access/common/status-dates-check.ts
import assert from "node:assert/strict";
import { statusDates } from "./status-dates.ts";

const today = "2026-12-22";
const confirmed = { confirmedOn: today };
const delivered = { deliveredOn: today };

assert.deepEqual(statusDates("PENDING", "CONFIRMED", today), confirmed);
assert.deepEqual(statusDates("CONTACTED", "CONFIRMED", today), confirmed);
assert.deepEqual(statusDates("CANCELLED", "CONFIRMED", today), confirmed);
assert.deepEqual(statusDates(undefined, "CONFIRMED", today), confirmed);
assert.deepEqual(statusDates("SHIPPED", "DELIVERED", today), delivered);
assert.deepEqual(statusDates("CONFIRMED", "DELIVERED", today), delivered);
// saving an order again, or fixing a mistake, never moves a date
assert.deepEqual(statusDates("CONFIRMED", "CONFIRMED", today), {});
assert.deepEqual(statusDates("DELIVERED", "DELIVERED", today), {});
assert.deepEqual(statusDates("SHIPPED", "CONFIRMED", today), {});
assert.deepEqual(statusDates("DELIVERED", "REFUNDED", today), {});
assert.deepEqual(statusDates("DELIVERED", undefined, today), {});
console.log("Status date checks passed");
