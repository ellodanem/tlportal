/** Placeholder `SubscriptionItemRate.effectiveFrom` for drafts with no commercial start yet. */
export const UNSCHEDULED_RATE_EFFECTIVE_FROM = "1970-01-01";

export function isUnscheduledRateEffectiveFrom(value: Date | string | null | undefined): boolean {
  if (!value) return false;
  const day = typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
  return day === UNSCHEDULED_RATE_EFFECTIVE_FROM;
}
