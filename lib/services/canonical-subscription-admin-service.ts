import "server-only";

import { getSession } from "@/lib/auth/get-session";
import { prisma } from "@/lib/db";
import { HIDE_EMPTY_RETIRED_SUBSCRIPTIONS } from "@/lib/domain/canonical-subscription-merge";
import {
  buildCanonicalSubscriptionAdminRow,
  canonicalSubscriptionUiAccess,
  deriveCanonicalProviderStatus,
  normalizedMonthlyAmount,
  type CanonicalSubscriptionAdminRow,
} from "@/lib/domain/canonical-subscription-admin";
import { subscriptionServiceCount } from "@/lib/domain/canonical-service-lifecycle";
import { buildSubscriptionWorkspace, type WorkspaceQuery } from "@/lib/domain/canonical-subscription-workspace";
import { CanonicalAnnualAdjustmentError } from "@/lib/domain/canonical-annual-adjustment";
import { getAnnualServiceAdjustmentProposal } from "@/lib/services/canonical-annual-adjustment-service";
import { getCanonicalSubscriptionBillingSummary } from "@/lib/services/canonical-native-billing-service";
import { getCanonicalManualPilotReview } from "@/lib/services/canonical-manual-pilot-service";

function customerLabel(customer: {
  company: string | null;
  firstName: string | null;
  lastName: string | null;
}): string {
  return customer.company?.trim()
    || [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim()
    || "Unnamed customer";
}

/**
 * Billable services on a subscription: live and unpaused. Ended services (by status or by a billing
 * end date that has passed, e.g. an asset loss) and paused services are not counted for a current
 * subscription, matching the recurring total beside the count. A subscription that has itself ended
 * keeps its full historical service count.
 */
function billableServiceCount(subscription: {
  lifecycleStatus: string | null;
  items: { status: string; billingEffectiveUntil: Date | null }[];
}): number {
  return subscriptionServiceCount(subscription);
}

export type { CanonicalSubscriptionAdminRow } from "@/lib/domain/canonical-subscription-admin";

/** Admin layout auth is the first boundary; this second check confirms the session belongs to a staff User row. */
export async function canonicalSubscriptionUiStaffViewer(): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.sub }, select: { id: true } });
  return Boolean(user);
}

export async function listCanonicalSubscriptionAdminRows(): Promise<CanonicalSubscriptionAdminRow[]> {
  const subscriptions = await prisma.customerSubscription.findMany({
    where: HIDE_EMPTY_RETIRED_SUBSCRIPTIONS,
    orderBy: [{ nextBillingDate: "asc" }, { updatedAt: "desc" }, { id: "asc" }],
    include: {
      customer: { select: { company: true, firstName: true, lastName: true } },
      canonicalMigrationLedger: { select: { id: true } },
      providerLinks: { select: { provider: true, endedAt: true, lastError: true, providerStatus: true } },
      billingOperations: { select: { status: true, failureMessage: true, failureCode: true, type: true, createdAt: true } },
      collectionProgram: {
        select: { status: true, firstChargeDate: true, leadDays: true, lastCardLinkSentOn: true, lastPayNowSentOn: true },
      },
      items: { select: { status: true, billingEffectiveUntil: true } },
    },
  });

  return Promise.all(subscriptions.map(async (subscription) => {
    if (subscription.controlMode === "legacy") {
      return buildCanonicalSubscriptionAdminRow({
        id: subscription.id,
        customerId: subscription.customerId,
        customer: customerLabel(subscription.customer),
        name: subscription.name?.trim() || "Legacy card subscription",
        reference: subscription.reference,
        collectionMethod: "stripe_autocharge",
        lifecycleStatus: subscription.status,
        controlMode: subscription.controlMode,
        hasMigrationLedger: false,
        billingIntervalMonths: subscription.planTermMonths,
        currency: "XCD",
        itemCount: subscription.vehicleCount ?? 0,
        recurringCycleTotal: null,
        legacyMonthlyRate: subscription.monthlyRateXcd?.toString() ?? null,
        legacyQuantity: subscription.vehicleCount,
        nextBillingDate: subscription.currentPeriodEnd,
        collectionHealth: null,
        attentionRequired: ["past_due", "unpaid", "pending_payment"].includes(subscription.status),
        providerStatus: "not_applicable",
      });
    }

    const summary = await getCanonicalSubscriptionBillingSummary(subscription.id);
    const providerStatus = deriveCanonicalProviderStatus({
      controlMode: subscription.controlMode,
      collectionMethod: subscription.collectionMethod,
      providerLinks: subscription.providerLinks,
      operationStatuses: subscription.billingOperations,
    });
    return buildCanonicalSubscriptionAdminRow({
      id: subscription.id,
      customerId: subscription.customerId,
      customer: customerLabel(subscription.customer),
      name: subscription.name?.trim() || "Canonical subscription",
      reference: subscription.reference,
      collectionMethod: subscription.collectionMethod,
      lifecycleStatus: subscription.lifecycleStatus ?? "unclassified",
      controlMode: subscription.controlMode,
      hasMigrationLedger: Boolean(subscription.canonicalMigrationLedger),
      billingIntervalMonths: subscription.billingIntervalMonths,
      currency: subscription.currency ?? "XCD",
      itemCount: billableServiceCount(subscription),
      recurringCycleTotal: summary.recurringCycleTotal,
      nextBillingDate: subscription.nextBillingDate,
      collectionHealth: summary.collectionHealth,
      attentionRequired: summary.attentionRequired || providerStatus === "attention",
      providerStatus,
      collectionFacts: {
        program: subscription.collectionProgram,
        hasCardOnFile: subscription.providerLinks.some(
          (link) => link.provider === "stripe" && link.endedAt == null,
        ),
        gracePeriodDays: subscription.gracePeriodDays,
        stripeStatus: subscription.providerLinks.find(
          (link) => link.provider === "stripe" && link.endedAt == null,
        )?.providerStatus ?? null,
        invoicePastGrace: summary.attentionRequired,
        linksSent: subscription.billingOperations.filter(
          (operation) => operation.type === "stripe_checkout_activation",
        ).length,
      },
    });
  }));
}

export async function getCanonicalSubscriptionAdminDetail(subscriptionId: string) {
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    include: {
      customer: {
        select: { id: true, company: true, firstName: true, lastName: true, email: true, phone: true },
      },
      collectionProgram: true,
      canonicalMigrationLedger: { select: { id: true, status: true, sourceKind: true } },
      operationalActivation: {
        select: {
          initialBillingMode: true,
          initialPeriodStart: true,
          initialPeriodEnd: true,
          approvedAt: true,
          performedAt: true,
          confirmationNote: true,
          approvedBy: { select: { name: true, email: true } },
          performedBy: { select: { name: true, email: true } },
          initialInvoice: { select: { id: true, number: true, status: true, total: true, amountDue: true, dueDate: true } },
        },
      },
      items: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
          initialAdjustment: {
            include: {
              invoice: { select: { id: true, number: true, status: true, total: true, amountPaid: true, amountDue: true, dueDate: true } },
            },
          },
          // Read-only context for the single-service screen's history and transfer state.
          successorItem: { select: { id: true, customerSubscriptionId: true } },
          rates: { orderBy: [{ effectiveFrom: "asc" }, { id: "asc" }] },
          serviceAssignments: {
            orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
            include: {
              simCard: { select: { id: true, iccid: true, label: true } },
              device: { select: { id: true, label: true, imei: true, simCard: { select: { id: true, iccid: true, label: true } }, deviceModel: { select: { name: true } } } },
            },
          },
        },
      },
      recurringSchedules: {
        where: { status: { not: "ended" } },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, status: true, nextIssueDate: true, dueDaysAfterIssue: true, intervalMonths: true },
      },
      providerLinks: {
        orderBy: [{ activatedAt: "desc" }, { id: "asc" }],
        select: {
          id: true,
          provider: true,
          externalSubscriptionId: true,
          providerStatus: true,
          activatedAt: true,
          endedAt: true,
          lastSyncedAt: true,
          lastError: true,
          providerItems: {
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            select: {
              id: true,
              externalSubscriptionItemId: true,
              externalPriceId: true,
              currency: true,
              billingIntervalMonths: true,
              agreedAmountPerCycle: true,
              quantity: true,
              rateGroupFingerprint: true,
              lastSyncedAt: true,
            },
          },
        },
      },
      billingOperations: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 10,
        select: {
          id: true,
          type: true,
          status: true,
          providerReference: true,
          providerSubscriptionReference: true,
          attemptCount: true,
          lastAttemptAt: true,
          completedAt: true,
          failureCode: true,
          failureMessage: true,
          createdAt: true,
        },
      },
      invoices: {
        orderBy: [{ issueDate: "desc" }, { id: "desc" }],
        take: 10,
        select: {
          id: true,
          number: true,
          status: true,
          kind: true,
          total: true,
          amountPaid: true,
          amountDue: true,
          issueDate: true,
          dueDate: true,
          paidAt: true,
          payments: {
            orderBy: [{ receivedAt: "desc" }, { id: "desc" }],
            take: 5,
            select: { id: true, amount: true, method: true, receivedAt: true, voidedAt: true },
          },
        },
      },
      billingInvoices: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 10,
        select: {
          id: true,
          displayNumber: true,
          providerInvoiceNumber: true,
          provider: true,
          status: true,
          amountXcd: true,
          createdAt: true,
          periodStart: true,
          periodEnd: true,
          paidAt: true,
          stripeSubscriptionId: true,
        },
      },
    },
  });
  if (!subscription) return null;

  const access = canonicalSubscriptionUiAccess({
    controlMode: subscription.controlMode,
    lifecycleStatus: subscription.lifecycleStatus,
    hasMigrationLedger: Boolean(subscription.canonicalMigrationLedger),
  });
  const summary = subscription.controlMode === "legacy"
    ? null
    : await getCanonicalSubscriptionBillingSummary(subscription.id);

  const providerStatus = deriveCanonicalProviderStatus({
    controlMode: subscription.controlMode,
    collectionMethod: subscription.collectionMethod,
    providerLinks: subscription.providerLinks,
    operationStatuses: subscription.billingOperations,
  });
  // Status is computed for every service that carries an agreed partial-period charge,
  // for any billing cadence. Services without one need no adjustment.
  const adjustmentStatuses = await Promise.all(subscription.items.map(async (item) => {
      if (subscription.controlMode === "legacy" || !item.initialAdjustment) {
        return { itemId: item.id, status: "not_applicable" as const, message: "No agreed partial-period charge for this service.", proposal: null };
      }
      if (item.initialAdjustment.invoice) {
        return {
          itemId: item.id,
          status: "issued" as const,
          message: "An invoice already exists for this agreed charge.",
          proposal: null,
        };
      }
      try {
        const proposal = await getAnnualServiceAdjustmentProposal(item.id);
        return {
          itemId: item.id,
          status: proposal.existingInvoice ? "issued" as const : proposal.invoiceRequired ? "preview_available" as const : "not_required" as const,
          message: proposal.existingInvoice ? "An adjustment invoice already exists for this period." : "Agreed, not invoiced. Creating the invoice needs explicit authorization.",
          proposal,
        };
      } catch (error) {
        return {
          itemId: item.id,
          status: "blocked" as const,
          message: error instanceof CanonicalAnnualAdjustmentError ? error.message : "Adjustment status is unavailable.",
          proposal: null,
        };
      }
    }));
  // Other canonical arrangements of the same customer, so one subscription can be
  // reached from another. Ended husks are included so the header can reveal them on demand.
  // Totals are intentionally NOT combined across cadences.
  const siblingRows = await prisma.customerSubscription.findMany({
    where: { customerId: subscription.customerId, controlMode: { not: "legacy" } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      lifecycleStatus: true,
      billingIntervalMonths: true,
      currency: true,
      nextBillingDate: true,
      collectionMethod: true,
      _count: { select: { items: { where: { status: { notIn: ["ended", "canceled"] } } } } },
    },
  });
  const siblings = siblingRows.map((sibling) => ({
    id: sibling.id,
    name: sibling.name,
    lifecycleStatus: sibling.lifecycleStatus,
    billingIntervalMonths: sibling.billingIntervalMonths,
    currency: sibling.currency,
    collectionMethod: sibling.collectionMethod,
    nextBillingDate: sibling.nextBillingDate,
    serviceCount: sibling._count.items,
    isCurrent: sibling.id === subscription.id,
  }));

  let manualPilotReview: Awaited<ReturnType<typeof getCanonicalManualPilotReview>> | null = null;
  let manualPilotReviewError: string | null = null;
  if (
    subscription.canonicalMigrationLedger?.sourceKind === "manual_schedule"
    || subscription.canonicalMigrationLedger?.sourceKind === "manual_invoice"
  ) {
    try {
      manualPilotReview = await getCanonicalManualPilotReview(subscription.id);
    } catch (error) {
      manualPilotReviewError = error instanceof Error ? error.message : "Manual pilot readiness is unavailable.";
    }
  }

  return {
    ...subscription,
    customerLabel: customerLabel(subscription.customer),
    access,
    summary,
    normalizedMrr: normalizedMonthlyAmount(
      summary?.recurringCycleTotal ?? null,
      subscription.billingIntervalMonths,
    ),
    providerStatus,
    adjustmentStatuses,
    siblings,
    manualPilotReview,
    manualPilotReviewError,
  };
}

/**
 * Read-only workspace for the main Subscriptions page: every canonical subscription
 * grouped under its customer id, with summary figures computed from the same rows.
 */
export async function getCanonicalSubscriptionWorkspace(query: WorkspaceQuery = {}) {
  const [rows, activeDevices] = await Promise.all([
    listCanonicalSubscriptionAdminRows(),
    prisma.serviceAssignment.findMany({
      where: {
        subscriptionItem: {
          status: "active",
          customerSubscription: {
            controlMode: "canonical",
            lifecycleStatus: "active",
          },
        },
        status: { in: ["active", "due_soon", "overdue"] },
        endDate: null,
      },
      distinct: ["deviceId"],
      select: { deviceId: true },
    }),
  ]);
  const workspace = buildSubscriptionWorkspace(rows, query);
  return {
    ...workspace,
    metrics: {
      ...workspace.metrics,
      activeDeviceCount: activeDevices.length,
    },
  };
}
