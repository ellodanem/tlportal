import { CanonicalSubscriptionValidationError } from "@/lib/domain/canonical-subscription-application";

/** Staff-facing service name. Long enough for a vehicle and plate, short enough for the switcher. */
export const SERVICE_LABEL_MAX_LENGTH = 120;

export function collapseServiceLabel(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

/** The name stored on a service. Empty and over-long names are rejected. */
export function normalizeServiceLabel(value: string): string {
  const label = collapseServiceLabel(value);
  if (!label) {
    throw new CanonicalSubscriptionValidationError(
      "SERVICE_LABEL_REQUIRED",
      "Give the service a name, such as the vehicle or asset.",
    );
  }
  if (label.length > SERVICE_LABEL_MAX_LENGTH) {
    throw new CanonicalSubscriptionValidationError(
      "SERVICE_LABEL_TOO_LONG",
      `A service name can be at most ${SERVICE_LABEL_MAX_LENGTH} characters.`,
    );
  }
  return label;
}
