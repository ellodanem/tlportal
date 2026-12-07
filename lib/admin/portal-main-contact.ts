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
  role: string;
  traqcareUsername: string;
};

/** A person who can be copied into a new portal user. */
export type PortalContactSource = {
  id: string;
  /** Short name shown in the picker. */
  label: string;
  /** Email, phone, and role, for telling similar names apart. */
  detail: string;
  /** True for the customer profile rather than a saved contact. */
  isMain: boolean;
  draft: PortalUserContactDraft;
};

export type PortalCopyContact = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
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

/** Last word is the last name; everything before it is the first name. */
export function traqcareUsernameFromFullName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return "";
  const last = parts[parts.length - 1] ?? "";
  const first = parts.slice(0, -1).join(" ");
  return traqcareUsernameFromPerson(first, last);
}

export function portalUserDraftFromMainContact(contact: PortalMainContact): PortalUserContactDraft {
  const firstName = contact.firstName?.trim() ?? "";
  const lastName = contact.lastName?.trim() ?? "";
  return {
    name: [firstName, lastName].filter(Boolean).join(" "),
    email: contact.email?.trim() ?? "",
    phone: contact.phone?.trim() ?? "",
    role: "",
    traqcareUsername: traqcareUsernameFromPerson(firstName, lastName),
  };
}

function contactDetail(email: string, phone: string, role: string): string {
  return [email, phone, role].filter(Boolean).join(" · ");
}

/** Main profile first, then saved contacts that have a name, email, or phone. */
export function portalContactSources(
  main: PortalMainContact | null | undefined,
  contacts: PortalCopyContact[] | null | undefined,
): PortalContactSource[] {
  const sources: PortalContactSource[] = [];
  if (hasPortalMainContact(main) && main) {
    const draft = portalUserDraftFromMainContact(main);
    sources.push({
      id: "main",
      label: draft.name || draft.email || draft.phone || "Main contact",
      detail: contactDetail(draft.email, draft.phone, ""),
      isMain: true,
      draft,
    });
  }
  for (const contact of contacts ?? []) {
    const name = contact.name?.trim() ?? "";
    const email = contact.email?.trim() ?? "";
    const phone = contact.phone?.trim() ?? "";
    const role = contact.role?.trim() ?? "";
    if (!name && !email && !phone) continue;
    sources.push({
      id: contact.id,
      label: name || email || phone,
      detail: contactDetail(email, phone, role),
      isMain: false,
      draft: {
        name,
        email,
        phone,
        role,
        traqcareUsername: traqcareUsernameFromFullName(name),
      },
    });
  }
  return sources;
}
