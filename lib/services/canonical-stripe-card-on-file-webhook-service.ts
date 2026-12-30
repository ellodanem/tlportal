import "server-only";

import type Stripe from "stripe";

import {
  CARD_ON_FILE_PROVIDER_MODE,
  isCanonicalCheckoutProviderMode,
  isPayNowOperationKey,
} from "@/lib/domain/canonical-stripe-card-on-file";
import {
  applyPaidStripeInvoiceToAdoptedSubscription,
  findAdoptedStripeSubscription,
} from "@/lib/services/adopted-stripe-inbound-service";
import { fulfillPaidStripeInvoiceReceipt } from "@/lib/services/billing-paid-receipt-fulfillment-service";
import {
  cardOnFileMetadataFromStripe,
  completeCardOnFileCheckout,
  expireCardOnFileCheckout,
} from "@/lib/services/canonical-stripe-card-on-file-service";
import { getStripeClient } from "@/lib/stripe/config";
import { syncStripeInvoiceToDatabase } from "@/lib/stripe/invoice-sync";

function sessionSubscriptionId(session: Stripe.Checkout.Session): string | null {
  if (typeof session.subscription === "string") return session.subscription;
  return session.subscription?.id ?? null;
}

export async function tryHandleCardOnFileWebhookEvent(event: Stripe.Event): Promise<boolean> {
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (!isCanonicalCheckoutProviderMode(session.metadata?.tl_provider_mode)) return false;
    const meta = cardOnFileMetadataFromStripe(session.metadata);
    if (!meta.operationKey) return false;
    if (event.type === "checkout.session.expired") {
      await expireCardOnFileCheckout({ operationKey: meta.operationKey, checkoutSessionId: session.id });
      return true;
    }
    const subscriptionId = sessionSubscriptionId(session);
    if (!subscriptionId) return true;
    const stripeSubscription = await getStripeClient().subscriptions.retrieve(subscriptionId, {
      expand: ["items.data.price", "latest_invoice"],
    });
    await completeCardOnFileCheckout({
      operationKey: meta.operationKey,
      checkoutSessionId: session.id,
      stripeSubscription,
    });
    await recordPayNowCheckoutPayment(meta.operationKey, stripeSubscription);
    return true;
  }

  if (
    event.type === "customer.subscription.created"
    || event.type === "customer.subscription.updated"
  ) {
    const subscription = event.data.object as Stripe.Subscription;
    if (!isCanonicalCheckoutProviderMode(subscription.metadata?.tl_provider_mode)) return false;
    const meta = cardOnFileMetadataFromStripe(subscription.metadata);
    if (!meta.operationKey) return false;
    const expanded = await getStripeClient().subscriptions.retrieve(subscription.id, {
      expand: ["items.data.price", "latest_invoice"],
    });
    await completeCardOnFileCheckout({
      operationKey: meta.operationKey,
      checkoutSessionId: "",
      stripeSubscription: expanded,
    });
    await recordPayNowCheckoutPayment(meta.operationKey, expanded);
    return true;
  }

  return false;
}

/**
 * Pay-now Checkout charges immediately and moves the Stripe cycle to today.
 * `invoice.paid` is the usual recorder, but Checkout completion must still
 * mirror that invoice and advance the renewal if the paid event is late or missing.
 */
async function recordPayNowCheckoutPayment(
  operationKey: string,
  stripeSubscription: Stripe.Subscription,
): Promise<void> {
  if (!isPayNowOperationKey(operationKey)) return;

  const invoice = await latestSubscriptionInvoice(stripeSubscription);
  if (!invoice || invoice.status !== "paid") return;

  const { invoiceId } = await syncStripeInvoiceToDatabase(invoice);
  if (!invoiceId) {
    throw new Error(`Pay-now Checkout could not mirror ${invoice.id} for ${stripeSubscription.id}.`);
  }

  const adopted = await findAdoptedStripeSubscription(stripeSubscription.id);
  if (adopted) {
    await applyPaidStripeInvoiceToAdoptedSubscription({
      subscriptionId: adopted.id,
      billingInvoiceId: invoiceId,
    });
  }

  try {
    await fulfillPaidStripeInvoiceReceipt(invoiceId);
  } catch (error) {
    console.error("[stripe webhook] pay-now receipt fulfillment failed", error);
  }
}

async function latestSubscriptionInvoice(
  stripeSubscription: Stripe.Subscription,
): Promise<Stripe.Invoice | null> {
  const latest = stripeSubscription.latest_invoice;
  if (!latest) return null;
  if (typeof latest !== "string") return latest;
  return getStripeClient().invoices.retrieve(latest);
}

export function cardOnFileProviderMode(): string {
  return CARD_ON_FILE_PROVIDER_MODE;
}
