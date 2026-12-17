import assert from "node:assert/strict";
import test from "node:test";

import {
  buildSubscriptionProjection,
  canonicalSupersedesLegacy,
  renewalDates,
  type ProjectionCharge,
  type ProjectionRenewal,
} from "@/lib/domain/subscription-projection";

const AS_OF = new Date("2026-12-17T15:00:00.000Z");

function day(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function charge(overrides: Partial<ProjectionCharge> & Pick<ProjectionCharge, "id" | "billedOn" | "totalCents">): ProjectionCharge {
  return {
    subscriptionId: "sub",
    customerName: "Acme",
    subscriptionName: "GPS",
    currency: "XCD",
    cycle: true,
    source: "renewal",
    status: "paid",
    paidCents: overrides.totalCents,
    dueCents: 0,
    invoiceNumber: "TL-INV-1",
    invoiceHref: "/admin/tl-invoices/1",
    subscriptionHref: "/admin/subscriptions/canonical/sub",
    ...overrides,
  };
}

function renewal(overrides: Partial<ProjectionRenewal> & Pick<ProjectionRenewal, "id" | "billedOn" | "amountCents">): ProjectionRenewal {
  return {
    subscriptionId: "sub",
    customerName: "Acme",
    subscriptionName: "GPS",
    currency: "XCD",
    subscriptionHref: "/admin/subscriptions/canonical/sub",
    ...overrides,
  };
}

function project(charges: ProjectionCharge[], renewals: ProjectionRenewal[]) {
  return buildSubscriptionProjection({ asOf: AS_OF, pastMonths: 2, futureMonths: 2, charges, renewals });
}

function month(currency: string, key: string, charges: ProjectionCharge[] = [], renewals: ProjectionRenewal[] = []) {
  const projection = project(charges, renewals);
  const found = projection.monthsByCurrency[currency]?.find((entry) => entry.key === key);
  assert.ok(found, `${currency} ${key}`);
  return found;
}

test("renewal dates walk forward from the next billing date and stop at a cancel date", () => {
  const dates = renewalDates({
    nextBillingDate: day("2026-11-15"),
    intervalMonths: 1,
    windowStart: day("2026-12-01"),
    windowEndExclusive: day("2027-03-01"),
    billThrough: null,
  }).map((date) => date.toISOString().slice(0, 10));
  assert.deepEqual(dates, ["2026-12-15", "2027-01-15", "2027-02-15"]);

  const quarterly = renewalDates({
    nextBillingDate: day("2026-12-15"),
    intervalMonths: 3,
    windowStart: day("2026-10-01"),
    windowEndExclusive: day("2027-06-01"),
    billThrough: day("2027-03-15"),
  }).map((date) => date.toISOString().slice(0, 10));
  assert.deepEqual(quarterly, ["2026-12-15"]);
});

test("a paid November invoice stays in November, and December splits collected, still to bill, and not invoiced", () => {
  const november = month("XCD", "2026-11", [
    charge({
      id: "nov",
      subscriptionId: "delta",
      customerName: "Delta",
      billedOn: day("2026-11-04"),
      totalCents: 4000,
      paidCents: 1000,
      dueCents: 3000,
      status: "partial",
    }),
  ]);
  assert.equal(november.phase, "past");
  assert.equal(november.figures.expectedCents, 4000);
  assert.equal(november.figures.collectedCents, 1000);
  assert.equal(november.figures.outstandingCents, 3000);
  assert.equal(november.figures.stillToBillCents, null);
  assert.equal(november.figures.notInvoicedCents, 0);

  const december = month("XCD", "2026-12", [
    charge({
      id: "gamma-invoice",
      subscriptionId: "gamma",
      customerName: "Gamma",
      billedOn: day("2026-12-05"),
      totalCents: 8000,
      paidCents: 8000,
      dueCents: 0,
      status: "paid",
    }),
  ], [
    renewal({ id: "gamma-schedule", subscriptionId: "gamma", customerName: "Gamma", billedOn: day("2026-12-05"), amountCents: 9000 }),
    renewal({ id: "alpha", subscriptionId: "alpha", customerName: "Alpha", billedOn: day("2026-12-20"), amountCents: 10000 }),
    renewal({ id: "today", subscriptionId: "today", customerName: "Today Co", billedOn: day("2026-12-17"), amountCents: 700 }),
    renewal({ id: "beta", subscriptionId: "beta", customerName: "Beta", billedOn: day("2026-12-02"), amountCents: 5000 }),
  ]);
  assert.equal(december.phase, "current");
  assert.equal(december.figures.expectedCents, 8000 + 10000 + 700 + 5000);
  assert.equal(december.figures.collectedCents, 8000);
  assert.equal(december.figures.stillToBillCents, 10000 + 700);
  assert.equal(december.figures.notInvoicedCents, 5000);
  assert.equal(december.figures.outstandingCents, 0);
  assert.equal(december.lines.some((line) => line.id === "gamma-schedule"), false);
  assert.deepEqual(december.lines.map((line) => line.state), ["not_invoiced", "paid", "still_to_bill", "still_to_bill"]);
});

test("a future month has expected renewals and a blank collected figure", () => {
  const january = month("XCD", "2027-01", [], [
    renewal({ id: "echo", subscriptionId: "echo", billedOn: day("2027-01-15"), amountCents: 12000 }),
  ]);
  assert.equal(january.phase, "future");
  assert.equal(january.figures.expectedCents, 12000);
  assert.equal(january.figures.collectedCents, null);
  assert.equal(january.figures.outstandingCents, null);
  assert.equal(january.figures.notInvoicedCents, null);
  assert.equal(january.figures.stillToBillCents, 12000);
  assert.equal(january.lines[0]?.state, "still_to_bill");
  assert.equal(january.lines[0]?.collectedCents, null);

  const february = month("XCD", "2027-02", [], [
    renewal({ id: "echo", subscriptionId: "echo", billedOn: day("2027-01-15"), amountCents: 12000 }),
  ]);
  assert.equal(february.figures.expectedCents, 0);
  assert.equal(february.figures.collectedCents, null);
});

test("an adjustment adds to the month without replacing the renewal", () => {
  const december = month("XCD", "2026-12", [
    charge({
      id: "adjust",
      subscriptionId: "alpha",
      billedOn: day("2026-12-01"),
      cycle: false,
      source: "adjustment",
      status: "open",
      totalCents: 1500,
      paidCents: 0,
      dueCents: 1500,
    }),
  ], [
    renewal({ id: "alpha", subscriptionId: "alpha", billedOn: day("2026-12-20"), amountCents: 10000 }),
  ]);
  assert.equal(december.figures.expectedCents, 11500);
  assert.equal(december.figures.collectedCents, 0);
  assert.equal(december.figures.outstandingCents, 1500);
  assert.equal(december.figures.stillToBillCents, 10000);
  assert.equal(december.lines.map((line) => line.source).join(","), "adjustment,renewal");
});

test("a renewal already invoiced early keeps its collected figure in that future month", () => {
  const january = month("XCD", "2027-01", [
    charge({
      id: "early",
      subscriptionId: "echo",
      billedOn: day("2027-01-15"),
      totalCents: 12000,
      paidCents: 12000,
      status: "paid",
    }),
  ], [
    renewal({ id: "echo", subscriptionId: "echo", billedOn: day("2027-01-15"), amountCents: 12000 }),
  ]);
  assert.equal(january.figures.expectedCents, 12000);
  assert.equal(january.figures.collectedCents, 12000);
  assert.equal(january.lines.length, 1);
  assert.equal(january.lines[0]?.state, "paid");
});

test("written off is collected only for what was paid and is not outstanding", () => {
  const november = month("XCD", "2026-11", [
    charge({
      id: "bad",
      billedOn: day("2026-11-08"),
      status: "written_off",
      totalCents: 2000,
      paidCents: 500,
      dueCents: 0,
    }),
  ]);
  assert.equal(november.figures.expectedCents, 2000);
  assert.equal(november.figures.collectedCents, 500);
  assert.equal(november.figures.outstandingCents, 0);
  assert.equal(november.figures.writtenOffCents, 1500);
  assert.equal(november.lines[0]?.state, "written_off");
});

test("currencies stay in separate totals and XCD is listed first", () => {
  const projection = project(
    [charge({ id: "xcd", billedOn: day("2026-12-01"), totalCents: 1000, currency: "XCD" })],
    [renewal({ id: "usd", billedOn: day("2026-12-20"), amountCents: 3000, currency: "USD", subscriptionId: "usd" })],
  );
  assert.deepEqual(projection.currencies, ["XCD", "USD"]);
  assert.equal(projection.monthsByCurrency.XCD?.find((entry) => entry.key === "2026-12")?.figures.expectedCents, 1000);
  assert.equal(projection.monthsByCurrency.USD?.find((entry) => entry.key === "2026-12")?.figures.expectedCents, 3000);
});

test("a legacy card subscription is not projected when canonical billing already covers that cadence", () => {
  const activeCanonical = [{ customerId: "cust", intervalMonths: 1 }];
  assert.equal(canonicalSupersedesLegacy({ customerId: "cust", intervalMonths: 1, activeCanonical }), true);
  assert.equal(canonicalSupersedesLegacy({ customerId: "cust", intervalMonths: 12, activeCanonical }), false);
  assert.equal(canonicalSupersedesLegacy({ customerId: "other", intervalMonths: 1, activeCanonical }), false);
});

test("an empty book has no currency to total", () => {
  const projection = project([], []);
  assert.deepEqual(projection.currencies, []);
});
