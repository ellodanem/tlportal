export type QuantityCheckItem = {
  status: string;
  billingEffectiveFrom: Date | null;
  billingEffectiveUntil: Date | null;
};

export type QuantityCheckSync = {
  state: "in_sync" | "differs" | "unavailable";
  reason: string | null;
  canPush: boolean;
  tlVehicleCount: number;
  stripeQuantity: number | null;
  stripeSubscriptionId: string | null;
};

export type CanonicalStripeQuantityCheck =
  | { state: "in_sync"; serviceCount: number; stripeQuantity: number }
  | {
      state: "differs";
      serviceCount: number;
      stripeQuantity: number;
      /** True when Stripe will accept a quantity change on this linked subscription. */
      pushMatchesServices: boolean;
    }
  | { state: "unavailable"; serviceCount: number; reason: string };

/** Services that will be charged on the next renewal (same rule as the recurring total). Paused services are not. */
export function billableServiceCountAtRenewal(items: QuantityCheckItem[], nextBillingDate: Date | null): number {
  if (!nextBillingDate) return 0;
  return items.filter((item) => {
    if (item.status === "ended" || item.status === "canceled" || item.status === "paused") return false;
    if (!item.billingEffectiveFrom || item.billingEffectiveFrom > nextBillingDate) return false;
    if (item.billingEffectiveUntil && item.billingEffectiveUntil <= nextBillingDate) return false;
    return true;
  }).length;
}

/**
 * Compare Stripe's subscription quantity with this agreement's billable services.
 * The count to send is the service count. Device assignments are not consulted.
 * A customer-level sync is trusted only when it read this agreement's Stripe subscription.
 */
export function evaluateCanonicalStripeQuantity(input: {
  serviceCount: number;
  linkedExternalSubscriptionId: string | null;
  sync: QuantityCheckSync;
}): CanonicalStripeQuantityCheck {
  const { serviceCount, linkedExternalSubscriptionId, sync } = input;
  if (!linkedExternalSubscriptionId) {
    return { state: "unavailable", serviceCount, reason: "No Stripe subscription is linked to this agreement." };
  }
  if (sync.stripeSubscriptionId && sync.stripeSubscriptionId !== linkedExternalSubscriptionId) {
    return {
      state: "unavailable",
      serviceCount,
      reason: `The customer's card billing points at a different Stripe subscription (${sync.stripeSubscriptionId}) than this agreement (${linkedExternalSubscriptionId}).`,
    };
  }
  if (sync.stripeQuantity == null) {
    return { state: "unavailable", serviceCount, reason: sync.reason ?? "Could not read the Stripe quantity." };
  }
  if (sync.stripeQuantity === serviceCount) {
    return { state: "in_sync", serviceCount, stripeQuantity: sync.stripeQuantity };
  }
  return {
    state: "differs",
    serviceCount,
    stripeQuantity: sync.stripeQuantity,
    pushMatchesServices: sync.state === "differs" && sync.canPush,
  };
}
