import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  COLLECTION_SEND_CUTOFF_EFFECTIVE_FROM,
  collectionDailyAction,
  collectionLastAutomaticSendDate,
  collectionSendCutoffApplies,
  utcDayString,
} from "../lib/domain/canonical-collection-program";
import {
  buildCanonicalSubscriptionAdminRow,
  deriveCanonicalProviderStatus,
  providerOperationNeedsReview,
  type CanonicalSubscriptionAdminRow,
  type CanonicalSubscriptionAdminRowInput,
  type CanonicalSubscriptionCollectionFacts,
} from "../lib/domain/canonical-subscription-admin";
import {
  buildSubscriptionWorkspace,
  customerGroupView,
  isReadyToSchedule,
  subscriptionStatusView,
  WORKSPACE_STATUS_FILTERS,
  type WorkspaceQuery,
} from "../lib/domain/canonical-subscription-workspace";

const FIRST_CHARGE = new Date("2027-01-07T00:00:00.000Z");
const day = (iso: string) => new Date(`${iso}T10:00:00.000Z`);

function program(overrides: Partial<NonNullable<CanonicalSubscriptionCollectionFacts["program"]>> = {}) {
  return {
    status: "armed" as const,
    firstChargeDate: FIRST_CHARGE,
    leadDays: 3,
    lastCardLinkSentOn: null,
    lastPayNowSentOn: null,
    ...overrides,
  };
}

function facts(overrides: Partial<CanonicalSubscriptionCollectionFacts> = {}): CanonicalSubscriptionCollectionFacts {
  return {
    program: program(),
    hasCardOnFile: false,
    gracePeriodDays: 7,
    stripeStatus: null,
    invoicePastGrace: false,
    linksSent: 0,
    ...overrides,
  };
}

let sequence = 0;
function row(overrides: Partial<CanonicalSubscriptionAdminRowInput> = {}): CanonicalSubscriptionAdminRow {
  sequence += 1;
  return buildCanonicalSubscriptionAdminRow({
    id: `row-${sequence}`,
    customerId: "customer-1",
    customer: "Its Alive",
    name: "Monthly subscription",
    reference: null,
    collectionMethod: "stripe_autocharge",
    lifecycleStatus: "draft",
    controlMode: "canonical",
    hasMigrationLedger: false,
    billingIntervalMonths: 1,
    currency: "XCD",
    itemCount: 1,
    recurringCycleTotal: "25.00",
    nextBillingDate: FIRST_CHARGE,
    collectionHealth: "not_started",
    attentionRequired: false,
    collectionFacts: facts(),
    ...overrides,
  });
}

const status = (input: CanonicalSubscriptionAdminRow, now: Date) => subscriptionStatusView(input, now);

test("a complete draft with card billing and no schedule is Ready to schedule", () => {
  const ready = row({ collectionFacts: facts({ program: null }) });
  assert.equal(isReadyToSchedule(ready), true);
  const view = status(ready, day("2026-12-07"));
  assert.equal(view.label, "Ready to schedule");
  assert.equal(view.group, "needs_you");
});

test("a draft that is missing something stays Setup required", () => {
  const manual = row({ collectionMethod: "manual_invoice", collectionFacts: facts({ program: null }) });
  assert.equal(status(manual, day("2026-12-07")).label, "Setup required");
  const noServices = row({ itemCount: 0, collectionFacts: facts({ program: null }) });
  assert.equal(status(noServices, day("2026-12-07")).label, "Setup required");
  const noDate = row({ nextBillingDate: null, collectionFacts: facts({ program: null }) });
  assert.equal(status(noDate, day("2026-12-07")).label, "Setup required");
});

test("a scheduled draft reads Scheduled until the card-link window opens (It's Alive, Samiah Mayers)", () => {
  const view = status(row(), day("2026-12-07"));
  assert.equal(view.label, "Scheduled");
  assert.equal(view.group, "scheduled");
  assert.match(view.detail ?? "", /Card link goes out Jan 4, 2027\. First charge Jan 7, 2027\./);
  // The day before the window opens it is still Scheduled.
  assert.equal(status(row(), day("2027-01-03")).label, "Scheduled");
});

test("it becomes Awaiting card three days before the first charge", () => {
  const view = status(row(), day("2027-01-04"));
  assert.equal(view.label, "Awaiting card");
  assert.equal(view.group, "waiting");
  assert.equal(status(row(), day("2027-01-06")).label, "Awaiting card");
  const sent = status(row({ collectionFacts: facts({ program: program({ lastCardLinkSentOn: new Date("2027-01-05T00:00:00.000Z") }) }) }), day("2027-01-06"));
  assert.match(sent.detail ?? "", /Card link sent Jan 5, 2027/);
});

test("on the first charge date it is Awaiting payment and stays so through the grace period", () => {
  assert.equal(status(row(), day("2027-01-07")).label, "Awaiting payment");
  const view = status(row({ collectionFacts: facts({ linksSent: 4 }) }), day("2027-01-14"));
  assert.equal(view.label, "Awaiting payment");
  assert.match(view.detail ?? "", /daily until Jan 14, 2027/);
  assert.match(view.detail ?? "", /4 checkout links sent/);
});

test("the day after the grace period it is Overdue and automatic links have stopped", () => {
  const view = status(row({ collectionFacts: facts({ linksSent: 8 }) }), day("2027-01-15"));
  assert.equal(view.label, "Overdue");
  assert.equal(view.group, "needs_you");
  assert.match(view.detail ?? "", /7-day grace period/);
  assert.match(view.detail ?? "", /stopped after Jan 14, 2027/);
});

test("a grace of 0 still allows the first charge date, then goes Overdue", () => {
  const zero = row({ collectionFacts: facts({ gracePeriodDays: 0 }) });
  assert.equal(status(zero, day("2027-01-07")).label, "Awaiting payment");
  assert.equal(status(zero, day("2027-01-08")).label, "Overdue");
});

test("a program that started before the cutoff rule is Overdue but keeps sending", () => {
  const early = row({
    collectionFacts: facts({ program: program({ firstChargeDate: new Date("2026-12-01T00:00:00.000Z") }) }),
  });
  const view = status(early, day("2026-12-20"));
  assert.equal(view.label, "Overdue");
  assert.match(view.detail ?? "", /still being sent daily/);
});

test("a canceled schedule sends the draft back to Setup required", () => {
  const canceled = row({ collectionFacts: facts({ program: program({ status: "canceled" }) }) });
  const view = status(canceled, day("2026-12-07"));
  assert.equal(view.label, "Setup required");
  assert.match(view.detail ?? "", /Collection was canceled/);
  assert.equal(isReadyToSchedule(canceled), false);
});

test("Stripe retry states: past_due is retrying, unpaid or canceled is failed", () => {
  const live = { lifecycleStatus: "active" };
  const retrying = status(row({ ...live, collectionFacts: facts({ program: null, hasCardOnFile: true, stripeStatus: "past_due" }) }), day("2027-02-01"));
  assert.equal(retrying.label, "Payment retrying");
  assert.equal(retrying.group, "waiting");
  const unpaid = status(row({ ...live, collectionFacts: facts({ program: null, hasCardOnFile: true, stripeStatus: "unpaid" }) }), day("2027-02-01"));
  assert.equal(unpaid.label, "Payment failed");
  assert.equal(unpaid.tone, "alert");
  const canceled = status(row({ ...live, collectionFacts: facts({ program: null, hasCardOnFile: true, stripeStatus: "canceled" }) }), day("2027-02-01"));
  assert.equal(canceled.label, "Payment failed");
  const healthy = status(row({ ...live, collectionFacts: facts({ program: null, hasCardOnFile: true, stripeStatus: "active" }) }), day("2027-02-01"));
  assert.equal(healthy.label, "Active");
});

test("an invoice past its grace period is Overdue", () => {
  const view = status(row({ lifecycleStatus: "active", collectionMethod: "manual_invoice", collectionFacts: facts({ program: null, invoicePastGrace: true }) }), day("2027-02-01"));
  assert.equal(view.label, "Overdue");
  assert.match(view.detail ?? "", /past its due date/);
});

test("priority: Provider issue beats Payment failed, Overdue and Awaiting payment", () => {
  const base = { lifecycleStatus: "active", attentionRequired: true };
  const provider = status(row({
    ...base, providerStatus: "attention",
    collectionFacts: facts({ invoicePastGrace: true, stripeStatus: "unpaid" }),
  }), day("2027-02-01"));
  assert.equal(provider.label, "Provider issue");
  const failed = status(row({ ...base, collectionFacts: facts({ invoicePastGrace: true, stripeStatus: "unpaid" }) }), day("2027-02-01"));
  assert.equal(failed.label, "Payment failed");
  const overdue = status(row({ ...base, collectionFacts: facts({ invoicePastGrace: true }) }), day("2027-02-01"));
  assert.equal(overdue.label, "Overdue");
  assert.ok(provider.rank < failed.rank && failed.rank < overdue.rank);
});

test("sort rank puts problems staff must fix ahead of things that are only waiting", () => {
  const now = day("2027-01-08");
  const ranks = {
    overdue: status(row({ collectionFacts: facts({ invoicePastGrace: true }) }), now).rank,
    awaitingPayment: status(row(), now).rank,
    setup: status(row({ collectionMethod: "manual_invoice", collectionFacts: facts({ program: null }) }), now).rank,
    ready: status(row({ collectionFacts: facts({ program: null }) }), now).rank,
    scheduled: status(row(), day("2026-12-07")).rank,
    active: status(row({ lifecycleStatus: "active", collectionFacts: facts({ program: null, hasCardOnFile: true }) }), now).rank,
  };
  assert.ok(ranks.overdue < ranks.awaitingPayment);
  assert.ok(ranks.awaitingPayment < ranks.setup);
  assert.ok(ranks.setup < ranks.ready);
  assert.ok(ranks.ready < ranks.scheduled);
  assert.ok(ranks.scheduled < ranks.active);
});

test("filters: Needs attention, Waiting on customer and Scheduled split by who acts next", () => {
  assert.ok(WORKSPACE_STATUS_FILTERS.includes("waiting") && WORKSPACE_STATUS_FILTERS.includes("scheduled"));
  const now = day("2027-01-08");
  const rows = [
    row({ id: "scheduled", customerId: "1", customer: "A", collectionFacts: facts({ program: program({ firstChargeDate: new Date("2027-03-01T00:00:00.000Z") }) }) }),
    row({ id: "waiting", customerId: "2", customer: "B" }),
    row({ id: "overdue", customerId: "3", customer: "C", collectionFacts: facts({ invoicePastGrace: true }) }),
    row({ id: "ready", customerId: "4", customer: "D", collectionFacts: facts({ program: null }) }),
    row({ id: "active", customerId: "5", customer: "E", lifecycleStatus: "active", collectionFacts: facts({ program: null, hasCardOnFile: true }) }),
  ];
  const ids = (filter: WorkspaceQuery["status"]) =>
    buildSubscriptionWorkspace(rows, { status: filter, now }).groups.flatMap((group) => group.rows.map((r) => r.id)).sort();
  assert.deepEqual(ids("attention"), ["overdue", "ready"]);
  assert.deepEqual(ids("waiting"), ["waiting"]);
  assert.deepEqual(ids("scheduled"), ["scheduled"]);
  assert.deepEqual(ids("all"), ["active", "overdue", "ready", "scheduled", "waiting"]);
  const metrics = buildSubscriptionWorkspace(rows, { now }).metrics;
  assert.equal(metrics.needsAttentionCount, ids("attention").length, "the Needs attention tile matches its filter");
});

test("a customer with a scheduled and an overdue subscription shows the overdue status", () => {
  const now = day("2027-01-15");
  const rows = [
    row({ id: "a", customerId: "g", customer: "Group Co", collectionFacts: facts({ program: program({ firstChargeDate: new Date("2027-03-01T00:00:00.000Z") }) }) }),
    row({ id: "b", customerId: "g", customer: "Group Co", collectionFacts: facts() }),
  ];
  const group = buildSubscriptionWorkspace(rows, { now }).groups[0];
  const view = customerGroupView(group, { money: (amount, currency) => `${currency} ${amount}`, now });
  assert.equal(view.status.label, "Overdue");
  assert.match(view.status.detail ?? "", /1 of 2 subscriptions need attention/);
});

/* ------------------------------------------------------------------ */
/* Automatic send cutoff and its safeguard                              */
/* ------------------------------------------------------------------ */

const cutoffProgram = {
  firstChargeDate: FIRST_CHARGE,
  status: "armed" as const,
  hasOpenStripeLink: false,
  lastCardLinkSentOn: null,
  lastPayNowSentOn: null,
  graceDays: 7,
};

test("the safeguard only applies to programs whose first charge date is on or after Dec 8, 2026", () => {
  assert.equal(utcDayString(COLLECTION_SEND_CUTOFF_EFFECTIVE_FROM), "2026-12-08");
  assert.equal(collectionSendCutoffApplies(new Date("2026-12-07T00:00:00.000Z")), false);
  assert.equal(collectionSendCutoffApplies(new Date("2026-12-08T00:00:00.000Z")), true);
  assert.equal(collectionSendCutoffApplies(FIRST_CHARGE), true);
});

test("pay-now links go out through the last grace day and stop the day after", () => {
  assert.equal(utcDayString(collectionLastAutomaticSendDate(FIRST_CHARGE, 7)), "2027-01-14");
  assert.equal(collectionDailyAction({ ...cutoffProgram, today: day("2027-01-07") }), "send_pay_now");
  assert.equal(collectionDailyAction({ ...cutoffProgram, today: day("2027-01-14") }), "send_pay_now");
  assert.equal(collectionDailyAction({ ...cutoffProgram, today: day("2027-01-15") }), "none");
  assert.equal(collectionDailyAction({ ...cutoffProgram, today: day("2027-02-20") }), "none");
});

test("a grace of 0 still sends once on the first charge date, never zero links", () => {
  assert.equal(collectionDailyAction({ ...cutoffProgram, graceDays: 0, today: day("2027-01-07") }), "send_pay_now");
  assert.equal(collectionDailyAction({ ...cutoffProgram, graceDays: 0, today: day("2027-01-08") }), "none");
  assert.equal(utcDayString(collectionLastAutomaticSendDate(FIRST_CHARGE, -3)), "2027-01-07");
});

test("the cutoff does not touch the card-on-file window", () => {
  assert.equal(collectionDailyAction({ ...cutoffProgram, graceDays: 0, today: day("2027-01-05") }), "send_card_on_file");
});

test("programs that predate the rule keep sending daily, and so do calls without grace days", () => {
  const early = { ...cutoffProgram, firstChargeDate: new Date("2026-12-01T00:00:00.000Z") };
  assert.equal(collectionDailyAction({ ...early, today: day("2027-02-20") }), "send_pay_now");
  const { graceDays: _ignored, ...withoutGrace } = cutoffProgram;
  void _ignored;
  assert.equal(collectionDailyAction({ ...withoutGrace, today: day("2027-02-20") }), "send_pay_now");
});

test("a saved card still completes the program after the cutoff", () => {
  assert.equal(collectionDailyAction({ ...cutoffProgram, hasOpenStripeLink: true, today: day("2027-02-20") }), "complete");
});

/* ------------------------------------------------------------------ */
/* Provider issue: expired links are routine                            */
/* ------------------------------------------------------------------ */

const stripeInput = { controlMode: "canonical" as const, collectionMethod: "stripe_autocharge", providerLinks: [] };

test("an expired or staff-canceled Checkout link is not a provider issue", () => {
  for (const failureCode of ["SESSION_EXPIRED", "STAFF_CANCELED"]) {
    assert.equal(deriveCanonicalProviderStatus({
      ...stripeInput,
      operationStatuses: [{ status: "failed", failureCode, type: "stripe_checkout_activation", createdAt: new Date("2027-01-05T00:00:00.000Z") }],
    }), "not_connected");
  }
});

test("a real failure is still a provider issue", () => {
  assert.equal(deriveCanonicalProviderStatus({
    ...stripeInput,
    operationStatuses: [{ status: "failed", failureCode: "STRIPE_ERROR", type: "stripe_checkout_activation", createdAt: new Date("2027-01-05T00:00:00.000Z") }],
  }), "attention");
  // Without a failure code (older data), a failed operation still counts, as before.
  assert.equal(deriveCanonicalProviderStatus({ ...stripeInput, operationStatuses: [{ status: "failed" }] }), "attention");
  assert.equal(deriveCanonicalProviderStatus({ ...stripeInput, operationStatuses: [{ status: "retry_required", failureCode: "SESSION_EXPIRED" }] }), "attention");
});

test("a failure that a later operation of the same kind has completed no longer counts", () => {
  const failed = { status: "failed", failureCode: "STRIPE_ERROR", type: "stripe_checkout_activation", createdAt: new Date("2027-01-05T00:00:00.000Z") };
  const completedLater = { status: "completed", type: "stripe_checkout_activation", createdAt: new Date("2027-01-06T00:00:00.000Z") };
  const completedEarlier = { status: "completed", type: "stripe_checkout_activation", createdAt: new Date("2027-01-04T00:00:00.000Z") };
  const otherKind = { status: "completed", type: "canonical_stripe_synchronization", createdAt: new Date("2027-01-06T00:00:00.000Z") };
  assert.equal(providerOperationNeedsReview(failed, [failed, completedLater]), false);
  assert.equal(providerOperationNeedsReview(failed, [failed, completedEarlier]), true);
  assert.equal(providerOperationNeedsReview(failed, [failed, otherKind]), true);
  assert.equal(deriveCanonicalProviderStatus({ ...stripeInput, operationStatuses: [failed, completedLater] }), "not_connected");
});

test("a provider link error is still a provider issue", () => {
  assert.equal(deriveCanonicalProviderStatus({
    ...stripeInput,
    providerLinks: [{ provider: "stripe", endedAt: null, lastError: "sync failed" }],
  }), "attention");
});

/* ------------------------------------------------------------------ */
/* Wiring                                                               */
/* ------------------------------------------------------------------ */

test("the daily job and the arm call pass the subscription's grace days to the cutoff", async () => {
  const service = await readFile("lib/services/canonical-collection-program-service.ts", "utf8");
  assert.equal((service.match(/graceDays:/g) ?? []).length, 2);
  assert.match(service, /gracePeriodDays: true/);
});

test("people-facing Collection copy says Scheduled, not Armed", async () => {
  const files = await Promise.all([
    readFile("components/admin/canonical-subscription/collection-tab.tsx", "utf8"),
    readFile("components/admin/canonical-subscription/collection-program-controls.tsx", "utf8"),
    readFile("lib/domain/canonical-subscription-workspace.ts", "utf8"),
  ]);
  for (const source of files) {
    assert.doesNotMatch(source, /Program armed|Arm this program|Arming|Cancel program|"Armed"|Ready to arm/);
  }
});
