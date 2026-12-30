import "server-only";

import type Stripe from "stripe";

import { prisma } from "@/lib/db";
import { generateAndStorePaidInvoicePdf } from "@/lib/services/billing-paid-pdf-service";
import {
  fulfillPaidStripeInvoiceReceipt,
  pendingPaidStripeReceiptWhere,
} from "@/lib/services/billing-paid-receipt-fulfillment-service";
import { getCurrentCustomerSubscription } from "@/lib/services/customer-subscription-service";
import { getStripeClient, isStripeBillingEnabled } from "@/lib/stripe/config";
import {
  resolveStripeCustomerIdForTlCustomer,
  syncStripeInvoiceToDatabase,
} from "@/lib/stripe/invoice-sync";
import { applyMirroredPaidInvoicesToAdoptedSubscriptions } from "@/lib/services/adopted-stripe-inbound-service";
import { advanceAssignmentsOnStripeInvoicePaid } from "@/lib/services/assignment-renewal-service";

const MAX_INVOICES_PER_CUSTOMER = 100;
const RECENT_PAID_LOOKBACK_SECONDS = 90 * 24 * 60 * 60;
const MAX_RECENT_GLOBAL = 150;

export type SyncStripeInvoicesForCustomerResult =
  | {
      ok: true;
      listed: number;
      mirrored: number;
      receipts: { pdfOk: number; emailed: number; skipped: number; failed: number };
    }
  | { ok: false; error: string };

async function listStripeInvoicesForStripeCustomer(
  stripeCustomerId: string,
  limit = MAX_INVOICES_PER_CUSTOMER,
): Promise<Stripe.Invoice[]> {
  const stripe = getStripeClient();
  const out: Stripe.Invoice[] = [];
  for await (const invoice of stripe.invoices.list({
    customer: stripeCustomerId,
    limit: Math.min(limit, 100),
  })) {
    out.push(invoice);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Reads the newest provider invoice and mirrors it. This WRITES (invoice mirror, renewal advance),
 * so it must only run from an explicit staff action or a webhook/cron — never from a page render.
 * Customer pages no longer call it; staff use "Sync from Stripe" on the provider invoice list.
 */
export async function reconcileLatestStripeInvoiceForCustomer(customerId: string): Promise<void> {
  if (!isStripeBillingEnabled()) return;

  try {
    const stripeCustomerId = await resolveStripeCustomerIdForTlCustomer(customerId);
    if (!stripeCustomerId) return;

    const latest = (await listStripeInvoicesForStripeCustomer(stripeCustomerId, 1))[0];
    if (!latest) return;

    await syncStripeInvoiceToDatabase(latest);

    if (latest.status === "paid" && latest.id) {
      await advanceAssignmentsOnStripeInvoicePaid(customerId, latest.id);
    }
  } catch (error) {
    // A stale provider read must never prevent the staff workspace from loading.
    console.error("[stripe invoice reconciliation] latest invoice sync failed", { customerId, error });
  }
}

/**
 * Pull this customer's Stripe invoices into BillingInvoice, then generate PDFs
 * and auto-email receipts that were never sent.
 */
export async function syncStripeInvoicesForCustomer(
  customerId: string,
): Promise<SyncStripeInvoicesForCustomerResult> {
  if (!isStripeBillingEnabled()) {
    return { ok: false, error: "Stripe billing is not enabled." };
  }

  const stripeCustomerId = await resolveStripeCustomerIdForTlCustomer(customerId);
  if (!stripeCustomerId) {
    const sub = await getCurrentCustomerSubscription(customerId);
    if (!sub?.stripeSubscriptionId) {
      return { ok: false, error: "This customer has no Stripe customer id to sync from." };
    }
  }

  let invoices: Stripe.Invoice[] = [];
  try {
    if (stripeCustomerId) {
      invoices = await listStripeInvoicesForStripeCustomer(stripeCustomerId);
    }
    if (invoices.length === 0) {
      const sub = await getCurrentCustomerSubscription(customerId);
      const subId = sub?.stripeSubscriptionId?.trim();
      if (subId) {
        const stripe = getStripeClient();
        for await (const invoice of stripe.invoices.list({
          subscription: subId,
          limit: 100,
        })) {
          invoices.push(invoice);
          if (invoices.length >= MAX_INVOICES_PER_CUSTOMER) break;
        }
      }
    }
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Could not list invoices from Stripe.",
    };
  }

  if (invoices.length === 0) {
    return {
      ok: true,
      listed: 0,
      mirrored: 0,
      receipts: { pdfOk: 0, emailed: 0, skipped: 0, failed: 0 },
    };
  }

  const mirroredIds: string[] = [];
  for (const invoice of invoices) {
    const { invoiceId } = await syncStripeInvoiceToDatabase(invoice);
    if (invoiceId) mirroredIds.push(invoiceId);
  }

  const receipts = { pdfOk: 0, emailed: 0, skipped: 0, failed: 0 };

  const missingPdfs = await prisma.billingInvoice.findMany({
    where: {
      customerId,
      provider: "stripe",
      status: { equals: "paid", mode: "insensitive" },
      pdfGeneratedAt: null,
    },
    select: { id: true },
  });
  for (const row of missingPdfs) {
    const pdf = await generateAndStorePaidInvoicePdf(row.id);
    if (pdf.ok) receipts.pdfOk += 1;
    else receipts.failed += 1;
  }

  const paidRows = await prisma.billingInvoice.findMany({
    where: pendingPaidStripeReceiptWhere(customerId),
    select: { id: true },
  });

  for (const row of paidRows) {
    const result = await fulfillPaidStripeInvoiceReceipt(row.id);
    if (!result.pdfOk) {
      receipts.failed += 1;
      continue;
    }
    receipts.pdfOk += 1;
    if (!result.emailOk) {
      receipts.failed += 1;
      continue;
    }
    if (result.emailSkipped) receipts.skipped += 1;
    else receipts.emailed += 1;
  }

  await applyMirroredPaidInvoicesToAdoptedSubscriptions(mirroredIds);

  return {
    ok: true,
    listed: invoices.length,
    mirrored: mirroredIds.length,
    receipts,
  };
}

/**
 * Daily catch-up: mirror recently paid Stripe invoices (missed webhooks).
 * Receipt emails for those rows are handled separately and only for payments
 * in the auto-receipt window.
 */
export async function backfillRecentPaidStripeInvoices(): Promise<{
  listed: number;
  mirrored: number;
  unresolved: number;
  renewalsAdvanced: number;
  errors: string[];
}> {
  if (!isStripeBillingEnabled()) {
    return { listed: 0, mirrored: 0, unresolved: 0, renewalsAdvanced: 0, errors: [] };
  }

  const stripe = getStripeClient();
  const since = Math.floor(Date.now() / 1000) - RECENT_PAID_LOOKBACK_SECONDS;
  const errors: string[] = [];
  let listed = 0;
  let mirrored = 0;
  let unresolved = 0;
  const mirroredInvoiceIds: string[] = [];

  try {
    for await (const invoice of stripe.invoices.list({
      status: "paid",
      created: { gte: since },
      limit: 100,
    })) {
      listed += 1;
      try {
        const { invoiceId } = await syncStripeInvoiceToDatabase(invoice);
        if (invoiceId) {
          mirrored += 1;
          mirroredInvoiceIds.push(invoiceId);
        } else unresolved += 1;
      } catch (e) {
        errors.push(
          `${invoice.id}: ${e instanceof Error ? e.message : "sync failed"}`,
        );
      }
      if (listed >= MAX_RECENT_GLOBAL) break;
    }
  } catch (e) {
    errors.push(e instanceof Error ? e.message : "Stripe invoice list failed.");
  }

  // Missed `invoice.paid` webhooks: record the payment against adopted canonical
  // subscriptions too. Oldest period first; already-applied invoices are no-ops.
  let renewalsAdvanced = 0;
  try {
    const applied = await applyMirroredPaidInvoicesToAdoptedSubscriptions(mirroredInvoiceIds);
    renewalsAdvanced = applied.advanced;
    errors.push(...applied.errors);
  } catch (e) {
    errors.push(e instanceof Error ? e.message : "Adopted renewal catch-up failed.");
  }

  return { listed, mirrored, unresolved, renewalsAdvanced, errors };
}
