import assert from "node:assert/strict";
import test from "node:test";

import { CanonicalSubscriptionValidationError } from "../lib/domain/canonical-subscription-application";
import { collapseServiceLabel, normalizeServiceLabel, SERVICE_LABEL_MAX_LENGTH } from "../lib/domain/canonical-service-label";

test("a service name trims and collapses spaces", () => {
  assert.equal(normalizeServiceLabel("  Rental   boat  "), "Rental boat");
  assert.equal(collapseServiceLabel(null), "");
});

test("an empty service name is rejected", () => {
  assert.throws(() => normalizeServiceLabel("   "), (error: unknown) => {
    assert.ok(error instanceof CanonicalSubscriptionValidationError);
    assert.equal(error.code, "SERVICE_LABEL_REQUIRED");
    return true;
  });
});

test("a service name longer than the switcher limit is rejected", () => {
  assert.equal(SERVICE_LABEL_MAX_LENGTH, 120);
  assert.equal(normalizeServiceLabel("a".repeat(120)).length, 120);
  assert.throws(() => normalizeServiceLabel("a".repeat(121)), (error: unknown) => {
    assert.ok(error instanceof CanonicalSubscriptionValidationError);
    assert.equal(error.code, "SERVICE_LABEL_TOO_LONG");
    return true;
  });
});
