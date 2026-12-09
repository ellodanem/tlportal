import assert from "node:assert/strict";
import test from "node:test";

import { CanonicalSubscriptionValidationError } from "../lib/domain/canonical-subscription-application";
import {
  partitionRecreateServices,
  recreateStripeBlocker,
  stripeStatusBlocksRecreate,
} from "../lib/domain/canonical-subscription-recreate";

test("a voided first invoice can be recreated, and a subscription Stripe can still collect cannot", () => {
  assert.equal(stripeStatusBlocksRecreate("incomplete_expired"), false);
  assert.equal(stripeStatusBlocksRecreate("canceled"), false);
  assert.equal(recreateStripeBlocker(["incomplete_expired"]), null);
  assert.equal(recreateStripeBlocker([]), null);
  assert.match(recreateStripeBlocker(["incomplete"]) ?? "", /first invoice/);
  assert.match(recreateStripeBlocker(["past_due"]) ?? "", /retried/);
  assert.match(recreateStripeBlocker(["active"]) ?? "", /active/);
  assert.match(recreateStripeBlocker(["canceled", "unpaid"]) ?? "", /retried/);
});

test("services removed from the form are ended, and a stale service id is refused", () => {
  assert.deepEqual(partitionRecreateServices(["a", "b", "c"], ["a", "c"]), {
    kept: ["a", "c"],
    dropped: ["b"],
  });
  assert.throws(
    () => partitionRecreateServices(["a"], ["missing"]),
    (error: unknown) => error instanceof CanonicalSubscriptionValidationError && error.code === "SOURCE_CHANGED",
  );
});
