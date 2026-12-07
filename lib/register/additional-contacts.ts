export type RegistrationAdditionalContact = {
  name: string;
  email: string;
  phone: string;
  role: string | null;
};

const MAX_ADDITIONAL_CONTACTS = 20;

function cell(values: FormDataEntryValue[], index: number): string {
  return String(values[index] ?? "").trim();
}

/**
 * Reads repeated additional-user fields. Completely blank rows are skipped.
 * A row that has anything filled must include name, email, and phone.
 */
export function readAdditionalContacts(
  formData: FormData,
): { contacts: RegistrationAdditionalContact[] } | { error: string } {
  const names = formData.getAll("additionalUserName");
  const emails = formData.getAll("additionalUserEmail");
  const phones = formData.getAll("additionalUserPhone");
  const roles = formData.getAll("additionalUserRole");
  const count = Math.max(names.length, emails.length, phones.length, roles.length);
  if (count > MAX_ADDITIONAL_CONTACTS) {
    return { error: `You can add up to ${MAX_ADDITIONAL_CONTACTS} additional users.` };
  }

  const contacts: RegistrationAdditionalContact[] = [];
  for (let index = 0; index < count; index++) {
    const name = cell(names, index);
    const email = cell(emails, index);
    const phone = cell(phones, index);
    const role = cell(roles, index);
    if (!name && !email && !phone && !role) continue;
    if (!name || !email || !phone) {
      return { error: "Each additional user needs a name, email, and WhatsApp number. Role is optional." };
    }
    if (name.length > 120 || email.length > 200 || phone.length > 40 || role.length > 80) {
      return { error: "One of the additional user fields is too long." };
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return { error: `Enter a valid email for ${name}.` };
    }
    contacts.push({ name, email, phone, role: role || null });
  }

  return { contacts };
}

export function formatAdditionalContacts(contacts: RegistrationAdditionalContact[]): string {
  return contacts
    .map((contact) => [contact.name, contact.email, contact.phone, contact.role].filter(Boolean).join("  "))
    .join("\n");
}

/** Accepts the JSON stored on a registration. Invalid rows are dropped. */
export function parseStoredAdditionalContacts(value: unknown): RegistrationAdditionalContact[] {
  if (!Array.isArray(value)) return [];
  const contacts: RegistrationAdditionalContact[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    const email = typeof record.email === "string" ? record.email.trim() : "";
    const phone = typeof record.phone === "string" ? record.phone.trim() : "";
    const role = typeof record.role === "string" ? record.role.trim() : "";
    if (!name && !email && !phone) continue;
    contacts.push({ name, email, phone, role: role || null });
  }
  return contacts;
}
