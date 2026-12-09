import "server-only";

import { prisma } from "@/lib/db";
import { CanonicalSubscriptionValidationError } from "@/lib/domain/canonical-subscription-application";
import { currentServiceRate } from "@/lib/domain/canonical-service-presentation";
import {
  recreateStripeBlocker,
  type RecreatePrefill,
} from "@/lib/domain/canonical-subscription-recreate";
import {
  recreateCanonicalSubscription,
  type RecreateCanonicalSubscriptionInput,
} from "@/lib/services/canonical-subscription-application-service";
import { expireCheckoutSessionIfOpen } from "@/lib/stripe/canonical-card-on-file-checkout";
import { getStripeClient, isStripeBillingEnabled } from "@/lib/stripe/config";

function fail(code: string, message: string): never {
  throw new CanonicalSubscriptionValidationError(code, message);
}

const OPEN_INVOICE_STATUSES = ["open", "partially_paid", "overdue"] as const;

export async function loadRecreatePrefill(subscriptionId: string): Promise<
  { blocked: string } | { prefill: RecreatePrefill }
> {
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    include: {
      items: {
        where: { status: { notIn: ["ended", "canceled"] } },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: {
          rates: { orderBy: [{ effectiveFrom: "asc" }, { id: "asc" }] },
          serviceAssignments: {
            where: { endDate: null, status: { not: "cancelled" } },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            include: { device: { select: { label: true, imei: true, deviceModel: { select: { name: true } } } } },
          },
        },
      },
      invoices: {
        where: { status: { in: [...OPEN_INVOICE_STATUSES] }, archivedAt: null, kind: { not: "subscription_mirror" } },
        orderBy: [{ issueDate: "asc" }, { id: "asc" }],
        select: { number: true, amountDue: true, currency: true, status: true },
      },
      providerLinks: {
        where: { provider: "stripe", endedAt: null },
        select: { externalSubscriptionId: true },
      },
    },
  });
  if (!subscription) fail("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
  if (subscription.controlMode !== "canonical") {
    return { blocked: "Only a subscription managed in the subscription workspace can be recreated." };
  }
  if (!subscription.lifecycleStatus || subscription.lifecycleStatus === "ended") {
    return { blocked: "This agreement is already closed." };
  }
  if (!subscription.items.length) {
    return { blocked: "This agreement has no live services to recreate." };
  }
  if (!subscription.providerLinks.length) {
    return { blocked: "This agreement is not held by an open Stripe subscription. Use Collection to send a new Checkout." };
  }

  const stripeStatuses = await readStripeStatuses(subscription.providerLinks.map((link) => link.externalSubscriptionId));
  const blocker = recreateStripeBlocker(stripeStatuses);
  if (blocker) return { blocked: blocker };

  const services = subscription.items.map((item) => {
    const rate = currentServiceRate(item.rates);
    if (!rate) fail("SERVICE_UNPRICED", `${item.label?.trim() || "A service"} has no price to copy.`);
    const classification = rate.classification === "negotiated" ? "negotiated" as const : "standard" as const;
    const deviceLabel = item.serviceAssignments
      .map((assignment) => assignment.device.label?.trim() || assignment.device.deviceModel.name || assignment.device.imei)
      .filter(Boolean)
      .join(", ");
    return {
      sourceItemId: item.id,
      label: item.label?.trim() || "Tracking service",
      amount: rate.agreedAmountPerCycle.toFixed(2),
      classification,
      deviceLabel: deviceLabel || null,
    };
  });

  return {
    prefill: {
      sourceSubscriptionId: subscription.id,
      customerId: subscription.customerId,
      name: subscription.name?.trim() || "",
      reference: subscription.reference?.trim() || "",
      billingIntervalMonths: subscription.billingIntervalMonths ?? 1,
      collectionMethod: subscription.collectionMethod === "stripe_autocharge" ? "stripe_autocharge" : "manual_invoice",
      gracePeriodDays: subscription.gracePeriodDays,
      currency: (subscription.currency ?? "XCD").toUpperCase(),
      services,
      openInvoices: subscription.invoices.map((invoice) => ({
        number: invoice.number,
        amountDue: invoice.amountDue.toFixed(2),
        currency: invoice.currency,
        status: invoice.status,
      })),
    },
  };
}

async function readStripeStatuses(externalSubscriptionIds: string[]): Promise<string[]> {
  if (!externalSubscriptionIds.length) return [];
  if (!isStripeBillingEnabled()) {
    fail("STRIPE_UNAVAILABLE", "Stripe billing is not enabled, so this subscription cannot be checked.");
  }
  const stripe = getStripeClient();
  const statuses: string[] = [];
  for (const externalSubscriptionId of externalSubscriptionIds) {
    try {
      const current = await stripe.subscriptions.retrieve(externalSubscriptionId);
      statuses.push(current.status);
    } catch (caught) {
      if ((caught as { code?: string })?.code === "resource_missing") {
        statuses.push("canceled");
        continue;
      }
      fail("STRIPE_UNAVAILABLE", "Stripe could not be checked. Try again before recreating.");
    }
  }
  return statuses;
}

async function expireOpenCheckouts(subscriptionId: string): Promise<void> {
  const [operations, program] = await Promise.all([
    prisma.billingOperation.findMany({
      where: {
        customerSubscriptionId: subscriptionId,
        status: { in: ["pending", "in_progress", "retry_required"] },
        providerReference: { not: null },
      },
      select: { providerReference: true },
    }),
    prisma.subscriptionCollectionProgram.findUnique({
      where: { customerSubscriptionId: subscriptionId },
      select: { status: true, lastCheckoutSessionId: true },
    }),
  ]);
  const sessionIds = new Set<string>();
  for (const operation of operations) {
    if (operation.providerReference?.startsWith("cs_")) sessionIds.add(operation.providerReference);
  }
  if (program?.status === "armed" && program.lastCheckoutSessionId?.startsWith("cs_")) {
    sessionIds.add(program.lastCheckoutSessionId);
  }
  for (const sessionId of sessionIds) {
    try {
      await expireCheckoutSessionIfOpen(sessionId);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "The old Checkout link could not be closed.";
      fail("CHECKOUT_EXPIRE_FAILED", `The old Checkout link could not be closed, so nothing was changed. ${message}`);
    }
  }
}

export async function recreateSubscriptionFromWizard(
  input: RecreateCanonicalSubscriptionInput,
): Promise<{ customerId: string; subscriptionId: string; collectionMethod: RecreateCanonicalSubscriptionInput["collectionMethod"] }> {
  const stripeStatuses = await readStripeStatuses(
    (await prisma.subscriptionProviderLink.findMany({
      where: { customerSubscriptionId: input.sourceSubscriptionId, provider: "stripe", endedAt: null },
      select: { externalSubscriptionId: true },
    })).map((link) => link.externalSubscriptionId),
  );
  const blocker = recreateStripeBlocker(stripeStatuses);
  if (blocker) fail("STRIPE_STILL_COLLECTING", blocker);
  await expireOpenCheckouts(input.sourceSubscriptionId);
  const result = await recreateCanonicalSubscription({ ...input, stripeStatuses });
  return { customerId: result.customerId, subscriptionId: result.subscriptionId, collectionMethod: input.collectionMethod };
}
