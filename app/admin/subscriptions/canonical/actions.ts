"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/get-session";
import { prisma } from "@/lib/db";
import { subscriptionBillingPath, subscriptionCollectionPath, subscriptionServicesPath } from "@/lib/domain/canonical-subscription-navigation";
import { normalizeWhatsAppPhone } from "@/lib/twilio/phone";
import {
  assertCanonicalSubscriptionOnboardingAllowed,
  assertCanonicalSubscriptionManagementAllowed,
  canonicalSubscriptionUiVisible,
  canonicalSubscriptionUiAccess,
  CanonicalSubscriptionUiError,
} from "@/lib/domain/canonical-subscription-admin";
import {
  parseServicePauseDisposition,
  SERVICE_PAUSE_DISPOSITION_OUTCOME,
  parseServicePauseReason,
} from "@/lib/domain/service-pause";
import { CanonicalSubscriptionValidationError } from "@/lib/domain/canonical-subscription-application";
import {
  addBillableServiceToSubscription,
  createCanonicalOnboarding,
  createDraftCanonicalSubscription,
  scheduleSubscriptionItemEnd,
  scheduleSubscriptionItemRate,
  replaceSubscriptionItemHardware,
  assignDeviceToCanonicalService,
  transferSubscriptionItem,
  transferSubscriptionItemToCustomer,
  adoptPredecessorHardware,
  retireEmptiedCanonicalSubscriptions,
  transitionCanonicalSubscriptionLifecycle,
  renameCanonicalSubscriptionItem,
  updateDraftSubscriptionCollectionMethod,
  updateDraftSubscriptionItemCommercialDetails,
} from "@/lib/services/canonical-subscription-application-service";
import { correctSubscriptionBillingDates } from "@/lib/services/canonical-billing-date-correction-service";
import { mergeSubscriptions } from "@/lib/services/canonical-subscription-merge-service";
import { CanonicalAnnualAdjustmentError } from "@/lib/domain/canonical-annual-adjustment";
import { cadenceLabel, SubscriptionProrationError } from "@/lib/domain/subscription-proration";
import { createAnnualServiceAdjustmentInvoice } from "@/lib/services/canonical-annual-adjustment-service";
import { addServiceToSubscription } from "@/lib/services/subscription-service-addition-service";
import { activateCanonicalManualSubscription } from "@/lib/services/canonical-subscription-activation-service";
import { CanonicalSubscriptionActivationError } from "@/lib/domain/canonical-subscription-activation";
import { recordOperationalEvent } from "@/lib/services/operational-event-service";
import { recreateSubscriptionFromWizard } from "@/lib/services/canonical-subscription-recreate-service";
import { endServiceAssignmentForRemoval, pauseServiceAssignment, resumeServiceAssignment } from "@/lib/services/service-pause-service";
import { parseAssetLossReason } from "@/lib/domain/asset-loss";
import { formatOpenInvoicesNotice, recordCanonicalAssetLoss } from "@/lib/services/asset-loss-service";
import { adoptExistingStripeSubscription, CanonicalStripeAdoptionError } from "@/lib/services/canonical-stripe-adoption-service";
import {
  CanonicalStripeLinkError,
  findLinkableStripeSubscriptions,
  linkExistingStripeSubscription,
  type LinkableStripeResult,
} from "@/lib/services/canonical-stripe-link-service";
import {
  CanonicalStripeCardOnFileError,
  cancelOpenCanonicalCheckout,
  startStripeCardOnFileCheckout,
} from "@/lib/services/canonical-stripe-card-on-file-service";
import {
  CanonicalCollectionProgramError,
  armCollectionProgram,
  cancelCollectionProgram,
  sendStaffPayNowCheckout,
} from "@/lib/services/canonical-collection-program-service";
import { isTermRetargetInvoiceDisposition } from "@/lib/domain/canonical-term-retarget";
import { retargetTermAndCollectByCard } from "@/lib/services/canonical-term-retarget-service";

export type CanonicalSubscriptionFormState = {
  error?: string;
  message?: string;
  next?: string;
};

function text(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

function optionalText(formData: FormData, name: string): string | null {
  return text(formData, name) || null;
}

function utcDate(formData: FormData, name: string): Date | null {
  const value = optionalText(formData, name);
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) throw new CanonicalSubscriptionValidationError("INVALID_DATE", `${name} must be a valid calendar date.`);
  return parsed;
}

function actionError(error: unknown): CanonicalSubscriptionFormState {
  if (
    error instanceof CanonicalSubscriptionValidationError
    || error instanceof CanonicalSubscriptionUiError
    || error instanceof CanonicalSubscriptionActivationError
    || error instanceof CanonicalStripeAdoptionError
    || error instanceof CanonicalStripeLinkError
    || error instanceof CanonicalStripeCardOnFileError
    || error instanceof CanonicalCollectionProgramError
    || error instanceof CanonicalAnnualAdjustmentError
    || error instanceof SubscriptionProrationError
  ) {
    return { error: error.message };
  }
  return { error: error instanceof Error ? error.message : "The draft could not be updated." };
}

async function requireStaff() {
  if (!canonicalSubscriptionUiVisible()) throw new CanonicalSubscriptionUiError("FEATURE_DISABLED", "Subscription onboarding is unavailable.");
  const session = await getSession();
  if (!session) throw new CanonicalSubscriptionUiError("UNAUTHORIZED", "You must be signed in.");
  const user = await prisma.user.findUnique({ where: { id: session.sub }, select: { id: true } });
  if (!user) throw new CanonicalSubscriptionUiError("UNAUTHORIZED", "A staff account is required.");
  return session;
}

export async function adoptExistingStripeSubscriptionAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    if (text(formData, "confirmExistingStripe") !== "yes") {
      return { error: "Confirm that this is a read-only reconciliation of the existing Stripe subscription." };
    }
    const session = await requireStaff();
    const subscription = await prisma.customerSubscription.findUnique({
      where: { id: subscriptionId },
      select: { id: true, customerId: true, controlMode: true, collectionMethod: true },
    });
    if (!subscription || subscription.controlMode !== "shadow" || subscription.collectionMethod !== "stripe_autocharge") {
      return { error: "Only a pending Stripe migration record can be connected to existing Stripe billing." };
    }
    const result = await adoptExistingStripeSubscription({ subscriptionId, adoptedById: session.sub });
    await recordOperationalEvent({
      category: "subscription.stripe_existing_billing_adopted",
      summary: "Existing Stripe subscription reconciled and adopted without a provider mutation.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, externalSubscriptionId: result.externalSubscriptionId, mappedRateGroups: result.mappingCount },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    return { message: `Existing Stripe billing is connected with ${result.mappingCount} exact rate mapping${result.mappingCount === 1 ? "" : "s"}. No Stripe subscription, charge, invoice, payment, or notification was created.` };
  } catch (error) {
    return actionError(error);
  }
}

/** Read-only: the customer's Stripe subscriptions with an exact-match verdict for this subscription. */
export async function findLinkableStripeSubscriptionsAction(subscriptionId: string): Promise<LinkableStripeResult & { error?: string }> {
  try {
    await requireStaff();
    return await findLinkableStripeSubscriptions(subscriptionId);
  } catch (error) {
    return { blockers: [], stripeCustomerId: null, candidates: [], error: actionError(error).error };
  }
}

/**
 * Create a Stripe Checkout that stores the card now and charges on the subscription's
 * next renewal date. Cancels leftover live Stripe subscriptions only when staff confirm.
 */
export async function startStripeCardOnFileCheckoutAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const session = await requireStaff();
    if (text(formData, "confirmDelayedCharge") !== "yes") {
      return { error: "Confirm that Stripe will not charge today and the first charge is the renewal date." };
    }
    const result = await startStripeCardOnFileCheckout({
      subscriptionId,
      staffUserId: session.sub,
      confirmCancelExisting: text(formData, "confirmCancelExisting") === "yes",
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}/billing`);
    revalidatePath(subscriptionCollectionPath(subscriptionId));
    const closed = [
      result.canceledCount ? `${result.canceledCount} Stripe subscription${result.canceledCount === 1 ? "" : "s"} canceled` : null,
      result.voidedCount ? `${result.voidedCount} open invoice${result.voidedCount === 1 ? "" : "s"} voided` : null,
    ].filter(Boolean).join(" and ");
    return {
      message: result.reused
        ? "This Checkout link is still open. Send it to the customer to save their card."
        : closed
          ? `${closed}. Checkout is ready — send the link so the customer can save a card. Nothing is charged until the renewal date.`
          : "Checkout is ready — send the link so the customer can save a card. Nothing is charged until the renewal date.",
    };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Create a Stripe Checkout that charges the recurring amount today, emails/WhatsApps the
 * customer, and voids open native invoices when staff confirm so the cycle is not billed twice.
 */
export async function startStripePayNowCheckoutAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const session = await requireStaff();
    const result = await sendStaffPayNowCheckout({
      subscriptionId,
      staffUserId: session.sub,
      confirmChargeNow: text(formData, "confirmChargeNow") === "yes",
      confirmCancelExisting: text(formData, "confirmCancelExisting") === "yes",
      confirmVoidOpenInvoices: text(formData, "confirmVoidOpenInvoices") === "yes",
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}/billing`);
    revalidatePath(subscriptionCollectionPath(subscriptionId));
    const voided = result.voidedInvoiceNumbers.length
      ? ` Voided ${result.voidedInvoiceNumbers.join(", ")}.`
      : "";
    return {
      message: result.reused
        ? `This Checkout link is still open. ${result.notifySummary}.${voided}`
        : `Pay-now Checkout sent. Stripe charges when the customer completes it. ${result.notifySummary}.${voided}`,
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function cancelOpenStripeCheckoutAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  const kind = text(formData, "checkoutKind");
  try {
    if (kind !== "pay_now" && kind !== "card_on_file") {
      return { error: "Choose the Checkout link to cancel." };
    }
    const session = await requireStaff();
    await cancelOpenCanonicalCheckout({
      subscriptionId,
      staffUserId: session.sub,
      kind,
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}/billing`);
    revalidatePath(subscriptionCollectionPath(subscriptionId));
    return { message: "Checkout link canceled. It can no longer be opened." };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Move live services onto a new cadence, optionally void the old cycle invoice, and send
 * Stripe pay-now Checkout for the new term. The source agreement is retired when emptied.
 */
export async function retargetTermAndPayNowAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const { session, subscription } = await requireManageableCanonicalSubscription(subscriptionId);
    const targetIntervalMonths = Number(text(formData, "targetIntervalMonths"));
    const dispositionRaw = optionalText(formData, "invoiceDisposition");
    const serviceAmounts = [...formData.keys()]
      .filter((key) => key.startsWith("serviceAmount:"))
      .map((key) => ({
        itemId: key.slice("serviceAmount:".length),
        agreedAmountPerCycle: text(formData, key),
      }))
      .filter((row) => row.itemId);
    const result = await retargetTermAndCollectByCard({
      subscriptionId,
      staffUserId: session.sub,
      targetIntervalMonths,
      firstChargeDate: optionalText(formData, "firstChargeDate"),
      invoiceDisposition: isTermRetargetInvoiceDisposition(dispositionRaw) ? dispositionRaw : null,
      serviceAmounts,
      confirmChargeNow: text(formData, "confirmChargeNow") === "yes",
      confirmCancelExisting: text(formData, "confirmCancelExisting") === "yes",
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/canonical/${result.targetSubscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical/[subscriptionId]", "layout");
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    revalidatePath(subscriptionCollectionPath(result.targetSubscriptionId));
    revalidatePath(subscriptionBillingPath(result.targetSubscriptionId));
    const term = cadenceLabel(result.targetIntervalMonths).toLowerCase();
    const voided = result.voidedInvoiceNumbers.length
      ? ` Voided ${result.voidedInvoiceNumbers.join(", ")} on the old agreement.`
      : "";
    if (result.checkoutError) {
      return {
        next: `${subscriptionCollectionPath(result.targetSubscriptionId)}?term=checkout-failed`,
        error: `Moved to a ${term} agreement.${voided} Card Checkout could not be sent: ${result.checkoutError} Send it from Collection on the new agreement.`,
      };
    }
    return {
      next: `${subscriptionCollectionPath(result.targetSubscriptionId)}?term=sent`,
      message: `Moved to a ${term} agreement and sent pay-now Checkout for ${result.cycleTotal}. ${result.notifySummary ?? ""}${voided}`.trim(),
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function armCollectionProgramAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const session = await requireStaff();
    const result = await armCollectionProgram({ subscriptionId, staffUserId: session.sub });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(subscriptionCollectionPath(subscriptionId));
    if (result.sentNow) {
      return { message: result.action === "send_pay_now"
        ? "The first charge is due, so pay-now Checkout was sent."
        : "Card-on-file Checkout was sent because the first charge is within three days." };
    }
    return { message: "Collection is scheduled. Checkout will be sent three days before the first charge." };
  } catch (error) {
    return actionError(error);
  }
}

export async function cancelCollectionProgramAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const session = await requireStaff();
    await cancelCollectionProgram({ subscriptionId, staffUserId: session.sub });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(subscriptionCollectionPath(subscriptionId));
    return { message: "Collection was canceled. No automatic Checkout will be sent." };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Switch an active Recurring-invoice subscription to Stripe by linking a Stripe subscription
 * that already exists. Reads Stripe only; never creates, changes or charges anything there.
 */
export async function linkExistingStripeSubscriptionAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    if (text(formData, "confirmLinkStripe") !== "yes") {
      return { error: "Confirm the switch before linking." };
    }
    const session = await requireStaff();
    const subscription = await prisma.customerSubscription.findUnique({
      where: { id: subscriptionId },
      select: { id: true, customerId: true },
    });
    if (!subscription) return { error: "Subscription not found." };
    const externalSubscriptionId = text(formData, "externalSubscriptionId") || text(formData, "externalSubscriptionIdManual");
    const result = await linkExistingStripeSubscription({ subscriptionId, externalSubscriptionId });
    await recordOperationalEvent({
      category: "subscription.switched_to_stripe",
      summary: "Subscription switched from Recurring invoices to Stripe by linking an existing Stripe subscription.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: {
        subscriptionId,
        externalSubscriptionId: result.externalSubscriptionId,
        mappedRateGroups: result.mappingCount,
        recurringSchedulesEnded: result.schedulesEnded,
        customerBillingModeChanged: result.billingModeChanged,
      },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath("/admin/subscriptions");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    return {
      message: `Linked ${result.externalSubscriptionId}. Stripe now collects this subscription${result.schedulesEnded ? ` and ${result.schedulesEnded} recurring invoice schedule${result.schedulesEnded === 1 ? " was" : "s were"} stopped` : ""}. Nothing was changed in Stripe.`,
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function activateCanonicalManualSubscriptionAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const session = await requireEditableDraft(subscriptionId);
    if (["confirmCommercial", "confirmHardware", "confirmInitialBilling"].some((name) => text(formData, name) !== "yes")) {
      return { error: "Confirm the commercial terms, assigned hardware, and initial billing decision before activation." };
    }
    const descriptions = formData.getAll("initialChargeDescription").map((value) => String(value).trim());
    const quantities = formData.getAll("initialChargeQuantity").map((value) => String(value).trim());
    const prices = formData.getAll("initialChargeUnitPrice").map((value) => String(value).trim());
    if (quantities.length !== descriptions.length || prices.length !== descriptions.length) {
      return { error: "Initial charge rows are incomplete." };
    }
    const initialCharges = descriptions.flatMap((description, index) => {
      const quantity = quantities[index];
      const unitPrice = prices[index];
      if (!description && !quantity && !unitPrice) return [];
      return [{ description, quantity: Number(quantity), unitPrice: Number(unitPrice) }];
    });
    const mode = text(formData, "initialBillingMode") === "advance_invoice" ? "advance_invoice" : "deferred";
    const result = await activateCanonicalManualSubscription({
      subscriptionId,
      staffUserId: session.sub,
      confirmationNote: text(formData, "confirmationNote"),
      initialBilling: {
        mode,
        periodStart: utcDate(formData, "initialPeriodStart"),
        periodEnd: utcDate(formData, "initialPeriodEnd"),
        issueDate: utcDate(formData, "initialInvoiceIssueDate"),
        dueDaysAfterIssue: mode === "advance_invoice" ? Number(text(formData, "initialInvoiceDueDays")) : null,
        oneTimeCharges: initialCharges,
      },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: result.reused
      ? "Existing operational activation was retained; no duplicate invoice or schedule was created."
      : result.initialInvoiceId
        ? "Subscription activated and the approved initial invoice was created. No payment or customer notification was recorded."
        : "Subscription activated with an explicitly deferred first invoice. No payment or customer notification was recorded." };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateCanonicalDraftCollectionMethodAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    await requireEditableDraft(subscriptionId);
    const collectionMethod = text(formData, "collectionMethod");
    if (collectionMethod !== "manual_invoice" && collectionMethod !== "stripe_autocharge") {
      return { error: "Choose manual invoice or Stripe autocharge." };
    }
    await updateDraftSubscriptionCollectionMethod(subscriptionId, collectionMethod);
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: "Collection method saved. No provider, invoice, or payment operation was started." };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Fixes a subscription that was set up with the wrong start / renewal date. Refused by the
 * service once anything has been billed from the old dates; never invoices, charges or notifies.
 */
export async function correctCanonicalBillingDatesAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const { session, subscription } = await requireManageableCanonicalSubscription(subscriptionId);
    const reason = text(formData, "reason");
    if (reason.length < 3) return { error: "Give a short reason for the correction (at least 3 characters)." };
    if (reason.length > 300) return { error: "Keep the reason under 300 characters." };
    if (text(formData, "confirm") !== "yes") return { error: "Confirm the dates before saving." };
    const result = await correctSubscriptionBillingDates({
      subscriptionId,
      commercialStartDate: text(formData, "commercialStartDate"),
      nextBillingDate: text(formData, "nextBillingDate"),
    });
    const scheduled = result.plan.mode === "schedule";
    await recordOperationalEvent({
      category: scheduled ? "subscription.billing_dates_scheduled" : "subscription.billing_dates_corrected",
      summary: scheduled
        ? "Subscription start date set by staff after install, before any billing."
        : "Subscription billing dates corrected by staff before any billing.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, reason, previous: result.plan.previous, next: result.plan.next, services: result.plan.items.length, schedules: result.scheduleCount, devices: result.assignmentCount },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical/[subscriptionId]", "layout");
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    revalidatePath("/admin/devices");
    return {
      message: scheduled
        ? `Start date saved: ${result.plan.next.commercialStartDate}, first renewal ${result.plan.next.nextBillingDate}. Nothing is invoiced until you activate.`
        : `Billing dates corrected: starts ${result.plan.next.commercialStartDate}, renews ${result.plan.next.nextBillingDate}. No invoice, charge, provider change or notification was made.`,
    };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Folds same-term subscriptions of one customer into a single subscription so the customer is
 * invoiced once. Refused by the service once anything has been billed; never invoices,
 * charges or notifies.
 */
export async function mergeCanonicalSubscriptionsAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  try {
    const targetId = text(formData, "targetId");
    const sourceIds = [...new Set(formData.getAll("sourceIds").map((value) => String(value).trim()).filter(Boolean))];
    const { session, subscription } = await requireManageableCanonicalSubscription(targetId);
    for (const sourceId of sourceIds) await requireManageableCanonicalSubscription(sourceId);
    const reason = text(formData, "reason");
    if (reason.length < 3) return { error: "Give a short reason for the merge (at least 3 characters)." };
    if (reason.length > 300) return { error: "Keep the reason under 300 characters." };
    if (text(formData, "confirm") !== "yes") return { error: "Confirm that nothing has been invoiced or charged from these subscriptions." };
    const result = await mergeSubscriptions({ targetId, sourceIds });
    await recordOperationalEvent({
      category: "subscription.subscriptions_merged",
      summary: `${result.plan.sourceIds.length} subscription${result.plan.sourceIds.length === 1 ? "" : "s"} merged into one by staff before any billing.`,
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { targetSubscriptionId: targetId, mergedSubscriptionIds: result.plan.sourceIds, services: result.plan.movedItemIds.length, schedulesEnded: result.plan.endedScheduleIds.length, reason },
    });
    revalidatePath(`/admin/subscriptions/canonical/${targetId}`);
    revalidatePath("/admin/subscriptions/canonical/[subscriptionId]", "layout");
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    revalidatePath("/admin/devices");
    return {
      message: `Merged ${result.plan.movedLiveServiceCount} service${result.plan.movedLiveServiceCount === 1 ? "" : "s"} into one subscription. No invoice, charge, provider change or notification was made.`,
      next: `/admin/subscriptions/canonical/${targetId}`,
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function retireEmptiedCanonicalSubscriptionsAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const customerId = text(formData, "customerId");
  try {
    const session = await requireStaff();
    const candidates = await prisma.customerSubscription.findMany({
      where: {
        customerId,
        controlMode: "canonical",
        lifecycleStatus: { in: ["pending_activation", "active", "paused"] },
      },
      select: { id: true },
    });
    for (const candidate of candidates) await requireManageableCanonicalSubscription(candidate.id);
    const result = await retireEmptiedCanonicalSubscriptions({ customerId });
    await recordOperationalEvent({
      category: "subscription.empty_agreements_retired",
      summary: `${result.retiredIds.length} empty subscription${result.retiredIds.length === 1 ? "" : "s"} closed after their services were moved away.`,
      customerId,
      actorUserId: session.sub,
      payload: { retiredSubscriptionIds: result.retiredIds },
    });
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${customerId}/subscriptions`);
    revalidatePath(`/admin/subscriptions/canonical/merge`);
    return {
      message: result.retiredIds.length === 1
        ? "Closed the empty agreement. It is no longer invoiced."
        : `Closed ${result.retiredIds.length} empty agreements. They are no longer invoiced.`,
    };
  } catch (error) {
    return actionError(error);
  }
}

async function requireEditableDraft(subscriptionId: string) {
  const session = await requireStaff();
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    select: {
      id: true,
      controlMode: true,
      lifecycleStatus: true,
      canonicalMigrationLedger: { select: { id: true } },
    },
  });
  if (!subscription) {
    throw new CanonicalSubscriptionUiError("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
  }
  assertCanonicalSubscriptionOnboardingAllowed({
    authenticated: true,
    access: canonicalSubscriptionUiAccess({
      controlMode: subscription.controlMode,
      lifecycleStatus: subscription.lifecycleStatus,
      hasMigrationLedger: Boolean(subscription.canonicalMigrationLedger),
    }),
    controlMode: subscription.controlMode,
  });
  return session;
}

async function requireEditableDraftItem(subscriptionId: string, subscriptionItemId: string) {
  const session = await requireEditableDraft(subscriptionId);
  const item = await prisma.subscriptionItem.findUnique({
    where: { id: subscriptionItemId },
    select: { customerSubscriptionId: true },
  });
  if (!item || item.customerSubscriptionId !== subscriptionId) {
    throw new CanonicalSubscriptionUiError(
      "ITEM_SUBSCRIPTION_MISMATCH",
      "The draft service does not belong to this subscription.",
    );
  }
  return session;
}

async function requireManageableCanonicalSubscription(subscriptionId: string) {
  const session = await requireStaff();
  const subscription = await prisma.customerSubscription.findUnique({
    where: { id: subscriptionId },
    select: {
      id: true,
      customerId: true,
      controlMode: true,
      lifecycleStatus: true,
      collectionMethod: true,
      nextBillingDate: true,
      canonicalMigrationLedger: { select: { id: true } },
    },
  });
  if (!subscription) throw new CanonicalSubscriptionUiError("SUBSCRIPTION_NOT_FOUND", "Subscription not found.");
  assertCanonicalSubscriptionManagementAllowed({
    authenticated: true,
    access: canonicalSubscriptionUiAccess({
      controlMode: subscription.controlMode,
      lifecycleStatus: subscription.lifecycleStatus,
      hasMigrationLedger: Boolean(subscription.canonicalMigrationLedger),
    }),
    controlMode: subscription.controlMode,
  });
  return { session, subscription };
}

async function requireManageableCanonicalItem(subscriptionId: string, subscriptionItemId: string) {
  const context = await requireManageableCanonicalSubscription(subscriptionId);
  const item = await prisma.subscriptionItem.findUnique({
    where: { id: subscriptionItemId },
    select: { customerSubscriptionId: true },
  });
  if (!item || item.customerSubscriptionId !== subscriptionId) {
    throw new CanonicalSubscriptionUiError("ITEM_SUBSCRIPTION_MISMATCH", "The service does not belong to this subscription.");
  }
  return context;
}

function revalidateCanonicalServiceOperation(input: {
  subscriptionId: string;
  customerId: string;
  deviceId: string;
  simCardId: string | null;
}) {
  revalidatePath(`/admin/subscriptions/canonical/${input.subscriptionId}`);
  // The Stripe quantity check lives in the tabs layout, so refresh it with the page.
  revalidatePath("/admin/subscriptions/canonical/[subscriptionId]", "layout");
  revalidatePath("/admin/subscriptions/canonical");
  revalidatePath(`/admin/customers/${input.customerId}`);
  revalidatePath(`/admin/customers/${input.customerId}/subscriptions`);
  revalidatePath(`/admin/subscriptions/customers/${input.customerId}/billing`);
  revalidatePath("/admin/devices");
  revalidatePath(`/admin/devices/${input.deviceId}/edit`);
  if (input.simCardId) revalidatePath(`/admin/sims/${input.simCardId}`);
}

function noticeDate(value: Date | null): string {
  return value
    ? value.toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "short", day: "numeric" })
    : "the next renewal";
}

/** A paused service stays on the subscription but drops out of the next renewal; nothing is refunded. */
function pauseBillingNotice(collectionMethod: string | null, nextBillingDate?: Date | null): string {
  if (nextBillingDate === undefined) {
    return collectionMethod === "stripe_autocharge"
      ? " Review the linked Stripe subscription or vehicle quantity before the next charge."
      : "";
  }
  const base = ` It stays on the subscription but is not billed from the renewal on ${noticeDate(nextBillingDate)}; the current period is not refunded or credited.`;
  return collectionMethod === "stripe_autocharge"
    ? `${base} Lower the Stripe vehicle quantity before then; the Stripe check on this page shows the number.`
    : base;
}

function resumeBillingNotice(collectionMethod: string | null, nextBillingDate: Date | null, billingResumed: boolean): string {
  if (!billingResumed) return "";
  const base = ` Billing resumes at the renewal on ${noticeDate(nextBillingDate)}; nothing is charged for the time it was paused.`;
  return collectionMethod === "stripe_autocharge"
    ? `${base} Raise the Stripe vehicle quantity before then; the Stripe check on this page shows the number.`
    : base;
}

export async function createCanonicalDraftAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  try {
    const session = await requireStaff();
    if (process.env.NODE_ENV === "production") {
      return { error: "Use subscription onboarding for new production subscriptions." };
    }
    const interval = Number(text(formData, "billingIntervalMonths"));
    const defaultAmount = text(formData, "defaultAgreedAmountPerCycle");
    const initialLabel = optionalText(formData, "initialItemLabel");
    const initialAmount = optionalText(formData, "initialItemAmount");
    const nextBillingDate = text(formData, "nextBillingDate");
    const initialActivationDate = optionalText(formData, "initialActivationDate");
    const subscription = await createDraftCanonicalSubscription({
      customerId: text(formData, "customerId"),
      name: text(formData, "name"),
      reference: optionalText(formData, "reference"),
      billingIntervalMonths: interval,
      collectionMethod: text(formData, "collectionMethod") as "manual_invoice" | "stripe_autocharge",
      currency: "XCD",
      defaultAgreedAmountPerCycle: defaultAmount,
      commercialStartDate: text(formData, "commercialStartDate"),
      billingAnchorDate: text(formData, "billingAnchorDate"),
      nextBillingDate,
      items: initialLabel ? [{
        label: initialLabel,
        serviceActivatedDate: initialActivationDate,
        billingEffectiveFrom: nextBillingDate,
        agreedAmountPerCycle: initialAmount ?? defaultAmount,
        rateClassification: initialAmount && initialAmount !== defaultAmount ? "negotiated" : "standard",
        rateChangeReason: initialAmount && initialAmount !== defaultAmount ? "Initial negotiated draft rate" : null,
        createdById: session.sub,
      }] : [],
    });
    revalidatePath("/admin/subscriptions/canonical");
    return {
      message: "Shadow draft created. No billing or provider operation was started.",
      next: `/admin/subscriptions/canonical/${subscription.id}`,
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function createCanonicalOnboardingAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  let destination: string;
  try {
    const staff = await requireStaff();
    const customerMode = text(formData, "customerMode");
    const aligned = text(formData, "renewalAlignment") === "align_to_renewal";
    const adjustmentMethods = formData.getAll("serviceAdjustmentMethod").map((value) => String(value));
    const adjustmentAmounts = formData.getAll("serviceAdjustmentAmount").map((value) => String(value).trim());
    const adjustmentReasons = formData.getAll("serviceAdjustmentReason").map((value) => String(value).trim());
    const rawPhone = optionalText(formData, "newCustomerPhone");
    const phone = rawPhone ? normalizeWhatsAppPhone(rawPhone) : null;
    if (rawPhone && !phone) return { error: "Enter the new customer phone with a valid country code." };

    const labels = formData.getAll("serviceLabel").map((value) => String(value).trim());
    const amounts = formData.getAll("serviceAmount").map((value) => String(value).trim());
    const classifications = formData.getAll("serviceClassification").map((value) => String(value));
    const deviceIds = formData.getAll("serviceDeviceId").map((value) => String(value).trim());
    const assignmentIds = formData.getAll("serviceAssignmentId").map((value) => String(value).trim());
    if (!labels.length || labels.some((label) => !label)) return { error: "Every tracking service needs a label." };
    if (amounts.length !== labels.length || amounts.some((amount) => !amount)) return { error: "Every tracking service needs an explicit cycle price." };

    const result = await createCanonicalOnboarding({
      customer: customerMode === "existing" ? {
        existingCustomerId: text(formData, "customerId"),
      } : {
        firstName: optionalText(formData, "newCustomerFirstName"),
        lastName: optionalText(formData, "newCustomerLastName"),
        company: optionalText(formData, "newCustomerCompany"),
        email: optionalText(formData, "newCustomerEmail"),
        phone,
        address: optionalText(formData, "newCustomerAddress"),
        city: optionalText(formData, "newCustomerCity"),
        country: optionalText(formData, "newCustomerCountry"),
        invoiceCc: optionalText(formData, "newCustomerInvoiceCc"),
        invoiceBcc: optionalText(formData, "newCustomerInvoiceBcc"),
        notes: optionalText(formData, "newCustomerNotes"),
      },
      name: text(formData, "name"),
      reference: optionalText(formData, "reference"),
      billingIntervalMonths: Number(text(formData, "billingIntervalMonths")),
      collectionMethod: text(formData, "collectionMethod") as "manual_invoice" | "stripe_autocharge",
      currency: text(formData, "currency") || "XCD",
      defaultAgreedAmountPerCycle: amounts[0],
      commercialStartDate: text(formData, "commercialStartDate"),
      billingAnchorDate: text(formData, "billingAnchorDate"),
      nextBillingDate: text(formData, "nextBillingDate"),
      gracePeriodDays: Number(text(formData, "gracePeriodDays") || "7"),
      creationKey: optionalText(formData, "creationKey"),
      renewalAlignment: aligned ? "align_to_renewal" : "new_cycle",
      authorizedById: staff.sub,
      items: labels.map((label, index) => {
        const method = adjustmentMethods[index];
        const hasAdjustment = aligned && (method === "daily_proration" || method === "monthly_rounded" || method === "manual_amount");
        return {
          label,
          agreedAmountPerCycle: amounts[index],
          rateClassification: classifications[index] === "negotiated" ? "negotiated" as const : "standard" as const,
          rateChangeReason: classifications[index] === "negotiated" ? "Initial negotiated onboarding rate" : "Initial onboarding rate",
          deviceId: deviceIds[index] || null,
          serviceAssignmentId: assignmentIds[index] || null,
          createdById: staff.sub,
          initialAdjustment: hasAdjustment
            ? {
              method: method as "daily_proration" | "monthly_rounded" | "manual_amount",
              manualAmount: adjustmentAmounts[index] || null,
              reason: adjustmentReasons[index] || null,
            }
            : null,
        };
      }),
    });
    await recordOperationalEvent({
      category: "subscription.onboarding_draft_created",
      summary: "Customer subscription draft created through the onboarding wizard.",
      customerId: result.customerId,
      actorUserId: staff.sub,
      payload: { subscriptionId: result.subscription.id, renewalAlignment: aligned ? "align_to_renewal" : "new_cycle" },
    });
    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${result.customerId}`);
    revalidatePath("/admin/devices");
    revalidatePath("/admin/subscriptions/canonical");
    destination = subscriptionServicesPath(result.subscription.id);
  } catch (error) {
    return actionError(error);
  }
  // Leave this wizard with a server redirect. Returning `{ next }` plus client `router.push`
  // re-sends the large `/new` RSC payload on the action response, so `useActionState` stays
  // pending on Review even though the draft was saved.
  redirect(destination);
}

export async function recreateCanonicalSubscriptionAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  let destination: string;
  try {
    const staff = await requireStaff();
    const sourceSubscriptionId = text(formData, "recreateSourceId");
    if (!sourceSubscriptionId) return { error: "Choose the agreement to recreate." };
    const labels = formData.getAll("serviceLabel").map((value) => String(value).trim());
    const amounts = formData.getAll("serviceAmount").map((value) => String(value).trim());
    const classifications = formData.getAll("serviceClassification").map((value) => String(value));
    const deviceIds = formData.getAll("serviceDeviceId").map((value) => String(value).trim());
    const assignmentIds = formData.getAll("serviceAssignmentId").map((value) => String(value).trim());
    const sourceItemIds = formData.getAll("serviceSourceItemId").map((value) => String(value).trim());
    if (!labels.length || labels.some((label) => !label)) return { error: "Every tracking service needs a label." };
    if (amounts.length !== labels.length || sourceItemIds.length !== labels.length || amounts.some((amount) => !amount)) {
      return { error: "Every tracking service needs an explicit cycle price." };
    }
    const creationKey = optionalText(formData, "creationKey");
    if (!creationKey) return { error: "Reload this page and confirm the new agreement again." };
    const aligned = text(formData, "renewalAlignment") === "align_to_renewal";
    const adjustmentMethods = formData.getAll("serviceAdjustmentMethod").map((value) => String(value));
    const adjustmentAmounts = formData.getAll("serviceAdjustmentAmount").map((value) => String(value).trim());
    const adjustmentReasons = formData.getAll("serviceAdjustmentReason").map((value) => String(value).trim());
    const collectionMethod = text(formData, "collectionMethod") === "stripe_autocharge" ? "stripe_autocharge" as const : "manual_invoice" as const;
    const commercialStartDate = text(formData, "commercialStartDate");
    const billingAnchorDate = text(formData, "billingAnchorDate");
    const nextBillingDate = text(formData, "nextBillingDate");
    if (!commercialStartDate || !billingAnchorDate || !nextBillingDate) {
      return { error: "Choose the service start date and renewal before recreating." };
    }

    const result = await recreateSubscriptionFromWizard({
      sourceSubscriptionId,
      stripeStatuses: [],
      name: text(formData, "name"),
      reference: optionalText(formData, "reference"),
      billingIntervalMonths: Number(text(formData, "billingIntervalMonths")),
      collectionMethod,
      currency: text(formData, "currency") || "XCD",
      gracePeriodDays: Number(text(formData, "gracePeriodDays") || "7"),
      commercialStartDate,
      billingAnchorDate,
      nextBillingDate,
      renewalAlignment: aligned ? "align_to_renewal" : "new_cycle",
      creationKey,
      authorizedById: staff.sub,
      services: labels.map((label, index) => {
        const method = adjustmentMethods[index];
        const hasAdjustment = aligned && (method === "daily_proration" || method === "monthly_rounded" || method === "manual_amount");
        return {
          sourceItemId: sourceItemIds[index] || null,
          label,
          agreedAmountPerCycle: amounts[index] ?? "",
          rateClassification: classifications[index] === "negotiated" ? "negotiated" as const : "standard" as const,
          deviceId: deviceIds[index] || null,
          serviceAssignmentId: assignmentIds[index] || null,
          initialAdjustment: hasAdjustment
            ? {
              method: method as "daily_proration" | "monthly_rounded" | "manual_amount",
              manualAmount: adjustmentAmounts[index] || null,
              reason: adjustmentReasons[index] || null,
            }
            : null,
        };
      }),
    });
    await recordOperationalEvent({
      category: "subscription.recreated",
      summary: "Subscription recreated. The previous agreement was closed and no payment was sent.",
      customerId: result.customerId,
      actorUserId: staff.sub,
      payload: { sourceSubscriptionId, subscriptionId: result.subscriptionId },
    });
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/subscriptions/canonical/${sourceSubscriptionId}`);
    revalidatePath(`/admin/customers/${result.customerId}`);
    destination = result.collectionMethod === "stripe_autocharge"
      ? subscriptionCollectionPath(result.subscriptionId)
      : subscriptionServicesPath(result.subscriptionId);
  } catch (error) {
    return actionError(error);
  }
  redirect(destination);
}

export async function addCanonicalDraftItemAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const { session, subscription } = await requireManageableCanonicalSubscription(subscriptionId);
    await addBillableServiceToSubscription(subscriptionId, {
      label: text(formData, "label"),
      notes: optionalText(formData, "notes"),
      serviceActivatedDate: optionalText(formData, "serviceActivatedDate"),
      billingEffectiveFrom: optionalText(formData, "billingEffectiveFrom"),
      billingEffectiveUntil: optionalText(formData, "billingEffectiveUntil"),
      agreedAmountPerCycle: optionalText(formData, "agreedAmountPerCycle"),
      rateClassification: text(formData, "classification") === "negotiated" ? "negotiated" : "standard",
      rateChangeReason: optionalText(formData, "changeReason"),
      createdById: session.sub,
    });
    await recordOperationalEvent({
      category: "subscription.service_added",
      summary: "Subscription service added by staff.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: "Service added. It joins recurring billing on its configured effective date; no invoice or notification was created." };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * The single contextual "Add service" flow. Creates the service, its rate, optional
 * hardware link and optional agreed partial-period record in ONE transaction. It never
 * creates an invoice, touches Stripe, or notifies the customer. Retries are safe: the
 * form's creationKey makes a repeated submission return the first result.
 */
export async function addServiceAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  let destination: string;
  try {
    const { session, subscription } = await requireManageableCanonicalSubscription(subscriptionId);
    const hardwareKind = text(formData, "hardwareKind");
    const adjustmentMethod = text(formData, "adjustmentMethod");
    const result = await addServiceToSubscription({
      subscriptionId,
      creationKey: text(formData, "creationKey"),
      label: text(formData, "label"),
      startDate: text(formData, "startDate"),
      agreedAmountPerCycle: text(formData, "agreedAmountPerCycle"),
      rateClassification: text(formData, "classification") === "negotiated" ? "negotiated" : "standard",
      notes: optionalText(formData, "notes"),
      hardware: hardwareKind === "device"
        ? { kind: "device", deviceId: text(formData, "deviceId") }
        : hardwareKind === "assignment"
          ? { kind: "assignment", assignmentId: text(formData, "assignmentId") }
          : { kind: "none" },
      adjustment: adjustmentMethod === "daily_proration" || adjustmentMethod === "monthly_rounded" || adjustmentMethod === "manual_amount"
        ? { method: adjustmentMethod, manualAmount: optionalText(formData, "adjustmentAmount"), reason: optionalText(formData, "adjustmentReason") }
        : { method: "none" },
      actorUserId: session.sub,
    });
    if (result.created) {
      await recordOperationalEvent({
        category: "subscription.service_added",
        summary: "Service added to an existing subscription through the add-service flow.",
        customerId: subscription.customerId,
        actorUserId: session.sub,
        payload: {
          subscriptionId,
          subscriptionItemId: result.subscriptionItemId,
          hardware: hardwareKind || "none",
          initialAdjustment: result.proration
            ? { method: result.proration.method, amountCents: result.proration.amountCents, isOverride: result.proration.isOverride }
            : null,
        },
      });
    }
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    revalidatePath("/admin/devices");
    destination = subscriptionServicesPath(subscriptionId);
  } catch (error) {
    return actionError(error);
  }
  // Same as onboarding: a returned `{ next }` keeps this wizard pending while the current
  // page's RSC payload is flushed. Redirect skips that append and lands on Services.
  redirect(destination);
}

/**
 * Creates a DRAFT invoice for an AGREED partial-period charge and sends staff to the
 * invoice editor to customize it (extra lines such as hardware) before finalizing.
 * Gated: unavailable in production until the operations flag is enabled, needs the
 * reviewed preview token plus an explicit confirmation, and never numbers, sends or collects.
 */
export async function createServiceAdjustmentInvoiceAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  const subscriptionItemId = text(formData, "subscriptionItemId");
  try {
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    if (text(formData, "confirmInvoice") !== "yes") {
      return { error: "Tick the confirmation to create this invoice. It will be created open and will not be sent." };
    }
    const result = await createAnnualServiceAdjustmentInvoice({
      subscriptionItemId,
      generationKey: text(formData, "generationKey"),
      confirmationToken: text(formData, "confirmationToken"),
      confirmed: true,
      authorizedById: session.sub,
      // Always a draft first: staff review it, add lines (for example a hardware fee),
      // then finalize deliberately from the invoice editor.
      finalize: false,
    });
    if (result.created) {
      await recordOperationalEvent({
        category: "subscription.adjustment_invoice_created",
        summary: "Draft invoice created for an agreed partial-period charge. Not finalized or sent.",
        customerId: subscription.customerId,
        actorUserId: session.sub,
        payload: { subscriptionId, subscriptionItemId, invoiceId: result.invoice?.invoiceId ?? null },
      });
    }
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/customers/${subscription.customerId}/billing`);
    revalidatePath("/admin/tl-invoices");
    const invoiceId = result.invoice?.invoiceId ?? null;
    return {
      message: result.created
        ? "Draft invoice created. Add any extra lines, then finalize it when ready. Nothing has been sent or collected."
        : "An invoice already exists for this charge; nothing was duplicated.",
      next: invoiceId ? `/admin/tl-invoices/${invoiceId}` : undefined,
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateCanonicalDraftItemAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    await requireEditableDraftItem(subscriptionId, subscriptionItemId);
    await updateDraftSubscriptionItemCommercialDetails({
      subscriptionItemId,
      label: text(formData, "label"),
      notes: optionalText(formData, "notes"),
      serviceActivatedDate: optionalText(formData, "serviceActivatedDate"),
      billingEffectiveFrom: optionalText(formData, "billingEffectiveFrom"),
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    return { message: "Draft service details updated." };
  } catch (error) {
    return actionError(error);
  }
}

export async function scheduleCanonicalDraftRateAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    await scheduleSubscriptionItemRate({
      subscriptionItemId,
      agreedAmountPerCycle: text(formData, "agreedAmountPerCycle"),
      effectiveFrom: text(formData, "effectiveFrom"),
      effectiveUntil: optionalText(formData, "effectiveUntil"),
      classification: text(formData, "classification") === "standard" ? "standard" : "negotiated",
      changeReason: optionalText(formData, "changeReason"),
      createdById: session.sub,
    });
    await recordOperationalEvent({
      category: "subscription.rate_scheduled",
      summary: "Subscription service rate change scheduled by staff.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, effectiveFrom: text(formData, "effectiveFrom") },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: "Rate change scheduled. Historical prices remain unchanged and future billing uses the effective-dated rate." };
  } catch (error) {
    return actionError(error);
  }
}

export async function scheduleCanonicalDraftItemEndAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    await scheduleSubscriptionItemEnd({
      subscriptionItemId,
      effectiveUntil: text(formData, "effectiveUntil"),
    });
    await recordOperationalEvent({
      category: "subscription.service_end_scheduled",
      summary: "Subscription service end scheduled by staff.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, effectiveUntil: text(formData, "effectiveUntil") },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: "Service end scheduled. Historical financial records remain unchanged." };
  } catch (error) {
    return actionError(error);
  }
}

async function requireOpenCanonicalServiceAssignment(subscriptionItemId: string, assignmentId: string) {
  const assignment = await prisma.serviceAssignment.findFirst({
    where: { id: assignmentId, subscriptionItemId, endDate: null, status: { not: "cancelled" } },
    select: { id: true, customerId: true, deviceId: true, device: { select: { simCardId: true } } },
  });
  if (!assignment) throw new CanonicalSubscriptionUiError("ASSIGNMENT_ITEM_MISMATCH", "The tracker assignment is no longer open for this subscription service.");
  return assignment;
}

export async function pauseCanonicalServiceAssignmentAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const assignmentId = text(formData, "assignmentId");
    const reason = parseServicePauseReason(text(formData, "pauseReason"));
    const deviceDisposition = parseServicePauseDisposition(text(formData, "deviceDisposition"));
    if (!assignmentId) return { error: "A current tracker assignment is required." };
    if (!reason) return { error: "Select a pause reason." };
    if (!deviceDisposition) return { error: "Select a tracker disposition." };
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const assignment = await requireOpenCanonicalServiceAssignment(subscriptionItemId, assignmentId);
    // Unlike the vehicle-sold flow (which ends billing by date), a plain pause keeps the service on
    // the subscription but takes it out of the next renewal, in the same transaction as the tracker.
    const result = await pauseServiceAssignment({ assignmentId, reason, note: optionalText(formData, "pauseNote"), deviceDisposition, actorUserId: session.sub, pauseSubscriptionItem: true });
    if (!result.ok) return { error: result.error };
    await recordOperationalEvent({
      category: "subscription.service_paused",
      summary: "Subscription service paused and tracker removal recorded by staff.",
      customerId: subscription.customerId,
      deviceId: assignment.deviceId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, assignmentId, reason, deviceDisposition, billingPaused: result.subscriptionItemPaused },
    });
    revalidateCanonicalServiceOperation({ subscriptionId, customerId: subscription.customerId, deviceId: assignment.deviceId, simCardId: assignment.device.simCardId });
    const scheduleNote = result.pausedRecurringSchedules ? ` Paused ${result.pausedRecurringSchedules} linked recurring invoice schedule${result.pausedRecurringSchedules === 1 ? "" : "s"}.` : "";
    return { message: `Service paused and tracker ${SERVICE_PAUSE_DISPOSITION_OUTCOME[deviceDisposition]}.${scheduleNote}${result.subscriptionItemPaused ? pauseBillingNotice(subscription.collectionMethod, subscription.nextBillingDate) : ""}` };
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Reverse of the pause above: reactivates the tracker and returns the paused service to active,
 * so it is billed again from the next renewal. Nothing is invoiced or charged for the paused time.
 * Stripe is never changed here; for card billing the quantity check on the subscription page
 * shows whether Stripe needs raising.
 */
export async function resumeCanonicalServiceAssignmentAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const assignmentId = text(formData, "assignmentId");
    if (!assignmentId) return { error: "A current tracker assignment is required." };
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const item = await prisma.subscriptionItem.findUnique({ where: { id: subscriptionItemId }, select: { status: true, billingEffectiveUntil: true } });
    if (!item || ["ended", "canceled"].includes(item.status)) {
      return { error: "This service has ended, so its tracker cannot be resumed here." };
    }
    if (item.billingEffectiveUntil) {
      // Sold, lost or scheduled-to-end services stop billing by date; resuming the tracker would not restore it.
      return { error: "This service has a billing end date, so it cannot be resumed. Add a new service to bill this tracker again." };
    }
    const assignment = await requireOpenCanonicalServiceAssignment(subscriptionItemId, assignmentId);
    const result = await resumeServiceAssignment({ assignmentId, actorUserId: session.sub, resumeSubscriptionItem: true });
    if (!result.ok) return { error: result.error };
    await recordOperationalEvent({
      category: "subscription.service_resumed",
      summary: "Subscription service tracker resumed by staff.",
      customerId: subscription.customerId,
      deviceId: assignment.deviceId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, assignmentId, billingResumed: result.subscriptionItemResumed },
    });
    revalidateCanonicalServiceOperation({ subscriptionId, customerId: subscription.customerId, deviceId: assignment.deviceId, simCardId: assignment.device.simCardId });
    return { message: `Service resumed and tracker marked assigned.${resumeBillingNotice(subscription.collectionMethod, subscription.nextBillingDate, result.subscriptionItemResumed)}` };
  } catch (error) {
    return actionError(error);
  }
}

export async function removeCanonicalServiceForVehicleSaleAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const assignmentId = text(formData, "assignmentId");
    const effectiveUntil = text(formData, "effectiveUntil");
    const deviceDisposition = parseServicePauseDisposition(text(formData, "deviceDisposition"));
    if (!assignmentId) return { error: "A current tracker assignment is required." };
    if (!effectiveUntil) return { error: "Choose the date on which billing ends." };
    if (!deviceDisposition) return { error: "Select a tracker disposition." };
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const assignment = await requireOpenCanonicalServiceAssignment(subscriptionItemId, assignmentId);
    const ended = await scheduleSubscriptionItemEnd({ subscriptionItemId, effectiveUntil });
    const note = ["Vehicle sold; tracker removal.", optionalText(formData, "removalNote")].filter(Boolean).join(" ");
    const result = await endServiceAssignmentForRemoval({
      assignmentId,
      note,
      deviceDisposition,
      endDate: effectiveUntil,
    });
    if (!result.ok) return { error: result.error };
    await recordOperationalEvent({
      category: "subscription.vehicle_sold_tracker_removed",
      summary: "Vehicle sold — service end scheduled and tracker removal recorded by staff.",
      customerId: subscription.customerId,
      deviceId: assignment.deviceId,
      actorUserId: session.sub,
      payload: {
        subscriptionId,
        subscriptionItemId,
        assignmentId,
        effectiveUntil,
        deviceDisposition,
        note,
        canceledUnbilled: ended.mode === "cancel_unbilled",
      },
    });
    revalidateCanonicalServiceOperation({ subscriptionId, customerId: subscription.customerId, deviceId: assignment.deviceId, simCardId: assignment.device.simCardId });
    const scheduleNote = result.pausedRecurringSchedules ? ` Paused ${result.pausedRecurringSchedules} linked recurring invoice schedule${result.pausedRecurringSchedules === 1 ? "" : "s"}.` : "";
    const billingNote = ended.mode === "cancel_unbilled"
      ? "This service was canceled without billing on this subscription"
      : `Billing ends on ${effectiveUntil}`;
    return { message: `${billingNote}; tracker ${SERVICE_PAUSE_DISPOSITION_OUTCOME[deviceDisposition]}.${scheduleNote}${pauseBillingNotice(subscription.collectionMethod)}` };
  } catch (error) {
    return actionError(error);
  }
}
/**
 * The tracked asset is gone for good (e.g. a boat sank) and the tracker cannot be recovered.
 * Ends billing for the service, ends the installation and writes the device off as `lost`
 * in one transaction. Existing invoices are only reported, never changed.
 */
export async function recordCanonicalAssetLossAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const assignmentId = text(formData, "assignmentId");
    const lossDate = text(formData, "lossDate");
    const reason = parseAssetLossReason(text(formData, "lossReason"));
    if (!assignmentId) return { error: "A current tracker assignment is required." };
    if (!lossDate) return { error: "Choose the date the asset was lost." };
    if (!reason) return { error: "Select what happened to the asset." };
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    await requireOpenCanonicalServiceAssignment(subscriptionItemId, assignmentId);
    const result = await recordCanonicalAssetLoss({
      subscriptionId,
      subscriptionItemId,
      assignmentId,
      lossDate,
      reason,
      note: optionalText(formData, "lossNote"),
      actorUserId: session.sub,
    });
    revalidateCanonicalServiceOperation({ subscriptionId, customerId: result.customerId, deviceId: result.deviceId, simCardId: result.previousSimId });
    revalidatePath("/admin/tl-invoices");
    const simNote = result.previousSimId ? " The SIM was unlinked from the device; suspend or cancel it with the carrier if it should stop costing money." : "";
    return { message: `Asset recorded as lost. Billing ends ${lossDate}, the installation is closed and the tracker is written off.${simNote}${pauseBillingNotice(subscription.collectionMethod)}${formatOpenInvoicesNotice(result.openInvoices)}` };
  } catch (error) {
    return actionError(error);
  }
}

export async function assignCanonicalServiceDeviceAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const deviceId = text(formData, "deviceId");
    const assignedOn = text(formData, "assignedOn");
    if (!deviceId) return { error: "Choose a tracker to assign." };
    if (!assignedOn) return { error: "Choose the date the tracker was installed." };
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const hardware = await assignDeviceToCanonicalService({ subscriptionItemId, deviceId, assignedOn });
    await recordOperationalEvent({
      category: "subscription.hardware_assigned",
      summary: "Tracker assigned to a service that had none.",
      customerId: subscription.customerId,
      deviceId: hardware.deviceId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, assignmentId: hardware.assignmentId, deviceId: hardware.deviceId, assignedOn },
    });
    revalidateCanonicalServiceOperation({
      subscriptionId,
      customerId: subscription.customerId,
      deviceId: hardware.deviceId,
      simCardId: hardware.simCardId,
    });
    return { message: "Tracker assigned to this service. The price and billing dates were not changed." };
  } catch (error) {
    return actionError(error);
  }
}

export async function replaceCanonicalServiceHardwareAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    await replaceSubscriptionItemHardware({
      subscriptionItemId,
      replacementAssignmentId: text(formData, "replacementAssignmentId"),
      replacedOn: text(formData, "replacedOn"),
    });
    await recordOperationalEvent({
      category: "subscription.hardware_replaced",
      summary: "Service hardware replacement recorded by staff.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, replacementAssignmentId: text(formData, "replacementAssignmentId"), replacedOn: text(formData, "replacedOn") },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    return { message: "Hardware assignment replaced. The prior service and device history were preserved." };
  } catch (error) {
    return actionError(error);
  }
}

export async function transferCanonicalServiceAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const targetSubscriptionId = text(formData, "targetSubscriptionId");
    await requireManageableCanonicalSubscription(targetSubscriptionId);
    await transferSubscriptionItem({
      sourceSubscriptionItemId: subscriptionItemId,
      targetSubscriptionId,
      transferDate: text(formData, "transferDate"),
      label: optionalText(formData, "label"),
      agreedAmountPerCycle: optionalText(formData, "agreedAmountPerCycle"),
      rateClassification: text(formData, "classification") === "standard" ? "standard" : "negotiated",
      changeReason: optionalText(formData, "changeReason"),
      successorAssignmentId: optionalText(formData, "successorAssignmentId"),
      createdById: session.sub,
    });
    await recordOperationalEvent({
      category: "subscription.service_transferred",
      summary: "Service transferred between customer agreements by staff.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, targetSubscriptionId, transferDate: text(formData, "transferDate") },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/canonical/${targetSubscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: "Service transferred. Historical service and pricing attribution were preserved." };
  } catch (error) {
    return actionError(error);
  }
}

export async function transferCanonicalServiceToCustomerAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const destinationMode = text(formData, "destinationMode") === "existing_agreement"
      ? "existing_agreement" as const
      : "new_agreement" as const;
    const customerId = optionalText(formData, "customerId");
    const destination = destinationMode === "existing_agreement"
      ? {
        mode: "existing_agreement" as const,
        customerId: customerId ?? "",
        targetSubscriptionId: text(formData, "targetSubscriptionId"),
      }
      : {
        mode: "new_agreement" as const,
        customerId,
        newCustomer: customerId ? null : {
          company: optionalText(formData, "newCustomerCompany"),
          firstName: optionalText(formData, "newCustomerFirstName"),
          lastName: optionalText(formData, "newCustomerLastName"),
          email: optionalText(formData, "newCustomerEmail"),
          phone: optionalText(formData, "newCustomerPhone"),
        },
        name: text(formData, "name"),
        billingIntervalMonths: Number(text(formData, "billingIntervalMonths")),
        commercialStartDate: text(formData, "commercialStartDate"),
        nextBillingDate: text(formData, "nextBillingDate"),
      };
    const result = await transferSubscriptionItemToCustomer({
      sourceSubscriptionItemId: subscriptionItemId,
      transferDate: text(formData, "transferDate"),
      agreedAmountPerCycle: optionalText(formData, "agreedAmountPerCycle"),
      rateClassification: text(formData, "classification") === "standard" ? "standard" : "negotiated",
      changeReason: optionalText(formData, "changeReason"),
      createdById: session.sub,
      destination,
    });
    const sourceCustomer = await prisma.customer.findUnique({
      where: { id: subscription.customerId },
      select: { company: true, firstName: true, lastName: true },
    });
    const fromLabel = sourceCustomer?.company?.trim()
      || [sourceCustomer?.firstName, sourceCustomer?.lastName].filter(Boolean).join(" ").trim()
      || "the previous customer";
    await recordOperationalEvent({
      category: "subscription.service_transferred_to_customer",
      summary: "Service transferred to another customer by staff.",
      customerId: result.destinationCustomerId,
      actorUserId: session.sub,
      payload: {
        sourceSubscriptionId: subscriptionId,
        sourceCustomerId: subscription.customerId,
        subscriptionItemId,
        targetSubscriptionId: result.targetSubscriptionId,
        destinationCustomerId: result.destinationCustomerId,
        destinationMode,
        transferDate: text(formData, "transferDate"),
      },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath(`/admin/subscriptions/canonical/${result.targetSubscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    revalidatePath(`/admin/customers/${result.destinationCustomerId}/subscriptions`);
    revalidatePath("/admin/devices");
    const notice = new URLSearchParams({ notice: "transferred", from: fromLabel });
    return {
      message: "Service transferred to the destination customer. Historical invoices stay with the previous customer.",
      next: `${subscriptionBillingPath(result.targetSubscriptionId)}?${notice.toString()}`,
    };
  } catch (error) {
    return actionError(error);
  }
}

export async function adoptPredecessorHardwareAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const hardware = await adoptPredecessorHardware({ successorItemId: subscriptionItemId });
    await recordOperationalEvent({
      category: "subscription.hardware_adopted_from_predecessor",
      summary: "Tracker and SIM brought across from the previous service after a transfer.",
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, subscriptionItemId, deviceId: hardware.deviceId, simCardId: hardware.simCardId },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: "Tracker and SIM are now on this service." };
  } catch (error) {
    return actionError(error);
  }
}

export async function transitionCanonicalSubscriptionLifecycleAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const { session, subscription } = await requireManageableCanonicalSubscription(subscriptionId);
    const target = text(formData, "targetLifecycle");
    if (!["active", "paused", "ended", "canceled"].includes(target)) {
      return { error: "Choose a permitted lifecycle outcome." };
    }
    const note = text(formData, "confirmationNote");
    if (!note) return { error: "A staff reason is required for a lifecycle change." };
    await transitionCanonicalSubscriptionLifecycle(subscriptionId, target as "active" | "paused" | "ended" | "canceled");
    await recordOperationalEvent({
      category: "subscription.lifecycle_changed",
      summary: `Subscription lifecycle changed to ${target}.`,
      customerId: subscription.customerId,
      actorUserId: session.sub,
      payload: { subscriptionId, from: subscription.lifecycleStatus, to: target, confirmationNote: note },
    });
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical");
    return { message: `Subscription lifecycle updated to ${target.replaceAll("_", " ")}. No invoice, payment, provider, or notification operation was started.` };
  } catch (error) {
    return actionError(error);
  }
}

/** Changes the staff-facing service name. Issued invoices keep the name they were issued with. */
export async function renameCanonicalServiceAction(
  _previous: CanonicalSubscriptionFormState,
  formData: FormData,
): Promise<CanonicalSubscriptionFormState> {
  const subscriptionId = text(formData, "subscriptionId");
  try {
    const subscriptionItemId = text(formData, "subscriptionItemId");
    const { session, subscription } = await requireManageableCanonicalItem(subscriptionId, subscriptionItemId);
    const result = await renameCanonicalSubscriptionItem({
      subscriptionId,
      subscriptionItemId,
      label: text(formData, "label"),
    });
    if (result.changed) {
      await recordOperationalEvent({
        category: "subscription.service_renamed",
        summary: `Service renamed from "${result.previousLabel || "untitled"}" to "${result.label}".`,
        customerId: subscription.customerId,
        actorUserId: session.sub,
        payload: {
          subscriptionId,
          subscriptionItemId,
          previousLabel: result.previousLabel,
          label: result.label,
        },
      });
    }
    revalidatePath(`/admin/subscriptions/canonical/${subscriptionId}`);
    revalidatePath("/admin/subscriptions/canonical/[subscriptionId]", "layout");
    revalidatePath(`/admin/customers/${subscription.customerId}/subscriptions`);
    return {
      message: result.changed
        ? `Renamed to ${result.label}. Invoices already issued keep their original name.`
        : "That is already the service name.",
    };
  } catch (error) {
    return actionError(error);
  }
}
