import "server-only";

import type { ServiceAssignment } from "@prisma/client";

import { addCalendarMonths, formatAssignmentDateLabel } from "@/lib/domain/assignment-renewal";
import {
  CANONICAL_ASSIGNMENT_RENEWAL_ERROR,
  legacyRenewalAssignmentWhere,
  openAssignmentWhere,
  stripeTrackAssignmentWhere,
} from "@/lib/domain/service-assignment-queries";
import { supportedSubscriptionIntervalMonthsPhrase } from "@/lib/domain/canonical-subscription";
import { prisma } from "@/lib/db";
import { formatPlanTerm } from "@/lib/subscription-options/display";

import { recordOperationalEvent } from "./operational-event-service";

export type MarkAssignmentPaidSource = "manual" | "stripe";

export type MarkAssignmentPeriodPaidInput = {
  assignmentId: string;
  source: MarkAssignmentPaidSource;
  /** Stripe `in_…` or Invoiless invoice id — stored on assignment for idempotency / audit. */
  invoiceRef?: string | null;
  /** Manual only: set next due explicitly instead of advancing by billing term. */
  nextDueOverride?: Date | null;
  actorUserId?: string | null;
};

export type MarkAssignmentPeriodPaidResult =
  | {
      ok: true;
      assignmentId: string;
      customerId: string;
      deviceId: string;
      previousNextDue: Date | null;
      newNextDue: Date;
      alreadyRecorded: boolean;
      usedOverride: boolean;
    }
  | { ok: false; error: string };

/** Legacy renewal bookkeeping never targets an assignment owned by a canonical subscription service. */
function billableAssignmentWhereById(assignmentId: string) {
  return {
    id: assignmentId,
    ...legacyRenewalAssignmentWhere,
  };
}

/** Distinguishes "belongs to a canonical subscription" from a genuinely missing assignment. */
async function renewalAssignmentNotFoundError(assignmentId: string): Promise<string> {
  const canonical = await prisma.serviceAssignment.findFirst({
    where: { id: assignmentId, subscriptionItemId: { not: null } },
    select: { id: true },
  });
  return canonical ? CANONICAL_ASSIGNMENT_RENEWAL_ERROR : "Active assignment not found.";
}

function resolveAdvanceBaseDate(assignment: Pick<ServiceAssignment, "nextDueDate" | "startDate">): Date {
  if (assignment.nextDueDate) {
    return assignment.nextDueDate;
  }
  if (assignment.startDate) {
    return assignment.startDate;
  }
  const today = new Date();
  today.setUTCHours(12, 0, 0, 0);
  return today;
}

export function computeNextDueAfterPayment(
  assignment: Pick<ServiceAssignment, "nextDueDate" | "startDate" | "intervalMonths">,
): { baseDate: Date; newNextDue: Date } | { error: string } {
  const months = assignment.intervalMonths;
  if (months == null || !Number.isFinite(months) || months <= 0) {
    return { error: `Set a billing term (${supportedSubscriptionIntervalMonthsPhrase()}) on this assignment before marking paid.` };
  }
  const baseDate = resolveAdvanceBaseDate(assignment);
  return { baseDate, newNextDue: addCalendarMonths(baseDate, months) };
}

export function resolveNextDueAfterPayment(
  assignment: Pick<ServiceAssignment, "nextDueDate" | "startDate" | "intervalMonths">,
  nextDueOverride?: Date | null,
): { baseDate: Date; newNextDue: Date; usedOverride: boolean } | { error: string } {
  if (nextDueOverride) {
    const baseDate = resolveAdvanceBaseDate(assignment);
    return { baseDate, newNextDue: nextDueOverride, usedOverride: true };
  }
  const next = computeNextDueAfterPayment(assignment);
  if ("error" in next) {
    return next;
  }
  return { ...next, usedOverride: false };
}

async function markStripeAssignmentPeriodPaidAtomically(
  input: MarkAssignmentPeriodPaidInput,
  invoiceRef: string,
): Promise<MarkAssignmentPeriodPaidResult> {
  const committed = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "ServiceAssignment" WHERE "id" = ${input.assignmentId} FOR UPDATE
    `;
    if (!locked.length) return { result: { ok: false as const, error: "Active assignment not found." } };

    const assignment = await tx.serviceAssignment.findFirst({
      where: billableAssignmentWhereById(input.assignmentId),
      include: {
        device: { select: { id: true, imei: true, label: true } },
        customer: { select: { id: true, billingMode: true } },
      },
    });
    if (!assignment) return { result: { ok: false as const, error: "Active assignment not found." } };

    if (assignment.lastInvoiceId === invoiceRef) {
      const next = computeNextDueAfterPayment(assignment);
      if ("error" in next) return { result: { ok: false as const, error: next.error } };
      return {
        result: {
          ok: true as const,
          assignmentId: assignment.id,
          customerId: assignment.customerId,
          deviceId: assignment.deviceId,
          previousNextDue: assignment.nextDueDate,
          newNextDue: next.newNextDue,
          alreadyRecorded: true,
          usedOverride: false,
        },
      };
    }

    const next = resolveNextDueAfterPayment(assignment, input.nextDueOverride);
    if ("error" in next) return { result: { ok: false as const, error: next.error } };
    await tx.serviceAssignment.update({
      where: { id: assignment.id },
      data: {
        nextDueDate: next.newNextDue,
        status: "active",
        lastPaymentStatus: "paid (Stripe)",
        lastInvoiceId: invoiceRef,
        startDate: assignment.startDate ?? (assignment.nextDueDate ? null : next.baseDate),
      },
    });
    return {
      result: {
        ok: true as const,
        assignmentId: assignment.id,
        customerId: assignment.customerId,
        deviceId: assignment.deviceId,
        previousNextDue: assignment.nextDueDate,
        newNextDue: next.newNextDue,
        alreadyRecorded: false,
        usedOverride: next.usedOverride,
      },
      event: {
        deviceLabel: assignment.device.label?.trim()
          || assignment.device.imei
          || assignment.device.id.slice(0, 8),
        intervalMonths: assignment.intervalMonths,
      },
    };
  });

  if (committed.result.ok && !committed.result.alreadyRecorded && committed.event) {
    await recordOperationalEvent({
      category: "renewal.paid",
      summary: `Renewal marked paid â€” ${committed.event.deviceLabel}`,
      customerId: committed.result.customerId,
      actorUserId: input.actorUserId ?? undefined,
      payload: {
        assignmentId: committed.result.assignmentId,
        deviceId: committed.result.deviceId,
        source: "stripe",
        invoiceRef,
        intervalMonths: committed.event.intervalMonths,
        previousNextDue: committed.result.previousNextDue?.toISOString() ?? null,
        newNextDue: committed.result.newNextDue.toISOString(),
        nextDueOverride: committed.result.usedOverride,
        previousLabel: formatAssignmentDateLabel(committed.result.previousNextDue),
        newLabel: formatAssignmentDateLabel(committed.result.newNextDue),
        termLabel: committed.event.intervalMonths != null
          ? formatPlanTerm(committed.event.intervalMonths)
          : null,
      },
    });
  }
  return committed.result;
}

export async function markAssignmentPeriodPaid(
  input: MarkAssignmentPeriodPaidInput,
): Promise<MarkAssignmentPeriodPaidResult> {
  const invoiceRef = input.invoiceRef?.trim() || null;
  if (input.source === "stripe" && invoiceRef) {
    return markStripeAssignmentPeriodPaidAtomically(input, invoiceRef);
  }

  const assignment = await prisma.serviceAssignment.findFirst({
    where: billableAssignmentWhereById(input.assignmentId),
    include: {
      device: { select: { id: true, imei: true, label: true } },
      customer: { select: { id: true, billingMode: true } },
    },
  });

  if (!assignment) {
    return { ok: false, error: await renewalAssignmentNotFoundError(input.assignmentId) };
  }

  if (
    invoiceRef &&
    input.source === "stripe" &&
    assignment.lastInvoiceId === invoiceRef
  ) {
    const next = computeNextDueAfterPayment(assignment);
    if ("error" in next) {
      return { ok: false, error: next.error };
    }
    return {
      ok: true,
      assignmentId: assignment.id,
      customerId: assignment.customerId,
      deviceId: assignment.deviceId,
      previousNextDue: assignment.nextDueDate,
      newNextDue: next.newNextDue,
      alreadyRecorded: true,
      usedOverride: false,
    };
  }

  const next = resolveNextDueAfterPayment(assignment, input.nextDueOverride);
  if ("error" in next) {
    return { ok: false, error: next.error };
  }

  const paymentLabel = input.source === "stripe" ? "paid (Stripe)" : "paid (manual)";

  await prisma.serviceAssignment.update({
    where: { id: assignment.id },
    data: {
      nextDueDate: next.newNextDue,
      status: "active",
      lastPaymentStatus: paymentLabel,
      lastInvoiceId: invoiceRef ?? assignment.lastInvoiceId,
      startDate: assignment.startDate ?? (assignment.nextDueDate ? null : next.baseDate),
    },
  });

  const deviceLabel =
    assignment.device.label?.trim() || assignment.device.imei || assignment.device.id.slice(0, 8);

  await recordOperationalEvent({
    category: "renewal.paid",
    summary: `Renewal marked paid — ${deviceLabel}`,
    customerId: assignment.customerId,
    actorUserId: input.actorUserId ?? undefined,
    payload: {
      assignmentId: assignment.id,
      deviceId: assignment.deviceId,
      source: input.source,
      invoiceRef,
      intervalMonths: assignment.intervalMonths,
      previousNextDue: assignment.nextDueDate?.toISOString() ?? null,
      newNextDue: next.newNextDue.toISOString(),
      nextDueOverride: next.usedOverride,
      previousLabel: formatAssignmentDateLabel(assignment.nextDueDate),
      newLabel: formatAssignmentDateLabel(next.newNextDue),
      termLabel: assignment.intervalMonths != null ? formatPlanTerm(assignment.intervalMonths) : null,
    },
  });

  return {
    ok: true,
    assignmentId: assignment.id,
    customerId: assignment.customerId,
    deviceId: assignment.deviceId,
    previousNextDue: assignment.nextDueDate,
    newNextDue: next.newNextDue,
    alreadyRecorded: false,
    usedOverride: next.usedOverride,
  };
}

export function isStripeRenewalAutoAdvanceEnabled(): boolean {
  const flag = process.env.STRIPE_RENEWAL_AUTO_ADVANCE?.trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "off") {
    return false;
  }
  return true;
}

/**
 * Resolve the Stripe plan term for auto-advance from the linked CustomerSubscription.
 */
async function resolveStripePlanTermMonths(customerId: string): Promise<number | null> {
  const withStripeId = await prisma.customerSubscription.findFirst({
    where: {
      customerId,
      stripeSubscriptionId: { not: null },
      status: { in: ["active", "trialing", "past_due", "unpaid", "pending_payment"] },
    },
    orderBy: { updatedAt: "desc" },
    select: { billingIntervalMonths: true, planTermMonths: true },
  });
  const linkedInterval = withStripeId?.billingIntervalMonths ?? withStripeId?.planTermMonths ?? null;
  if (linkedInterval != null && linkedInterval > 0) {
    return linkedInterval;
  }

  const anySub = await prisma.customerSubscription.findFirst({
    where: {
      customerId,
      status: { in: ["active", "trialing", "past_due", "unpaid", "pending_payment"] },
    },
    orderBy: { updatedAt: "desc" },
    select: { billingIntervalMonths: true, planTermMonths: true },
  });
  const anyInterval = anySub?.billingIntervalMonths ?? anySub?.planTermMonths ?? null;
  if (anyInterval != null && anyInterval > 0) {
    return anyInterval;
  }
  return null;
}

/**
 * After Stripe `invoice.paid`, advance next due on Stripe-track assignments only
 * (intervalMonths matches the Stripe plan term). Other-term devices stay on Device renewals.
 * If every live device has no term set, inherit the Stripe plan term then advance.
 * Idempotent per assignment via lastInvoiceId.
 */
export async function advanceAssignmentsOnStripeInvoicePaid(
  customerId: string,
  stripeInvoiceId: string,
): Promise<{ advanced: number; skipped: number; reason?: string }> {
  if (!isStripeRenewalAutoAdvanceEnabled()) {
    return { advanced: 0, skipped: 0, reason: "auto_advance_disabled" };
  }

  const planTermMonths = await resolveStripePlanTermMonths(customerId);
  if (planTermMonths == null) {
    return { advanced: 0, skipped: 0, reason: "missing_plan_term" };
  }

  let assignments = await prisma.serviceAssignment.findMany({
    where: {
      customerId,
      ...stripeTrackAssignmentWhere(planTermMonths),
      subscriptionItemId: null,
    },
    select: { id: true },
  });

  if (assignments.length === 0) {
    const billable = await prisma.serviceAssignment.findMany({
      where: { customerId, ...legacyRenewalAssignmentWhere },
      select: { id: true, intervalMonths: true },
    });
    const unset = billable.filter((a) => a.intervalMonths == null);
    const otherTerm = billable.filter(
      (a) => a.intervalMonths != null && a.intervalMonths !== planTermMonths,
    );
    if (unset.length > 0 && otherTerm.length === 0) {
      await prisma.serviceAssignment.updateMany({
        where: { customerId, ...legacyRenewalAssignmentWhere, intervalMonths: null },
        data: { intervalMonths: planTermMonths },
      });
      assignments = unset.map((a) => ({ id: a.id }));
    } else if (billable.length > 0) {
      return {
        advanced: 0,
        skipped: billable.length,
        reason: "no_stripe_track_assignments",
      };
    }
  }

  if (assignments.length === 0) {
    return { advanced: 0, skipped: 0, reason: "no_assignments" };
  }

  let advanced = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (const a of assignments) {
    const result = await markAssignmentPeriodPaid({
      assignmentId: a.id,
      source: "stripe",
      invoiceRef: stripeInvoiceId,
    });
    if (!result.ok) {
      failures.push(`${a.id}: ${result.error}`);
      continue;
    }
    if (result.alreadyRecorded) {
      skipped += 1;
    } else {
      advanced += 1;
    }
  }

  if (failures.length > 0) {
    throw new Error(`Could not advance ${failures.length} assignment renewal(s): ${failures.join("; ")}`);
  }

  return { advanced, skipped };
}

export type UpdateAssignmentNextDueInput = {
  assignmentId: string;
  nextDueDate: Date | null;
};

export type UpdateAssignmentNextDueResult =
  | {
      ok: true;
      customerId: string;
      deviceId: string;
      previousNextDue: Date | null;
      newNextDue: Date | null;
    }
  | { ok: false; error: string };

export async function updateAssignmentNextDue(
  input: UpdateAssignmentNextDueInput,
): Promise<UpdateAssignmentNextDueResult> {
  const assignment = await prisma.serviceAssignment.findFirst({
    where: billableAssignmentWhereById(input.assignmentId),
    select: { id: true, customerId: true, deviceId: true, nextDueDate: true },
  });

  if (!assignment) {
    return { ok: false, error: await renewalAssignmentNotFoundError(input.assignmentId) };
  }

  await prisma.serviceAssignment.update({
    where: { id: assignment.id },
    data: { nextDueDate: input.nextDueDate },
  });

  return {
    ok: true,
    customerId: assignment.customerId,
    deviceId: assignment.deviceId,
    previousNextDue: assignment.nextDueDate,
    newNextDue: input.nextDueDate,
  };
}

export type UpdateAssignmentIntervalMonthsInput = {
  assignmentId: string;
  intervalMonths: number | null;
};

export type UpdateAssignmentIntervalMonthsResult =
  | {
      ok: true;
      customerId: string;
      deviceId: string;
      previousIntervalMonths: number | null;
      newIntervalMonths: number | null;
    }
  | { ok: false; error: string };

export async function updateAssignmentIntervalMonths(
  input: UpdateAssignmentIntervalMonthsInput,
): Promise<UpdateAssignmentIntervalMonthsResult> {
  const assignment = await prisma.serviceAssignment.findFirst({
    where: billableAssignmentWhereById(input.assignmentId),
    select: { id: true, customerId: true, deviceId: true, intervalMonths: true },
  });

  if (!assignment) {
    return { ok: false, error: await renewalAssignmentNotFoundError(input.assignmentId) };
  }

  await prisma.serviceAssignment.update({
    where: { id: assignment.id },
    data: { intervalMonths: input.intervalMonths },
  });

  return {
    ok: true,
    customerId: assignment.customerId,
    deviceId: assignment.deviceId,
    previousIntervalMonths: assignment.intervalMonths,
    newIntervalMonths: input.intervalMonths,
  };
}

export async function listActiveAssignmentsForRenewal(customerId: string) {
  return prisma.serviceAssignment.findMany({
    where: {
      customerId,
      ...openAssignmentWhere,
    },
    orderBy: [{ nextDueDate: "asc" }, { createdAt: "asc" }],
    include: {
      device: {
        select: {
          id: true,
          imei: true,
          label: true,
          objectType: true,
        },
      },
    },
  });
}

/** Billable assignments only — bulk mark paid, Stripe advance, vehicle count. */
export async function listBillableAssignmentsForRenewal(customerId: string) {
  return prisma.serviceAssignment.findMany({
    where: {
      customerId,
      ...legacyRenewalAssignmentWhere,
    },
    orderBy: [{ nextDueDate: "asc" }, { createdAt: "asc" }],
    include: {
      device: {
        select: {
          id: true,
          imei: true,
          label: true,
          objectType: true,
        },
      },
    },
  });
}
