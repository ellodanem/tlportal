import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";

import { Prisma } from "@prisma/client";

import { prisma } from "../../lib/db";
import {
  CanonicalSubscriptionValidationError,
  commercialDateString,
  sumExactCycleAmounts,
} from "../../lib/domain/canonical-subscription-application";
import { planTermRetarget } from "../../lib/domain/canonical-term-retarget";
import {
  addBillableServiceToSubscription,
  createCanonicalOnboarding,
  createDraftCanonicalSubscription,
  deleteUnbilledDraftSubscriptionItem,
  getCanonicalSubscriptionById,
  getSubscriptionItemsWithEffectiveRates,
  listActiveCanonicalSubscriptions,
  listCanonicalSubscriptionsForCustomer,
  previewAnnualSubscriptionAddition,
  replaceSubscriptionItemHardware,
  assignDeviceToCanonicalService,
  scheduleSubscriptionItemEnd,
  scheduleSubscriptionItemRate,
  transferSubscriptionItem,
  transferSubscriptionItemToCustomer,
  retargetCanonicalSubscriptionTerm,
  adoptPredecessorHardware,
  transitionCanonicalSubscriptionLifecycle,
} from "../../lib/services/canonical-subscription-application-service";
import { activateCanonicalManualSubscription } from "../../lib/services/canonical-subscription-activation-service";
import { correctSubscriptionBillingDates } from "../../lib/services/canonical-billing-date-correction-service";
import { UNSCHEDULED_RATE_EFFECTIVE_FROM } from "../../lib/domain/canonical-unscheduled-dates";
import { assertLocalPostgres, cleanupIntegrationFixtures } from "./integration-db";

assertLocalPostgres();

after(async () => {
  await cleanupIntegrationFixtures();
  await prisma.$disconnect();
});

async function createCustomer(label: string) {
  return prisma.customer.create({
    data: { company: `${label}-${randomUUID()}` },
  });
}

async function createStaff(label: string) {
  return prisma.user.create({
    data: {
      email: `${label}-${randomUUID()}@example.test`,
      passwordHash: "test-only-password-hash",
    },
  });
}

async function createAssignment(customerId: string, label: string) {
  const deviceModel = await prisma.deviceModel.create({
    data: {
      name: `${label}-${randomUUID()}`,
      retailPrice: "100.00",
    },
  });
  const device = await prisma.device.create({
    data: {
      imei: randomUUID().replaceAll("-", "").slice(0, 15),
      deviceModelId: deviceModel.id,
    },
  });
  return prisma.serviceAssignment.create({
    data: {
      customerId,
      deviceId: device.id,
      startDate: new Date("2026-10-01T00:00:00.000Z"),
      status: "active",
    },
  });
}

async function createMonthlySubscription(
  customerId: string,
  label: string,
  items: Parameters<typeof createDraftCanonicalSubscription>[0]["items"] = [],
) {
  return createDraftCanonicalSubscription({
    customerId,
    name: label,
    reference: `${label}-${randomUUID()}`,
    billingIntervalMonths: 1,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "25.00",
    commercialStartDate: "2026-01-01",
    billingAnchorDate: "2026-01-01",
    nextBillingDate: "2026-11-01",
    items,
  });
}

function expectValidationCode(code: string) {
  return (error: unknown) => error instanceof CanonicalSubscriptionValidationError
    && error.code === code;
}

test("a customer with no subscriptions returns an empty collection", async () => {
  const customer = await createCustomer("no-subscriptions");
  assert.deepEqual(await listCanonicalSubscriptionsForCustomer(customer.id), []);
});

test("monthly, annual, and same-frequency subscriptions remain independently identifiable", async () => {
  const customer = await createCustomer("independent-subscriptions");
  const monthlyA = await createMonthlySubscription(customer.id, "Monthly A");
  const monthlyB = await createMonthlySubscription(customer.id, "Monthly B");
  const annual = await createDraftCanonicalSubscription({
    customerId: customer.id,
    name: "Annual",
    billingIntervalMonths: 12,
    collectionMethod: "stripe_autocharge",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "275.00",
    commercialStartDate: "2026-01-01",
    billingAnchorDate: "2026-01-01",
    nextBillingDate: "2027-01-01",
  });

  const subscriptions = await listCanonicalSubscriptionsForCustomer(customer.id);
  assert.equal(subscriptions.length, 3);
  assert.equal(new Set(subscriptions.map((subscription) => subscription.id)).size, 3);
  assert.equal(monthlyA.billingIntervalMonths, 1);
  assert.equal(monthlyB.billingIntervalMonths, 1);
  assert.equal(annual.billingIntervalMonths, 12);
});

test("multiple standard and negotiated item rates total EC$70", async () => {
  const customer = await createCustomer("rate-total");
  const subscription = await createMonthlySubscription(customer.id, "Fleet 70", [
    { label: "Vehicle A", serviceActivatedDate: "2026-10-01" },
    { label: "Vehicle B", serviceActivatedDate: "2026-10-01" },
    {
      label: "Vehicle C",
      serviceActivatedDate: "2026-10-01",
      agreedAmountPerCycle: "20.00",
      rateClassification: "negotiated",
    },
  ]);

  const items = await getSubscriptionItemsWithEffectiveRates(subscription.id, "2026-10-15");
  assert.equal(items.length, 3);
  assert.equal(
    sumExactCycleAmounts(items.map((item) => item.rates[0].agreedAmountPerCycle)).toFixed(2),
    "70.00",
  );
  assert.deepEqual(
    items.map((item) => item.rates[0].classification),
    ["standard", "standard", "negotiated"],
  );
});

test("explicit annual EC$275 remains the authoritative per-item cycle amount", async () => {
  const customer = await createCustomer("annual-price");
  const subscription = await createDraftCanonicalSubscription({
    customerId: customer.id,
    name: "Annual EC275",
    billingIntervalMonths: 12,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "275.00",
    commercialStartDate: "2026-01-01",
    billingAnchorDate: "2026-01-01",
    nextBillingDate: "2027-01-01",
    items: [{ label: "Annual vehicle", serviceActivatedDate: "2026-04-01" }],
  });

  assert.equal(subscription.agreedAmountPerCycle?.toFixed(2), "275.00");
  assert.equal(subscription.items[0].rates[0].agreedAmountPerCycle.toFixed(2), "275.00");
  assert.equal(subscription.items[0].billingEffectiveFrom?.toISOString().slice(0, 10), "2027-01-01");
  const preview = await previewAnnualSubscriptionAddition({
    subscriptionId: subscription.id,
    annualPeriodStart: "2026-01-01",
    annualPeriodEnd: "2027-01-01",
    serviceActivatedDate: "2026-04-01",
  });
  assert.equal(preview.proratedAmount.toFixed(2), "207.19");
  assert.equal(preview.futureRecurringEffectiveDate, "2027-01-01");
});

test("monthly mid-cycle additions become recurring at the existing next renewal", async () => {
  const customer = await createCustomer("monthly-addition");
  const subscription = await createMonthlySubscription(customer.id, "Monthly additions");
  const itemId = await addBillableServiceToSubscription(subscription.id, {
    label: "Added October 15",
    serviceActivatedDate: "2026-10-15",
  });
  const item = await prisma.subscriptionItem.findUniqueOrThrow({ where: { id: itemId } });
  assert.equal(item.serviceActivatedDate?.toISOString().slice(0, 10), "2026-10-15");
  assert.equal(item.billingEffectiveFrom?.toISOString().slice(0, 10), "2026-11-01");
});

test("rate changes preserve the prior period and overlapping backdated changes are rejected", async () => {
  const customer = await createCustomer("rate-history");
  const subscription = await createMonthlySubscription(customer.id, "Rate history", [
    { label: "Vehicle", serviceActivatedDate: "2026-01-01", billingEffectiveFrom: "2026-01-01" },
  ]);
  const itemId = subscription.items[0].id;

  await scheduleSubscriptionItemRate({
    subscriptionItemId: itemId,
    agreedAmountPerCycle: "20.00",
    effectiveFrom: "2026-06-01",
    classification: "negotiated",
    changeReason: "Agreed retention price",
  });
  const rates = await prisma.subscriptionItemRate.findMany({
    where: { subscriptionItemId: itemId },
    orderBy: { effectiveFrom: "asc" },
  });
  assert.equal(rates.length, 2);
  assert.equal(rates[0].effectiveUntil?.toISOString().slice(0, 10), "2026-06-01");
  assert.equal(rates[1].agreedAmountPerCycle.toFixed(2), "20.00");

  await assert.rejects(
    scheduleSubscriptionItemRate({
      subscriptionItemId: itemId,
      agreedAmountPerCycle: "22.00",
      effectiveFrom: "2026-03-01",
      effectiveUntil: "2026-07-01",
    }),
    /cannot overlap/,
  );
  assert.equal(
    await prisma.subscriptionItemRate.count({ where: { subscriptionItemId: itemId } }),
    2,
  );
});

test("scheduling an item end closes its open rate without deleting history", async () => {
  const customer = await createCustomer("scheduled-end");
  const subscription = await createMonthlySubscription(customer.id, "Scheduled end", [
    { label: "Ending vehicle", serviceActivatedDate: "2026-10-01" },
  ]);
  const itemId = subscription.items[0].id;

  await scheduleSubscriptionItemEnd({
    subscriptionItemId: itemId,
    effectiveUntil: "2026-12-01",
  });
  const item = await prisma.subscriptionItem.findUniqueOrThrow({
    where: { id: itemId },
    include: { rates: true },
  });
  assert.equal(item.billingEffectiveUntil?.toISOString().slice(0, 10), "2026-12-01");
  assert.equal(item.rates.length, 1);
  assert.equal(item.rates[0].effectiveUntil?.toISOString().slice(0, 10), "2026-12-01");
});

test("ending an item before billing starts cancels it as unbilled", async () => {
  const customer = await createCustomer("unbilled-end");
  const subscription = await createMonthlySubscription(customer.id, "Waiting to bill", [
    { label: "Transferred in", serviceActivatedDate: "2026-10-15" },
  ]);
  const itemId = subscription.items[0].id;
  const waiting = await prisma.subscriptionItem.findUniqueOrThrow({ where: { id: itemId } });
  assert.equal(waiting.billingEffectiveFrom?.toISOString().slice(0, 10), "2026-11-01");

  const result = await scheduleSubscriptionItemEnd({
    subscriptionItemId: itemId,
    effectiveUntil: "2026-10-20",
  });
  assert.equal(result.mode, "cancel_unbilled");
  const ended = await prisma.subscriptionItem.findUniqueOrThrow({
    where: { id: itemId },
    include: { rates: true },
  });
  assert.equal(ended.status, "canceled");
  assert.equal(ended.billingEffectiveUntil, null);
  assert.equal(ended.rates[0].effectiveUntil?.toISOString().slice(0, 10), "2026-10-20");
});

test("hardware replacement keeps one commercial item and both assignment records", async () => {
  const customer = await createCustomer("hardware-replacement");
  const original = await createAssignment(customer.id, "original-device");
  const replacement = await createAssignment(customer.id, "replacement-device");
  const subscription = await createMonthlySubscription(customer.id, "Hardware continuity", [
    {
      label: "Vehicle 001",
      serviceActivatedDate: "2026-10-01",
      serviceAssignmentId: original.id,
    },
  ]);
  const itemId = subscription.items[0].id;

  await replaceSubscriptionItemHardware({
    subscriptionItemId: itemId,
    replacementAssignmentId: replacement.id,
    replacedOn: "2026-10-20",
  });
  const assignments = await prisma.serviceAssignment.findMany({
    where: { subscriptionItemId: itemId },
  });
  assert.equal(assignments.length, 2);
  assert.equal(
    assignments.find((assignment) => assignment.id === original.id)?.endDate?.toISOString().slice(0, 10),
    "2026-10-20",
  );
  assert.equal(
    assignments.find((assignment) => assignment.id === replacement.id)?.subscriptionItemId,
    itemId,
  );
  assert.equal(await prisma.subscriptionItem.count({ where: { id: itemId } }), 1);
});

async function createStockDevice(label: string) {
  const deviceModel = await prisma.deviceModel.create({
    data: { name: `${label}-${randomUUID()}`, retailPrice: "100.00" },
  });
  const sim = await prisma.simCard.create({
    data: { iccid: randomUUID().replaceAll("-", "").slice(0, 20) },
  });
  return prisma.device.create({
    data: {
      imei: randomUUID().replaceAll("-", "").slice(0, 15),
      label,
      status: "in_stock",
      deviceModelId: deviceModel.id,
      simCardId: sim.id,
    },
  });
}

test("a service with no tracker can be assigned an in-stock device without changing its price", async () => {
  const customer = await createCustomer("assign-stock");
  const device = await createStockDevice("Swift tracker");
  const subscription = await createMonthlySubscription(customer.id, "Assign stock", [
    { label: "Suzuki Swift 2015", serviceActivatedDate: "2026-10-15" },
  ]);
  const itemId = subscription.items[0].id;
  const beforeItem = await prisma.subscriptionItem.findUniqueOrThrow({ where: { id: itemId } });
  const before = await prisma.subscriptionItemRate.findFirstOrThrow({ where: { subscriptionItemId: itemId } });

  const result = await assignDeviceToCanonicalService({
    subscriptionItemId: itemId,
    deviceId: device.id,
    assignedOn: "2026-10-15",
  });

  const assignment = await prisma.serviceAssignment.findUniqueOrThrow({ where: { id: result.assignmentId } });
  assert.equal(assignment.subscriptionItemId, itemId);
  assert.equal(assignment.deviceId, device.id);
  assert.equal(assignment.customerId, customer.id);
  assert.equal(assignment.simCardId, device.simCardId);
  assert.equal(assignment.startDate?.toISOString().slice(0, 10), "2026-10-15");
  assert.equal(assignment.status, "active");
  const updated = await prisma.device.findUniqueOrThrow({ where: { id: device.id } });
  assert.equal(updated.status, "assigned");
  const after = await prisma.subscriptionItemRate.findFirstOrThrow({ where: { id: before.id } });
  assert.equal(after.agreedAmountPerCycle.toFixed(2), before.agreedAmountPerCycle.toFixed(2));
  const afterItem = await prisma.subscriptionItem.findUniqueOrThrow({ where: { id: itemId } });
  assert.equal(afterItem.status, beforeItem.status);
  assert.equal(afterItem.billingEffectiveFrom?.toISOString() ?? null, beforeItem.billingEffectiveFrom?.toISOString() ?? null);

  const other = await createStockDevice("Second tracker");
  await assert.rejects(
    () => assignDeviceToCanonicalService({ subscriptionItemId: itemId, deviceId: other.id, assignedOn: "2026-10-16" }),
    expectValidationCode("ASSIGNMENT_CONFLICT"),
  );
});

test("assigning a tracker already installed for the customer keeps that installation and its date", async () => {
  const customer = await createCustomer("assign-installed");
  const installed = await createAssignment(customer.id, "already-installed");
  const subscription = await createMonthlySubscription(customer.id, "Assign installed", [
    { label: "Vehicle", serviceActivatedDate: "2026-10-15" },
  ]);
  const itemId = subscription.items[0].id;

  const result = await assignDeviceToCanonicalService({
    subscriptionItemId: itemId,
    deviceId: installed.deviceId,
    assignedOn: "2026-10-15",
  });

  assert.equal(result.assignmentId, installed.id);
  const linked = await prisma.serviceAssignment.findUniqueOrThrow({ where: { id: installed.id } });
  assert.equal(linked.subscriptionItemId, itemId);
  assert.equal(linked.startDate?.toISOString().slice(0, 10), "2026-10-01");
  assert.equal(await prisma.serviceAssignment.count({ where: { deviceId: installed.deviceId, endDate: null, status: { not: "cancelled" } } }), 1);
});

test("a tracker installed for another customer cannot be assigned, and a closed service cannot receive one", async () => {
  const owner = await createCustomer("assign-owner");
  const other = await createCustomer("assign-other");
  const foreign = await createAssignment(owner.id, "foreign-device");
  const subscription = await createMonthlySubscription(other.id, "Cannot take it", [
    { label: "Vehicle", serviceActivatedDate: "2026-10-15" },
  ]);
  await assert.rejects(
    () => assignDeviceToCanonicalService({ subscriptionItemId: subscription.items[0].id, deviceId: foreign.deviceId, assignedOn: "2026-10-15" }),
    expectValidationCode("CROSS_CUSTOMER_ASSIGNMENT"),
  );

  const stock = await createStockDevice("too-late");
  await prisma.subscriptionItem.update({ where: { id: subscription.items[0].id }, data: { status: "ended" } });
  await assert.rejects(
    () => assignDeviceToCanonicalService({ subscriptionItemId: subscription.items[0].id, deviceId: stock.id, assignedOn: "2026-10-15" }),
    expectValidationCode("ITEM_CLOSED"),
  );
});

test("transferring the last live service from an active subscription ends the emptied agreement", async () => {
  const customer = await createCustomer("last-service-transfer");
  const sourceSubscription = await createMonthlySubscription(customer.id, "About to empty", [
    { label: "Only vehicle", serviceActivatedDate: "2026-10-01", billingEffectiveFrom: "2026-10-01" },
  ]);
  await transitionCanonicalSubscriptionLifecycle(sourceSubscription.id, "pending_activation");
  await transitionCanonicalSubscriptionLifecycle(sourceSubscription.id, "active");
  const targetSubscription = await createMonthlySubscription(customer.id, "Receiving");
  await transferSubscriptionItem({
    sourceSubscriptionItemId: sourceSubscription.items[0].id,
    targetSubscriptionId: targetSubscription.id,
    transferDate: "2026-10-20",
    agreedAmountPerCycle: "25.00",
    changeReason: "Last vehicle moved",
  });
  const source = await prisma.customerSubscription.findUniqueOrThrow({ where: { id: sourceSubscription.id } });
  assert.equal(source.lifecycleStatus, "ended");
});

test("item transfer creates a successor and preserves predecessor ownership and rates", async () => {
  const customer = await createCustomer("item-transfer");
  const assignment = await createAssignment(customer.id, "transfer-device");
  const sourceSubscription = await createMonthlySubscription(customer.id, "Transfer source", [
    {
      label: "Vehicle T",
      serviceActivatedDate: "2026-10-01",
      billingEffectiveFrom: "2026-10-01",
      serviceAssignmentId: assignment.id,
    },
  ]);
  const targetSubscription = await createMonthlySubscription(customer.id, "Transfer target");
  const sourceItemId = sourceSubscription.items[0].id;

  const successorId = await transferSubscriptionItem({
    sourceSubscriptionItemId: sourceItemId,
    targetSubscriptionId: targetSubscription.id,
    transferDate: "2026-10-20",
    agreedAmountPerCycle: "20.00",
    changeReason: "Moved to negotiated fleet agreement",
  });
  const [source, successor, moved] = await Promise.all([
    prisma.subscriptionItem.findUniqueOrThrow({
      where: { id: sourceItemId },
      include: { rates: true },
    }),
    prisma.subscriptionItem.findUniqueOrThrow({
      where: { id: successorId },
      include: { rates: true },
    }),
    prisma.serviceAssignment.findUniqueOrThrow({ where: { id: assignment.id } }),
  ]);
  assert.equal(source.status, "ended");
  assert.equal(source.billingEffectiveUntil?.toISOString().slice(0, 10), "2026-10-20");
  assert.equal(source.rates[0].effectiveUntil?.toISOString().slice(0, 10), "2026-10-20");
  assert.equal(successor.predecessorItemId, source.id);
  assert.equal(successor.customerSubscriptionId, targetSubscription.id);
  assert.equal(successor.rates[0].agreedAmountPerCycle.toFixed(2), "20.00");
  assert.equal(moved.subscriptionItemId, successor.id);
});

test("a successor left without hardware can adopt the predecessor tracker", async () => {
  const customer = await createCustomer("adopt-hardware");
  const assignment = await createAssignment(customer.id, "stranded-device");
  const sourceSubscription = await createMonthlySubscription(customer.id, "Source", [
    { label: "Vehicle", serviceActivatedDate: "2026-10-01", billingEffectiveFrom: "2026-10-01" },
  ]);
  const targetSubscription = await createMonthlySubscription(customer.id, "Target");
  const sourceItemId = sourceSubscription.items[0].id;
  const successorId = await transferSubscriptionItem({
    sourceSubscriptionItemId: sourceItemId,
    targetSubscriptionId: targetSubscription.id,
    transferDate: "2026-10-20",
    agreedAmountPerCycle: "25.00",
    changeReason: "Transfer without linked hardware",
  });
  await prisma.serviceAssignment.update({
    where: { id: assignment.id },
    data: { subscriptionItemId: sourceItemId },
  });
  const hardware = await adoptPredecessorHardware({ successorItemId: successorId });
  const moved = await prisma.serviceAssignment.findUniqueOrThrow({ where: { id: assignment.id } });
  assert.equal(moved.subscriptionItemId, successorId);
  assert.equal(hardware.deviceId, assignment.deviceId);
});

test("an unbilled mid-cycle add transfers by canceling the source and moving the tracker", async () => {
  const customer = await createCustomer("unbilled-transfer");
  const assignment = await createAssignment(customer.id, "unbilled-device");
  const sourceSubscription = await createMonthlySubscription(customer.id, "Annual GPS tracking", [
    {
      label: "HU2472- Honda Vezel",
      serviceActivatedDate: "2026-04-21",
      billingEffectiveFrom: "2026-11-01",
      serviceAssignmentId: assignment.id,
    },
  ]);
  const targetSubscription = await createDraftCanonicalSubscription({
    customerId: customer.id,
    name: "DCAT Annual Subscription",
    reference: `dcat-${randomUUID()}`,
    billingIntervalMonths: 12,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "300.00",
    commercialStartDate: "2026-04-24",
    billingAnchorDate: "2026-04-24",
    nextBillingDate: "2027-04-24",
  });
  const sourceItemId = sourceSubscription.items[0].id;

  const successorId = await transferSubscriptionItem({
    sourceSubscriptionItemId: sourceItemId,
    targetSubscriptionId: targetSubscription.id,
    transferDate: "2026-10-15",
    agreedAmountPerCycle: "300.00",
    changeReason: "Confirmed",
  });
  const [source, successor, moved] = await Promise.all([
    prisma.subscriptionItem.findUniqueOrThrow({
      where: { id: sourceItemId },
      include: { rates: true },
    }),
    prisma.subscriptionItem.findUniqueOrThrow({
      where: { id: successorId },
      include: { rates: true },
    }),
    prisma.serviceAssignment.findUniqueOrThrow({ where: { id: assignment.id } }),
  ]);
  assert.equal(source.status, "canceled");
  assert.equal(source.billingEffectiveUntil, null);
  assert.equal(source.rates[0].effectiveUntil?.toISOString().slice(0, 10), "2026-10-15");
  assert.equal(successor.predecessorItemId, source.id);
  assert.equal(successor.customerSubscriptionId, targetSubscription.id);
  assert.equal(successor.serviceActivatedDate?.toISOString().slice(0, 10), "2026-10-15");
  assert.equal(successor.billingEffectiveFrom?.toISOString().slice(0, 10), "2027-04-24");
  assert.equal(successor.rates[0].agreedAmountPerCycle.toFixed(2), "300.00");
  assert.equal(moved.subscriptionItemId, successor.id);
});

test("cross-customer transfer onto an existing agreement re-owns the tracker", async () => {
  const sourceCustomer = await createCustomer("cross-source");
  const destCustomer = await createCustomer("cross-dest");
  const assignment = await createAssignment(sourceCustomer.id, "sold-vehicle");
  const sourceSubscription = await createMonthlySubscription(sourceCustomer.id, "Seller fleet", [
    {
      label: "Sold taxi",
      serviceActivatedDate: "2026-10-01",
      billingEffectiveFrom: "2026-10-01",
      serviceAssignmentId: assignment.id,
    },
  ]);
  const destSubscription = await createDraftCanonicalSubscription({
    customerId: destCustomer.id,
    name: "Buyer fleet",
    reference: `buyer-${randomUUID()}`,
    billingIntervalMonths: 1,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "25.00",
    commercialStartDate: "2026-01-01",
    billingAnchorDate: "2026-01-01",
    nextBillingDate: "2026-11-01",
    controlMode: "canonical",
  });
  const sourceItemId = sourceSubscription.items[0].id;

  await assert.rejects(
    transferSubscriptionItem({
      sourceSubscriptionItemId: sourceItemId,
      targetSubscriptionId: destSubscription.id,
      transferDate: "2026-10-20",
      agreedAmountPerCycle: "25.00",
      changeReason: "Should stay same-customer",
    }),
    expectValidationCode("CROSS_CUSTOMER_TRANSFER"),
  );

  const result = await transferSubscriptionItemToCustomer({
    sourceSubscriptionItemId: sourceItemId,
    transferDate: "2026-10-20",
    agreedAmountPerCycle: "30.00",
    changeReason: "Vehicle sold to buyer",
    destination: {
      mode: "existing_agreement",
      customerId: destCustomer.id,
      targetSubscriptionId: destSubscription.id,
    },
  });
  const [source, successor, moved] = await Promise.all([
    prisma.subscriptionItem.findUniqueOrThrow({ where: { id: sourceItemId } }),
    prisma.subscriptionItem.findUniqueOrThrow({ where: { id: result.successorItemId } }),
    prisma.serviceAssignment.findUniqueOrThrow({ where: { id: assignment.id } }),
  ]);
  assert.equal(result.targetSubscriptionId, destSubscription.id);
  assert.equal(result.destinationCustomerId, destCustomer.id);
  assert.equal(source.status, "ended");
  assert.equal(successor.customerSubscriptionId, destSubscription.id);
  assert.equal(successor.predecessorItemId, sourceItemId);
  assert.equal(moved.subscriptionItemId, successor.id);
  assert.equal(moved.customerId, destCustomer.id);
});

test("cross-customer transfer can create a new destination agreement", async () => {
  const sourceCustomer = await createCustomer("new-dest-source");
  const destCustomer = await createCustomer("new-dest-buyer");
  const assignment = await createAssignment(sourceCustomer.id, "new-dest-device");
  const sourceSubscription = await createMonthlySubscription(sourceCustomer.id, "Seller remaining fleet", [
    {
      label: "Moving taxi",
      serviceActivatedDate: "2026-10-01",
      billingEffectiveFrom: "2026-10-01",
      serviceAssignmentId: assignment.id,
    },
    { label: "Staying taxi", serviceActivatedDate: "2026-10-01", billingEffectiveFrom: "2026-10-01" },
  ]);

  const result = await transferSubscriptionItemToCustomer({
    sourceSubscriptionItemId: sourceSubscription.items[0].id,
    transferDate: "2026-10-20",
    agreedAmountPerCycle: "40.00",
    changeReason: "New owner keeps the tracker",
    destination: {
      mode: "new_agreement",
      customerId: destCustomer.id,
      name: "Buyer annual GPS tracking",
      billingIntervalMonths: 12,
      commercialStartDate: "2026-10-20",
      nextBillingDate: "2027-10-20",
    },
  });
  const [dest, successor, sourceAgreement, moved] = await Promise.all([
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: result.targetSubscriptionId } }),
    prisma.subscriptionItem.findUniqueOrThrow({
      where: { id: result.successorItemId },
      include: { rates: true },
    }),
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: sourceSubscription.id } }),
    prisma.serviceAssignment.findUniqueOrThrow({ where: { id: assignment.id } }),
  ]);
  assert.equal(dest.customerId, destCustomer.id);
  assert.equal(dest.controlMode, "canonical");
  assert.equal(dest.lifecycleStatus, "draft");
  assert.equal(dest.collectionMethod, "manual_invoice");
  assert.equal(dest.billingIntervalMonths, 12);
  assert.equal(successor.rates[0].agreedAmountPerCycle.toFixed(2), "40.00");
  assert.equal(sourceAgreement.lifecycleStatus, "draft");
  assert.equal(moved.customerId, destCustomer.id);
});

test("a future-dated source rate does not block an unbilled transfer", async () => {
  const customer = await createCustomer("unbilled-future-rate");
  const sourceSubscription = await createMonthlySubscription(customer.id, "Source waiting to bill", [
    { label: "Added mid-cycle", billingEffectiveFrom: "2026-11-01" },
  ]);
  const targetSubscription = await createMonthlySubscription(customer.id, "Target agreement");
  const sourceItemId = sourceSubscription.items[0].id;
  assert.equal(
    sourceSubscription.items[0].rates[0].effectiveFrom.toISOString().slice(0, 10),
    "2026-11-01",
  );

  const successorId = await transferSubscriptionItem({
    sourceSubscriptionItemId: sourceItemId,
    targetSubscriptionId: targetSubscription.id,
    transferDate: "2026-10-15",
    agreedAmountPerCycle: "25.00",
    changeReason: "Wrong parent subscription",
  });
  const source = await prisma.subscriptionItem.findUniqueOrThrow({ where: { id: sourceItemId } });
  assert.equal(source.status, "canceled");
  assert.ok(successorId);
});

test("cross-customer assignments are rejected without creating an item", async () => {
  const customer = await createCustomer("assignment-owner");
  const otherCustomer = await createCustomer("assignment-other");
  const foreignAssignment = await createAssignment(otherCustomer.id, "foreign-device");
  const subscription = await createMonthlySubscription(customer.id, "Assignment ownership");

  await assert.rejects(
    addBillableServiceToSubscription(subscription.id, {
      label: "Invalid foreign assignment",
      serviceActivatedDate: "2026-10-01",
      serviceAssignmentId: foreignAssignment.id,
    }),
    expectValidationCode("CROSS_CUSTOMER_ASSIGNMENT"),
  );
  assert.equal(
    await prisma.subscriptionItem.count({ where: { customerSubscriptionId: subscription.id } }),
    0,
  );
});

test("lifecycle validation permits shadow activation but rejects invalid backwards moves", async () => {
  const customer = await createCustomer("lifecycle");
  const subscription = await createMonthlySubscription(customer.id, "Lifecycle", [
    { label: "Ready vehicle", serviceActivatedDate: "2026-10-01" },
  ]);
  await transitionCanonicalSubscriptionLifecycle(subscription.id, "pending_activation");
  await transitionCanonicalSubscriptionLifecycle(subscription.id, "active");
  assert.equal((await getCanonicalSubscriptionById(subscription.id)).lifecycleStatus, "active");
  assert.ok((await listActiveCanonicalSubscriptions(customer.id)).some((row) => row.id === subscription.id));
  await assert.rejects(
    transitionCanonicalSubscriptionLifecycle(subscription.id, "draft"),
    expectValidationCode("INVALID_LIFECYCLE_TRANSITION"),
  );
});

test("failed nested creation rolls back the subscription and earlier items", async () => {
  const customer = await createCustomer("rollback-owner");
  const otherCustomer = await createCustomer("rollback-other");
  const foreignAssignment = await createAssignment(otherCustomer.id, "rollback-foreign");
  const reference = `rollback-${randomUUID()}`;

  await assert.rejects(
    createDraftCanonicalSubscription({
      customerId: customer.id,
      name: "Must roll back",
      reference,
      billingIntervalMonths: 1,
      collectionMethod: "manual_invoice",
      currency: "XCD",
      defaultAgreedAmountPerCycle: "25.00",
      commercialStartDate: "2026-01-01",
      billingAnchorDate: "2026-01-01",
      nextBillingDate: "2026-11-01",
      items: [
        { label: "Created before failure", serviceActivatedDate: "2026-10-01" },
        {
          label: "Triggers failure",
          serviceActivatedDate: "2026-10-01",
          serviceAssignmentId: foreignAssignment.id,
        },
      ],
    }),
    expectValidationCode("CROSS_CUSTOMER_ASSIGNMENT"),
  );

  assert.equal(await prisma.customerSubscription.count({ where: { reference } }), 0);
  assert.equal(
    (await prisma.serviceAssignment.findUniqueOrThrow({ where: { id: foreignAssignment.id } }))
      .subscriptionItemId,
    null,
  );
});

test("canonical creation has no Stripe, recurring schedule, invoice, or billing-operation side effects", async () => {
  const customer = await createCustomer("no-side-effects");
  const subscription = await createMonthlySubscription(customer.id, "No side effects", [
    { label: "Shadow service", serviceActivatedDate: "2026-10-01" },
  ]);

  const [providerLinks, schedules, invoices, operations] = await Promise.all([
    prisma.subscriptionProviderLink.count({ where: { customerSubscriptionId: subscription.id } }),
    prisma.recurringInvoiceSchedule.count({ where: { customerSubscriptionId: subscription.id } }),
    prisma.invoice.count({ where: { customerSubscriptionId: subscription.id } }),
    prisma.billingOperation.count({ where: { customerSubscriptionId: subscription.id } }),
  ]);
  assert.deepEqual([providerLinks, schedules, invoices, operations], [0, 0, 0, 0]);
  assert.equal(subscription.controlMode, "shadow");
  assert.equal(subscription.stripeSubscriptionId, null);
});

test("legacy subscriptions remain unchanged and reject Phase 1B mutations", async () => {
  const customer = await createCustomer("legacy-unchanged");
  const legacy = await prisma.customerSubscription.create({
    data: {
      customerId: customer.id,
      planTermMonths: 3,
      monthlyRateXcd: "25.00",
      vehicleCount: 4,
      status: "active",
    },
  });

  await listCanonicalSubscriptionsForCustomer(customer.id);
  await assert.rejects(
    addBillableServiceToSubscription(legacy.id, {
      label: "Must not attach",
      serviceActivatedDate: "2026-10-01",
    }),
    expectValidationCode("SUBSCRIPTION_NOT_EDITABLE"),
  );
  const unchanged = await prisma.customerSubscription.findUniqueOrThrow({ where: { id: legacy.id } });
  assert.equal(unchanged.controlMode, "legacy");
  assert.equal(unchanged.planTermMonths, 3);
  assert.equal(unchanged.monthlyRateXcd?.toFixed(2), "25.00");
  assert.equal(unchanged.vehicleCount, 4);
  assert.equal(unchanged.lifecycleStatus, null);
});

test("items with financial history cannot be hard-deleted", async () => {
  const customer = await createCustomer("financial-history");
  const subscription = await createMonthlySubscription(customer.id, "Financial history", [
    { label: "Billed service", serviceActivatedDate: "2026-10-01" },
  ]);
  const item = subscription.items[0];
  const invoice = await prisma.invoice.create({
    data: {
      customerId: customer.id,
      customerSubscriptionId: subscription.id,
      currency: "XCD",
      total: "25.00",
      amountDue: "25.00",
    },
  });
  await prisma.invoiceServiceSnapshot.create({
    data: {
      invoiceId: invoice.id,
      subscriptionItemId: item.id,
      subscriptionItemRateId: item.rates[0].id,
      serviceLabelSnapshot: item.label,
      agreedAmountPerCycleSnapshot: "25.00",
      billedAmount: "25.00",
      currency: "XCD",
    },
  });

  await assert.rejects(
    deleteUnbilledDraftSubscriptionItem(item.id),
    expectValidationCode("ITEM_HAS_FINANCIAL_HISTORY"),
  );
  assert.equal(await prisma.subscriptionItem.count({ where: { id: item.id } }), 1);
});

test("service uses exact Decimal values rather than floating point reconstruction", async () => {
  const customer = await createCustomer("decimal-values");
  const subscription = await createMonthlySubscription(customer.id, "Decimal values", [
    { label: "Exact service", serviceActivatedDate: "2026-10-01", agreedAmountPerCycle: new Prisma.Decimal("20.00") },
  ]);
  assert.equal(subscription.items[0].rates[0].agreedAmountPerCycle.toFixed(2), "20.00");
});

test("canonical lifecycle pauses, resumes, and closes only its own recurring schedule", async () => {
  const customer = await createCustomer("lifecycle-schedule");
  const subscription = await createMonthlySubscription(customer.id, "Lifecycle schedule", [
    { label: "Tracked vehicle", serviceActivatedDate: "2026-10-01" },
  ]);
  const schedule = await prisma.recurringInvoiceSchedule.create({
    data: {
      customerId: customer.id,
      customerSubscriptionId: subscription.id,
      name: "Canonical lifecycle test",
      intervalMonths: 1,
      nextIssueDate: new Date("2026-11-01T00:00:00.000Z"),
      autoEmail: false,
    },
  });

  await transitionCanonicalSubscriptionLifecycle(subscription.id, "pending_activation");
  await transitionCanonicalSubscriptionLifecycle(subscription.id, "active");
  await transitionCanonicalSubscriptionLifecycle(subscription.id, "paused");
  assert.equal((await prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: schedule.id } })).status, "paused");

  await transitionCanonicalSubscriptionLifecycle(subscription.id, "active");
  assert.equal((await prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: schedule.id } })).status, "active");

  await transitionCanonicalSubscriptionLifecycle(subscription.id, "ended");
  const [storedSchedule, item] = await Promise.all([
    prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: schedule.id } }),
    prisma.subscriptionItem.findFirstOrThrow({ where: { customerSubscriptionId: subscription.id } }),
  ]);
  assert.equal(storedSchedule.status, "ended");
  assert.equal(item.status, "ended");
  assert.ok(item.endedAt);
});

test("manual canonical activation creates one future schedule without issuing or delivering an invoice", async () => {
  const customer = await createCustomer("manual-activation");
  const staff = await createStaff("manual-activation");
  const subscription = await createMonthlySubscription(customer.id, "Manual activation", [
    { label: "Ready service", serviceActivatedDate: "2026-10-01" },
  ]);
  await prisma.customerSubscription.update({ where: { id: subscription.id }, data: { controlMode: "canonical" } });
  const environment = { NODE_ENV: "test", CANONICAL_SUBSCRIPTION_ACTIVATION_ENABLED: "true" };
  const input = { subscriptionId: subscription.id, staffUserId: staff.id, confirmationNote: "Deferred billing agreed during installation.", environment };
  const first = await activateCanonicalManualSubscription(input);
  const second = await activateCanonicalManualSubscription(input);
  assert.equal(second.reused, true);
  assert.equal(second.scheduleId, first.scheduleId);
  const [active, schedule, invoices] = await Promise.all([
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: subscription.id }, include: { items: true } }),
    prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: first.scheduleId }, include: { lineItems: true } }),
    prisma.invoice.count({ where: { customerSubscriptionId: subscription.id } }),
  ]);
  assert.equal(active.lifecycleStatus, "active");
  assert.equal(active.items[0].status, "active");
  assert.equal(schedule.nextIssueDate.toISOString().slice(0, 10), "2026-11-01");
  assert.equal(schedule.autoEmail, false);
  assert.equal(schedule.lineItems.length, 1);
  assert.equal(invoices, 0);
  assert.equal(await prisma.canonicalSubscriptionOperationalActivation.count({ where: { customerSubscriptionId: subscription.id } }), 1);
});

test("a migration shadow becomes canonical while ending the old manual schedule without billing", async () => {
  const customer = await createCustomer("automatic-manual-migration");
  const staff = await createStaff("automatic-manual-migration");
  const subscription = await createMonthlySubscription(customer.id, "Automatic migration", [
    { label: "Mapped service", serviceActivatedDate: "2026-10-01" },
  ]);
  await prisma.customerSubscription.update({ where: { id: subscription.id }, data: { controlMode: "shadow" } });
  const legacySchedule = await prisma.recurringInvoiceSchedule.create({
    data: {
      customerId: customer.id,
      name: "Legacy manual authority",
      intervalMonths: 1,
      nextIssueDate: new Date("2026-11-01T00:00:00.000Z"),
      autoEmail: true,
    },
  });

  const result = await activateCanonicalManualSubscription({
    subscriptionId: subscription.id,
    staffUserId: staff.id,
    confirmationNote: "Automatic canonical migration retained the legacy financial history.",
    initialBilling: { mode: "deferred" },
    promoteMigrationShadow: true,
    legacyScheduleId: legacySchedule.id,
    environment: { NODE_ENV: "test", CANONICAL_SUBSCRIPTION_ACTIVATION_ENABLED: "true" },
  });

  const [canonical, oldSchedule, newSchedule, invoices] = await Promise.all([
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: subscription.id } }),
    prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: legacySchedule.id } }),
    prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: result.scheduleId } }),
    prisma.invoice.count({ where: { customerId: customer.id } }),
  ]);
  assert.equal(canonical.controlMode, "canonical");
  assert.equal(canonical.lifecycleStatus, "active");
  assert.equal(oldSchedule.status, "ended");
  assert.equal(newSchedule.status, "active");
  assert.equal(newSchedule.autoEmail, false);
  assert.equal(invoices, 0);
});

test("an invoice-backed migration shadow without a legacy schedule can promote future authority without billing", async () => {
  const customer = await createCustomer("invoice-backed-migration");
  const staff = await createStaff("invoice-backed-migration");
  const subscription = await createMonthlySubscription(customer.id, "Invoice-backed migration", [
    { label: "Mapped service", serviceActivatedDate: "2026-10-01" },
  ]);
  await prisma.customerSubscription.update({ where: { id: subscription.id }, data: { controlMode: "shadow" } });

  const result = await activateCanonicalManualSubscription({
    subscriptionId: subscription.id,
    staffUserId: staff.id,
    confirmationNote: "The existing invoice covers the current period; canonical billing starts at the next renewal.",
    initialBilling: { mode: "deferred" },
    promoteMigrationShadow: true,
    environment: {
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      CANONICAL_MIGRATION_CAMPAIGN_EXECUTION_ENABLED: "true",
    },
  });

  const [canonical, schedule, invoices] = await Promise.all([
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: subscription.id } }),
    prisma.recurringInvoiceSchedule.findUniqueOrThrow({ where: { id: result.scheduleId } }),
    prisma.invoice.count({ where: { customerId: customer.id } }),
  ]);
  assert.equal(canonical.controlMode, "canonical");
  assert.equal(canonical.lifecycleStatus, "active");
  assert.equal(schedule.status, "active");
  assert.equal(schedule.autoEmail, false);
  assert.equal(invoices, 0);
});

test("staff activation issues one initial invoice with exact service snapshots and one-time charges", async () => {
  const customer = await createCustomer("initial-invoice");
  const staff = await createStaff("initial-invoice");
  const subscription = await createDraftCanonicalSubscription({
    customerId: customer.id,
    name: "Initial invoice agreement",
    billingIntervalMonths: 1,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "25.00",
    commercialStartDate: "2026-10-01",
    billingAnchorDate: "2026-10-01",
    nextBillingDate: "2026-11-01",
    controlMode: "canonical",
    items: [
      { label: "Vehicle A", serviceActivatedDate: "2026-10-01", billingEffectiveFrom: "2026-10-01" },
      { label: "Vehicle B", serviceActivatedDate: "2026-10-01", billingEffectiveFrom: "2026-10-01", agreedAmountPerCycle: "20.00", rateClassification: "negotiated" },
    ],
  });
  const input = {
    subscriptionId: subscription.id,
    staffUserId: staff.id,
    confirmationNote: "Installation and one-month advance billing confirmed.",
    environment: { NODE_ENV: "test", CANONICAL_SUBSCRIPTION_ACTIVATION_ENABLED: "true" },
    initialBilling: {
      mode: "advance_invoice" as const,
      periodStart: new Date("2026-10-01T00:00:00.000Z"),
      periodEnd: new Date("2026-11-01T00:00:00.000Z"),
      issueDate: new Date("2026-10-01T00:00:00.000Z"),
      dueDaysAfterIssue: 7,
      oneTimeCharges: [{ description: "GPS installation", quantity: 2, unitPrice: 80 }],
    },
  };
  const results = await Promise.all(Array.from({ length: 4 }, () => activateCanonicalManualSubscription(input)));
  assert.equal(results.filter((result) => !result.reused).length, 1);
  const activation = await prisma.canonicalSubscriptionOperationalActivation.findUniqueOrThrow({
    where: { customerSubscriptionId: subscription.id },
    include: { initialInvoice: { include: { lineItems: true, serviceSnapshots: true } } },
  });
  assert.equal(activation.initialBillingMode, "advance_invoice");
  assert.equal(activation.initialPeriodStart?.toISOString().slice(0, 10), "2026-10-01");
  assert.equal(activation.initialPeriodEnd?.toISOString().slice(0, 10), "2026-11-01");
  assert.equal(activation.initialInvoice?.status, "open");
  assert.equal(activation.initialInvoice?.total.toFixed(2), "205.00");
  assert.equal(activation.initialInvoice?.amountDue.toFixed(2), "205.00");
  assert.equal(activation.initialInvoice?.lineItems.length, 3);
  assert.equal(activation.initialInvoice?.serviceSnapshots.length, 2);
  assert.equal(await prisma.recurringInvoiceSchedule.count({ where: { customerSubscriptionId: subscription.id, status: "active" } }), 1);
  assert.equal((await prisma.customerSubscription.findUniqueOrThrow({ where: { id: subscription.id } })).nextBillingDate?.toISOString().slice(0, 10), "2026-11-01");
});

test("invalid initial coverage rolls back activation, invoice, and schedule together", async () => {
  const customer = await createCustomer("initial-invoice-invalid");
  const staff = await createStaff("initial-invoice-invalid");
  const subscription = await createDraftCanonicalSubscription({
    customerId: customer.id,
    name: "Invalid initial coverage",
    billingIntervalMonths: 1,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "25.00",
    commercialStartDate: "2026-10-01",
    billingAnchorDate: "2026-10-01",
    nextBillingDate: "2026-11-01",
    controlMode: "canonical",
    items: [{ label: "Vehicle", serviceActivatedDate: "2026-10-01", billingEffectiveFrom: "2026-10-01" }],
  });
  await assert.rejects(() => activateCanonicalManualSubscription({
    subscriptionId: subscription.id,
    staffUserId: staff.id,
    confirmationNote: "Invalid test.",
    environment: { NODE_ENV: "test", CANONICAL_SUBSCRIPTION_ACTIVATION_ENABLED: "true" },
    initialBilling: {
      mode: "advance_invoice",
      periodStart: new Date("2026-10-01T00:00:00.000Z"),
      periodEnd: new Date("2026-10-15T00:00:00.000Z"),
      issueDate: new Date("2026-10-01T00:00:00.000Z"),
    },
  }), expectValidationCode("INITIAL_PERIOD_INTERVAL_MISMATCH"));
  assert.equal(await prisma.canonicalSubscriptionOperationalActivation.count({ where: { customerSubscriptionId: subscription.id } }), 0);
  assert.equal(await prisma.recurringInvoiceSchedule.count({ where: { customerSubscriptionId: subscription.id } }), 0);
  assert.equal(await prisma.invoice.count({ where: { customerSubscriptionId: subscription.id } }), 0);
});

test("an overdue 6-month agreement can move live services onto a 3-month agreement and void the cycle invoice", async () => {
  const customer = await createCustomer("term-retarget");
  await prisma.customer.update({ where: { id: customer.id }, data: { email: `${customer.id}@example.test` } });
  const assignment = await createAssignment(customer.id, "term-retarget-device");
  const source = await createDraftCanonicalSubscription({
    customerId: customer.id,
    name: "Every 6 months GPS tracking",
    reference: `term-6-${randomUUID()}`,
    billingIntervalMonths: 6,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "150.00",
    commercialStartDate: "2025-11-27",
    billingAnchorDate: "2025-11-27",
    nextBillingDate: "2026-05-27",
    controlMode: "canonical",
    items: [{
      label: "HQ1001",
      serviceActivatedDate: "2025-11-27",
      billingEffectiveFrom: "2025-11-27",
      agreedAmountPerCycle: "150.00",
      serviceAssignmentId: assignment.id,
    }],
  });
  await prisma.customerSubscription.update({
    where: { id: source.id },
    data: { lifecycleStatus: "active" },
  });
  await prisma.subscriptionItem.update({
    where: { id: source.items[0].id },
    data: { status: "active" },
  });
  const invoice = await prisma.invoice.create({
    data: {
      customerId: customer.id,
      customerSubscriptionId: source.id,
      currency: "XCD",
      status: "overdue",
      kind: "recurring",
      total: "150.00",
      amountDue: "150.00",
      number: `INV-TR-${randomUUID().slice(0, 8)}`,
      issueDate: new Date("2026-05-27T00:00:00.000Z"),
      dueDate: new Date("2026-06-03T00:00:00.000Z"),
    },
  });
  const today = commercialDateString(new Date());
  const plan = planTermRetarget({
    id: source.id,
    name: source.name,
    customerId: customer.id,
    controlMode: "canonical",
    lifecycleStatus: "active",
    collectionMethod: "manual_invoice",
    billingIntervalMonths: 6,
    currency: "XCD",
    nextBillingDate: new Date("2026-05-27T00:00:00.000Z"),
    hasMigrationLedger: false,
    hasOpenStripeLink: false,
    customerEmail: `${customer.id}@example.test`,
    stripeBillingEnabled: true,
    liveServices: [{
      id: source.items[0].id,
      label: "HQ1001",
      status: "active",
      currentAmount: "150.00",
      currentIntervalMonths: 6,
    }],
    openInvoices: [{
      id: invoice.id,
      number: invoice.number,
      amountDue: "150.00",
      currency: "XCD",
      status: "overdue",
    }],
  }, {
    targetIntervalMonths: 3,
    firstChargeDate: today,
    invoiceDisposition: "void",
    serviceAmounts: [{ itemId: source.items[0].id, agreedAmountPerCycle: "75.00" }],
  });
  const result = await retargetCanonicalSubscriptionTerm({ plan });
  const [ended, destination, successor, moved, voided] = await Promise.all([
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: source.id }, include: { items: true } }),
    prisma.customerSubscription.findUniqueOrThrow({ where: { id: result.targetSubscriptionId }, include: { items: { include: { rates: true } } } }),
    prisma.subscriptionItem.findUniqueOrThrow({ where: { id: result.successorItemIds[0] }, include: { rates: true } }),
    prisma.serviceAssignment.findUniqueOrThrow({ where: { id: assignment.id } }),
    prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } }),
  ]);
  assert.equal(ended.lifecycleStatus, "ended");
  assert.equal(ended.items[0].status, "ended");
  assert.equal(destination.billingIntervalMonths, 3);
  assert.equal(destination.planTermMonths, 3);
  assert.equal(destination.lifecycleStatus, "pending_activation");
  assert.equal(destination.collectionMethod, "manual_invoice");
  assert.equal(destination.nextBillingDate?.toISOString().slice(0, 10), today);
  assert.equal(successor.customerSubscriptionId, destination.id);
  assert.equal(successor.predecessorItemId, source.items[0].id);
  assert.equal(successor.rates[0].billingIntervalMonths, 3);
  assert.equal(successor.rates[0].agreedAmountPerCycle.toFixed(2), "75.00");
  assert.equal(moved.subscriptionItemId, successor.id);
  assert.equal(moved.intervalMonths, 3);
  assert.equal(voided.status, "void");
  assert.ok(voided.voidedAt);
  assert.deepEqual(result.voidedInvoiceIds, [invoice.id]);
});

test("an onboarding draft can omit the start date until install", async () => {
  const staff = await createStaff("preinstall");
  const deviceModel = await prisma.deviceModel.create({
    data: { name: `preinstall-${randomUUID()}`, retailPrice: "100.00" },
  });
  const device = await prisma.device.create({
    data: { imei: randomUUID().replaceAll("-", "").slice(0, 15), deviceModelId: deviceModel.id, label: "Toyota Hilux" },
  });

  const result = await createCanonicalOnboarding({
    customer: { company: `Preinstall-${randomUUID()}` },
    name: "Pre-install draft",
    billingIntervalMonths: 1,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: "30.00",
    authorizedById: staff.id,
    items: [{ label: "Toyota Hilux", agreedAmountPerCycle: "30.00", deviceId: device.id }],
  });

  assert.equal(result.subscription.commercialStartDate, null);
  assert.equal(result.subscription.billingAnchorDate, null);
  assert.equal(result.subscription.nextBillingDate, null);
  const item = result.subscription.items[0];
  assert.equal(item.serviceActivatedDate, null);
  assert.equal(item.billingEffectiveFrom, null);
  assert.equal(item.rates[0].effectiveFrom.toISOString().slice(0, 10), UNSCHEDULED_RATE_EFFECTIVE_FROM);
  const assignment = item.serviceAssignments[0];
  assert.ok(assignment);
  assert.equal(assignment.startDate, null);
  assert.equal(assignment.nextDueDate, null);

  await assert.rejects(
    () => activateCanonicalManualSubscription({
      subscriptionId: result.subscription.id,
      staffUserId: staff.id,
      confirmationNote: "Should be refused until the start date is set.",
      environment: { NODE_ENV: "test", CANONICAL_SUBSCRIPTION_ACTIVATION_ENABLED: "true" },
      initialBilling: { mode: "deferred" },
    }),
    (error) => error instanceof CanonicalSubscriptionValidationError && error.code === "INCOMPLETE_SUBSCRIPTION",
  );

  const scheduled = await correctSubscriptionBillingDates({
    subscriptionId: result.subscription.id,
    commercialStartDate: "2026-12-02",
    nextBillingDate: "2027-01-02",
  });
  assert.equal(scheduled.plan.mode, "schedule");

  const after = await getCanonicalSubscriptionById(result.subscription.id);
  assert.equal(after.commercialStartDate?.toISOString().slice(0, 10), "2026-12-02");
  assert.equal(after.nextBillingDate?.toISOString().slice(0, 10), "2027-01-02");
  assert.equal(after.items[0].serviceActivatedDate?.toISOString().slice(0, 10), "2026-12-02");
  assert.equal(after.items[0].billingEffectiveFrom?.toISOString().slice(0, 10), "2026-12-02");
  assert.equal(after.items[0].rates[0].effectiveFrom.toISOString().slice(0, 10), "2026-12-02");
  assert.equal(after.items[0].serviceAssignments[0].startDate?.toISOString().slice(0, 10), "2026-12-02");
  assert.equal(after.items[0].serviceAssignments[0].nextDueDate?.toISOString().slice(0, 10), "2027-01-02");
});
