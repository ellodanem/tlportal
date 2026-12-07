export type PortalMainContact = {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
};

export type PortalUserContactDraft = {
  name: string;
  email: string;
  phone: string;
  traqcareUsername: string;
};

/** Letters and digits only, lowercased, with accents folded (José → jose). */
function lettersAndDigits(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Traqcare username: first letter of the first name plus the full last name.
 * "Dane Elcock" → "delcock". Empty when either part has no letters or digits.
 */
export function traqcareUsernameFromPerson(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
): string {
  const first = lettersAndDigits(firstName?.trim() ?? "");
  const last = lettersAndDigits(lastName?.trim() ?? "");
  if (!first || !last) return "";
  return `${first[0]}${last}`;
}

export function hasPortalMainContact(contact: PortalMainContact | null | undefined): boolean {
  if (!contact) return false;
  return [contact.firstName, contact.lastName, contact.email, contact.phone].some((value) =>
    Boolean(value?.trim()),
  );
}

export function portalUserDraftFromMainContact(contact: PortalMainContact): PortalUserContactDraft {
  const firstName = contact.firstName?.trim() ?? "";
  const lastName = contact.lastName?.trim() ?? "";
  return {
    name: [firstName, lastName].filter(Boolean).join(" "),
    email: contact.email?.trim() ?? "",
    phone: contact.phone?.trim() ?? "",
    traqcareUsername: traqcareUsernameFromPerson(firstName, lastName),
  };
}
