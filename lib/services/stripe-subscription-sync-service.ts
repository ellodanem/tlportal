import "server-only";

import type Stripe from "stripe";

import { prisma } from "@/lib/db";
import { billableServiceCountAtRenewal } from "@/lib/domain/canonical-stripe-quantity-check";
import {
  billableAssignmentWhere,
  stripeTrackAssignmentWhere,
} from "@/lib/domain/service-assignment-queries";
import { formatXcd, formatPlanTerm } from "@/lib/subscription-options/display";
import { periodTotalPerVehicleXcd } from "@/lib/domain/subscription-mrr";
import { recordOperationalEvent } from "@/lib/services/operational-event-service";
import { getStripeClient, isStripeBillingEnabled } from "@/lib/stripe/config";
import {
  grossUpUnitAmountCents,
  hasFeePassthroughMetadata,
  roundMoney,
  stripeFeeRatesFromEnv,
} from "@/lib/stripe/fees";
import { syncStripeSubscriptionToDatabase } from "@/lib/stripe/subscription-sync";
import { parseStripeBillingMetadata } from "@/lib/stripe/metadata";

export type StripeSubscriptionSyncState = "in_sync" | "differs" | "unavailable";

/** Serializable view for the Billing status strip. */
export type StripeSubscriptionSyncView = {
  state: StripeSubscriptionSyncState;
  reason: string | null;
  canPush: boolean;
  /** Active assignments on the Stripe plan term only. */
  tlVehicleCount: number;
  /** Active assignments on a different term (or unset). */
  otherTermVehicleCount: number;
  /** Stripe subscription plan term in months (when known). */
  planTermMonths: number | null;
  stripeQuantity: number | null;
  stripeSubscriptionId: string | null;
  stripeStatus: string | null;
  periodEndLabel: string | null;
  /** Expected next Stripe charge at TL vehicle count (includes processing on new fee-passthrough subs). */
  tlNextChargeLabel: string | null;
  /** Current Stripe period total from the live subscription item. */
  stripeNextChargeLabel: string | null;
};

const PUSHABLE_STATUSES = new Set(["active", "trialing"]);

function formatPeriodEnd(date: Date | null | undefined): string | null {
  if (!date) return null;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function listedChargeLabel(monthlyRateXcd: number | null, planTermMonths: number, vehicles: number): string | null {
  if (monthlyRateXcd == null || !(monthlyRateXcd > 0) || vehicles < 1) return null;
  const perVehicle = periodTotalPerVehicleXcd(monthlyRateXcd, planTermMonths);
  return formatXcd(roundMoney(perVehicle * vehicles));
}

function expectedStripeChargeLabel(input: {
  monthlyRateXcd: number | null;
  planTermMonths: number;
  vehicles: number;
  feePassthrough: boolean;
}): string | null {
  if (!input.feePassthrough) {
    return listedChargeLabel(input.monthlyRateXcd, input.planTermMonths, input.vehicles);
  }
  if (input.monthlyRateXcd == null || !(input.monthlyRateXcd > 0) || input.vehicles < 1) return null;
  const net = roundMoney(periodTotalPerVehicleXcd(input.monthlyRateXcd, input.planTermMonths) * input.vehicles);
  const unitCents = grossUpUnitAmountCents(net, input.vehicles, stripeFeeRatesFromEnv());
  return formatXcd(roundMoney((unitCents * input.vehicles) / 100));
}

function stripeItemChargeLabel(item: Stripe.SubscriptionItem | undefined): string | null {
  if (!item) return null;
  const price = item.price;
  const unit = price && typeof price !== "string" ? price.unit_amount : null;
  const qty = Math.max(0, Math.trunc(item.quantity ?? 0));
  if (unit == null || !Number.isFinite(unit) || qty < 1) return null;
  return formatXcd(roundMoney((unit * qty) / 100));
}

function feePassthroughPriceData(input: {
  item: Stripe.SubscriptionItem;
  newQuantity: number;
  monthlyRateXcd: number;
  planTermMonths: number;
}): Stripe.SubscriptionUpdateParams.Item | { error: string } {
  const price = input.item.price;
  if (!price || typeof price === "string") {
    return { error: "Stripe price is not available; cannot recalculate processing." };
  }
  const productId = typeof price.product === "string" ? price.product : price.product?.id;
  const recurring = price.recurring;
  if (!productId || !recurring?.interval) {
    return { error: "Stripe price is missing product or billing interval." };
  }
  const net = roundMoney(periodTotalPerVehicleXcd(input.monthlyRateXcd, input.planTermMonths) * input.newQuantity);
  return {
    id: input.item.id,
    quantity: input.newQuantity,
    price_data: {
      currency: price.currency,
      product: productId,
      unit_amount: grossUpUnitAmountCents(net, input.newQuantity, stripeFeeRatesFromEnv()),
      recurring: {
        interval: recurring.interval,
        interval_count: recurring.interval_count ?? input.planTermMonths,
      },
    },
  };
}

async function countStripeTrackAssignments(
  customerId: string,
  planTermMonths: number,
): Promise<number> {
  return prisma.serviceAssignment.count({
    where: { customerId, ...stripeTrackAssignmentWhere(planTermMonths) },
  });
}

async function countOtherTermAssignments(
  customerId: string,
  planTermMonths: number,
): Promise<number> {
  const term = Math.max(1, Math.trunc(planTermMonths));
  return prisma.serviceAssignment.count({
    where: {
      customerId,
      ...billableAssignmentWhere,
      OR: [{ intervalMonths: null }, { intervalMonths: { not: term } }],
    },
  });
}

function otherTermNote(otherTermVehicleCount: number): string | null {
  if (otherTermVehicleCount < 1) return null;
  return `${otherTermVehicleCount} device${otherTermVehicleCount === 1 ? "" : "s"} on another term (Device renewals).`;
}

async function resolveLinkedStripeSubscriptionId(customerId: string): Promise<string | null> {
  const withStripeId = await prisma.customerSubscription.findFirst({
    where: {
      customerId,
      controlMode: "legacy",
      stripeSubscriptionId: { not: null },
      status: { in: ["active", "trialing", "past_due", "unpaid", "pending_payment"] },
    },
    orderBy: { updatedAt: "desc" },
    select: { stripeSubscriptionId: true },
  });
  if (withStripeId?.stripeSubscriptionId) {
    return withStripeId.stripeSubscriptionId;
  }

  const account = await prisma.billingAccount.findUnique({
    where: { customerId_provider: { customerId, provider: "stripe" } },
    select: { metadata: true },
  });
  const meta = parseStripeBillingMetadata(account?.metadata);
  return meta?.subscriptionId?.trim() || null;
}

function unavailable(
  partial: Partial<StripeSubscriptionSyncView> & { reason: string },
): StripeSubscriptionSyncView {
  return {
    state: "unavailable",
    canPush: false,
    tlVehicleCount: partial.tlVehicleCount ?? 0,
    otherTermVehicleCount: partial.otherTermVehicleCount ?? 0,
    planTermMonths: partial.planTermMonths ?? null,
    stripeQuantity: partial.stripeQuantity ?? null,
    stripeSubscriptionId: partial.stripeSubscriptionId ?? null,
    stripeStatus: partial.stripeStatus ?? null,
    periodEndLabel: partial.periodEndLabel ?? null,
    tlNextChargeLabel: partial.tlNextChargeLabel ?? null,
    stripeNextChargeLabel: partial.stripeNextChargeLabel ?? null,
    reason: partial.reason,
  };
}

/**
 * Compare TL Stripe-track vehicle count (active assignments matching plan term)
 * to Stripe subscription quantity. Rate / next charge are read-only context for the UI.
 */
export async function compareTlStripeSubscription(
  customerId: string,
): Promise<StripeSubscriptionSyncView> {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: {
      billingMode: true,
      stripeMonthlyRateXcd: true,
    },
  });
  if (!customer) {
    return unavailable({ reason: "Customer not found." });
  }
  if (customer.billingMode !== "stripe_subscription") {
    return unavailable({ reason: "Customer is not on Stripe card billing." });
  }
  if (!isStripeBillingEnabled()) {
    return unavailable({ reason: "Stripe billing is not configured." });
  }

  const stripeSubscriptionId = await resolveLinkedStripeSubscriptionId(customerId);
  if (!stripeSubscriptionId) {
    return unavailable({
      reason: "No Stripe subscription linked yet. Send a payment link first.",
    });
  }

  const tlSub = await prisma.customerSubscription.findFirst({
    where: { customerId, controlMode: "legacy", stripeSubscriptionId },
    orderBy: { updatedAt: "desc" },
    select: {
      monthlyRateXcd: true,
      planTermMonths: true,
      currentPeriodEnd: true,
      status: true,
    },
  });

  const monthlyRate =
    tlSub?.monthlyRateXcd != null
      ? Number(tlSub.monthlyRateXcd)
      : customer.stripeMonthlyRateXcd != null
        ? Number(customer.stripeMonthlyRateXcd)
        : null;
  const planTermMonths = tlSub?.planTermMonths ?? 1;
  const periodEndLabel = formatPeriodEnd(tlSub?.currentPeriodEnd);

  const [tlVehicleCount, otherTermVehicleCount] = await Promise.all([
    countStripeTrackAssignments(customerId, planTermMonths),
    countOtherTermAssignments(customerId, planTermMonths),
  ]);

  let sub: Stripe.Subscription;
  try {
    const stripe = getStripeClient();
    sub = await stripe.subscriptions.retrieve(stripeSubscriptionId);
  } catch (e) {
    return unavailable({
      tlVehicleCount,
      otherTermVehicleCount,
      planTermMonths,
      stripeSubscriptionId,
      periodEndLabel,
      reason: e instanceof Error ? e.message : "Could not load Stripe subscription.",
    });
  }

  if (sub.items.data.length === 0) {
    return unavailable({
      tlVehicleCount,
      otherTermVehicleCount,
      planTermMonths,
      stripeSubscriptionId,
      stripeStatus: sub.status,
      periodEndLabel: formatPeriodEnd(
        sub.current_period_end != null ? new Date(sub.current_period_end * 1000) : tlSub?.currentPeriodEnd,
      ),
      reason: "Stripe subscription has no line items.",
    });
  }
  if (sub.items.data.length > 1) {
    return unavailable({
      tlVehicleCount,
      otherTermVehicleCount,
      planTermMonths,
      stripeSubscriptionId,
      stripeStatus: sub.status,
      periodEndLabel: formatPeriodEnd(
        sub.current_period_end != null ? new Date(sub.current_period_end * 1000) : tlSub?.currentPeriodEnd,
      ),
      reason: "Multi-item Stripe subscriptions cannot be synced from TL yet.",
    });
  }

  const stripeQuantity = Math.max(0, Math.trunc(sub.items.data[0]?.quantity ?? 0));
  const resolvedPeriodEnd =
    sub.current_period_end != null
      ? new Date(sub.current_period_end * 1000)
      : tlSub?.currentPeriodEnd ?? null;
  const resolvedPeriodLabel = formatPeriodEnd(resolvedPeriodEnd);

  const feePassthrough = hasFeePassthroughMetadata(sub.metadata);
  const chargeArgs = {
    monthlyRateXcd: monthlyRate,
    planTermMonths,
    feePassthrough,
  };
  const tlNextChargeLabel = expectedStripeChargeLabel({ ...chargeArgs, vehicles: tlVehicleCount });
  const stripeNextChargeLabel =
    stripeItemChargeLabel(sub.items.data[0]) ??
    expectedStripeChargeLabel({ ...chargeArgs, vehicles: Math.max(1, stripeQuantity) });

  const offTrack = otherTermNote(otherTermVehicleCount);

  if (tlVehicleCount < 1) {
    const unsetHint =
      otherTermVehicleCount > 0
        ? ` No devices match the Stripe plan term (${formatPlanTerm(planTermMonths)}). Set billing terms on Device renewals, or use mark paid for other-term devices.`
        : " Assign devices and set billing terms that match the Stripe plan before syncing quantity.";
    return unavailable({
      tlVehicleCount: 0,
      otherTermVehicleCount,
      planTermMonths,
      stripeQuantity,
      stripeSubscriptionId,
      stripeStatus: sub.status,
      periodEndLabel: resolvedPeriodLabel,
      tlNextChargeLabel: null,
      stripeNextChargeLabel,
      reason: `No Stripe-track vehicles.${unsetHint}`,
    });
  }

  if (!PUSHABLE_STATUSES.has(sub.status)) {
    return unavailable({
      tlVehicleCount,
      otherTermVehicleCount,
      planTermMonths,
      stripeQuantity,
      stripeSubscriptionId,
      stripeStatus: sub.status,
      periodEndLabel: resolvedPeriodLabel,
      tlNextChargeLabel,
      stripeNextChargeLabel,
      reason: `Stripe subscription status is “${sub.status}” — only active or trialing can be updated.`,
    });
  }

  const state: StripeSubscriptionSyncState =
    stripeQuantity === tlVehicleCount ? "in_sync" : "differs";

  let reason: string | null = null;
  if (state === "differs") {
    reason = `Stripe track: TL ${tlVehicleCount} · Stripe ${stripeQuantity} (${formatPlanTerm(planTermMonths)}).`;
    if (offTrack) reason = `${reason} ${offTrack}`;
  } else if (offTrack) {
    reason = `Stripe track in sync (${formatPlanTerm(planTermMonths)}). ${offTrack}`;
  }

  return {
    state,
    reason,
    canPush: state === "differs",
    tlVehicleCount,
    otherTermVehicleCount,
    planTermMonths,
    stripeQuantity,
    stripeSubscriptionId,
    stripeStatus: sub.status,
    periodEndLabel: resolvedPeriodLabel,
    tlNextChargeLabel,
    stripeNextChargeLabel,
  };
}

/**
 * Push TL Stripe-track vehicle count to Stripe subscription quantity.
 * Uses proration_behavior: none (applies on next invoice). Updates metadata.tl_vehicle_count
 * so Stripe→TL webhooks do not overwrite with a stale count.
 */
export async function pushTlVehicleCountToStripe(input: {
  customerId: string;
  actorUserId?: string | null;
}): Promise<
  | { ok: true; previousQuantity: number; newQuantity: number; stripeSubscriptionId: string }
  | { ok: false; error: string }
> {
  const compare = await compareTlStripeSubscription(input.customerId);
  if (!compare.canPush || !compare.stripeSubscriptionId || compare.stripeQuantity == null) {
    return {
      ok: false,
      error: compare.reason ?? "Nothing to push to Stripe.",
    };
  }
  if (compare.tlVehicleCount < 1) {
    return { ok: false, error: "No Stripe-track vehicles to push." };
  }

  const stripe = getStripeClient();
  let sub: Stripe.Subscription;
  try {
    sub = await stripe.subscriptions.retrieve(compare.stripeSubscriptionId);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not load Stripe subscription." };
  }

  if (sub.items.data.length !== 1) {
    return { ok: false, error: "Stripe subscription must have exactly one line item." };
  }
  if (!PUSHABLE_STATUSES.has(sub.status)) {
    return { ok: false, error: `Cannot update a “${sub.status}” subscription.` };
  }

  const item = sub.items.data[0];
  if (!item?.id) {
    return { ok: false, error: "Stripe subscription item is missing." };
  }

  const previousQuantity = Math.trunc(item.quantity ?? 0);
  const newQuantity = compare.tlVehicleCount;
  if (previousQuantity === newQuantity) {
    return { ok: false, error: "Stripe quantity already matches TL." };
  }

  const itemUpdate: Stripe.SubscriptionUpdateParams.Item = { id: item.id, quantity: newQuantity };
  if (hasFeePassthroughMetadata(sub.metadata)) {
    const tlSub = await prisma.customerSubscription.findFirst({
      where: {
        customerId: input.customerId,
        controlMode: "legacy",
        stripeSubscriptionId: sub.id,
      },
      orderBy: { updatedAt: "desc" },
      select: { monthlyRateXcd: true, planTermMonths: true },
    });
    const customer = await prisma.customer.findUnique({
      where: { id: input.customerId },
      select: { stripeMonthlyRateXcd: true },
    });
    const monthlyRate =
      tlSub?.monthlyRateXcd != null
        ? Number(tlSub.monthlyRateXcd)
        : customer?.stripeMonthlyRateXcd != null
          ? Number(customer.stripeMonthlyRateXcd)
          : null;
    const planTermMonths = tlSub?.planTermMonths ?? compare.planTermMonths ?? 1;
    if (monthlyRate == null || !(monthlyRate > 0)) {
      return { ok: false, error: "Cannot recalculate card processing without a listed monthly rate." };
    }
    const priced = feePassthroughPriceData({
      item,
      newQuantity,
      monthlyRateXcd: monthlyRate,
      planTermMonths,
    });
    if ("error" in priced) {
      return { ok: false, error: priced.error };
    }
    Object.assign(itemUpdate, priced);
  }

  let updated: Stripe.Subscription;
  try {
    updated = await stripe.subscriptions.update(
      sub.id,
      {
        items: [itemUpdate],
        proration_behavior: "none",
        metadata: {
          ...sub.metadata,
          tl_vehicle_count: String(newQuantity),
          tl_customer_id: sub.metadata?.tl_customer_id || input.customerId,
        },
      },
      {
        idempotencyKey: [
          "tl-sub-quantity",
          sub.id,
          item.id,
          previousQuantity,
          newQuantity,
          sub.current_period_start,
        ].join(":"),
      },
    );
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Stripe update failed." };
  }

  try {
    await syncStripeSubscriptionToDatabase(updated);
  } catch (e) {
    console.error("[stripe-subscription-sync] post-push TL sync failed", e);
  }

  await recordOperationalEvent({
    category: "billing.synced",
    summary: `Stripe quantity updated ${previousQuantity} → ${newQuantity} (no proration)`,
    customerId: input.customerId,
    actorUserId: input.actorUserId ?? undefined,
    payload: {
      provider: "stripe",
      stripeSubscriptionId: updated.id,
      previousQuantity,
      newQuantity,
      prorationBehavior: "none",
      planTermMonths: compare.planTermMonths,
      otherTermVehicleCount: compare.otherTermVehicleCount,
    },
  });

  return {
    ok: true,
    previousQuantity,
    newQuantity,
    stripeSubscriptionId: updated.id,
  };
}

/**
 * Read the Stripe subscription linked to this canonical agreement and compare its quantity
 * with the agreement's billable services. Does not create or change a Stripe subscription.
 */
export async function compareCanonicalLinkedStripeSubscription(
  subscriptionId: string,
): Promise<StripeSubscriptionSyncView | null> {
  const loaded = await loadCanonicalLinkedStripeTarget(subscriptionId);
  if (!loaded) return null;
  return loaded.view;
}

/**
 * Set the linked Stripe subscription's quantity to this agreement's billable service count.
 * Updates that subscription only. No proration, so the change lands on the next invoice.
 */
export async function pushCanonicalLinkedStripeQuantity(input: {
  subscriptionId: string;
  actorUserId?: string | null;
}): Promise<
  | { ok: true; previousQuantity: number; newQuantity: number; stripeSubscriptionId: string; customerId: string }
  | { ok: false; error: string }
> {
  const loaded = await loadCanonicalLinkedStripeTarget(input.subscriptionId);
  if (!loaded) return { ok: false, error: "Subscription not found." };
  if (!loaded.push) return { ok: false, error: loaded.view.reason ?? "Nothing to update on Stripe." };

  const { stripeSubscriptionId, item, serviceCount, customerId, monthlyRate, planTermMonths } = loaded.push;
  const stripe = getStripeClient();
  let sub: Stripe.Subscription;
  try {
    sub = await stripe.subscriptions.retrieve(stripeSubscriptionId, { expand: ["items.data.price"] });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not load Stripe subscription." };
  }
  if (sub.id !== stripeSubscriptionId) {
    return { ok: false, error: "Stripe returned a different subscription than the one linked to this agreement." };
  }
  if (sub.items.data.length !== 1) {
    return {
      ok: false,
      error: sub.items.data.length === 0
        ? "Stripe subscription has no line items."
        : "This Stripe subscription has more than one line, so it cannot be updated as a single quantity.",
    };
  }
  if (!PUSHABLE_STATUSES.has(sub.status)) {
    return { ok: false, error: `Cannot update a “${sub.status}” subscription.` };
  }
  const liveItem = sub.items.data[0];
  if (!liveItem?.id || liveItem.id !== item.id) {
    return { ok: false, error: "Stripe subscription item changed. Review the subscription and try again." };
  }

  const previousQuantity = Math.max(0, Math.trunc(liveItem.quantity ?? 0));
  const newQuantity = serviceCount;
  if (previousQuantity === newQuantity) {
    return { ok: false, error: "Stripe quantity already matches this subscription." };
  }

  const itemUpdate: Stripe.SubscriptionUpdateParams.Item = { id: liveItem.id, quantity: newQuantity };
  if (hasFeePassthroughMetadata(sub.metadata)) {
    if (monthlyRate == null || !(monthlyRate > 0)) {
      return { ok: false, error: "Cannot recalculate card processing without a listed monthly rate." };
    }
    const priced = feePassthroughPriceData({
      item: liveItem,
      newQuantity,
      monthlyRateXcd: monthlyRate,
      planTermMonths,
    });
    if ("error" in priced) return { ok: false, error: priced.error };
    Object.assign(itemUpdate, priced);
  }

  let updated: Stripe.Subscription;
  try {
    updated = await stripe.subscriptions.update(
      sub.id,
      {
        items: [itemUpdate],
        proration_behavior: "none",
        metadata: {
          ...sub.metadata,
          tl_vehicle_count: String(newQuantity),
          tl_customer_id: sub.metadata?.tl_customer_id || customerId,
          tl_canonical_subscription_id: input.subscriptionId,
        },
      },
      {
        idempotencyKey: [
          "tl-canonical-sub-quantity",
          input.subscriptionId,
          sub.id,
          liveItem.id,
          previousQuantity,
          newQuantity,
          sub.current_period_start,
        ].join(":"),
      },
    );
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Stripe update failed." };
  }

  try {
    await syncStripeSubscriptionToDatabase(updated);
  } catch (e) {
    console.error("[stripe-subscription-sync] canonical quantity post-push TL sync failed", e);
  }

  await recordOperationalEvent({
    category: "billing.synced",
    summary: `Stripe quantity updated ${previousQuantity} → ${newQuantity} from this subscription (no proration)`,
    customerId,
    actorUserId: input.actorUserId ?? undefined,
    payload: {
      provider: "stripe",
      stripeSubscriptionId: updated.id,
      canonicalSubscriptionId: input.subscriptionId,
      previousQuantity,
      newQuantity,
      prorationBehavior: "none",
      planTermMonths,
    },
  });

  return {
    ok: true,
    previousQuantity,
    newQuantity,
    stripeSubscriptionId: updated.id,
    customerId,
  };
}

type CanonicalQuantityLoad =
  | { view: StripeSubscriptionSyncView; push: null }
  | {
      view: StripeSubscriptionSyncView;
      push: {
        stripeSubscriptionId: string;
        item: Stripe.SubscriptionItem;
        serviceCount: number;
        customerId: string;
        monthlyRate: number | null;
        planTermMonths: number;
      };
    };

async function loadCanonicalLinkedStripeTarget(subscriptionId: string): Promise<CanonicalQuantityLoad | null> {
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    select: {
      id: true,
      customerId: true,
      controlMode: true,
      collectionMethod: true,
      nextBillingDate: true,
      billingIntervalMonths: true,
      items: { select: { status: true, billingEffectiveFrom: true, billingEffectiveUntil: true } },
      providerLinks: {
        where: { provider: "stripe", endedAt: null },
        select: { externalSubscriptionId: true },
      },
      customer: { select: { stripeMonthlyRateXcd: true } },
    },
  });
  if (!subscription || subscription.controlMode !== "canonical" || subscription.collectionMethod !== "stripe_autocharge") {
    return null;
  }

  const serviceCount = billableServiceCountAtRenewal(subscription.items, subscription.nextBillingDate);
  const planTermMonths = subscription.billingIntervalMonths ?? 1;
  const monthlyRate = subscription.customer.stripeMonthlyRateXcd != null
    ? Number(subscription.customer.stripeMonthlyRateXcd)
    : null;
  const links = subscription.providerLinks.map((link) => link.externalSubscriptionId);
  if (links.length !== 1) {
    return {
      push: null,
      view: unavailable({
        tlVehicleCount: serviceCount,
        planTermMonths,
        reason: links.length === 0
          ? "No Stripe subscription is linked to this agreement."
          : "More than one Stripe subscription is linked to this agreement.",
      }),
    };
  }

  const stripeSubscriptionId = links[0]!;
  if (!isStripeBillingEnabled()) {
    return {
      push: null,
      view: unavailable({
        tlVehicleCount: serviceCount,
        planTermMonths,
        stripeSubscriptionId,
        reason: "Stripe billing is not configured.",
      }),
    };
  }

  let sub: Stripe.Subscription;
  try {
    sub = await getStripeClient().subscriptions.retrieve(stripeSubscriptionId, { expand: ["items.data.price"] });
  } catch (e) {
    return {
      push: null,
      view: unavailable({
        tlVehicleCount: serviceCount,
        planTermMonths,
        stripeSubscriptionId,
        reason: e instanceof Error ? e.message : "Could not load Stripe subscription.",
      }),
    };
  }

  const periodEndLabel = formatPeriodEnd(
    sub.current_period_end != null ? new Date(sub.current_period_end * 1000) : null,
  );
  if (sub.items.data.length !== 1) {
    return {
      push: null,
      view: unavailable({
        tlVehicleCount: serviceCount,
        planTermMonths,
        stripeSubscriptionId,
        stripeStatus: sub.status,
        periodEndLabel,
        reason: sub.items.data.length === 0
          ? "Stripe subscription has no line items."
          : "This Stripe subscription has more than one line, so it cannot be updated as a single quantity.",
      }),
    };
  }

  const item = sub.items.data[0];
  const stripeQuantity = Math.max(0, Math.trunc(item?.quantity ?? 0));
  const feePassthrough = hasFeePassthroughMetadata(sub.metadata);
  const stripeNextChargeLabel = stripeItemChargeLabel(item);
  const tlNextChargeLabel = feePassthrough
    ? expectedStripeChargeLabel({ monthlyRateXcd: monthlyRate, planTermMonths, vehicles: serviceCount, feePassthrough: true })
    : chargeLabelAtQuantity(item, serviceCount);
  const base = {
    tlVehicleCount: serviceCount,
    otherTermVehicleCount: 0,
    planTermMonths,
    stripeQuantity,
    stripeSubscriptionId,
    stripeStatus: sub.status,
    periodEndLabel,
    tlNextChargeLabel,
    stripeNextChargeLabel,
  };

  if (stripeQuantity === serviceCount && serviceCount > 0) {
    return {
      push: null,
      view: { ...base, state: "in_sync", canPush: false, reason: null },
    };
  }
  if (serviceCount < 1) {
    return {
      push: null,
      view: unavailable({ ...base, reason: "This subscription has no billable services to send to Stripe." }),
    };
  }
  if (!item?.id || !PUSHABLE_STATUSES.has(sub.status)) {
    return {
      push: null,
      view: unavailable({
        ...base,
        reason: !PUSHABLE_STATUSES.has(sub.status)
          ? `Stripe subscription status is “${sub.status}” — only active or trialing can be updated.`
          : "Stripe subscription item is missing.",
      }),
    };
  }
  if (feePassthrough && (monthlyRate == null || !(monthlyRate > 0))) {
    return {
      push: null,
      view: unavailable({
        ...base,
        reason: "Cannot recalculate card processing without a listed monthly rate.",
      }),
    };
  }

  return {
    view: {
      ...base,
      state: "differs",
      canPush: true,
      reason: `This subscription has ${serviceCount} billable service${serviceCount === 1 ? "" : "s"}. Stripe quantity is ${stripeQuantity}.`,
    },
    push: { stripeSubscriptionId, item, serviceCount, customerId: subscription.customerId, monthlyRate, planTermMonths },
  };
}

function chargeLabelAtQuantity(item: Stripe.SubscriptionItem | undefined, quantity: number): string | null {
  if (!item || quantity < 1) return null;
  const price = item.price;
  const unit = price && typeof price !== "string" ? price.unit_amount : null;
  if (unit == null || !Number.isFinite(unit)) return null;
  return formatXcd(roundMoney((unit * quantity) / 100));
}
