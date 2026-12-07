import { addUtcDays, startOfUtcDay } from "@/lib/billing/recurring-period";

export const COLLECTION_CARD_LINK_LEAD_DAYS = 3;

export type CollectionProgramStatus = "armed" | "completed" | "canceled";
export type CollectionCheckoutKind = "card_on_file" | "pay_now";
export type CollectionDailyAction = "none" | "send_card_on_file" | "send_pay_now" | "complete";

export function utcDayString(value: Date): string {
  return startOfUtcDay(value).toISOString().slice(0, 10);
}

export function collectionCardLinkStartDate(firstChargeDate: Date, leadDays = COLLECTION_CARD_LINK_LEAD_DAYS): Date {
  return addUtcDays(startOfUtcDay(firstChargeDate), -leadDays);
}

/**
 * Safeguard for the automatic pay-now cutoff. Programs whose first charge date is
 * before this day were already running when the cutoff shipped and keep the original
 * behavior (a fresh pay-now link every day until a card is on file). Only programs with
 * a first charge date on or after this day stop sending once the grace period is over.
 * Remove once every program that predates the rule has finished.
 */
export const COLLECTION_SEND_CUTOFF_EFFECTIVE_FROM = new Date(Date.UTC(2026, 11, 8));

/** True when automatic pay-now sends stop after the subscription's grace period for this program. */
export function collectionSendCutoffApplies(firstChargeDate: Date): boolean {
  return startOfUtcDay(firstChargeDate).getTime() >= COLLECTION_SEND_CUTOFF_EFFECTIVE_FROM.getTime();
}

/**
 * Last day an automatic pay-now link may go out: the first charge date plus the grace days.
 * A grace of 0 (or a negative value) still allows the first charge date itself, so a program
 * always gets at least one pay-now link.
 */
export function collectionLastAutomaticSendDate(firstChargeDate: Date, graceDays: number): Date {
  const safeGrace = Number.isFinite(graceDays) ? Math.max(0, Math.trunc(graceDays)) : 0;
  return addUtcDays(startOfUtcDay(firstChargeDate), safeGrace);
}

export function collectionDailyAction(input: {
  today: Date;
  firstChargeDate: Date;
  status: CollectionProgramStatus;
  hasOpenStripeLink: boolean;
  lastCardLinkSentOn: Date | null;
  lastPayNowSentOn: Date | null;
  leadDays?: number;
  /** The subscription's grace days. When omitted, pay-now links are never cut off. */
  graceDays?: number | null;
}): CollectionDailyAction {
  if (input.hasOpenStripeLink) return "complete";
  if (input.status !== "armed") return "none";

  const today = startOfUtcDay(input.today);
  const firstCharge = startOfUtcDay(input.firstChargeDate);
  const windowStart = collectionCardLinkStartDate(firstCharge, input.leadDays ?? COLLECTION_CARD_LINK_LEAD_DAYS);

  if (today.getTime() < windowStart.getTime()) return "none";
  if (today.getTime() < firstCharge.getTime()) {
    if (input.lastCardLinkSentOn && utcDayString(input.lastCardLinkSentOn) === utcDayString(today)) return "none";
    return "send_card_on_file";
  }
  if (
    input.graceDays != null
    && collectionSendCutoffApplies(firstCharge)
    && today.getTime() > collectionLastAutomaticSendDate(firstCharge, input.graceDays).getTime()
  ) {
    return "none";
  }
  if (input.lastPayNowSentOn && utcDayString(input.lastPayNowSentOn) === utcDayString(today)) return "none";
  return "send_pay_now";
}

export function showSubscriptionCollectionTab(input: {
  collectionMethod: string | null;
  hasCollectionProgram: boolean;
  controlMode?: string | null;
  lifecycleStatus?: string | null;
}): boolean {
  if (input.collectionMethod === "stripe_autocharge" || input.hasCollectionProgram) return true;
  return input.controlMode === "canonical"
    && ["draft", "pending_activation", "active"].includes(input.lifecycleStatus ?? "");
}
