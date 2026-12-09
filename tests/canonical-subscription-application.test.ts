import assert from "node:assert/strict";
import test from "node:test";

import {
  CanonicalSubscriptionValidationError,
  assertLifecycleTransition,
  canonicalGracePeriodDays,
  exactCycleAmount,
  normalizedMonthlyRecurringRevenue,
  parseOptionalSubscriptionDates,
  previewAnnualProration,
  recreateItemCloseMode,
  recurringEffectiveDateForAddition,
  subscriptionItemEndMode,
  subscriptionItemTransferMode,
  sumExactCycleAmounts,
} from "../lib/domain/canonical-subscription-application";

test("draft commercial dates may all be omitted until install, but not partially", () => {
  assert.equal(parseOptionalSubscriptionDates({}), null);
  assert.equal(parseOptionalSubscriptionDates({ commercialStartDate: "", billingAnchorDate: "  ", nextBillingDate: null }), null);
  const dates = parseOptionalSubscriptionDates({
    commercialStartDate: "2026-12-02",
    billingAnchorDate: "2026-12-02",
    nextBillingDate: "2027-01-02",
  });
  assert.equal(dates?.commercialStartDate.toISOString().slice(0, 10), "2026-12-02");
  assert.throws(
    () => parseOptionalSubscriptionDates({ commercialStartDate: "2026-12-02", billingAnchorDate: "2026-12-02", nextBillingDate: "" }),
    (error) => error instanceof CanonicalSubscriptionValidationError && error.code === "INCOMPLETE_BILLING_DATES",
  );
});

test("canonical drafts retain the seven-day default grace period", () => {
  assert.equal(canonicalGracePeriodDays(), 7);
  assert.equal(canonicalGracePeriodDays(0), 0);
});

test("monthly additions join recurring billing at the next renewal", () => {
  assert.equal(
    recurringEffectiveDateForAddition({
      serviceActivatedDate: "2026-10-15",
      nextRenewalDate: "2026-11-01",
    }),
    "2026-11-01",
  );
});

test("activation exactly on a renewal boundary creates no date shift", () => {
  assert.equal(
    recurringEffectiveDateForAddition({
      serviceActivatedDate: "2027-01-01",
      nextRenewalDate: "2027-01-01",
    }),
    "2027-01-01",
  );
});

test("stale renewal dates are rejected instead of guessing a new anniversary", () => {
  assert.throws(
    () => recurringEffectiveDateForAddition({
      serviceActivatedDate: "2026-11-02",
      nextRenewalDate: "2026-11-01",
    }),
    (error) => error instanceof CanonicalSubscriptionValidationError
      && error.code === "STALE_RENEWAL_DATE",
  );
});

test("annual proration uses remaining calendar days and half-up currency rounding", () => {
  const preview = previewAnnualProration({
    annualPeriodStart: "2026-01-01",
    annualPeriodEnd: "2027-01-01",
    serviceActivatedDate: "2026-04-01",
    agreedAnnualAmount: "275.00",
    currency: "xcd",
  });

  assert.equal(preview.totalCalendarDays, 365);
  assert.equal(preview.remainingCalendarDays, 275);
  assert.equal(preview.proratedAmount.toFixed(2), "207.19");
  assert.equal(preview.futureRecurringEffectiveDate, "2027-01-01");
  assert.equal(preview.currency, "XCD");
});

test("annual proration handles leap-year periods", () => {
  const preview = previewAnnualProration({
    annualPeriodStart: "2024-01-01",
    annualPeriodEnd: "2025-01-01",
    serviceActivatedDate: "2024-07-01",
    agreedAnnualAmount: "275.00",
    currency: "XCD",
  });

  assert.equal(preview.totalCalendarDays, 366);
  assert.equal(preview.remainingCalendarDays, 184);
  assert.equal(preview.proratedAmount.toFixed(2), "138.25");
});

test("annual activation on renewal produces no partial-period adjustment", () => {
  const preview = previewAnnualProration({
    annualPeriodStart: "2026-01-01",
    annualPeriodEnd: "2027-01-01",
    serviceActivatedDate: "2027-01-01",
    agreedAnnualAmount: "275.00",
    currency: "XCD",
  });

  assert.equal(preview.remainingCalendarDays, 0);
  assert.equal(preview.proratedAmount.toFixed(2), "0.00");
  assert.equal(preview.futureRecurringEffectiveDate, "2027-01-01");
});

test("standard and negotiated item rates total EC$70 exactly", () => {
  assert.equal(
    sumExactCycleAmounts(["25.00", "25.00", "20.00"]).toFixed(2),
    "70.00",
  );
});

test("explicit EC$275 annual pricing normalizes without changing the contract amount", () => {
  const annual = exactCycleAmount("275.00");
  assert.equal(annual.toFixed(2), "275.00");
  assert.equal(normalizedMonthlyRecurringRevenue(annual, 12).toFixed(2), "22.92");
});

test("money inputs require exact nonnegative two-place values", () => {
  assert.throws(() => exactCycleAmount("25.001"), /no more than two decimal places/);
  assert.throws(() => exactCycleAmount("-1.00"), /non-negative/);
});

test("commercial lifecycle transitions reject backwards activation changes", () => {
  assert.doesNotThrow(() => assertLifecycleTransition("draft", "pending_activation"));
  assert.doesNotThrow(() => assertLifecycleTransition("pending_activation", "active"));
  assert.doesNotThrow(() => assertLifecycleTransition("active", "paused"));
  assert.throws(
    () => assertLifecycleTransition("active", "draft"),
    (error) => error instanceof CanonicalSubscriptionValidationError
      && error.code === "INVALID_LIFECYCLE_TRANSITION",
  );
  assert.throws(() => assertLifecycleTransition("ended", "active"), /cannot move/);
});

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

test("a service that has not reached billing effective date transfers as an unbilled cancel", () => {
  assert.equal(
    subscriptionItemTransferMode({
      transferDate: day("2026-11-14"),
      billingEffectiveFrom: day("2027-03-01"),
      hasInvoiceSnapshots: false,
    }),
    "cancel_unbilled",
  );
  assert.equal(
    subscriptionItemTransferMode({
      transferDate: day("2027-03-01"),
      billingEffectiveFrom: day("2027-03-01"),
      hasInvoiceSnapshots: false,
    }),
    "cancel_unbilled",
  );
});

test("a service already in a billing period ends that period on transfer", () => {
  assert.equal(
    subscriptionItemTransferMode({
      transferDate: day("2026-11-14"),
      billingEffectiveFrom: day("2026-03-01"),
      hasInvoiceSnapshots: false,
    }),
    "end_billing_period",
  );
  assert.equal(
    subscriptionItemTransferMode({
      transferDate: day("2026-11-14"),
      billingEffectiveFrom: null,
      hasInvoiceSnapshots: false,
    }),
    "end_billing_period",
  );
});

test("recreate closes an invoiced service that starts on or before billing began", () => {
  assert.equal(
    recreateItemCloseMode({
      boundaryDate: day("2026-12-07"),
      billingEffectiveFrom: day("2026-12-07"),
      hasInvoiceSnapshots: true,
    }),
    "close_keeping_invoices",
  );
  assert.equal(
    recreateItemCloseMode({
      boundaryDate: day("2026-12-09"),
      billingEffectiveFrom: day("2026-03-01"),
      hasInvoiceSnapshots: true,
    }),
    "end_billing_period",
  );
  assert.equal(
    recreateItemCloseMode({
      boundaryDate: day("2026-12-07"),
      billingEffectiveFrom: day("2027-01-07"),
      hasInvoiceSnapshots: false,
    }),
    "cancel_unbilled",
  );
});

test("an unbilled transfer is refused when the source already has invoices", () => {
  assert.throws(
    () => subscriptionItemTransferMode({
      transferDate: day("2026-11-14"),
      billingEffectiveFrom: day("2027-03-01"),
      hasInvoiceSnapshots: true,
    }),
    (error) => error instanceof CanonicalSubscriptionValidationError
      && error.code === "INVALID_TRANSFER_DATE"
      && /already has invoices/i.test(error.message),
  );
});

test("ending a service before it starts billing on this subscription cancels it as unbilled", () => {
  assert.equal(
    subscriptionItemEndMode({
      effectiveUntil: day("2026-11-18"),
      billingEffectiveFrom: day("2027-05-20"),
      hasInvoiceSnapshots: false,
    }),
    "cancel_unbilled",
  );
  assert.equal(
    subscriptionItemEndMode({
      effectiveUntil: day("2027-05-20"),
      billingEffectiveFrom: day("2027-05-20"),
      hasInvoiceSnapshots: false,
    }),
    "cancel_unbilled",
  );
});

test("ending a service after billing has started closes the billing period", () => {
  assert.equal(
    subscriptionItemEndMode({
      effectiveUntil: day("2026-11-18"),
      billingEffectiveFrom: day("2026-05-20"),
      hasInvoiceSnapshots: false,
    }),
    "end_billing_period",
  );
  assert.equal(
    subscriptionItemEndMode({
      effectiveUntil: day("2026-11-18"),
      billingEffectiveFrom: null,
      hasInvoiceSnapshots: false,
    }),
    "end_billing_period",
  );
});

test("an unbilled end is refused when the service already has invoices", () => {
  assert.throws(
    () => subscriptionItemEndMode({
      effectiveUntil: day("2026-11-18"),
      billingEffectiveFrom: day("2027-05-20"),
      hasInvoiceSnapshots: true,
    }),
    (error) => error instanceof CanonicalSubscriptionValidationError
      && error.code === "INVALID_ITEM_DATES"
      && /already has invoices/i.test(error.message)
      && /2027-05-20/.test(error.message),
  );
});
