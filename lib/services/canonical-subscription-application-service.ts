import "server-only";

import {
  Prisma,
  type SubscriptionCollectionMethod,
  type SubscriptionLifecycleStatus,
  type SubscriptionRateClassification,
} from "@prisma/client";

import { isAssignablePurpose, nonAssignablePurposeMessage } from "@/lib/admin/device-usage-purpose";
import { prisma } from "@/lib/db";
import type { SupportedSubscriptionIntervalMonths } from "@/lib/domain/canonical-subscription";
import {
  CanonicalSubscriptionValidationError,
  assertLifecycleTransition,
  assertSubscriptionDates,
  canonicalBillingInterval,
  canonicalGracePeriodDays,
  commercialDate,
  commercialDateString,
  exactCycleAmount,
  itemStatusForSubscription,
  normalizeCurrency,
  parseOptionalSubscriptionDates,
  previewAnnualProration,
  recurringEffectiveDateForAddition,
  recreateItemCloseMode,
  subscriptionItemEndMode,
  subscriptionItemTransferMode,
  type AnnualProrationPreview,
  type ExactMoneyInput,
  type SubscriptionItemEndMode,
} from "@/lib/domain/canonical-subscription-application";
import { UNSCHEDULED_RATE_EFFECTIVE_FROM } from "@/lib/domain/canonical-unscheduled-dates";
import { openAssignmentJoinBlocker } from "@/lib/domain/canonical-hardware-reclaim";
import { collapseServiceLabel, normalizeServiceLabel } from "@/lib/domain/canonical-service-label";
import { isServiceBillingEnded } from "@/lib/domain/canonical-service-lifecycle";
import { partitionRecreateServices, recreateStripeBlocker } from "@/lib/domain/canonical-subscription-recreate";
import type { TermRetargetPlan } from "@/lib/domain/canonical-term-retarget";
import { syncCanonicalScheduleLines } from "@/lib/services/canonical-schedule-line-sync-service";
import { computeProration, isFirstPeriodTooLong, type SubscriptionProrationMethod } from "@/lib/domain/subscription-proration";
import {
  assertNoOverlappingItemRates,
  assertValidEffectiveRatePeriod,
} from "@/lib/domain/subscription-item-foundation";

const subscriptionDetailsInclude = {
  items: {
    orderBy: { createdAt: "asc" },
    include: {
      rates: { orderBy: { effectiveFrom: "asc" } },
      serviceAssignments: { orderBy: { createdAt: "asc" } },
      predecessorItem: { select: { id: true, customerSubscriptionId: true, label: true } },
      successorItem: { select: { id: true, customerSubscriptionId: true, label: true } },
    },
  },
  providerLinks: {
    orderBy: { activatedAt: "asc" },
    include: { providerItems: true },
  },
} satisfies Prisma.CustomerSubscriptionInclude;

type SubscriptionDetails = Prisma.CustomerSubscriptionGetPayload<{
  include: typeof subscriptionDetailsInclude;
}>;

type EditableSubscription = {
  id: string;
  customerId: string;
  name: string | null;
  collectionMethod: SubscriptionCollectionMethod | null;
  lifecycleStatus: SubscriptionLifecycleStatus | null;
  billingIntervalMonths: number | null;
  currency: string | null;
  agreedAmountPerCycle: Prisma.Decimal | null;
  commercialStartDate: Date | null;
  billingAnchorDate: Date | null;
  nextBillingDate: Date | null;
  gracePeriodDays: number;
  controlMode: "legacy" | "shadow" | "canonical";
};

export type CreateCanonicalSubscriptionItemInput = {
  label?: string | null;
  notes?: string | null;
  serviceActivatedDate?: string | null;
  billingEffectiveFrom?: string | null;
  billingEffectiveUntil?: string | null;
  agreedAmountPerCycle?: ExactMoneyInput | null;
  rateClassification?: SubscriptionRateClassification;
  rateEffectiveFrom?: string | null;
  rateEffectiveUntil?: string | null;
  rateChangeReason?: string | null;
  serviceAssignmentId?: string | null;
  createdById?: string | null;
  /** Idempotency key: a retried submission resolves to the already-created service. */
  creationKey?: string | null;
};

export type CreateDraftCanonicalSubscriptionInput = {
  customerId: string;
  name: string;
  reference?: string | null;
  billingIntervalMonths: number;
  collectionMethod: SubscriptionCollectionMethod;
  currency: string;
  defaultAgreedAmountPerCycle: ExactMoneyInput;
  commercialStartDate?: string | null;
  billingAnchorDate?: string | null;
  nextBillingDate?: string | null;
  gracePeriodDays?: number | null;
  items?: CreateCanonicalSubscriptionItemInput[];
  /** Shadow remains the migration default; new-customer onboarding creates canonical drafts. */
  controlMode?: "shadow" | "canonical";
};

function validation(code: string, message: string): never {
  throw new CanonicalSubscriptionValidationError(code, message);
}

function cleanRequiredText(value: string, field: string): string {
  const cleaned = value.trim();
  if (!cleaned) validation("REQUIRED_FIELD", `${field} is required.`);
  return cleaned;
}

function cleanOptionalText(value?: string | null): string | null {
  const cleaned = value?.trim();
  return cleaned ? cleaned : null;
}

async function requireEditableSubscription(
  tx: Prisma.TransactionClient,
  subscriptionId: string,
): Promise<EditableSubscription> {
  const subscription = await tx.customerSubscription.findUnique({
    where: { id: subscriptionId },
    select: {
      id: true,
      customerId: true,
      name: true,
      collectionMethod: true,
      lifecycleStatus: true,
      billingIntervalMonths: true,
      currency: true,
      agreedAmountPerCycle: true,
      commercialStartDate: true,
      billingAnchorDate: true,
      nextBillingDate: true,
      gracePeriodDays: true,
      controlMode: true,
    },
  });
  if (!subscription) validation("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
  if (subscription.controlMode !== "shadow" && subscription.controlMode !== "canonical") {
    validation(
      "SUBSCRIPTION_NOT_EDITABLE",
      "Only canonical draft subscriptions can be edited.",
    );
  }
  if (!subscription.lifecycleStatus) {
    validation("SUBSCRIPTION_NOT_CANONICAL", "Subscription has no canonical lifecycle.");
  }
  return subscription;
}

function requireCanonicalDraftFields(subscription: EditableSubscription): {
  lifecycleStatus: SubscriptionLifecycleStatus;
  billingIntervalMonths: SupportedSubscriptionIntervalMonths;
  currency: string;
  agreedAmountPerCycle: Prisma.Decimal;
} {
  if (
    !subscription.lifecycleStatus ||
    subscription.billingIntervalMonths == null ||
    !subscription.currency ||
    !subscription.agreedAmountPerCycle
  ) {
    validation("INCOMPLETE_SUBSCRIPTION", "Canonical subscription configuration is incomplete.");
  }
  return {
    lifecycleStatus: subscription.lifecycleStatus,
    billingIntervalMonths: canonicalBillingInterval(subscription.billingIntervalMonths),
    currency: normalizeCurrency(subscription.currency),
    agreedAmountPerCycle: subscription.agreedAmountPerCycle,
  };
}

function requireCanonicalCommercialFields(subscription: EditableSubscription): {
  lifecycleStatus: SubscriptionLifecycleStatus;
  billingIntervalMonths: SupportedSubscriptionIntervalMonths;
  currency: string;
  agreedAmountPerCycle: Prisma.Decimal;
  nextBillingDate: Date;
} {
  const fields = requireCanonicalDraftFields(subscription);
  if (!subscription.nextBillingDate) {
    validation("INCOMPLETE_SUBSCRIPTION", "Set the service start date and first renewal before continuing.");
  }
  return { ...fields, nextBillingDate: subscription.nextBillingDate };
}

function recurringEffectiveDate(
  subscription: EditableSubscription,
  serviceActivatedDate?: string | null,
  requested?: string | null,
): Date {
  const fields = requireCanonicalCommercialFields(subscription);
  if (requested) return commercialDate(requested, "billingEffectiveFrom");
  if (serviceActivatedDate) {
    return commercialDate(
      recurringEffectiveDateForAddition({
        serviceActivatedDate,
        nextRenewalDate: commercialDateString(fields.nextBillingDate),
      }),
      "billingEffectiveFrom",
    );
  }
  return fields.nextBillingDate;
}

async function validateAssignmentForItem(
  tx: Prisma.TransactionClient,
  assignmentId: string,
  expectedCustomerId: string,
): Promise<void> {
  const assignment = await tx.serviceAssignment.findUnique({
    where: { id: assignmentId },
    select: {
      customerId: true,
      status: true,
      endDate: true,
      subscriptionItem: { select: { status: true } },
      device: { select: { usagePurpose: true } },
    },
  });
  if (!assignment) validation("ASSIGNMENT_NOT_FOUND", "Service assignment not found.");
  if (!isAssignablePurpose(assignment.device.usagePurpose)) {
    validation("DEVICE_UNAVAILABLE", nonAssignablePurposeMessage(assignment.device.usagePurpose));
  }
  const blocker = openAssignmentJoinBlocker({
    assignmentCustomerId: assignment.customerId,
    expectedCustomerId,
    endDate: assignment.endDate,
    assignmentStatus: assignment.status,
    linkedItemStatus: assignment.subscriptionItem?.status ?? null,
  });
  if (blocker) validation(blocker.code, blocker.message);
}

/**
 * Assign an available device (and the SIM it carries) to a customer. Shared by
 * onboarding and the add-service flow so both enforce the same availability rules.
 * Hardware assignment is operational; it never creates or changes a billable rate.
 */
export async function createAssignmentForAvailableDeviceInTransaction(
  tx: Prisma.TransactionClient,
  input: { customerId: string; deviceId: string; startDate: Date | null; nextDueDate: Date | null; intervalMonths: number | null },
): Promise<string> {
  const device = await tx.device.findUnique({
    where: { id: input.deviceId },
    select: { id: true, status: true, simCardId: true, usagePurpose: true },
  });
  if (!device || ["decommissioned", "lost"].includes(device.status)) {
    validation("DEVICE_UNAVAILABLE", "A selected device is unavailable for assignment.");
  }
  if (!isAssignablePurpose(device.usagePurpose)) {
    validation("DEVICE_UNAVAILABLE", nonAssignablePurposeMessage(device.usagePurpose));
  }
  const openAssignment = await tx.serviceAssignment.findFirst({
    where: { deviceId: device.id, endDate: null, status: { not: "cancelled" } },
    select: {
      id: true,
      customerId: true,
      status: true,
      endDate: true,
      subscriptionItem: { select: { status: true } },
    },
  });
  if (openAssignment) {
    const blocker = openAssignmentJoinBlocker({
      assignmentCustomerId: openAssignment.customerId,
      expectedCustomerId: input.customerId,
      endDate: openAssignment.endDate,
      assignmentStatus: openAssignment.status,
      linkedItemStatus: openAssignment.subscriptionItem?.status ?? null,
    });
    if (blocker) validation(blocker.code, blocker.message);
    await tx.serviceAssignment.update({
      where: { id: openAssignment.id },
      data: { nextDueDate: input.nextDueDate, intervalMonths: input.intervalMonths },
    });
    return openAssignment.id;
  }
  const assignment = await tx.serviceAssignment.create({
    data: {
      customerId: input.customerId,
      deviceId: device.id,
      simCardId: device.simCardId,
      status: "active",
      startDate: input.startDate,
      nextDueDate: input.nextDueDate,
      intervalMonths: input.intervalMonths,
    },
    select: { id: true },
  });
  await tx.device.update({ where: { id: device.id }, data: { status: "assigned" } });
  return assignment.id;
}

export async function addBillableServiceInTransaction(
  tx: Prisma.TransactionClient,
  subscriptionId: string,
  input: CreateCanonicalSubscriptionItemInput,
): Promise<string> {
  const subscription = await requireEditableSubscription(tx, subscriptionId);
  const fields = requireCanonicalDraftFields(subscription);
  if (["canceled", "ended"].includes(fields.lifecycleStatus)) {
    validation("SUBSCRIPTION_CLOSED", "Services cannot be added to a closed subscription.");
  }

  const serviceActivatedDate = input.serviceActivatedDate
    ? commercialDate(input.serviceActivatedDate, "serviceActivatedDate")
    : null;
  const billingEffectiveFrom = input.billingEffectiveFrom
    ? commercialDate(input.billingEffectiveFrom, "billingEffectiveFrom")
    : subscription.nextBillingDate
      ? recurringEffectiveDate(subscription, input.serviceActivatedDate, null)
      : null;
  const billingEffectiveUntil = input.billingEffectiveUntil
    ? commercialDate(input.billingEffectiveUntil, "billingEffectiveUntil")
    : null;
  if (serviceActivatedDate && billingEffectiveFrom && billingEffectiveFrom < serviceActivatedDate) {
    validation(
      "INVALID_ITEM_DATES",
      "billingEffectiveFrom cannot be before serviceActivatedDate.",
    );
  }
  if (billingEffectiveUntil && billingEffectiveFrom && billingEffectiveUntil <= billingEffectiveFrom) {
    validation(
      "INVALID_ITEM_DATES",
      "billingEffectiveUntil must be later than billingEffectiveFrom.",
    );
  }

  const amount = input.agreedAmountPerCycle == null
    ? fields.agreedAmountPerCycle
    : exactCycleAmount(input.agreedAmountPerCycle);
  const classification = input.rateClassification ?? (
    input.agreedAmountPerCycle != null && !amount.equals(fields.agreedAmountPerCycle)
      ? "negotiated"
      : "standard"
  );
  const rateEffectiveFrom = input.rateEffectiveFrom
    ? commercialDate(input.rateEffectiveFrom, "rateEffectiveFrom")
    : (serviceActivatedDate ?? billingEffectiveFrom ?? commercialDate(UNSCHEDULED_RATE_EFFECTIVE_FROM, "rateEffectiveFrom"));
  const rateEffectiveUntil = input.rateEffectiveUntil
    ? commercialDate(input.rateEffectiveUntil, "rateEffectiveUntil")
    : null;

  assertValidEffectiveRatePeriod({
    subscriptionItemId: "pending-item",
    billingIntervalMonths: fields.billingIntervalMonths,
    effectiveFrom: commercialDateString(rateEffectiveFrom),
    effectiveUntil: rateEffectiveUntil ? commercialDateString(rateEffectiveUntil) : null,
  });

  if (input.serviceAssignmentId) {
    await validateAssignmentForItem(tx, input.serviceAssignmentId, subscription.customerId);
  }

  const item = await tx.subscriptionItem.create({
    data: {
      customerSubscriptionId: subscription.id,
      label: cleanOptionalText(input.label),
      notes: cleanOptionalText(input.notes),
      creationKey: cleanOptionalText(input.creationKey),
      status: itemStatusForSubscription(fields.lifecycleStatus),
      serviceActivatedDate,
      billingEffectiveFrom,
      billingEffectiveUntil,
      rates: {
        create: {
          billingIntervalMonths: fields.billingIntervalMonths,
          agreedAmountPerCycle: amount,
          currency: fields.currency,
          effectiveFrom: rateEffectiveFrom,
          effectiveUntil: rateEffectiveUntil,
          classification,
          changeReason: cleanOptionalText(input.rateChangeReason),
          createdById: input.createdById ?? null,
        },
      },
    },
    select: { id: true },
  });

  if (input.serviceAssignmentId) {
    await tx.serviceAssignment.update({
      where: { id: input.serviceAssignmentId },
      data: { subscriptionItemId: item.id },
    });
  }
  await syncCanonicalScheduleLines(tx, subscription.id);
  return item.id;
}

export async function createDraftCanonicalSubscription(
  input: CreateDraftCanonicalSubscriptionInput,
): Promise<SubscriptionDetails> {
  const name = cleanRequiredText(input.name, "name");
  const customerId = cleanRequiredText(input.customerId, "customerId");
  const billingIntervalMonths = canonicalBillingInterval(input.billingIntervalMonths);
  const currency = normalizeCurrency(input.currency);
  const agreedAmountPerCycle = exactCycleAmount(input.defaultAgreedAmountPerCycle);
  const dates = parseOptionalSubscriptionDates(input);
  const gracePeriodDays = canonicalGracePeriodDays(input.gracePeriodDays);

  const subscriptionId = await prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({
      where: { id: customerId },
      select: { id: true },
    });
    if (!customer) validation("CUSTOMER_NOT_FOUND", "Customer not found.");

    const subscription = await tx.customerSubscription.create({
      data: {
        customerId,
        name,
        reference: cleanOptionalText(input.reference),
        collectionMethod: input.collectionMethod,
        lifecycleStatus: "draft",
        collectionHealth: "not_started",
        billingIntervalMonths,
        currency,
        agreedAmountPerCycle,
        commercialStartDate: dates?.commercialStartDate ?? null,
        billingAnchorDate: dates?.billingAnchorDate ?? null,
        nextBillingDate: dates?.nextBillingDate ?? null,
        gracePeriodDays,
        controlMode: input.controlMode ?? "shadow",
        status: "pending_payment",
        planTermMonths: billingIntervalMonths,
      },
      select: { id: true },
    });

    for (const item of input.items ?? []) {
      await addBillableServiceInTransaction(tx, subscription.id, item);
    }
    return subscription.id;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  return getCanonicalSubscriptionById(subscriptionId);
}

export type CanonicalOnboardingCustomerInput = {
  existingCustomerId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  invoiceCc?: string | null;
  invoiceBcc?: string | null;
  notes?: string | null;
};

export type CanonicalOnboardingServiceInput = CreateCanonicalSubscriptionItemInput & {
  deviceId?: string | null;
  /** Agreed partial-period charge for an aligned first renewal. Ignored for a new cycle. */
  initialAdjustment?: { method: SubscriptionProrationMethod; manualAmount?: string | null; reason?: string | null } | null;
};

export type CreateCanonicalOnboardingInput = Omit<CreateDraftCanonicalSubscriptionInput, "customerId" | "items" | "controlMode"> & {
  customer: CanonicalOnboardingCustomerInput;
  items: CanonicalOnboardingServiceInput[];
  /** Idempotency key: a retried wizard submission returns the first result instead of duplicating it. */
  creationKey?: string | null;
  /**
   * `align_to_renewal`: nextBillingDate is an existing renewal date; services start
   * `commercialStartDate` and join recurring billing on that renewal, with an optional
   * agreed partial-period charge. `new_cycle` (default): a full interval from the start.
   */
  renewalAlignment?: "new_cycle" | "align_to_renewal";
  authorizedById?: string | null;
};

/**
 * Creates only commercial and operational draft records.  It intentionally
 * does not activate billing, create a recurring schedule, contact Stripe, or
 * notify the customer.
 */
export async function createCanonicalOnboarding(
  input: CreateCanonicalOnboardingInput,
): Promise<{ customerId: string; subscription: SubscriptionDetails }> {
  const name = cleanRequiredText(input.name, "name");
  const billingIntervalMonths = canonicalBillingInterval(input.billingIntervalMonths);
  const currency = normalizeCurrency(input.currency);
  const defaultAmount = exactCycleAmount(input.defaultAgreedAmountPerCycle);
  const dates = parseOptionalSubscriptionDates(input);
  const gracePeriodDays = canonicalGracePeriodDays(input.gracePeriodDays);
  if (!input.items.length) validation("SUBSCRIPTION_HAS_NO_ITEMS", "Add at least one tracking service.");
  const creationKey = cleanOptionalText(input.creationKey);
  const aligned = input.renewalAlignment === "align_to_renewal";
  if (aligned && !dates) {
    validation("START_DATE_REQUIRED_FOR_ALIGNMENT", "Choose a start date before aligning to an existing renewal.");
  }
  if (aligned && dates) {
    if (dates.nextBillingDate <= dates.commercialStartDate) {
      validation("ALIGNED_RENEWAL_NOT_AFTER_START", "The aligned renewal date must be after the service start date.");
    }
    if (isFirstPeriodTooLong(commercialDateString(dates.commercialStartDate), commercialDateString(dates.nextBillingDate), billingIntervalMonths)) {
      validation(
        "ALIGNED_RENEWAL_TOO_FAR",
        "The aligned renewal cannot be more than two billing intervals after the service start date. Extra unpaid months within that window are allowed as goodwill.",
      );
    }
  }

  if (creationKey) {
    const existing = await prisma.customerSubscription.findUnique({ where: { creationKey }, select: { id: true, customerId: true } });
    if (existing) {
      return { customerId: existing.customerId, subscription: await getCanonicalSubscriptionById(existing.id) };
    }
  }

  const onboardInTransaction = (): Promise<{ customerId: string; subscriptionId: string }> => prisma.$transaction(async (tx) => {
    let customerId = cleanOptionalText(input.customer.existingCustomerId);
    if (customerId) {
      const customer = await tx.customer.findUnique({ where: { id: customerId }, select: { id: true, archivedAt: true } });
      if (!customer) validation("CUSTOMER_NOT_FOUND", "The selected customer no longer exists.");
      if (customer.archivedAt) validation("CUSTOMER_ARCHIVED", "Restore the selected customer before onboarding a subscription.");
    } else {
      const company = cleanOptionalText(input.customer.company);
      const firstName = cleanOptionalText(input.customer.firstName);
      const lastName = cleanOptionalText(input.customer.lastName);
      if (!company && !(firstName && lastName)) {
        validation("CUSTOMER_NAME_REQUIRED", "Enter a company name, or both a first and last name.");
      }
      const email = cleanOptionalText(input.customer.email);
      if (email) {
        const duplicate = await tx.customer.findFirst({ where: { email }, select: { id: true } });
        if (duplicate) validation("DUPLICATE_CUSTOMER", "A customer already uses this email. Select the existing customer instead.");
      }
      const customer = await tx.customer.create({
        data: {
          company,
          firstName,
          lastName,
          email,
          phone: cleanOptionalText(input.customer.phone),
          address: cleanOptionalText(input.customer.address),
          city: cleanOptionalText(input.customer.city),
          country: cleanOptionalText(input.customer.country),
          invoiceCc: cleanOptionalText(input.customer.invoiceCc),
          invoiceBcc: cleanOptionalText(input.customer.invoiceBcc),
          notes: cleanOptionalText(input.customer.notes),
        },
        select: { id: true },
      });
      customerId = customer.id;
    }

    const subscription = await tx.customerSubscription.create({
      data: {
        customerId: customerId!,
        name,
        reference: cleanOptionalText(input.reference),
        collectionMethod: input.collectionMethod,
        lifecycleStatus: "draft",
        collectionHealth: "not_started",
        billingIntervalMonths,
        currency,
        agreedAmountPerCycle: defaultAmount,
        commercialStartDate: dates?.commercialStartDate ?? null,
        billingAnchorDate: dates?.billingAnchorDate ?? null,
        nextBillingDate: dates?.nextBillingDate ?? null,
        gracePeriodDays,
        controlMode: "canonical",
        status: "pending_payment",
        planTermMonths: billingIntervalMonths,
        creationKey,
      },
      select: { id: true },
    });

    for (const [index, service] of input.items.entries()) {
      // An already-installed legacy assignment is adopted as-is (validated against the customer
      // by addBillableServiceInTransaction); a stock device gets a fresh assignment instead.
      let serviceAssignmentId: string | null = cleanOptionalText(service.serviceAssignmentId);
      if (service.deviceId && serviceAssignmentId) {
        validation("HARDWARE_CHOICE_CONFLICT", "Choose either an available device or an existing assignment for a service, not both.");
      }
      if (service.deviceId) {
        serviceAssignmentId = await createAssignmentForAvailableDeviceInTransaction(tx, {
          customerId: customerId!,
          deviceId: service.deviceId,
          startDate: service.serviceActivatedDate
            ? commercialDate(service.serviceActivatedDate, "serviceActivatedDate")
            : dates?.commercialStartDate ?? null,
          nextDueDate: dates?.nextBillingDate ?? null,
          intervalMonths: billingIntervalMonths,
        });
      }
      const amount = service.agreedAmountPerCycle ?? defaultAmount;
      const itemId = await addBillableServiceInTransaction(tx, subscription.id, {
        ...service,
        label: cleanOptionalText(service.label) ?? `Tracking service ${index + 1}`,
        serviceActivatedDate: service.serviceActivatedDate
          ?? (dates ? commercialDateString(dates.commercialStartDate) : null),
        // A new-cycle agreement bills from its start. An aligned one joins recurring
        // billing on the existing renewal; the partial period is a separate, auditable adjustment.
        billingEffectiveFrom: service.billingEffectiveFrom
          ?? (dates ? commercialDateString(aligned ? dates.nextBillingDate : dates.commercialStartDate) : null),
        agreedAmountPerCycle: amount,
        serviceAssignmentId,
        createdById: service.createdById ?? input.authorizedById ?? null,
      });
      if (aligned && dates && service.initialAdjustment) {
        const proration = computeProration({
          startDate: service.serviceActivatedDate ?? commercialDateString(dates.commercialStartDate),
          renewalDate: commercialDateString(dates.nextBillingDate),
          billingIntervalMonths,
          cycleAmount: exactCycleAmount(amount).toFixed(2),
          currency,
          method: service.initialAdjustment.method,
          manualAmount: service.initialAdjustment.manualAmount ?? null,
          reason: service.initialAdjustment.reason ?? null,
        });
        if (proration.amountCents > 0) {
          await recordInitialAdjustment(tx, itemId, proration, input.authorizedById ?? null);
        }
      }
    }
    return { customerId: customerId!, subscriptionId: subscription.id };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  let result: { customerId: string; subscriptionId: string };
  try {
    result = await onboardInTransaction();
  } catch (error) {
    // A concurrent identical submission lost the unique-key race: return the winner.
    if (creationKey && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const winner = await prisma.customerSubscription.findUnique({ where: { creationKey }, select: { id: true, customerId: true } });
      if (winner) return { customerId: winner.customerId, subscription: await getCanonicalSubscriptionById(winner.id) };
    }
    throw error;
  }
  return { customerId: result.customerId, subscription: await getCanonicalSubscriptionById(result.subscriptionId) };
}

/** Persist the agreed partial-period charge exactly as previewed. One per service, ever. */
export async function recordInitialAdjustment(
  tx: Prisma.TransactionClient,
  subscriptionItemId: string,
  proration: ReturnType<typeof computeProration>,
  authorizedById: string | null,
): Promise<void> {
  await tx.subscriptionItemInitialAdjustment.create({
    data: {
      subscriptionItemId,
      method: proration.method,
      amount: proration.amount,
      currency: proration.currency,
      cycleAmount: proration.cycleAmount,
      periodStart: commercialDate(proration.startDate, "periodStart"),
      periodEnd: commercialDate(proration.renewalDate, "periodEnd"),
      dailyAmount: proration.dailyAmount,
      roundedMonths: proration.roundedMonths,
      reason: proration.reason,
      authorizedById,
    },
  });
}

export async function getCanonicalSubscriptionById(
  subscriptionId: string,
): Promise<SubscriptionDetails> {
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    include: subscriptionDetailsInclude,
  });
  if (!subscription) validation("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
  return subscription;
}

/** Payment collection can be confirmed after installation while a new agreement is still a draft. */
export async function updateDraftSubscriptionCollectionMethod(
  subscriptionId: string,
  collectionMethod: "manual_invoice" | "stripe_autocharge",
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const subscription = await tx.customerSubscription.findUnique({
      where: { id: subscriptionId },
      select: { controlMode: true, lifecycleStatus: true, canonicalMigrationLedger: { select: { id: true } } },
    });
    if (!subscription) validation("SUBSCRIPTION_NOT_FOUND", "Canonical subscription not found.");
    if (subscription.controlMode !== "canonical" || subscription.lifecycleStatus !== "draft" || subscription.canonicalMigrationLedger) {
      validation("SUBSCRIPTION_NOT_EDITABLE", "Collection method can only change on an unmigrated canonical draft.");
    }
    await tx.customerSubscription.update({ where: { id: subscriptionId }, data: { collectionMethod } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function listCanonicalSubscriptionsForCustomer(
  customerId: string,
): Promise<SubscriptionDetails[]> {
  return prisma.customerSubscription.findMany({
    where: { customerId, controlMode: { in: ["shadow", "canonical"] } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: subscriptionDetailsInclude,
  });
}

export async function listActiveCanonicalSubscriptions(
  customerId?: string,
): Promise<SubscriptionDetails[]> {
  return prisma.customerSubscription.findMany({
    where: {
      customerId,
      lifecycleStatus: "active",
      controlMode: { in: ["shadow", "canonical"] },
    },
    orderBy: [{ nextBillingDate: "asc" }, { createdAt: "asc" }],
    include: subscriptionDetailsInclude,
  });
}

export async function getSubscriptionItemsWithEffectiveRates(
  subscriptionId: string,
  effectiveOn: string,
) {
  const onDate = commercialDate(effectiveOn, "effectiveOn");
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    select: { id: true },
  });
  if (!subscription) validation("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");

  return prisma.subscriptionItem.findMany({
    where: { customerSubscriptionId: subscriptionId },
    orderBy: { createdAt: "asc" },
    include: {
      serviceAssignments: { orderBy: { createdAt: "asc" } },
      rates: {
        where: {
          effectiveFrom: { lte: onDate },
          OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: onDate } }],
        },
        orderBy: { effectiveFrom: "desc" },
      },
    },
  });
}

export async function previewAnnualSubscriptionAddition(input: {
  subscriptionId: string;
  annualPeriodStart: string;
  annualPeriodEnd: string;
  serviceActivatedDate: string;
  agreedAnnualAmount?: ExactMoneyInput | null;
}): Promise<AnnualProrationPreview> {
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: input.subscriptionId },
    select: {
      controlMode: true,
      billingIntervalMonths: true,
      currency: true,
      agreedAmountPerCycle: true,
    },
  });
  if (!subscription) validation("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
  if (subscription.controlMode !== "shadow" && subscription.controlMode !== "canonical") {
    validation(
      "SUBSCRIPTION_NOT_EDITABLE",
      "Annual previews are available only for canonical draft subscriptions.",
    );
  }
  if (subscription.billingIntervalMonths !== 12) {
    validation("NOT_ANNUAL", "Annual proration requires a 12-month subscription.");
  }
  if (!subscription.currency || !subscription.agreedAmountPerCycle) {
    validation("INCOMPLETE_SUBSCRIPTION", "Annual subscription pricing is incomplete.");
  }

  return previewAnnualProration({
    annualPeriodStart: input.annualPeriodStart,
    annualPeriodEnd: input.annualPeriodEnd,
    serviceActivatedDate: input.serviceActivatedDate,
    agreedAnnualAmount: input.agreedAnnualAmount ?? subscription.agreedAmountPerCycle,
    currency: subscription.currency,
  });
}

export async function addBillableServiceToSubscription(
  subscriptionId: string,
  input: CreateCanonicalSubscriptionItemInput,
): Promise<string> {
  return prisma.$transaction(
    (tx) => addBillableServiceInTransaction(tx, subscriptionId, input),
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function updateDraftSubscriptionItemCommercialDetails(input: {
  subscriptionItemId: string;
  label: string;
  notes?: string | null;
  serviceActivatedDate?: string | null;
  billingEffectiveFrom?: string | null;
}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const item = await tx.subscriptionItem.findUnique({
      where: { id: input.subscriptionItemId },
      include: {
        customerSubscription: {
          include: { canonicalMigrationLedger: { select: { id: true } } },
        },
        rates: { orderBy: { effectiveFrom: "asc" } },
        _count: { select: { serviceAssignments: true, invoiceSnapshots: true } },
      },
    });
    if (!item) validation("ITEM_NOT_FOUND", "Subscription item not found.");
    await requireEditableSubscription(tx, item.customerSubscriptionId);
    if (
      item.customerSubscription.lifecycleStatus !== "draft"
      || item.customerSubscription.canonicalMigrationLedger
      || item.status !== "draft"
    ) {
      validation(
        "ITEM_NOT_UI_EDITABLE",
        "Only items on an unmigrated canonical draft can be edited.",
      );
    }
    if (item._count.invoiceSnapshots > 0 || item._count.serviceAssignments > 0) {
      validation(
        "ITEM_HAS_HISTORY",
        "A draft item with financial or assignment history cannot be edited here.",
      );
    }

    const serviceActivatedDate = input.serviceActivatedDate
      ? commercialDate(input.serviceActivatedDate, "serviceActivatedDate")
      : null;
    const billingEffectiveFrom = input.billingEffectiveFrom
      ? commercialDate(input.billingEffectiveFrom, "billingEffectiveFrom")
      : null;
    if (serviceActivatedDate && billingEffectiveFrom && billingEffectiveFrom < serviceActivatedDate) {
      validation(
        "INVALID_ITEM_DATES",
        "billingEffectiveFrom cannot be before serviceActivatedDate.",
      );
    }
    if (item.billingEffectiveUntil && billingEffectiveFrom && item.billingEffectiveUntil <= billingEffectiveFrom) {
      validation(
        "INVALID_ITEM_DATES",
        "The billing effective date must remain before the scheduled item end.",
      );
    }
    const datesChanged = item.serviceActivatedDate?.getTime() !== serviceActivatedDate?.getTime()
      || item.billingEffectiveFrom?.getTime() !== billingEffectiveFrom?.getTime();
    if (datesChanged && item.rates.length !== 1) {
      validation(
        "ITEM_RATE_HISTORY_EXISTS",
        "Dates cannot be moved after draft rate history has been scheduled.",
      );
    }
    const rateEffectiveFrom = serviceActivatedDate ?? billingEffectiveFrom;
    if (datesChanged && !rateEffectiveFrom) {
      validation(
        "ITEM_RATE_DATE_REQUIRED",
        "An activation or billing-effective date is required when moving draft dates.",
      );
    }

    await tx.subscriptionItem.update({
      where: { id: item.id },
      data: {
        label: cleanRequiredText(input.label, "label"),
        notes: cleanOptionalText(input.notes),
        serviceActivatedDate,
        billingEffectiveFrom,
      },
    });
    if (datesChanged && item.rates[0]) {
      await tx.subscriptionItemRate.update({
        where: { id: item.rates[0].id },
        data: { effectiveFrom: rateEffectiveFrom! },
      });
    }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

/**
 * Renames a live canonical service. Issued invoice lines keep `serviceLabelSnapshot`;
 * only the item label changes, so later invoices pick up the new name.
 */
export async function renameCanonicalSubscriptionItem(input: {
  subscriptionId: string;
  subscriptionItemId: string;
  label: string;
}): Promise<{ customerId: string; previousLabel: string; label: string; changed: boolean }> {
  const label = normalizeServiceLabel(input.label);
  return prisma.$transaction(async (tx) => {
    const item = await tx.subscriptionItem.findUnique({
      where: { id: input.subscriptionItemId },
      select: {
        id: true,
        label: true,
        status: true,
        billingEffectiveUntil: true,
        customerSubscriptionId: true,
        customerSubscription: { select: { customerId: true, controlMode: true } },
      },
    });
    if (!item || item.customerSubscriptionId !== input.subscriptionId) {
      validation("ITEM_NOT_FOUND", "That service is not on this subscription.");
    }
    if (item.customerSubscription.controlMode !== "canonical") {
      validation("SUBSCRIPTION_READ_ONLY", "Only a canonical subscription service can be renamed here.");
    }
    if (isServiceBillingEnded(item)) {
      validation("SERVICE_ENDED", "An ended service keeps its name so the audit record stays as it was.");
    }
    const previousLabel = collapseServiceLabel(item.label);
    if (previousLabel === label) {
      return { customerId: item.customerSubscription.customerId, previousLabel, label, changed: false };
    }
    await tx.subscriptionItem.update({
      where: { id: item.id },
      data: { label },
    });
    return { customerId: item.customerSubscription.customerId, previousLabel, label, changed: true };
  });
}

/** Transaction-aware core so other workflows (e.g. asset loss) can end an item atomically. */
export async function scheduleSubscriptionItemEndInTransaction(
  tx: Prisma.TransactionClient,
  input: { subscriptionItemId: string; effectiveUntil: string; recreateClose?: boolean },
): Promise<{ mode: SubscriptionItemEndMode | "close_keeping_invoices" }> {
  const effectiveUntil = commercialDate(input.effectiveUntil, "effectiveUntil");
  const item = await tx.subscriptionItem.findUnique({
    where: { id: input.subscriptionItemId },
    include: {
      customerSubscription: true,
      rates: { orderBy: { effectiveFrom: "asc" } },
      _count: { select: { invoiceSnapshots: true } },
    },
  });
  if (!item) validation("ITEM_NOT_FOUND", "Subscription item not found.");
  await requireEditableSubscription(tx, item.customerSubscriptionId);
  const mode = input.recreateClose
    ? recreateItemCloseMode({
      boundaryDate: effectiveUntil,
      billingEffectiveFrom: item.billingEffectiveFrom,
      hasInvoiceSnapshots: item._count.invoiceSnapshots > 0,
    })
    : subscriptionItemEndMode({
      effectiveUntil,
      billingEffectiveFrom: item.billingEffectiveFrom,
      hasInvoiceSnapshots: item._count.invoiceSnapshots > 0,
    });
  if (mode === "end_billing_period" && item.rates.some((rate) => rate.effectiveFrom >= effectiveUntil)) {
    validation(
      "FUTURE_RATE_CONFLICT",
      "Remove or reschedule future rates before ending this item.",
    );
  }

  if (mode !== "close_keeping_invoices") {
    await tx.subscriptionItemRate.updateMany({
      where: {
        subscriptionItemId: item.id,
        effectiveFrom: { lt: effectiveUntil },
        OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: effectiveUntil } }],
      },
      data: { effectiveUntil },
    });
  }
  await tx.subscriptionItem.update({
    where: { id: item.id },
    data: mode === "cancel_unbilled"
      ? { status: "canceled", endedAt: new Date() }
      : mode === "close_keeping_invoices"
        ? { status: "ended", endedAt: new Date() }
        : { billingEffectiveUntil: effectiveUntil },
  });
  await syncCanonicalScheduleLines(tx, item.customerSubscriptionId);
  return { mode };
}

export async function scheduleSubscriptionItemEnd(input: {
  subscriptionItemId: string;
  effectiveUntil: string;
}): Promise<{ mode: SubscriptionItemEndMode }> {
  const result = await prisma.$transaction(
    (tx) => scheduleSubscriptionItemEndInTransaction(tx, input),
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  if (result.mode !== "end_billing_period" && result.mode !== "cancel_unbilled") {
    validation("INVALID_ITEM_DATES", "This service already has invoices, so the end date must be after it started billing.");
  }
  return { mode: result.mode };
}

function isPostgresConstraintError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return ["P2002", "P2004"].includes(error.code);
  }
  return error instanceof Prisma.PrismaClientUnknownRequestError
    && /PostgresError[\s\S]*code: "23[A-Z0-9]{3}"/.test(error.message);
}

export async function scheduleSubscriptionItemRate(input: {
  subscriptionItemId: string;
  agreedAmountPerCycle: ExactMoneyInput;
  effectiveFrom: string;
  effectiveUntil?: string | null;
  classification?: SubscriptionRateClassification;
  changeReason?: string | null;
  createdById?: string | null;
}): Promise<string> {
  const effectiveFrom = commercialDate(input.effectiveFrom, "effectiveFrom");
  const effectiveUntil = input.effectiveUntil
    ? commercialDate(input.effectiveUntil, "effectiveUntil")
    : null;
  const amount = exactCycleAmount(input.agreedAmountPerCycle);

  try {
    return await prisma.$transaction(async (tx) => {
      const item = await tx.subscriptionItem.findUnique({
        where: { id: input.subscriptionItemId },
        include: { rates: { orderBy: { effectiveFrom: "asc" } } },
      });
      if (!item) validation("ITEM_NOT_FOUND", "Subscription item not found.");
      const subscription = await requireEditableSubscription(tx, item.customerSubscriptionId);
      const fields = requireCanonicalCommercialFields(subscription);
      const effectiveFromString = commercialDateString(effectiveFrom);
      const effectiveUntilString = effectiveUntil ? commercialDateString(effectiveUntil) : null;
      assertValidEffectiveRatePeriod({
        subscriptionItemId: item.id,
        billingIntervalMonths: fields.billingIntervalMonths,
        effectiveFrom: effectiveFromString,
        effectiveUntil: effectiveUntilString,
      });

      const predecessor = item.rates.find((rate) =>
        rate.billingIntervalMonths === fields.billingIntervalMonths
        && rate.effectiveUntil == null
        && rate.effectiveFrom < effectiveFrom,
      );
      const adjustedRates = item.rates.map((rate) => ({
        subscriptionItemId: item.id,
        billingIntervalMonths: rate.billingIntervalMonths,
        effectiveFrom: commercialDateString(rate.effectiveFrom),
        effectiveUntil: rate.id === predecessor?.id
          ? effectiveFromString
          : rate.effectiveUntil ? commercialDateString(rate.effectiveUntil) : null,
      }));
      adjustedRates.push({
        subscriptionItemId: item.id,
        billingIntervalMonths: fields.billingIntervalMonths,
        effectiveFrom: effectiveFromString,
        effectiveUntil: effectiveUntilString,
      });
      assertNoOverlappingItemRates(adjustedRates);

      if (predecessor) {
        await tx.subscriptionItemRate.update({
          where: { id: predecessor.id },
          data: { effectiveUntil: effectiveFrom },
        });
      }
      const rate = await tx.subscriptionItemRate.create({
        data: {
          subscriptionItemId: item.id,
          billingIntervalMonths: fields.billingIntervalMonths,
          agreedAmountPerCycle: amount,
          currency: fields.currency,
          effectiveFrom,
          effectiveUntil,
          classification: input.classification ?? "negotiated",
          changeReason: cleanOptionalText(input.changeReason),
          createdById: input.createdById ?? null,
        },
        select: { id: true },
      });
      await syncCanonicalScheduleLines(tx, item.customerSubscriptionId);
      return rate.id;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof CanonicalSubscriptionValidationError) throw error;
    if (isPostgresConstraintError(error)) {
      validation(
        "RATE_PERIOD_CONFLICT",
        "The effective rate period conflicts with an existing item rate.",
      );
    }
    throw error;
  }
}

export async function replaceSubscriptionItemHardwareInTransaction(
  tx: Prisma.TransactionClient,
  input: {
  subscriptionItemId: string;
  replacementAssignmentId: string;
  replacedOn: string;
  },
): Promise<void> {
  const replacedOn = commercialDate(input.replacedOn, "replacedOn");
  const item = await tx.subscriptionItem.findUnique({
    where: { id: input.subscriptionItemId },
    select: { id: true, customerSubscriptionId: true },
  });
  if (!item) validation("ITEM_NOT_FOUND", "Subscription item not found.");
  const subscription = await requireEditableSubscription(tx, item.customerSubscriptionId);
  await validateAssignmentForItem(tx, input.replacementAssignmentId, subscription.customerId);

  const current = await tx.serviceAssignment.findFirst({
    where: {
      subscriptionItemId: item.id,
      endDate: null,
      status: { not: "cancelled" },
    },
    orderBy: { createdAt: "desc" },
  });
  if (current?.startDate && replacedOn < current.startDate) {
    validation("INVALID_REPLACEMENT_DATE", "Replacement cannot predate the current assignment.");
  }
  if (current) {
    await tx.serviceAssignment.update({
      where: { id: current.id },
      data: { endDate: replacedOn, status: "cancelled" },
    });
  }
  await tx.serviceAssignment.update({
    where: { id: input.replacementAssignmentId },
    data: {
      subscriptionItemId: item.id,
      startDate: replacedOn,
    },
  });
}

export async function replaceSubscriptionItemHardware(input: {
  subscriptionItemId: string;
  replacementAssignmentId: string;
  replacedOn: string;
}): Promise<void> {
  await prisma.$transaction(
    (tx) => replaceSubscriptionItemHardwareInTransaction(tx, input),
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

const openAssignmentOnItem = {
  endDate: null,
  status: { not: "cancelled" as const },
};

/**
 * Put the first tracker on a service that has none. A device from stock gets a new
 * installation dated `assignedOn`; a tracker already installed for this customer is
 * linked as-is and keeps its original start date. Rates, invoices and billing dates
 * are not touched.
 */
export async function assignDeviceToCanonicalService(input: {
  subscriptionItemId: string;
  deviceId: string;
  assignedOn: string;
}): Promise<{ assignmentId: string; deviceId: string; simCardId: string | null }> {
  const assignedOn = commercialDate(input.assignedOn, "assignedOn");
  return prisma.$transaction(async (tx) => {
    const item = await tx.subscriptionItem.findUnique({
      where: { id: input.subscriptionItemId },
      select: { id: true, status: true, customerSubscriptionId: true },
    });
    if (!item) validation("ITEM_NOT_FOUND", "Subscription item not found.");
    if (["ended", "canceled"].includes(item.status)) {
      validation("ITEM_CLOSED", "A closed service cannot receive a tracker.");
    }
    const subscription = await requireEditableSubscription(tx, item.customerSubscriptionId);
    if (subscription.lifecycleStatus && ["ended", "canceled"].includes(subscription.lifecycleStatus)) {
      validation("SUBSCRIPTION_CLOSED", "A closed subscription cannot receive a tracker.");
    }
    const current = await tx.serviceAssignment.findFirst({
      where: { subscriptionItemId: item.id, ...openAssignmentOnItem },
      select: { id: true },
    });
    if (current) {
      validation("ASSIGNMENT_CONFLICT", "This service already has a tracker. Replace it instead.");
    }

    const existing = await tx.serviceAssignment.findFirst({
      where: { deviceId: input.deviceId, ...openAssignmentOnItem },
      select: { id: true, startDate: true },
    });
    const assignmentId = await createAssignmentForAvailableDeviceInTransaction(tx, {
      customerId: subscription.customerId,
      deviceId: input.deviceId,
      startDate: assignedOn,
      nextDueDate: subscription.nextBillingDate,
      intervalMonths: subscription.billingIntervalMonths,
    });
    await tx.serviceAssignment.update({
      where: { id: assignmentId },
      data: {
        subscriptionItemId: item.id,
        // A brand-new installation is dated today (or the date staff chose). An existing
        // installation keeps the date it was already installed.
        ...(existing?.startDate ? {} : { startDate: assignedOn }),
      },
    });
    const linked = await tx.serviceAssignment.findUnique({
      where: { id: assignmentId },
      select: { deviceId: true, simCardId: true },
    });
    return {
      assignmentId,
      deviceId: linked?.deviceId ?? input.deviceId,
      simCardId: linked?.simCardId ?? null,
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

async function moveOpenAssignmentsToSuccessor(
  tx: Prisma.TransactionClient,
  sourceItemId: string,
  successorItemId: string,
  alignment: { intervalMonths: number; nextDueDate: Date | null },
): Promise<number> {
  const dest = await tx.subscriptionItem.findUnique({
    where: { id: successorItemId },
    select: { customerSubscription: { select: { customerId: true } } },
  });
  if (!dest) validation("ITEM_NOT_FOUND", "Successor subscription item not found.");
  const result = await tx.serviceAssignment.updateMany({
    where: {
      subscriptionItemId: sourceItemId,
      ...openAssignmentOnItem,
    },
    data: {
      subscriptionItemId: successorItemId,
      customerId: dest.customerSubscription.customerId,
      intervalMonths: alignment.intervalMonths,
      nextDueDate: alignment.nextDueDate,
    },
  });
  return result.count;
}

/**
 * After a transfer that left the tracker on the predecessor, bring the open
 * device (and the SIM on that assignment) onto the successor service.
 */
export async function adoptPredecessorHardware(input: {
  successorItemId: string;
}): Promise<{ deviceId: string | null; simCardId: string | null }> {
  return prisma.$transaction(async (tx) => {
    const successor = await tx.subscriptionItem.findUnique({
      where: { id: input.successorItemId },
      select: {
        id: true,
        status: true,
        predecessorItemId: true,
        customerSubscriptionId: true,
      },
    });
    if (!successor) validation("ITEM_NOT_FOUND", "Subscription item not found.");
    if (["ended", "canceled"].includes(successor.status)) {
      validation("ITEM_CLOSED", "A closed item cannot receive hardware.");
    }
    if (!successor.predecessorItemId) {
      validation("NO_PREDECESSOR", "This service was not transferred from another agreement.");
    }
    const target = await requireEditableSubscription(tx, successor.customerSubscriptionId);
    const fields = requireCanonicalCommercialFields(target);
    const alreadyOpen = await tx.serviceAssignment.findFirst({
      where: { subscriptionItemId: successor.id, ...openAssignmentOnItem },
      select: { id: true },
    });
    if (alreadyOpen) validation("ASSIGNMENT_CONFLICT", "This service already has a tracker.");
    const moved = await moveOpenAssignmentsToSuccessor(
      tx,
      successor.predecessorItemId,
      successor.id,
      { intervalMonths: fields.billingIntervalMonths, nextDueDate: fields.nextBillingDate },
    );
    if (moved === 0) {
      validation("ASSIGNMENT_NOT_FOUND", "The previous service has no open tracker to bring across.");
    }
    const assignment = await tx.serviceAssignment.findFirst({
      where: { subscriptionItemId: successor.id, ...openAssignmentOnItem },
      select: { deviceId: true, simCardId: true },
    });
    return { deviceId: assignment?.deviceId ?? null, simCardId: assignment?.simCardId ?? null };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

type TransferSubscriptionItemInput = {
  sourceSubscriptionItemId: string;
  targetSubscriptionId: string;
  transferDate: string;
  label?: string | null;
  agreedAmountPerCycle?: ExactMoneyInput | null;
  rateClassification?: SubscriptionRateClassification;
  changeReason?: string | null;
  successorAssignmentId?: string | null;
  createdById?: string | null;
  /** Same-customer transfers stay the default. Cross-customer is the dedicated staff path. */
  allowCrossCustomer?: boolean;
  /** Recreate may close an already-invoiced service without moving its billing start. */
  recreateClose?: boolean;
};

async function transferSubscriptionItemInTransaction(
  tx: Prisma.TransactionClient,
  input: TransferSubscriptionItemInput,
): Promise<string> {
  const transferDate = commercialDate(input.transferDate, "transferDate");
    const source = await tx.subscriptionItem.findUnique({
      where: { id: input.sourceSubscriptionItemId },
      include: {
        rates: { orderBy: { effectiveFrom: "asc" } },
        successorItem: { select: { id: true } },
        _count: { select: { invoiceSnapshots: true } },
      },
    });
    if (!source) validation("ITEM_NOT_FOUND", "Source subscription item not found.");
    if (source.successorItem) validation("ITEM_ALREADY_TRANSFERRED", "Item already has a successor.");
    if (["ended", "canceled"].includes(source.status)) {
      validation("ITEM_CLOSED", "A closed item cannot be transferred.");
    }

    const sourceSubscription = await requireEditableSubscription(tx, source.customerSubscriptionId);
    const targetSubscription = await requireEditableSubscription(tx, input.targetSubscriptionId);
    if (sourceSubscription.id === targetSubscription.id) {
      validation("INVALID_TRANSFER", "Source and target subscriptions must be different.");
    }
    if (sourceSubscription.customerId !== targetSubscription.customerId) {
      if (!input.allowCrossCustomer) {
        validation("CROSS_CUSTOMER_TRANSFER", "Subscriptions in a transfer must share one customer.");
      }
      if (targetSubscription.collectionMethod === "stripe_autocharge") {
        validation(
          "STRIPE_DESTINATION",
          "The destination agreement bills by card. Choose a recurring-invoice agreement, or create a new one.",
        );
      }
    }
    const targetFields = requireCanonicalCommercialFields(targetSubscription);
    const transferMode = input.recreateClose
      ? recreateItemCloseMode({
        boundaryDate: transferDate,
        billingEffectiveFrom: source.billingEffectiveFrom,
        hasInvoiceSnapshots: source._count.invoiceSnapshots > 0,
      })
      : subscriptionItemTransferMode({
        transferDate,
        billingEffectiveFrom: source.billingEffectiveFrom,
        hasInvoiceSnapshots: source._count.invoiceSnapshots > 0,
      });
    if (transferMode === "end_billing_period" && source.rates.some((rate) => rate.effectiveFrom >= transferDate)) {
      validation("FUTURE_RATE_CONFLICT", "Future source rates must be resolved before transfer.");
    }
    if (input.successorAssignmentId) {
      await validateAssignmentForItem(
        tx,
        input.successorAssignmentId,
        targetSubscription.customerId,
      );
    }

    const successorBillingEffectiveFrom = recurringEffectiveDate(
      targetSubscription,
      input.transferDate,
      null,
    );
    const amount = input.agreedAmountPerCycle == null
      ? targetFields.agreedAmountPerCycle
      : exactCycleAmount(input.agreedAmountPerCycle);
    const successor = await tx.subscriptionItem.create({
      data: {
        customerSubscriptionId: targetSubscription.id,
        predecessorItemId: source.id,
        label: cleanOptionalText(input.label) ?? source.label,
        notes: source.notes,
        status: itemStatusForSubscription(targetFields.lifecycleStatus),
        serviceActivatedDate: transferDate,
        billingEffectiveFrom: successorBillingEffectiveFrom,
        rates: {
          create: {
            billingIntervalMonths: targetFields.billingIntervalMonths,
            agreedAmountPerCycle: amount,
            currency: targetFields.currency,
            effectiveFrom: transferDate,
            classification: input.rateClassification ?? "negotiated",
            changeReason: cleanOptionalText(input.changeReason) ?? "Subscription transfer",
            createdById: input.createdById ?? null,
          },
        },
      },
      select: { id: true },
    });

    if (transferMode !== "close_keeping_invoices") {
      await tx.subscriptionItemRate.updateMany({
        where: {
          subscriptionItemId: source.id,
          effectiveFrom: { lt: transferDate },
          OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: transferDate } }],
        },
        data: { effectiveUntil: transferDate },
      });
    }
    await tx.subscriptionItem.update({
      where: { id: source.id },
      data: transferMode === "cancel_unbilled"
        ? { status: "canceled", endedAt: new Date() }
        : transferMode === "close_keeping_invoices"
          ? { status: "ended", endedAt: new Date() }
          : {
            billingEffectiveUntil: transferDate,
            status: "ended",
            endedAt: new Date(),
          },
    });
    await moveOpenAssignmentsToSuccessor(
      tx,
      source.id,
      successor.id,
      { intervalMonths: targetFields.billingIntervalMonths, nextDueDate: targetFields.nextBillingDate },
    );
    if (input.successorAssignmentId) {
      await tx.serviceAssignment.update({
        where: { id: input.successorAssignmentId },
        data: { subscriptionItemId: successor.id, startDate: transferDate },
      });
    }
    await syncCanonicalScheduleLines(tx, sourceSubscription.id);
    await syncCanonicalScheduleLines(tx, targetSubscription.id);
    await retireEmptiedSubscriptionInTransaction(tx, sourceSubscription);
    return successor.id;
}

export async function transferSubscriptionItem(input: TransferSubscriptionItemInput): Promise<string> {
  return prisma.$transaction(
    (tx) => transferSubscriptionItemInTransaction(tx, input),
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export type RetargetCanonicalSubscriptionTermResult = {
  targetSubscriptionId: string;
  successorItemIds: string[];
  voidedInvoiceIds: string[];
};

/**
 * Creates a same-customer agreement at a new cadence, moves every live service onto it,
 * optionally voids source cycle invoices, and retires the emptied source. Does not contact
 * Stripe or notify the customer; pay-now Checkout is a separate step on the new agreement.
 */
export async function retargetCanonicalSubscriptionTerm(input: {
  plan: TermRetargetPlan;
  createdById?: string | null;
}): Promise<RetargetCanonicalSubscriptionTermResult> {
  return prisma.$transaction(async (tx) => {
    const source = await requireEditableSubscription(tx, input.plan.sourceId);
    if (source.customerId !== input.plan.customerId) {
      validation("CUSTOMER_MISMATCH", "This agreement no longer belongs to the expected customer.");
    }
    if (source.lifecycleStatus !== "pending_activation" && source.lifecycleStatus !== "active") {
      validation("NOT_ELIGIBLE", "Only a pending or active agreement can change term.");
    }
    if (source.collectionMethod !== "manual_invoice") {
      validation("NOT_ELIGIBLE", "Only a recurring-invoice agreement can change term here.");
    }
    const dates = assertSubscriptionDates({
      commercialStartDate: input.plan.firstChargeDate,
      billingAnchorDate: input.plan.firstChargeDate,
      nextBillingDate: input.plan.firstChargeDate,
    });
    const cycleTotal = exactCycleAmount(input.plan.cycleTotal, "cycleTotal");
    const destination = await tx.customerSubscription.create({
      data: {
        customerId: source.customerId,
        name: input.plan.destinationName,
        collectionMethod: "manual_invoice",
        lifecycleStatus: "pending_activation",
        collectionHealth: "not_started",
        billingIntervalMonths: input.plan.targetIntervalMonths,
        currency: source.currency ?? input.plan.currency,
        agreedAmountPerCycle: cycleTotal,
        commercialStartDate: dates.commercialStartDate,
        billingAnchorDate: dates.billingAnchorDate,
        nextBillingDate: dates.nextBillingDate,
        gracePeriodDays: canonicalGracePeriodDays(source.gracePeriodDays),
        controlMode: "canonical",
        status: "pending_payment",
        planTermMonths: input.plan.targetIntervalMonths,
      },
      select: { id: true },
    });

    const successorItemIds: string[] = [];
    for (const service of input.plan.services) {
      const successorId = await transferSubscriptionItemInTransaction(tx, {
        sourceSubscriptionItemId: service.sourceItemId,
        targetSubscriptionId: destination.id,
        transferDate: input.plan.transferDate,
        agreedAmountPerCycle: service.agreedAmountPerCycle,
        rateClassification: "negotiated",
        changeReason: `Term change to ${input.plan.targetIntervalMonths}-month cycle`,
        createdById: input.createdById ?? null,
      });
      successorItemIds.push(successorId);
    }

    const voidedInvoiceIds: string[] = [];
    if (input.plan.voidInvoiceIds.length) {
      const invoices = await tx.invoice.findMany({
        where: {
          id: { in: input.plan.voidInvoiceIds },
          customerSubscriptionId: source.id,
          status: { in: ["open", "overdue"] },
          archivedAt: null,
        },
        select: { id: true },
      });
      if (invoices.length !== input.plan.voidInvoiceIds.length) {
        validation("INVOICE_STATE_CHANGED", "An open invoice changed before it could be voided. Reload and try again.");
      }
      const now = new Date();
      await tx.invoice.updateMany({
        where: { id: { in: invoices.map((invoice) => invoice.id) } },
        data: { status: "void", voidedAt: now },
      });
      voidedInvoiceIds.push(...invoices.map((invoice) => invoice.id));
    }

    return {
      targetSubscriptionId: destination.id,
      successorItemIds,
      voidedInvoiceIds,
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export type RecreateCanonicalSubscriptionInput = {
  sourceSubscriptionId: string;
  /** Stripe statuses just read for each open provider link. Empty when Stripe has no subscription. */
  stripeStatuses: string[];
  name: string;
  reference?: string | null;
  billingIntervalMonths: number;
  collectionMethod: SubscriptionCollectionMethod;
  currency: string;
  gracePeriodDays?: number | null;
  commercialStartDate: string;
  billingAnchorDate: string;
  nextBillingDate: string;
  renewalAlignment: "new_cycle" | "align_to_renewal";
  creationKey: string;
  authorizedById?: string | null;
  services: {
    sourceItemId: string | null;
    label: string;
    agreedAmountPerCycle: string;
    rateClassification: SubscriptionRateClassification;
    deviceId?: string | null;
    serviceAssignmentId?: string | null;
    initialAdjustment?: {
      method: SubscriptionProrationMethod;
      manualAmount?: string | null;
      reason?: string | null;
    } | null;
  }[];
};

/**
 * Copies an agreement into a new draft, moves the trackers it kept, ends the services
 * that were removed, and retires the source. Does not charge the customer or call Stripe.
 * Caller must pass Stripe statuses read immediately beforehand.
 */
export async function recreateCanonicalSubscription(
  input: RecreateCanonicalSubscriptionInput,
): Promise<{ customerId: string; subscriptionId: string; reused: boolean }> {
  const blocker = recreateStripeBlocker(input.stripeStatuses);
  if (blocker) validation("STRIPE_STILL_COLLECTING", blocker);
  const name = cleanRequiredText(input.name, "name");
  const billingIntervalMonths = canonicalBillingInterval(input.billingIntervalMonths);
  const currency = normalizeCurrency(input.currency);
  const gracePeriodDays = canonicalGracePeriodDays(input.gracePeriodDays);
  const dates = assertSubscriptionDates({
    commercialStartDate: input.commercialStartDate,
    billingAnchorDate: input.billingAnchorDate,
    nextBillingDate: input.nextBillingDate,
  });
  const creationKey = cleanRequiredText(input.creationKey, "creationKey");
  if (!input.services.length) validation("SUBSCRIPTION_HAS_NO_ITEMS", "Keep at least one tracking service.");
  const aligned = input.renewalAlignment === "align_to_renewal";
  if (aligned && dates.nextBillingDate <= dates.commercialStartDate) {
    validation("ALIGNED_RENEWAL_NOT_AFTER_START", "The aligned renewal date must be after the service start date.");
  }

  const existing = await prisma.customerSubscription.findUnique({
    where: { creationKey },
    select: { id: true, customerId: true },
  });
  if (existing) return { customerId: existing.customerId, subscriptionId: existing.id, reused: true };

  const run = (): Promise<{ customerId: string; subscriptionId: string; reused: boolean }> => prisma.$transaction(async (tx) => {
    const again = await tx.customerSubscription.findUnique({
      where: { creationKey },
      select: { id: true, customerId: true },
    });
    if (again) return { customerId: again.customerId, subscriptionId: again.id, reused: true };

    await tx.$queryRaw`SELECT "id" FROM "CustomerSubscription" WHERE "id" = ${input.sourceSubscriptionId} FOR UPDATE`;
    const source = await tx.customerSubscription.findUnique({
      where: { id: input.sourceSubscriptionId },
      select: {
        id: true,
        customerId: true,
        controlMode: true,
        lifecycleStatus: true,
        currency: true,
      },
    });
    if (!source) validation("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
    if (source.controlMode !== "canonical") {
      validation("SUBSCRIPTION_NOT_EDITABLE", "Only a canonical subscription can be recreated.");
    }
    if (!source.lifecycleStatus || ["ended"].includes(source.lifecycleStatus)) {
      validation("NOT_ELIGIBLE", "This agreement is already closed.");
    }
    if (source.currency && source.currency !== currency) {
      validation("CURRENCY_MISMATCH", "Keep this agreement's currency.");
    }

    const liveItems = await tx.subscriptionItem.findMany({
      where: { customerSubscriptionId: source.id, status: { notIn: ["ended", "canceled"] } },
      select: { id: true },
      orderBy: { id: "asc" },
    });
    const keptIds = input.services.map((service) => service.sourceItemId).filter((id): id is string => Boolean(id));
    const partition = partitionRecreateServices(liveItems.map((item) => item.id), keptIds);
    const cycleTotal = input.services.reduce(
      (sum, service) => sum.plus(exactCycleAmount(service.agreedAmountPerCycle)),
      new Prisma.Decimal(0),
    );

    const destination = await tx.customerSubscription.create({
      data: {
        customerId: source.customerId,
        name,
        reference: cleanOptionalText(input.reference),
        collectionMethod: input.collectionMethod,
        lifecycleStatus: "draft",
        collectionHealth: "not_started",
        billingIntervalMonths,
        currency,
        agreedAmountPerCycle: cycleTotal,
        commercialStartDate: dates.commercialStartDate,
        billingAnchorDate: dates.billingAnchorDate,
        nextBillingDate: dates.nextBillingDate,
        gracePeriodDays,
        controlMode: "canonical",
        status: "pending_payment",
        planTermMonths: billingIntervalMonths,
        creationKey,
      },
      select: { id: true },
    });

    const transferDate = commercialDateString(dates.commercialStartDate);
    for (const sourceItemId of partition.dropped) {
      const ended = await scheduleSubscriptionItemEndInTransaction(tx, {
        subscriptionItemId: sourceItemId,
        effectiveUntil: transferDate,
        recreateClose: true,
      });
      if (ended.mode === "end_billing_period") {
        await tx.subscriptionItem.update({
          where: { id: sourceItemId },
          data: { status: "ended", endedAt: new Date() },
        });
      }
    }

    for (const service of input.services) {
      if (!service.sourceItemId) continue;
      const successorId = await transferSubscriptionItemInTransaction(tx, {
        sourceSubscriptionItemId: service.sourceItemId,
        targetSubscriptionId: destination.id,
        transferDate,
        label: service.label,
        agreedAmountPerCycle: service.agreedAmountPerCycle,
        rateClassification: service.rateClassification,
        changeReason: "Subscription recreated",
        createdById: input.authorizedById ?? null,
        recreateClose: true,
      });
      if (aligned && service.initialAdjustment) {
        const proration = computeProration({
          startDate: transferDate,
          renewalDate: commercialDateString(dates.nextBillingDate),
          billingIntervalMonths,
          cycleAmount: exactCycleAmount(service.agreedAmountPerCycle).toFixed(2),
          currency,
          method: service.initialAdjustment.method,
          manualAmount: service.initialAdjustment.manualAmount ?? null,
          reason: service.initialAdjustment.reason ?? null,
        });
        if (proration.amountCents > 0) {
          await recordInitialAdjustment(tx, successorId, proration, input.authorizedById ?? null);
        }
      }
    }

    for (const [index, service] of input.services.entries()) {
      if (service.sourceItemId) continue;
      let serviceAssignmentId = cleanOptionalText(service.serviceAssignmentId);
      if (service.deviceId && serviceAssignmentId) {
        validation("HARDWARE_CHOICE_CONFLICT", "Choose either an available device or an existing assignment for a service, not both.");
      }
      if (service.deviceId) {
        serviceAssignmentId = await createAssignmentForAvailableDeviceInTransaction(tx, {
          customerId: source.customerId,
          deviceId: service.deviceId,
          startDate: dates.commercialStartDate,
          nextDueDate: dates.nextBillingDate,
          intervalMonths: billingIntervalMonths,
        });
      }
      const itemId = await addBillableServiceInTransaction(tx, destination.id, {
        label: service.label || `Tracking service ${index + 1}`,
        agreedAmountPerCycle: service.agreedAmountPerCycle,
        rateClassification: service.rateClassification,
        rateChangeReason: "Added while recreating a subscription",
        serviceAssignmentId,
        serviceActivatedDate: transferDate,
        billingEffectiveFrom: commercialDateString(aligned ? dates.nextBillingDate : dates.commercialStartDate),
        createdById: input.authorizedById ?? null,
      });
      if (aligned && service.initialAdjustment) {
        const proration = computeProration({
          startDate: transferDate,
          renewalDate: commercialDateString(dates.nextBillingDate),
          billingIntervalMonths,
          cycleAmount: exactCycleAmount(service.agreedAmountPerCycle).toFixed(2),
          currency,
          method: service.initialAdjustment.method,
          manualAmount: service.initialAdjustment.manualAmount ?? null,
          reason: service.initialAdjustment.reason ?? null,
        });
        if (proration.amountCents > 0) {
          await recordInitialAdjustment(tx, itemId, proration, input.authorizedById ?? null);
        }
      }
    }

    await closeRecreatedSource(tx, source.id, source.lifecycleStatus);
    return { customerId: source.customerId, subscriptionId: destination.id, reused: false };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  try {
    return await run();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const winner = await prisma.customerSubscription.findUnique({
        where: { creationKey },
        select: { id: true, customerId: true },
      });
      if (winner) return { customerId: winner.customerId, subscriptionId: winner.id, reused: true };
    }
    throw error;
  }
}

async function closeRecreatedSource(
  tx: Prisma.TransactionClient,
  sourceId: string,
  lifecycleStatus: SubscriptionLifecycleStatus | null,
): Promise<void> {
  const live = await tx.subscriptionItem.count({
    where: { customerSubscriptionId: sourceId, status: { notIn: ["ended", "canceled"] } },
  });
  if (live > 0) {
    validation("SOURCE_STILL_HAS_SERVICES", "Every service on the old agreement has to move or end before it can close.");
  }
  await tx.recurringInvoiceSchedule.updateMany({
    where: { customerSubscriptionId: sourceId, status: { in: ["active", "paused"] } },
    data: { status: "ended" },
  });
  if (lifecycleStatus === "draft") {
    await tx.customerSubscription.update({
      where: { id: sourceId },
      data: { lifecycleStatus: "canceled" },
    });
  } else if (lifecycleStatus && ["pending_activation", "active", "paused"].includes(lifecycleStatus)) {
    await tx.customerSubscription.update({
      where: { id: sourceId },
      data: { lifecycleStatus: "ended" },
    });
  }
  await tx.subscriptionProviderLink.updateMany({
    where: { customerSubscriptionId: sourceId, provider: "stripe", endedAt: null },
    data: { endedAt: new Date() },
  });
  await tx.subscriptionCollectionProgram.updateMany({
    where: { customerSubscriptionId: sourceId, status: "armed" },
    data: { status: "canceled", canceledAt: new Date() },
  });
  await tx.billingOperation.updateMany({
    where: {
      customerSubscriptionId: sourceId,
      status: { in: ["pending", "in_progress", "retry_required"] },
    },
    data: {
      status: "failed",
      activeKey: null,
      failureCode: "REPLACED",
      failureMessage: "Replaced by a recreated subscription.",
    },
  });
}

export type TransferSubscriptionItemToCustomerInput = {
  sourceSubscriptionItemId: string;
  transferDate: string;
  agreedAmountPerCycle?: ExactMoneyInput | null;
  rateClassification?: SubscriptionRateClassification;
  changeReason?: string | null;
  createdById?: string | null;
  destination:
    | {
      mode: "existing_agreement";
      customerId: string;
      targetSubscriptionId: string;
    }
    | {
      mode: "new_agreement";
      customerId?: string | null;
      newCustomer?: CanonicalOnboardingCustomerInput | null;
      name: string;
      billingIntervalMonths: number;
      commercialStartDate: string;
      nextBillingDate: string;
    };
};

export type TransferSubscriptionItemToCustomerResult = {
  successorItemId: string;
  targetSubscriptionId: string;
  destinationCustomerId: string;
};

async function resolveDestinationCustomerId(
  tx: Prisma.TransactionClient,
  input: TransferSubscriptionItemToCustomerInput["destination"],
  sourceCustomerId: string,
): Promise<string> {
  if (input.mode === "existing_agreement") {
    const customerId = cleanRequiredText(input.customerId, "customerId");
    if (customerId === sourceCustomerId) {
      validation(
        "SAME_CUSTOMER_TRANSFER",
        "Choose a different customer. To move this service between this customer’s agreements, use Transfer to another subscription.",
      );
    }
    const customer = await tx.customer.findUnique({
      where: { id: customerId },
      select: { id: true, archivedAt: true },
    });
    if (!customer) validation("CUSTOMER_NOT_FOUND", "The selected customer no longer exists.");
    if (customer.archivedAt) validation("CUSTOMER_ARCHIVED", "Restore the selected customer before transferring a service.");
    return customer.id;
  }

  const existingId = cleanOptionalText(input.customerId);
  if (existingId) {
    if (existingId === sourceCustomerId) {
      validation(
        "SAME_CUSTOMER_TRANSFER",
        "Choose a different customer. To move this service between this customer’s agreements, use Transfer to another subscription.",
      );
    }
    const customer = await tx.customer.findUnique({
      where: { id: existingId },
      select: { id: true, archivedAt: true },
    });
    if (!customer) validation("CUSTOMER_NOT_FOUND", "The selected customer no longer exists.");
    if (customer.archivedAt) validation("CUSTOMER_ARCHIVED", "Restore the selected customer before transferring a service.");
    return customer.id;
  }

  const created = input.newCustomer ?? {};
  const company = cleanOptionalText(created.company);
  const firstName = cleanOptionalText(created.firstName);
  const lastName = cleanOptionalText(created.lastName);
  if (!company && !(firstName && lastName)) {
    validation("CUSTOMER_NAME_REQUIRED", "Enter a company name, or both a first and last name.");
  }
  const email = cleanOptionalText(created.email);
  if (email) {
    const duplicate = await tx.customer.findFirst({ where: { email }, select: { id: true } });
    if (duplicate) validation("DUPLICATE_CUSTOMER", "A customer already uses this email. Select the existing customer instead.");
  }
  const customer = await tx.customer.create({
    data: {
      company,
      firstName,
      lastName,
      email,
      phone: cleanOptionalText(created.phone),
    },
    select: { id: true },
  });
  return customer.id;
}

async function createDestinationAgreementInTransaction(
  tx: Prisma.TransactionClient,
  input: Extract<TransferSubscriptionItemToCustomerInput["destination"], { mode: "new_agreement" }>,
  source: EditableSubscription,
  destCustomerId: string,
  agreedAmountPerCycle: Prisma.Decimal,
): Promise<string> {
  const billingIntervalMonths = canonicalBillingInterval(input.billingIntervalMonths);
  const dates = assertSubscriptionDates({
    commercialStartDate: input.commercialStartDate,
    billingAnchorDate: input.commercialStartDate,
    nextBillingDate: input.nextBillingDate,
  });
  const subscription = await tx.customerSubscription.create({
    data: {
      customerId: destCustomerId,
      name: cleanRequiredText(input.name, "name"),
      collectionMethod: "manual_invoice",
      lifecycleStatus: "draft",
      collectionHealth: "not_started",
      billingIntervalMonths,
      currency: source.currency ?? "XCD",
      agreedAmountPerCycle,
      commercialStartDate: dates.commercialStartDate,
      billingAnchorDate: dates.billingAnchorDate,
      nextBillingDate: dates.nextBillingDate,
      gracePeriodDays: canonicalGracePeriodDays(source.gracePeriodDays),
      controlMode: "canonical",
      status: "pending_payment",
      planTermMonths: billingIntervalMonths,
    },
    select: { id: true },
  });
  return subscription.id;
}

/**
 * Moves one live service onto another customer. History stays on the source. The tracker
 * assignment is re-owned by the destination customer. A new destination agreement is a
 * canonical draft (empty ledger) so staff can still correct dates and prices; an existing
 * destination agreement receives the successor on its next renewal.
 */
export async function transferSubscriptionItemToCustomer(
  input: TransferSubscriptionItemToCustomerInput,
): Promise<TransferSubscriptionItemToCustomerResult> {
  return prisma.$transaction(async (tx) => {
    const sourceItem = await tx.subscriptionItem.findUnique({
      where: { id: input.sourceSubscriptionItemId },
      select: { customerSubscriptionId: true },
    });
    if (!sourceItem) validation("ITEM_NOT_FOUND", "Source subscription item not found.");
    const sourceSubscription = await requireEditableSubscription(tx, sourceItem.customerSubscriptionId);
    const destinationCustomerId = await resolveDestinationCustomerId(
      tx,
      input.destination,
      sourceSubscription.customerId,
    );

    let targetSubscriptionId: string;
    if (input.destination.mode === "existing_agreement") {
      targetSubscriptionId = cleanRequiredText(input.destination.targetSubscriptionId, "targetSubscriptionId");
      const target = await requireEditableSubscription(tx, targetSubscriptionId);
      if (target.customerId !== destinationCustomerId) {
        validation("INVALID_TRANSFER", "The destination agreement must belong to the selected customer.");
      }
    } else {
      const amount = exactCycleAmount(input.agreedAmountPerCycle ?? sourceSubscription.agreedAmountPerCycle ?? "0");
      targetSubscriptionId = await createDestinationAgreementInTransaction(
        tx,
        input.destination,
        sourceSubscription,
        destinationCustomerId,
        amount,
      );
    }

    if (input.destination.mode === "existing_agreement") {
      const dest = await tx.customerSubscription.findUnique({
        where: { id: targetSubscriptionId },
        select: {
          controlMode: true,
          lifecycleStatus: true,
          collectionMethod: true,
          canonicalMigrationLedger: { select: { id: true } },
        },
      });
      if (!dest) validation("SUBSCRIPTION_NOT_FOUND", "Destination subscription not found.");
      if (dest.controlMode !== "canonical") {
        validation("SUBSCRIPTION_NOT_EDITABLE", "Only canonical agreements can receive a transferred service.");
      }
      if (!dest.lifecycleStatus || !["draft", "pending_activation", "active", "paused"].includes(dest.lifecycleStatus)) {
        validation("SUBSCRIPTION_NOT_EDITABLE", "The destination agreement is not open to receive a service.");
      }
      if (dest.canonicalMigrationLedger) {
        validation("SUBSCRIPTION_NOT_EDITABLE", "A migration-linked agreement cannot receive a transferred service.");
      }
    }

    const successorItemId = await transferSubscriptionItemInTransaction(tx, {
      sourceSubscriptionItemId: input.sourceSubscriptionItemId,
      targetSubscriptionId,
      transferDate: input.transferDate,
      agreedAmountPerCycle: input.agreedAmountPerCycle,
      rateClassification: input.rateClassification,
      changeReason: input.changeReason,
      createdById: input.createdById,
      allowCrossCustomer: true,
    });
    return { successorItemId, targetSubscriptionId, destinationCustomerId };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

const RETIREABLE_EMPTY_LIFECYCLES = ["pending_activation", "active", "paused"] as const;

/**
 * Close a canonical subscription that no longer has any live services (for example after
 * its last vehicle was transferred). Ends open recurring schedules so it cannot invoice.
 * Drafts being set up are left alone.
 */
async function retireEmptiedSubscriptionInTransaction(
  tx: Prisma.TransactionClient,
  subscription: Pick<EditableSubscription, "id" | "lifecycleStatus">,
): Promise<boolean> {
  if (!subscription.lifecycleStatus || !(RETIREABLE_EMPTY_LIFECYCLES as readonly string[]).includes(subscription.lifecycleStatus)) {
    return false;
  }
  const live = await tx.subscriptionItem.count({
    where: {
      customerSubscriptionId: subscription.id,
      status: { notIn: ["ended", "canceled"] },
    },
  });
  if (live > 0) return false;
  await tx.recurringInvoiceSchedule.updateMany({
    where: { customerSubscriptionId: subscription.id, status: { in: ["active", "paused"] } },
    data: { status: "ended" },
  });
  await tx.customerSubscription.update({
    where: { id: subscription.id },
    data: { lifecycleStatus: "ended" },
  });
  return true;
}

/** Ends every emptied live canonical subscription for a customer (0 live services). */
export async function retireEmptiedCanonicalSubscriptions(input: {
  customerId: string;
}): Promise<{ retiredIds: string[] }> {
  return prisma.$transaction(async (tx) => {
    const subscriptions = await tx.customerSubscription.findMany({
      where: {
        customerId: input.customerId,
        controlMode: "canonical",
        lifecycleStatus: { in: [...RETIREABLE_EMPTY_LIFECYCLES] },
      },
      select: { id: true, lifecycleStatus: true },
    });
    const retiredIds: string[] = [];
    for (const subscription of subscriptions) {
      if (await retireEmptiedSubscriptionInTransaction(tx, subscription)) retiredIds.push(subscription.id);
    }
    if (!retiredIds.length) {
      validation("NOTHING_TO_RETIRE", "There are no empty agreements to close.");
    }
    return { retiredIds };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function transitionCanonicalSubscriptionLifecycle(
  subscriptionId: string,
  target: SubscriptionLifecycleStatus,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const editable = await requireEditableSubscription(tx, subscriptionId);
    if (!editable.lifecycleStatus) {
      validation("SUBSCRIPTION_NOT_CANONICAL", "Subscription has no canonical lifecycle.");
    }
    assertLifecycleTransition(editable.lifecycleStatus, target);

    if (target === "pending_activation" || target === "active") {
      const fields = requireCanonicalCommercialFields(editable);
      const items = await tx.subscriptionItem.findMany({
        where: {
          customerSubscriptionId: subscriptionId,
          status: { notIn: ["ended", "canceled"] },
        },
        include: { rates: true },
      });
      if (!items.length) {
        validation("SUBSCRIPTION_HAS_NO_ITEMS", "Activation requires at least one billable service.");
      }
      if (target === "active") {
        for (const item of items) {
          if (!item.serviceActivatedDate || !item.billingEffectiveFrom) {
            validation(
              "INCOMPLETE_ITEM",
              "Every active service needs activation and billing-effective dates.",
            );
          }
          const matchingRate = item.rates.some((rate) =>
            rate.billingIntervalMonths === fields.billingIntervalMonths
            && normalizeCurrency(rate.currency) === fields.currency,
          );
          if (!matchingRate) {
            validation("ITEM_RATE_MISSING", "Every active service needs an agreed cycle rate.");
          }
        }
      }
    }

    await tx.customerSubscription.update({
      where: { id: subscriptionId },
      data: { lifecycleStatus: target },
    });
    if (target === "paused") {
      await tx.recurringInvoiceSchedule.updateMany({
        where: { customerSubscriptionId: subscriptionId, status: "active" },
        data: { status: "paused" },
      });
    }
    if (target === "active") {
      await tx.recurringInvoiceSchedule.updateMany({
        where: { customerSubscriptionId: subscriptionId, status: "paused" },
        data: { status: "active" },
      });
    }
    if (target === "canceled" || target === "ended") {
      await tx.recurringInvoiceSchedule.updateMany({
        where: { customerSubscriptionId: subscriptionId, status: { in: ["active", "paused"] } },
        data: { status: "ended" },
      });
      await tx.subscriptionItem.updateMany({
        where: { customerSubscriptionId: subscriptionId, status: { notIn: ["ended", "canceled"] } },
        data: { status: target === "canceled" ? "canceled" : "ended", endedAt: new Date() },
      });
    }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function deleteUnbilledDraftSubscriptionItem(
  subscriptionItemId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const item = await tx.subscriptionItem.findUnique({
      where: { id: subscriptionItemId },
      include: {
        _count: { select: { invoiceSnapshots: true, serviceAssignments: true } },
        successorItem: { select: { id: true } },
      },
    });
    if (!item) validation("ITEM_NOT_FOUND", "Subscription item not found.");
    await requireEditableSubscription(tx, item.customerSubscriptionId);
    if (item.status !== "draft") {
      validation("ITEM_NOT_DRAFT", "Only an unbilled draft item can be deleted.");
    }
    if (item._count.invoiceSnapshots > 0) {
      validation("ITEM_HAS_FINANCIAL_HISTORY", "Items with financial history cannot be deleted.");
    }
    if (item._count.serviceAssignments > 0 || item.predecessorItemId || item.successorItem) {
      validation("ITEM_HAS_HISTORY", "Items with assignment or transfer history cannot be deleted.");
    }
    await tx.subscriptionItem.delete({ where: { id: item.id } });
  });
}
