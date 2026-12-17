import "server-only";

import { Prisma } from "@prisma/client";

import { SUBSCRIPTION_DETAILS_PATH } from "@/lib/domain/canonical-subscription-workspace";
import { CanonicalNativeBillingError, resolveCanonicalBillingCycle } from "@/lib/domain/canonical-native-billing";
import { CanonicalSubscriptionValidationError } from "@/lib/domain/canonical-subscription-application";
import { isSupportedSubscriptionIntervalMonths } from "@/lib/domain/canonical-subscription";
import { periodTotalPerVehicleXcd } from "@/lib/domain/subscription-mrr";
import {
  buildSubscriptionProjection,
  canonicalSupersedesLegacy,
  projectionWindow,
  renewalDates,
  PROJECTION_FUTURE_MONTHS,
  PROJECTION_PAST_MONTHS,
  type ProjectionCharge,
  type ProjectionChargeSource,
  type ProjectionRenewal,
  type SubscriptionProjection,
} from "@/lib/domain/subscription-projection";
import { prisma } from "@/lib/db";

const LEGACY_BILLING_STATUSES = ["active", "past_due", "unpaid", "trialing"] as const;

function customerLabel(customer: {
  company: string | null;
  firstName: string | null;
  lastName: string | null;
} | null): string {
  return customer?.company?.trim()
    || [customer?.firstName, customer?.lastName].filter(Boolean).join(" ").trim()
    || "Unknown customer";
}

function moneyToCents(value: Prisma.Decimal | string | number): number {
  const raw = typeof value === "number" ? value.toFixed(2) : value.toString();
  const negative = raw.trim().startsWith("-");
  const [whole, fraction = ""] = raw.trim().replace("-", "").split(".");
  const cents = (Number(whole) || 0) * 100 + Number((fraction + "00").slice(0, 2));
  return negative ? -cents : cents;
}

function subscriptionHref(id: string): string {
  return `${SUBSCRIPTION_DETAILS_PATH}/${id}`;
}

function chargeSource(kind: string): ProjectionChargeSource {
  if (kind === "annual_adjustment") return "adjustment";
  if (kind === "recurring" || kind === "subscription_mirror" || kind === "subscription") return "renewal";
  return "invoice";
}

function isCycleKind(kind: string): boolean {
  return kind === "recurring" || kind === "subscription_mirror" || kind === "subscription";
}

function nativeChargeStatus(status: string, paidCents: number, dueCents: number): ProjectionCharge["status"] {
  if (status === "written_off") return "written_off";
  if (status === "partially_paid" || (paidCents > 0 && dueCents > 0)) return "partial";
  if (dueCents > 0) return "open";
  return "paid";
}

function providerChargeStatus(status: string, paidAt: Date | null): ProjectionCharge["status"] {
  if (status === "uncollectible") return "written_off";
  if (status === "paid" || paidAt != null) return "paid";
  return "open";
}

/**
 * Expected renewals for the months around today, with collected money kept on
 * the month the charge belongs to. Drafts and subscriptions that are not
 * billing are left out of the schedule. An existing cycle invoice replaces
 * the scheduled amount for that month.
 */
export async function getSubscriptionProjection(asOf = new Date()): Promise<SubscriptionProjection> {
  const window = projectionWindow(asOf, PROJECTION_PAST_MONTHS, PROJECTION_FUTURE_MONTHS);
  const [subscriptions, stripeOwners, invoices, providerInvoices] = await Promise.all([
    prisma.customerSubscription.findMany({
      where: {
        OR: [
          { controlMode: "canonical", lifecycleStatus: "active" },
          { controlMode: "legacy", status: { in: [...LEGACY_BILLING_STATUSES] } },
        ],
      },
      select: {
        id: true,
        customerId: true,
        name: true,
        controlMode: true,
        billingIntervalMonths: true,
        currency: true,
        nextBillingDate: true,
        cancelAt: true,
        planTermMonths: true,
        monthlyRateXcd: true,
        vehicleCount: true,
        currentPeriodEnd: true,
        customer: { select: { company: true, firstName: true, lastName: true } },
        items: {
          select: {
            id: true,
            label: true,
            status: true,
            billingEffectiveFrom: true,
            billingEffectiveUntil: true,
            rates: {
              select: {
                id: true,
                billingIntervalMonths: true,
                agreedAmountPerCycle: true,
                currency: true,
                effectiveFrom: true,
                effectiveUntil: true,
                classification: true,
              },
            },
          },
        },
      },
    }),
    prisma.customerSubscription.findMany({
      where: { stripeSubscriptionId: { not: null } },
      select: {
        id: true,
        name: true,
        stripeSubscriptionId: true,
        customer: { select: { company: true, firstName: true, lastName: true } },
      },
    }),
    prisma.invoice.findMany({
      where: {
        status: { notIn: ["draft", "void"] },
        AND: [
          { OR: [{ customerSubscriptionId: { not: null } }, { billingInvoiceId: { not: null } }] },
          {
            OR: [
              { recurringPeriodStart: { gte: window.start, lt: window.endExclusive } },
              { issueDate: { gte: window.start, lt: window.endExclusive } },
            ],
          },
        ],
      },
      select: {
        id: true,
        number: true,
        status: true,
        kind: true,
        currency: true,
        total: true,
        amountPaid: true,
        amountDue: true,
        issueDate: true,
        recurringPeriodStart: true,
        customerSubscriptionId: true,
        customer: { select: { company: true, firstName: true, lastName: true } },
        customerSubscription: { select: { id: true, name: true } },
        billingInvoice: {
          select: {
            customerSubscriptionId: true,
            stripeSubscriptionId: true,
            kind: true,
            displayNumber: true,
            providerInvoiceNumber: true,
            customerSubscription: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.billingInvoice.findMany({
      where: {
        nativeMirror: { is: null },
        AND: [
          { NOT: { status: { in: ["draft", "void", "deleted"] } } },
          {
            OR: [
              { periodStart: { gte: window.start, lt: window.endExclusive } },
              { AND: [{ periodStart: null }, { createdAt: { gte: window.start, lt: window.endExclusive } }] },
            ],
          },
        ],
      },
      select: {
        id: true,
        status: true,
        kind: true,
        currency: true,
        amountXcd: true,
        periodStart: true,
        createdAt: true,
        paidAt: true,
        displayNumber: true,
        providerInvoiceNumber: true,
        customerSubscriptionId: true,
        stripeSubscriptionId: true,
        customer: { select: { company: true, firstName: true, lastName: true } },
        customerSubscription: { select: { id: true, name: true } },
      },
    }),
  ]);

  const byStripe = new Map(stripeOwners.flatMap((owner) =>
    owner.stripeSubscriptionId ? [[owner.stripeSubscriptionId, owner] as const] : []));

  const activeCanonical = subscriptions.flatMap((subscription) =>
    subscription.controlMode === "canonical" && subscription.billingIntervalMonths
      ? [{ customerId: subscription.customerId, intervalMonths: subscription.billingIntervalMonths }]
      : []);
  const renewals: ProjectionRenewal[] = [];
  for (const subscription of subscriptions) {
    const name = subscription.name?.trim() || (subscription.controlMode === "legacy" ? "Legacy card subscription" : "Subscription");
    const customer = customerLabel(subscription.customer);
    const href = subscriptionHref(subscription.id);
    if (subscription.controlMode === "legacy") {
      const interval = subscription.planTermMonths;
      if (canonicalSupersedesLegacy({ customerId: subscription.customerId, intervalMonths: interval, activeCanonical })) continue;
      const next = subscription.currentPeriodEnd;
      const rate = subscription.monthlyRateXcd;
      const vehicles = subscription.vehicleCount ?? 1;
      if (!next || !rate || vehicles <= 0 || !isSupportedSubscriptionIntervalMonths(interval)) continue;
      const amountCents = Math.round(periodTotalPerVehicleXcd(Number(rate), interval) * vehicles * 100);
      for (const billedOn of renewalDates({
        nextBillingDate: next,
        intervalMonths: interval,
        windowStart: window.start,
        windowEndExclusive: window.endExclusive,
        billThrough: subscription.cancelAt,
      })) {
        renewals.push({
          id: `${subscription.id}:${billedOn.toISOString().slice(0, 10)}`,
          subscriptionId: subscription.id,
          customerName: customer,
          subscriptionName: name,
          currency: "XCD",
          billedOn,
          amountCents,
          subscriptionHref: href,
        });
      }
      continue;
    }

    const interval = subscription.billingIntervalMonths;
    const next = subscription.nextBillingDate;
    const currency = subscription.currency?.trim().toUpperCase() ?? "";
    if (!next || !interval || !isSupportedSubscriptionIntervalMonths(interval) || !/^[A-Z]{3}$/.test(currency)) continue;
    const configuration = {
      lifecycleStatus: "active" as const,
      billingIntervalMonths: interval,
      currency,
      items: subscription.items,
    };
    for (const billedOn of renewalDates({
      nextBillingDate: next,
      intervalMonths: interval,
      windowStart: window.start,
      windowEndExclusive: window.endExclusive,
      billThrough: subscription.cancelAt,
    })) {
      let amountCents = 0;
      try {
        amountCents = moneyToCents(resolveCanonicalBillingCycle(configuration, billedOn, { requireActive: true }).subtotal);
      } catch (error) {
        if (error instanceof CanonicalNativeBillingError || error instanceof CanonicalSubscriptionValidationError) continue;
        throw error;
      }
      renewals.push({
        id: `${subscription.id}:${billedOn.toISOString().slice(0, 10)}`,
        subscriptionId: subscription.id,
        customerName: customer,
        subscriptionName: name,
        currency,
        billedOn,
        amountCents,
        subscriptionHref: href,
      });
    }
  }

  const charges: ProjectionCharge[] = [];

  for (const invoice of invoices) {
    const stripeOwner = invoice.billingInvoice?.stripeSubscriptionId
      ? byStripe.get(invoice.billingInvoice.stripeSubscriptionId)
      : undefined;
    const subscriptionId = invoice.customerSubscriptionId
      ?? invoice.billingInvoice?.customerSubscriptionId
      ?? stripeOwner?.id
      ?? null;
    if (!subscriptionId) continue;
    const totalCents = moneyToCents(invoice.total);
    if (totalCents <= 0) continue;
    const linked = invoice.customerSubscription ?? invoice.billingInvoice?.customerSubscription ?? stripeOwner ?? null;
    const kind = invoice.kind;
    const paidCents = Math.max(0, moneyToCents(invoice.amountPaid));
    const dueCents = Math.max(0, moneyToCents(invoice.amountDue));
    charges.push({
      id: `invoice:${invoice.id}`,
      subscriptionId,
      customerName: customerLabel(invoice.customer),
      subscriptionName: linked?.name?.trim() || "Subscription",
      currency: invoice.currency.trim().toUpperCase() || "XCD",
      billedOn: invoice.recurringPeriodStart ?? invoice.issueDate,
      cycle: isCycleKind(kind),
      source: chargeSource(kind),
      status: nativeChargeStatus(invoice.status, paidCents, dueCents),
      totalCents,
      paidCents,
      dueCents,
      invoiceNumber: invoice.number ?? invoice.billingInvoice?.displayNumber ?? invoice.billingInvoice?.providerInvoiceNumber ?? null,
      invoiceHref: `/admin/tl-invoices/${invoice.id}`,
      subscriptionHref: subscriptionHref(subscriptionId),
    });
  }

  for (const invoice of providerInvoices) {
    const status = invoice.status.trim().toLowerCase();
    if (status === "draft" || status === "void" || status === "deleted") continue;
    const stripeOwner = invoice.stripeSubscriptionId ? byStripe.get(invoice.stripeSubscriptionId) : undefined;
    const subscriptionId = invoice.customerSubscriptionId ?? stripeOwner?.id ?? null;
    if (!subscriptionId) continue;
    const totalCents = moneyToCents(invoice.amountXcd);
    if (totalCents <= 0) continue;
    const chargeStatus = providerChargeStatus(status, invoice.paidAt);
    const linked = invoice.customerSubscription ?? stripeOwner ?? null;
    charges.push({
      id: `provider:${invoice.id}`,
      subscriptionId,
      customerName: customerLabel(invoice.customer),
      subscriptionName: linked?.name?.trim() || "Subscription",
      currency: invoice.currency.trim().toUpperCase() || "XCD",
      billedOn: invoice.periodStart ?? invoice.createdAt,
      cycle: invoice.kind === "subscription",
      source: chargeSource(invoice.kind),
      status: chargeStatus,
      totalCents,
      paidCents: chargeStatus === "paid" ? totalCents : 0,
      dueCents: chargeStatus === "open" ? totalCents : 0,
      invoiceNumber: invoice.displayNumber ?? invoice.providerInvoiceNumber ?? null,
      invoiceHref: null,
      subscriptionHref: subscriptionHref(subscriptionId),
    });
  }

  return buildSubscriptionProjection({
    asOf,
    pastMonths: PROJECTION_PAST_MONTHS,
    futureMonths: PROJECTION_FUTURE_MONTHS,
    charges,
    renewals,
  });
}
