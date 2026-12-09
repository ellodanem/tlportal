import { CanonicalSubscriptionValidationError } from "@/lib/domain/canonical-subscription-application";

/** Stripe is still able to collect. Recreate must not open a second charge. */
export const STRIPE_STATUSES_STILL_COLLECTING = ["incomplete", "active", "trialing", "past_due", "unpaid"] as const;

export type RecreateServicePrefill = {
  sourceItemId: string;
  label: string;
  amount: string;
  classification: "standard" | "negotiated";
  deviceLabel: string | null;
};

export type RecreateOpenInvoice = {
  number: string | null;
  amountDue: string;
  currency: string;
  status: string;
};

export type RecreatePrefill = {
  sourceSubscriptionId: string;
  customerId: string;
  name: string;
  reference: string;
  billingIntervalMonths: number;
  collectionMethod: "manual_invoice" | "stripe_autocharge";
  gracePeriodDays: number;
  currency: string;
  services: RecreateServicePrefill[];
  openInvoices: RecreateOpenInvoice[];
};

export function stripeStatusBlocksRecreate(status: string): boolean {
  return (STRIPE_STATUSES_STILL_COLLECTING as readonly string[]).includes(status);
}

/** Null means every linked Stripe subscription is already dead. */
export function recreateStripeBlocker(statuses: readonly string[]): string | null {
  const blocking = statuses.find((status) => stripeStatusBlocksRecreate(status));
  if (!blocking) return null;
  if (blocking === "incomplete") {
    return "Stripe can still collect the first invoice. Recreate stays closed until that invoice is void or the subscription expires.";
  }
  if (blocking === "past_due" || blocking === "unpaid") {
    return "Stripe is still collecting this subscription. Leave it so the card can be retried.";
  }
  return "Stripe is still billing this subscription. Recreate stays closed while that subscription is active.";
}

/**
 * Live services the form kept are moved. Live services removed from the form are ended.
 * A kept id that is not live anymore means the agreement changed before confirm.
 */
export function partitionRecreateServices(liveItemIds: readonly string[], keptItemIds: readonly string[]): {
  kept: string[];
  dropped: string[];
} {
  const live = new Set(liveItemIds);
  const unknown = keptItemIds.filter((id) => !live.has(id));
  if (unknown.length) {
    throw new CanonicalSubscriptionValidationError(
      "SOURCE_CHANGED",
      "A service on this agreement changed before it could be recreated. Reload and try again.",
    );
  }
  const kept = new Set(keptItemIds);
  return {
    kept: [...keptItemIds],
    dropped: liveItemIds.filter((id) => !kept.has(id)),
  };
}
