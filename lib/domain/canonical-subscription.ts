/**
 * Commercial cadences supported by canonical billing. Four-month terms are
 * required for the existing Howard and Autozone agreements; ten-month terms
 * cover Autozone's renewed contract. Keep this list shared so validation and
 * UI do not drift from the database constraints.
 */
export const SUPPORTED_SUBSCRIPTION_INTERVAL_MONTHS = [1, 3, 4, 6, 10, 12] as const;

export type SupportedSubscriptionIntervalMonths =
  (typeof SUPPORTED_SUBSCRIPTION_INTERVAL_MONTHS)[number];

export const DEFAULT_SUBSCRIPTION_GRACE_PERIOD_DAYS = 7;

export function isSupportedSubscriptionIntervalMonths(
  value: number,
): value is SupportedSubscriptionIntervalMonths {
  return SUPPORTED_SUBSCRIPTION_INTERVAL_MONTHS.some((months) => months === value);
}

/** "1, 3, 4, 6, 10, or 12 months" for validation messages. */
export function supportedSubscriptionIntervalMonthsPhrase(): string {
  const values = [...SUPPORTED_SUBSCRIPTION_INTERVAL_MONTHS];
  const last = values.pop();
  return `${values.join(", ")}, or ${last} months`;
}

export function assertSupportedSubscriptionIntervalMonths(
  value: number,
): asserts value is SupportedSubscriptionIntervalMonths {
  if (!isSupportedSubscriptionIntervalMonths(value)) {
    throw new Error(`Billing interval must be ${supportedSubscriptionIntervalMonthsPhrase()}.`);
  }
}

export function subscriptionGracePeriodDays(value?: number | null): number {
  const days = value ?? DEFAULT_SUBSCRIPTION_GRACE_PERIOD_DAYS;
  if (!Number.isInteger(days) || days < 0) {
    throw new Error("Grace period must be a non-negative whole number of days.");
  }
  return days;
}
