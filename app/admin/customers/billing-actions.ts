"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { customerWorkspacePath } from "@/lib/admin/customer-workspace-path";

import { getSession } from "@/lib/auth/get-session";
import {
  isSupportedSubscriptionIntervalMonths,
  supportedSubscriptionIntervalMonthsPhrase,
} from "@/lib/domain/canonical-subscription";
import { prisma } from "@/lib/db";
import { assertCustomerNotCanonicalManaged } from "@/lib/services/canonical-ownership-guard-service";
import { sendAppEmail } from "@/lib/email/send-mail";
import {
  openStripeBillingPortal,
  setCustomerBillingMode,
  setCustomerStripeFeePassthrough,
  setCustomerStripeMonthlyRate,
  startStripeCheckout,
  syncCustomerToInvoilessBilling,
} from "@/lib/services/billing-service";
import { enableCustomerBillingLifecycle } from "@/lib/services/billing-lifecycle-service";
import {
  generateAndStorePaidInvoicePdf,
} from "@/lib/services/billing-paid-pdf-service";
import { sendPaidInvoiceReceiptEmail } from "@/lib/services/billing-paid-receipt-email-service";
import { syncStripeInvoicesForCustomer } from "@/lib/services/stripe-invoice-backfill-service";
import { applyLatestPaidStripeInvoiceToRenewals } from "@/lib/services/stripe-renewal-catchup-service";
import {
  createPendingCustomerSubscription,
  getCurrentCustomerSubscription,
} from "@/lib/services/customer-subscription-service";
import { recordOperationalEvent } from "@/lib/services/operational-event-service";
import {
  buildOutstandingInvoiceReminderEmailHtml,
  buildOutstandingInvoiceReminderEmailSubject,
  buildOutstandingInvoiceReminderEmailText,
  buildOutstandingInvoiceReminderWhatsAppTemplateList,
  buildOutstandingInvoiceReminderWhatsAppText,
} from "@/lib/billing/outstanding-invoice-reminder";
import {
  listOutstandingInvoiceReminderCandidates,
} from "@/lib/billing/outstanding-invoice-reminder-service";
import {
  findRecentCheckoutLinkSentAt,
  recordCheckoutLinkSentToCustomer,
} from "@/lib/billing/checkout-link-recent";
import {
  buildStripeCheckoutEmailPreview,
  buildStripeCheckoutAmountLineFromCheckout,
  buildStripeCheckoutWhatsAppPreview,
} from "@/lib/billing/checkout-message-preview";
import {
  checkoutPaymentPlanKey,
  findLatestCheckoutPayLinkTokenForPlan,
  newCheckoutPayLinkToken,
  recordCheckoutPayLinkDestination,
} from "@/lib/stripe/checkout-payment-link";
import { getAppBaseUrl } from "@/lib/stripe/app-url";
import { getCheckoutEmailBcc } from "@/lib/stripe/checkout-email-recipients";
import {
  buildStripeCheckoutAmountLine,
  sendStripePaymentLinkWhatsApp,
} from "@/lib/billing/customer-whatsapp";
import { recordOutboundWhatsAppMessage } from "@/lib/communications/whatsapp-conversation-service";
import { getTwilioContentSid, isTwilioWhatsAppConfigured } from "@/lib/twilio/config";
import { toSmsAddress, toWhatsAppAddress } from "@/lib/twilio/phone";
import { sendTwilioWhatsAppContent } from "@/lib/twilio/whatsapp-send";
import { retryBillingNotificationDelivery } from "@/lib/billing/invoice-notifications";
import { checkoutInitialEmailBody, checkoutInitialLinkNotice } from "@/lib/stripe/checkout-messaging";
import { checkoutStaffPricingNote } from "@/lib/stripe/checkout-fee-copy";
import { parseFeePassthrough } from "@/lib/stripe/fees";
import {
  resendPaymentDeclineEmailForCustomer,
  resendPaymentDeclineWhatsAppForCustomer,
} from "@/lib/stripe/payment-failure-recovery";
import {
  effectiveMonthlyRateForCheckout,
  getDefaultMonthlyRateXcd,
  parseMonthlyRateXcd,
  parseVehicleCount,
} from "@/lib/stripe/checkout-pricing";
import { Prisma, type CustomerBillingMode, type PaymentRemindersPreference } from "@prisma/client";

export type BillingActionState = {
  error: string | null;
  url?: string;
  emailSent?: boolean;
  whatsappSent?: boolean;
  emailError?: string | null;
  whatsappError?: string | null;
  emailTo?: string | null;
  whatsappTo?: string | null;
  emailAttempted?: boolean;
  whatsappAttempted?: boolean;
  message?: string;
};

export type CheckoutSendPreview = {
  customerName: string;
  greetingName: string;
  email: string | null;
  phone: string | null;
  phoneValid: boolean;
  hasRecentLink: boolean;
  recentSentAt: string | null;
  whatsAppConfigured: boolean;
  emailPreviewText: string;
  emailPreviewHtml: string;
  whatsAppPreviewText: string;
};

async function parseCheckoutForm(formData: FormData): Promise<
  | {
      customerId: string;
      months: number;
      monthlyRateXcd: number | null;
      vehicleCount: number;
      useCustomPricing: boolean;
      feePassthrough: boolean;
    }
  | { error: string }
> {
  const customerId = String(formData.get("customerId") ?? "").trim();
  const months = Number(String(formData.get("durationMonths") ?? ""));
  if (!customerId) {
    return { error: "Missing customer id." };
  }
  if (!isSupportedSubscriptionIntervalMonths(months)) {
    return { error: `Choose a valid plan term (${supportedSubscriptionIntervalMonthsPhrase()}).` };
  }

  const vehicleCount = parseVehicleCount(String(formData.get("vehicleCount") ?? "")) ?? 1;

  const rateRaw = String(formData.get("monthlyRateXcd") ?? "").trim();
  const defaultMonthly = await getDefaultMonthlyRateXcd();
  let customMonthly: number | null = null;
  if (rateRaw === "custom") {
    customMonthly = parseMonthlyRateXcd(String(formData.get("customMonthlyRateXcd") ?? ""));
    if (customMonthly == null) {
      return { error: "Enter a valid custom monthly amount for Checkout." };
    }
  }

  const { monthlyRateXcd, useCustomPricing } = effectiveMonthlyRateForCheckout(
    rateRaw,
    customMonthly,
    defaultMonthly,
  );

  if (rateRaw && rateRaw !== "default" && rateRaw !== "custom") {
    const parsed = parseMonthlyRateXcd(rateRaw);
    if (parsed == null) {
      return { error: "Choose a valid monthly rate tier for Checkout." };
    }
  }

  const feePassthrough = parseFeePassthrough(formData.get("processingFeePayer"));

  return { customerId, months, monthlyRateXcd, vehicleCount, useCustomPricing, feePassthrough };
}

async function persistStripeMonthlyRateFromForm(
  customerId: string,
  formData: FormData,
  actorUserId: string | null,
): Promise<{ error: string } | { ok: true }> {
  try {
    const rateRaw = String(formData.get("monthlyRateXcd") ?? "").trim();
    if (rateRaw === "custom") {
      const customMonthly = parseMonthlyRateXcd(String(formData.get("customMonthlyRateXcd") ?? ""));
      if (customMonthly == null) {
        return { error: "Enter a valid custom monthly amount." };
      }
      await setCustomerStripeMonthlyRate(customerId, customMonthly, actorUserId);
      return { ok: true };
    }
    if (rateRaw === "default" || !rateRaw) {
      await setCustomerStripeMonthlyRate(customerId, null, actorUserId);
      return { ok: true };
    }
    const parsed = parseMonthlyRateXcd(rateRaw);
    if (parsed == null) {
      return { error: "Choose a valid monthly rate tier." };
    }
    await setCustomerStripeMonthlyRate(customerId, parsed, actorUserId);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save monthly rate." };
  }
}

async function persistStripeFeePassthroughFromForm(
  customerId: string,
  formData: FormData,
  actorUserId: string | null,
): Promise<{ error: string } | { ok: true }> {
  try {
    await setCustomerStripeFeePassthrough(
      customerId,
      parseFeePassthrough(formData.get("processingFeePayer")),
      actorUserId,
    );
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save processing fee choice." };
  }
}

async function persistCheckoutPricingFromForm(
  customerId: string,
  formData: FormData,
  actorUserId: string | null,
): Promise<{ error: string } | { ok: true }> {
  const saved = await persistStripeMonthlyRateFromForm(customerId, formData, actorUserId);
  if ("error" in saved) return saved;
  return persistStripeFeePassthroughFromForm(customerId, formData, actorUserId);
}

async function resolveCheckoutPayLinkTokenForPlan(input: {
  customerId: string;
  months: number;
  monthlyRateXcd: number | null;
  vehicleCount: number;
  useCustomPricing: boolean;
  feePassthrough: boolean;
}): Promise<{ planKey: string; payLinkToken: string }> {
  const planKey = checkoutPaymentPlanKey({
    durationMonths: input.months,
    vehicleCount: input.vehicleCount,
    monthlyRateXcd: input.monthlyRateXcd,
    useCustomPricing: input.useCustomPricing,
    feePassthrough: input.feePassthrough,
  });
  const existing = await findLatestCheckoutPayLinkTokenForPlan({
    customerId: input.customerId,
    planKey,
  });
  if (existing) return { planKey, payLinkToken: existing.payLinkToken };
  return { planKey, payLinkToken: newCheckoutPayLinkToken() };
}

async function assertCustomerReadyForStripeCheckout(
  customerId: string,
): Promise<{ error: string } | { ok: true }> {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { email: true },
  });
  if (!customer?.email?.trim()) {
    return {
      error:
        "Customer has no email on file. Add one under Edit profile, then create the payment link.",
    };
  }
  return { ok: true };
}

function revalidateCustomerBillingPaths(customerId: string) {
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${customerId}/edit`);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}/messages`);
  revalidatePath(customerWorkspacePath(customerId, "messages"));
  revalidatePath(`/admin/subscriptions/${customerId}/renewals`);
  revalidatePath("/admin/subscriptions/canonical/[subscriptionId]", "layout");
}

export async function setBillingModeAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  const modeRaw = String(formData.get("billingMode") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const mode: CustomerBillingMode =
    modeRaw === "stripe_subscription" ? "stripe_subscription" : "manual_legacy";

  try {
    // Billing mode is legacy provider routing; canonical agreements carry their own collection method.
    await assertCustomerNotCanonicalManaged(customerId);
    await setCustomerBillingMode(customerId, mode, session.sub);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update billing mode." };
  }

  revalidatePath(`/admin/customers/${customerId}/edit`);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath("/admin/customers");
  return { error: null };
}

export async function setPaymentRemindersAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  const raw = String(formData.get("paymentReminders") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const preference: PaymentRemindersPreference =
    raw === "on" || raw === "off" || raw === "auto" ? raw : "auto";

  await prisma.customer.update({
    where: { id: customerId },
    data: { paymentReminders: preference },
  });

  await recordOperationalEvent({
    category: "billing.mode_changed",
    customerId,
    actorUserId: session.sub,
    summary: `Payment reminders set to ${preference}`,
    payload: { paymentReminders: preference },
  });

  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}`);
  return { error: null };
}

export async function getStripeCheckoutSendPreview(
  formData: FormData,
): Promise<CheckoutSendPreview | { error: string }> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const parsed = await parseCheckoutForm(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const customer = await prisma.customer.findUnique({
    where: { id: parsed.customerId },
    select: { company: true, firstName: true, lastName: true, email: true, phone: true },
  });
  if (!customer) {
    return { error: "Customer not found." };
  }

  const customerName =
    customer.company?.trim() ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim() ||
    "Customer";

  const greetingName =
    customer.company?.trim() ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim() ||
    "there";

  const recent = await findRecentCheckoutLinkSentAt(parsed.customerId);
  const amountLine = buildStripeCheckoutAmountLineFromCheckout({
    monthlyRateXcd: parsed.monthlyRateXcd,
    durationMonths: parsed.months,
    vehicleCount: parsed.vehicleCount,
    feePassthrough: parsed.feePassthrough,
  });
  const emailPreview = buildStripeCheckoutEmailPreview({
    greetingName,
    durationMonths: parsed.months,
    monthlyRateXcd: parsed.monthlyRateXcd,
    vehicleCount: parsed.vehicleCount,
    feePassthrough: parsed.feePassthrough,
  });

  return {
    customerName,
    greetingName,
    email: customer.email?.trim() || null,
    phone: customer.phone?.trim() || null,
    phoneValid: Boolean(toWhatsAppAddress(customer.phone)),
    hasRecentLink: Boolean(recent),
    recentSentAt: recent ? recent.toISOString() : null,
    whatsAppConfigured: isTwilioWhatsAppConfigured(),
    emailPreviewText: emailPreview.text,
    emailPreviewHtml: emailPreview.html,
    whatsAppPreviewText: buildStripeCheckoutWhatsAppPreview({
      firstName: customer.firstName?.trim() || greetingName,
      amountLine,
      durationMonths: parsed.months,
      isResend: Boolean(recent),
    }),
  };
}

function parseCheckoutSendFlags(formData: FormData): {
  sendEmail: boolean;
  sendWhatsApp: boolean;
  forceResend: boolean;
} {
  return {
    sendEmail: formData.get("sendEmail") === "on" || formData.get("sendEmail") === "true",
    sendWhatsApp: formData.get("sendWhatsApp") === "on" || formData.get("sendWhatsApp") === "true",
    forceResend: formData.get("forceResend") === "on" || formData.get("forceResend") === "true",
  };
}

export async function sendStripeCheckoutToCustomerAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  try {
    const session = await getSession();
    if (!session) {
      return { error: "You must be signed in." };
    }

    const parsed = await parseCheckoutForm(formData);
    if ("error" in parsed) {
      return { error: parsed.error };
    }

    const flags = parseCheckoutSendFlags(formData);
    if (!flags.sendEmail && !flags.sendWhatsApp) {
      return { error: "Choose email and/or WhatsApp to send the payment link." };
    }

    const customer = await prisma.customer.findUnique({
      where: { id: parsed.customerId },
      select: {
        id: true,
        email: true,
        phone: true,
        company: true,
        firstName: true,
        lastName: true,
      },
    });
    if (!customer) {
      return { error: "Customer not found." };
    }

    if (flags.sendEmail && !customer.email?.trim()) {
      return { error: "Customer has no email on file. Add one on the profile, or send WhatsApp only." };
    }
    if (flags.sendWhatsApp && !toWhatsAppAddress(customer.phone)) {
      return {
        error: "Customer has no valid phone for WhatsApp. Add a mobile number on the profile, or send email only.",
      };
    }

    const recent = await findRecentCheckoutLinkSentAt(parsed.customerId);
    if (recent && !flags.forceResend) {
      return {
        error:
          "A payment link was already sent to this customer recently. Confirm resend in the dialog and try again.",
      };
    }

    const saved = await persistCheckoutPricingFromForm(parsed.customerId, formData, session.sub);
    if ("error" in saved) {
      return { error: saved.error };
    }

    const { planKey, payLinkToken } = await resolveCheckoutPayLinkTokenForPlan({
      customerId: parsed.customerId,
      months: parsed.months,
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      useCustomPricing: parsed.useCustomPricing,
      feePassthrough: parsed.feePassthrough,
    });
    const stableUrl = `${getAppBaseUrl()}/pay/go/${encodeURIComponent(payLinkToken)}`;

    const checkout = await startStripeCheckout(parsed.customerId, parsed.months, session.sub, {
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      useCustomPricing: parsed.useCustomPricing,
      feePassthrough: parsed.feePassthrough,
    });
    if (!checkout.ok) {
      return { error: checkout.error };
    }

    await recordCheckoutPayLinkDestination({
      customerId: parsed.customerId,
      actorUserId: session.sub,
      planKey,
      payLinkToken,
      checkoutSessionId: checkout.sessionId,
      payUrl: checkout.url,
    });

    revalidateCustomerBillingPaths(parsed.customerId);

    const greetingName =
      customer.company?.trim() ||
      [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim() ||
      "there";

    const amountLine = buildStripeCheckoutAmountLine({
      monthlyRateXcd: parsed.monthlyRateXcd,
      durationMonths: parsed.months,
      vehicleCount: parsed.vehicleCount,
      feePassthrough: parsed.feePassthrough,
    });

    const emailAttempted = Boolean(flags.sendEmail && customer.email?.trim());
    const whatsappAttempted = Boolean(flags.sendWhatsApp);
    const emailTo = emailAttempted ? customer.email!.trim() : null;
    const whatsappTo = whatsappAttempted ? toSmsAddress(customer.phone) : null;

    let emailSent = false;
    let whatsappSent = false;
    let emailError: string | null = null;
    let whatsappError: string | null = null;
    let whatsappMessageSid: string | null = null;
    const partialErrors: string[] = [];

    if (emailAttempted && emailTo) {
      const emailBody = checkoutInitialEmailBody({
        greetingName,
        paymentUrl: stableUrl,
        durationMonths: parsed.months,
        monthlyRateXcd: parsed.monthlyRateXcd,
        vehicleCount: parsed.vehicleCount,
        feePassthrough: parsed.feePassthrough,
      });
      const sent = await sendAppEmail({
        to: emailTo,
        bcc: getCheckoutEmailBcc(),
        subject: "Complete your Track Lucia subscription payment",
        text: emailBody.text,
        html: emailBody.html,
      });
      if (sent.ok) {
        emailSent = true;
        await recordOperationalEvent({
          category: "communication.message_sent",
          customerId: parsed.customerId,
          actorUserId: session.sub,
          summary: `Checkout payment link emailed to ${emailTo}`,
          payload: {
            channel: "email",
            kind: "stripe_checkout",
            to: emailTo,
            checkoutSessionId: checkout.sessionId,
            paymentUrl: stableUrl,
          },
        });
      } else {
        emailError = sent.error;
        partialErrors.push(`Email: ${sent.error}`);
      }
    }

    if (whatsappAttempted) {
      const wa = await sendStripePaymentLinkWhatsApp({
        customer,
        paymentUrl: stableUrl,
        checkoutSessionId: checkout.sessionId,
        amountLine,
        durationMonths: parsed.months,
        isResend: Boolean(recent),
      });
      if (wa.ok) {
        whatsappSent = true;
        whatsappMessageSid = wa.messageSid;
        const templateKind = recent ? "stripe_payment_link_resend" : "stripe_payment_link";
        if (whatsappTo) {
          await recordOutboundWhatsAppMessage({
            phoneE164: whatsappTo,
            body: `[template:${templateKind}] ${amountLine} · ${stableUrl}`,
            messageSid: wa.messageSid,
            actorUserId: session.sub,
            kind: "template",
          });
        }
        await recordOperationalEvent({
          category: "communication.message_sent",
          customerId: parsed.customerId,
          actorUserId: session.sub,
          summary: `Checkout payment link WhatsApp sent to ${customer.phone ?? whatsappTo ?? "customer"}`,
          payload: {
            channel: "whatsapp",
            kind: "stripe_checkout",
            to: customer.phone ?? whatsappTo,
            templateKind,
            messageSid: wa.messageSid,
            checkoutSessionId: checkout.sessionId,
            paymentUrl: stableUrl,
            amountLine,
          },
        });
      } else {
        whatsappError = wa.error;
        partialErrors.push(`WhatsApp: ${wa.error}`);
      }
    }

    if (emailSent || whatsappSent) {
      await recordCheckoutLinkSentToCustomer({
        customerId: parsed.customerId,
        actorUserId: session.sub,
        checkoutSessionId: checkout.sessionId,
        channels: { email: emailSent, whatsapp: whatsappSent },
        paymentUrl: stableUrl,
        emailTo,
        whatsappTo: customer.phone ?? whatsappTo,
        emailError,
        whatsappError,
        whatsappMessageSid,
      });
    }

    const channelResult = {
      emailAttempted,
      whatsappAttempted,
      emailSent,
      whatsappSent,
      emailError,
      whatsappError,
      emailTo,
      whatsappTo: customer.phone ?? whatsappTo,
    };

    if (!emailSent && !whatsappSent) {
      return {
        error: partialErrors.join(" ") || "Could not send payment link.",
        url: stableUrl,
        ...channelResult,
      };
    }

    const channelParts: string[] = [];
    if (emailSent) channelParts.push("email");
    if (whatsappSent) channelParts.push("WhatsApp");

    const pricingNote = checkoutStaffPricingNote(parsed.feePassthrough);

    return {
      error: partialErrors.length > 0 ? partialErrors.join(" ") : null,
      url: stableUrl,
      ...channelResult,
      message: `Payment link sent via ${channelParts.join(" and ")}. ${checkoutInitialLinkNotice()} ${pricingNote}`,
    };
  } catch (e) {
    console.error("sendStripeCheckoutToCustomerAction", e);
    return {
      error: e instanceof Error ? e.message : "Could not send payment link. Try again.",
    };
  }
}

export async function startStripeCheckoutAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  try {
    const session = await getSession();
    if (!session) {
      return { error: "You must be signed in." };
    }

    const parsed = await parseCheckoutForm(formData);
    if ("error" in parsed) {
      return { error: parsed.error };
    }

    const ready = await assertCustomerReadyForStripeCheckout(parsed.customerId);
    if ("error" in ready) {
      return { error: ready.error };
    }

    const saved = await persistCheckoutPricingFromForm(parsed.customerId, formData, session.sub);
    if ("error" in saved) {
      return { error: saved.error };
    }

    const { planKey, payLinkToken } = await resolveCheckoutPayLinkTokenForPlan({
      customerId: parsed.customerId,
      months: parsed.months,
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      useCustomPricing: parsed.useCustomPricing,
      feePassthrough: parsed.feePassthrough,
    });

    const result = await startStripeCheckout(parsed.customerId, parsed.months, session.sub, {
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      useCustomPricing: parsed.useCustomPricing,
      feePassthrough: parsed.feePassthrough,
    });
    if (!result.ok) {
      return { error: result.error };
    }

    await recordCheckoutPayLinkDestination({
      customerId: parsed.customerId,
      actorUserId: session.sub,
      planKey,
      payLinkToken,
      checkoutSessionId: result.sessionId,
      payUrl: result.url,
    });

    revalidateCustomerBillingPaths(parsed.customerId);

    const pricingNote = checkoutStaffPricingNote(parsed.feePassthrough);

    const stableUrl = `${getAppBaseUrl()}/pay/go/${encodeURIComponent(payLinkToken)}`;
    return {
      error: null,
      url: stableUrl,
      message: `Copy the link below and send it to your customer. ${checkoutInitialLinkNotice()} ${pricingNote}`,
    };
  } catch (e) {
    console.error("startStripeCheckoutAction", e);
    return {
      error: e instanceof Error ? e.message : "Could not create payment link. Try again.",
    };
  }
}

export async function emailStripeCheckoutLinkAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  try {
    const session = await getSession();
    if (!session) {
      return { error: "You must be signed in." };
    }

    const parsed = await parseCheckoutForm(formData);
    if ("error" in parsed) {
      return { error: parsed.error };
    }

    const customer = await prisma.customer.findUnique({
      where: { id: parsed.customerId },
      select: { email: true, company: true, firstName: true, lastName: true },
    });
    if (!customer?.email?.trim()) {
      return { error: "Customer has no email on file. Add one on the profile below, then try again." };
    }

    const saved = await persistCheckoutPricingFromForm(parsed.customerId, formData, session.sub);
    if ("error" in saved) {
      return { error: saved.error };
    }

    const { planKey, payLinkToken } = await resolveCheckoutPayLinkTokenForPlan({
      customerId: parsed.customerId,
      months: parsed.months,
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      useCustomPricing: parsed.useCustomPricing,
      feePassthrough: parsed.feePassthrough,
    });
    const stableUrl = `${getAppBaseUrl()}/pay/go/${encodeURIComponent(payLinkToken)}`;

    const checkout = await startStripeCheckout(parsed.customerId, parsed.months, session.sub, {
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      useCustomPricing: parsed.useCustomPricing,
      feePassthrough: parsed.feePassthrough,
    });
    if (!checkout.ok) {
      return { error: checkout.error };
    }

    await recordCheckoutPayLinkDestination({
      customerId: parsed.customerId,
      actorUserId: session.sub,
      planKey,
      payLinkToken,
      checkoutSessionId: checkout.sessionId,
      payUrl: checkout.url,
    });

    revalidateCustomerBillingPaths(parsed.customerId);

    const name =
      customer.company?.trim() ||
      [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim() ||
      "there";

    const emailBody = checkoutInitialEmailBody({
      greetingName: name,
      paymentUrl: stableUrl,
      durationMonths: parsed.months,
      monthlyRateXcd: parsed.monthlyRateXcd,
      vehicleCount: parsed.vehicleCount,
      feePassthrough: parsed.feePassthrough,
    });

    const sent = await sendAppEmail({
      to: customer.email.trim(),
      bcc: getCheckoutEmailBcc(),
      subject: "Complete your Track Lucia subscription payment",
      text: emailBody.text,
      html: emailBody.html,
    });

    if (!sent.ok) {
      return { error: sent.error, url: stableUrl };
    }

    return {
      error: null,
      url: stableUrl,
      emailSent: true,
      message: `Payment link emailed to ${customer.email.trim()}. ${checkoutInitialLinkNotice()} You can also copy the link below.`,
    };
  } catch (e) {
    console.error("emailStripeCheckoutLinkAction", e);
    return {
      error: e instanceof Error ? e.message : "Could not email payment link. Try again.",
    };
  }
}

export async function setStripeMonthlyRateAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const months = Number(String(formData.get("durationMonths") ?? ""));
  if (!isSupportedSubscriptionIntervalMonths(months)) {
    return { error: `Choose a valid plan term (${supportedSubscriptionIntervalMonthsPhrase()}).` };
  }
  const vehicleCount = parseVehicleCount(String(formData.get("vehicleCount") ?? "")) ?? 1;

  try {
    const saved = await persistCheckoutPricingFromForm(customerId, formData, session.sub);
    if ("error" in saved) {
      return { error: saved.error };
    }

    const rateRaw = String(formData.get("monthlyRateXcd") ?? "").trim();
    const defaultMonthly = await getDefaultMonthlyRateXcd();
    let customMonthly: number | null = null;
    if (rateRaw === "custom") {
      customMonthly = parseMonthlyRateXcd(String(formData.get("customMonthlyRateXcd") ?? ""));
    }
    const { monthlyRateXcd } = effectiveMonthlyRateForCheckout(rateRaw, customMonthly, defaultMonthly);

    const current = await getCurrentCustomerSubscription(customerId);
    const canWritePending =
      !current ||
      current.status === "canceled" ||
      (current.status === "pending_payment" && !current.stripeSubscriptionId);

    if (canWritePending) {
      if (current?.status === "pending_payment" && !current.stripeSubscriptionId) {
        await prisma.customerSubscription.update({
          where: { id: current.id },
          data: {
            planTermMonths: months,
            monthlyRateXcd:
              monthlyRateXcd != null && monthlyRateXcd > 0
                ? new Prisma.Decimal(monthlyRateXcd)
                : null,
            vehicleCount,
          },
        });
      } else {
        await createPendingCustomerSubscription({
          customerId,
          planTermMonths: months,
          monthlyRateXcd,
          vehicleCount,
        });
      }
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save pricing." };
  }

  revalidateCustomerBillingPaths(customerId);
  const feePassthrough = parseFeePassthrough(formData.get("processingFeePayer"));
  return { error: null, message: `Pricing saved. ${checkoutStaffPricingNote(feePassthrough)}` };
}

export async function openStripePortalAction(customerId: string): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const id = customerId.trim();
  if (!id) {
    return { error: "Missing customer id." };
  }

  const result = await openStripeBillingPortal(id);
  if (!result.ok) {
    return { error: result.error };
  }

  return { error: null, url: result.url };
}

/** Set the linked Stripe quantity to this subscription's billable services (no proration). */
export async function pushCanonicalStripeQuantityAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const subscriptionId = String(formData.get("subscriptionId") ?? "").trim();
  if (!subscriptionId) {
    return { error: "Missing subscription." };
  }

  const { pushCanonicalLinkedStripeQuantity } = await import(
    "@/lib/services/stripe-subscription-sync-service"
  );
  const result = await pushCanonicalLinkedStripeQuantity({
    subscriptionId,
    actorUserId: session.sub,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidateCustomerBillingPaths(result.customerId);
  return {
    error: null,
    message: `Stripe quantity updated ${result.previousQuantity} → ${result.newQuantity}. Applies on the next invoice (no charge today).`,
  };
}

/** Push TL active-assignment vehicle count to Stripe subscription quantity (no proration). */
export async function pushStripeSubscriptionQuantityAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const { pushTlVehicleCountToStripe } = await import(
    "@/lib/services/stripe-subscription-sync-service"
  );
  const result = await pushTlVehicleCountToStripe({
    customerId,
    actorUserId: session.sub,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidateCustomerBillingPaths(customerId);
  return {
    error: null,
    message: `Stripe quantity updated ${result.previousQuantity} → ${result.newQuantity}. Applies on the next invoice (no charge today).`,
  };
}

export async function syncInvoilessBillingAction(customerId: string) {
  const session = await getSession();
  const result = await syncCustomerToInvoilessBilling(customerId, session?.sub ?? null);
  if (result.ok) {
    revalidatePath(`/admin/customers/${customerId}/edit`);
    revalidatePath(`/admin/customers/${customerId}`);
    revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
    revalidatePath("/admin/customers");
  }
  return result;
}

export async function enableBillingSetupAction(
  _prev: BillingActionState,
  formData: FormData,
): Promise<BillingActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const modeRaw = String(formData.get("billingMode") ?? "").trim();
  const mode =
    modeRaw === "manual_legacy" ? "manual_legacy" : ("stripe_subscription" as const);

  const result = await enableCustomerBillingLifecycle({
    customerId,
    mode,
    actorUserId: session.sub,
  });

  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath(`/admin/customers/${customerId}/edit`);
  revalidatePath("/admin/customers");

  if (!result.ok) {
    return { error: result.error };
  }

  const warn =
    result.warnings.length > 0 ? ` Note: ${result.warnings.join(" ")}` : "";
  return {
    error: null,
    message: `Billing accounts linked (${mode.replace(/_/g, " ")}).${warn} Send a payment link when ready — checkout is not started automatically.`,
  };
}

export type BillingInvoiceActionState = {
  error: string | null;
  message?: string;
};

export async function regenerateBillingInvoicePdfAction(
  _prev: BillingInvoiceActionState,
  formData: FormData,
): Promise<BillingInvoiceActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const billingInvoiceId = String(formData.get("billingInvoiceId") ?? "").trim();
  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!billingInvoiceId || !customerId) {
    return { error: "Missing invoice or customer." };
  }

  const result = await generateAndStorePaidInvoicePdf(billingInvoiceId, { force: true });
  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);

  if (!result.ok) {
    return { error: result.error };
  }

  return {
    error: null,
    message: result.skipped
      ? "PDF already stored."
      : `PDF generated (${result.displayNumber}).`,
  };
}

export async function syncStripeInvoicesFromStripeAction(
  _prev: BillingInvoiceActionState,
  formData: FormData,
): Promise<BillingInvoiceActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer." };
  }

  const result = await syncStripeInvoicesForCustomer(customerId);

  if (!result.ok) {
    revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
    return { error: result.error };
  }

  if (result.listed === 0) {
    revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
    return { error: null, message: "Stripe has no invoices for this customer yet." };
  }

  let renewalNote = "";
  try {
    const renewal = await applyLatestPaidStripeInvoiceToRenewals(customerId);
    if (renewal.ok && renewal.advanced > 0) {
      renewalNote = ` Advanced ${renewal.advanced} device due date${renewal.advanced === 1 ? "" : "s"}.`;
    }
  } catch {
    // Non-fatal; invoices are already mirrored.
  }

  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath("/admin/customers");

  const emailNote =
    result.receipts.emailed > 0
      ? ` Emailed ${result.receipts.emailed} paid receipt${result.receipts.emailed === 1 ? "" : "s"}.`
      : "";
  const failNote =
    result.receipts.failed > 0
      ? ` ${result.receipts.failed} receipt step(s) still pending (PDF or email).`
      : "";

  return {
    error: null,
    message: `Mirrored ${result.mirrored} of ${result.listed} Stripe invoice${result.listed === 1 ? "" : "s"}.${emailNote}${failNote}${renewalNote}`,
  };
}

export async function emailBillingInvoicePdfAction(
  _prev: BillingInvoiceActionState,
  formData: FormData,
): Promise<BillingInvoiceActionState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const billingInvoiceId = String(formData.get("billingInvoiceId") ?? "").trim();
  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!billingInvoiceId || !customerId) {
    return { error: "Missing invoice or customer." };
  }

  const row = await prisma.billingInvoice.findUnique({
    where: { id: billingInvoiceId },
    select: { customerId: true },
  });
  if (!row || row.customerId !== customerId) {
    return { error: "Invoice not found." };
  }

  const sent = await sendPaidInvoiceReceiptEmail(billingInvoiceId, {
    source: "manual",
    force: true,
    actorUserId: session.sub,
  });
  if (!sent.ok) {
    return { error: sent.error };
  }
  if ("skipped" in sent && sent.skipped) {
    return { error: sent.reason };
  }
  if (!("sentTo" in sent)) {
    return { error: "Could not send receipt email." };
  }

  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  return { error: null, message: `Receipt emailed to ${sent.sentTo}.` };
}

export type ResendPaymentDeclineEmailState = {
  error: string | null;
  ok?: boolean;
  message?: string;
};

export type OutstandingInvoiceReminderState = {
  error: string | null;
  ok?: boolean;
  message?: string;
};

export async function sendOutstandingInvoiceReminderAction(
  _prev: OutstandingInvoiceReminderState,
  formData: FormData,
): Promise<OutstandingInvoiceReminderState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const sendEmail = formData.get("sendEmail") === "on" || formData.get("sendEmail") === "true";
  const sendWhatsApp = formData.get("sendWhatsApp") === "on" || formData.get("sendWhatsApp") === "true";
  if (!sendEmail && !sendWhatsApp) {
    return { error: "Choose email and/or WhatsApp." };
  }

  const selectedKeys = formData
    .getAll("selection")
    .map((value) => String(value).trim())
    .filter(Boolean);
  if (selectedKeys.length === 0) {
    return { error: "Choose at least one invoice." };
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { id: true, email: true, phone: true, company: true, firstName: true, lastName: true },
  });
  if (!customer) {
    return { error: "Customer not found." };
  }

  const availableItems = await listOutstandingInvoiceReminderCandidates(customerId);
  const selectedItems = availableItems.filter((item) => selectedKeys.includes(item.selectionKey));
  if (selectedItems.length === 0) {
    return { error: "Those invoices are no longer available for reminders." };
  }
  if (selectedItems.length !== selectedKeys.length) {
    return { error: "Some selected invoices are no longer outstanding or no longer have payment links." };
  }

  const greetingName =
    customer.firstName?.trim() ||
    customer.company?.trim() ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim() ||
    "there";

  const emailSubject = buildOutstandingInvoiceReminderEmailSubject(selectedItems.length);
  const emailText = buildOutstandingInvoiceReminderEmailText({ greetingName, items: selectedItems });
  const emailHtml = buildOutstandingInvoiceReminderEmailHtml({ greetingName, items: selectedItems });
  const whatsAppBody = buildOutstandingInvoiceReminderWhatsAppText({ greetingName, items: selectedItems });
  const whatsAppList = buildOutstandingInvoiceReminderWhatsAppTemplateList(selectedItems);

  const successes: string[] = [];
  const failures: string[] = [];

  if (sendEmail) {
    const email = customer.email?.trim();
    if (!email) {
      failures.push("Email: customer has no email on file.");
    } else {
      const sent = await sendAppEmail({
        to: email,
        subject: emailSubject,
        text: emailText,
        html: emailHtml,
      });
      if (!sent.ok) {
        failures.push(`Email: ${sent.error}`);
      } else {
        successes.push(`email to ${email}`);
        try {
          await recordOperationalEvent({
            category: "communication.message_sent",
            customerId,
            actorUserId: session.sub,
            summary: `Outstanding invoice reminder emailed to ${email}`,
            payload: {
              channel: "email",
              kind: "outstanding_invoice_reminder",
              to: email,
              selections: selectedItems.map((item) => item.selectionKey),
            },
          });
        } catch (err) {
          console.error("Outstanding invoice email logging failed", err);
        }
      }
    }
  }

  if (sendWhatsApp) {
    if (!isTwilioWhatsAppConfigured()) {
      failures.push("WhatsApp: Twilio WhatsApp is not configured.");
    } else if (!getTwilioContentSid("outstanding_invoices")) {
      failures.push("WhatsApp: no Content SID is configured for the outstanding invoices template.");
    } else {
      const to = toWhatsAppAddress(customer.phone);
      if (!to) {
        failures.push("WhatsApp: customer has no valid phone number.");
      } else {
        const result = await sendTwilioWhatsAppContent(to, "outstanding_invoices", {
          "1": greetingName,
          "2": whatsAppList,
        });
        if (!result.ok) {
          failures.push(`WhatsApp: ${result.error}`);
        } else {
          successes.push(`WhatsApp to ${customer.phone?.trim() || to}`);
          // The message is already sent; logging failures must not turn into a hung/failed action.
          try {
            const phoneE164 = toSmsAddress(customer.phone);
            if (phoneE164) {
              await recordOutboundWhatsAppMessage({
                phoneE164,
                body: whatsAppBody,
                messageSid: result.messageSid,
                actorUserId: session.sub,
                kind: "template",
              });
            }
            await recordOperationalEvent({
              category: "communication.message_sent",
              customerId,
              actorUserId: session.sub,
              summary: `Outstanding invoice reminder WhatsApp sent to ${customer.phone ?? to}`,
              payload: {
                channel: "whatsapp",
                kind: "outstanding_invoice_reminder",
                to: customer.phone ?? to,
                templateKind: "outstanding_invoices",
                messageSid: result.messageSid,
                selections: selectedItems.map((item) => item.selectionKey),
              },
            });
          } catch (err) {
            console.error("Outstanding invoice WhatsApp logging failed", err);
          }
        }
      }
    }
  }

  // Return the send result first. Refreshing the billing page here kept the
  // dialog on "Sending…" even after email and WhatsApp had already gone out.
  after(() => {
    try {
      revalidatePath(`/admin/customers/${customerId}/messages`);
      revalidatePath(customerWorkspacePath(customerId, "messages"));
      revalidatePath(`/admin/customers/${customerId}`);
      revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
      revalidatePath("/admin/message-templates");
    } catch (err) {
      console.error("Outstanding invoice reminder revalidate failed", err);
    }
  });

  if (successes.length === 0) {
    return { error: failures.join(" ") || "Could not send the reminder." };
  }

  return {
    error: null,
    ok: true,
    message:
      failures.length > 0
        ? `Sent via ${successes.join(" and ")}. ${failures.join(" ")}`
        : `Outstanding invoice reminder sent via ${successes.join(" and ")}.`,
  };
}

export async function resendPaymentDeclineEmailAction(
  _prev: ResendPaymentDeclineEmailState,
  formData: FormData,
): Promise<ResendPaymentDeclineEmailState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const result = await resendPaymentDeclineEmailForCustomer(customerId, session.sub);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath("/admin");
  return {
    error: null,
    ok: true,
    message: `Decline follow-up email sent to ${result.email}.`,
  };
}

export type ResendPaymentDeclineWhatsAppState = {
  error: string | null;
  ok?: boolean;
  message?: string;
};

export async function resendPaymentDeclineWhatsAppAction(
  _prev: ResendPaymentDeclineWhatsAppState,
  formData: FormData,
): Promise<ResendPaymentDeclineWhatsAppState> {
  const session = await getSession();
  if (!session) {
    return { error: "You must be signed in." };
  }

  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!customerId) {
    return { error: "Missing customer id." };
  }

  const result = await resendPaymentDeclineWhatsAppForCustomer(customerId, session.sub);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath("/admin");
  return {
    error: null,
    ok: true,
    message: `Decline follow-up WhatsApp sent${result.phone ? ` to ${result.phone}` : ""}.`,
  };
}

export type RetryBillingNotificationState = { error: string | null; ok?: boolean; message?: string };

/** Retry one failed automatic billing email or WhatsApp delivery after revalidating the invoice. */
export async function retryBillingNotificationAction(
  _prev: RetryBillingNotificationState,
  formData: FormData,
): Promise<RetryBillingNotificationState> {
  const session = await getSession();
  if (!session) return { error: "You must be signed in." };
  const deliveryId = String(formData.get("deliveryId") ?? "").trim();
  const customerId = String(formData.get("customerId") ?? "").trim();
  if (!deliveryId || !customerId) return { error: "Missing notification delivery." };
  const result = await retryBillingNotificationDelivery(deliveryId, session.sub);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/admin/subscriptions/customers/${customerId}/billing`);
  revalidatePath(`/admin/customers/${customerId}`);
  return { error: null, ok: true, message: "Notification resent." };
}
