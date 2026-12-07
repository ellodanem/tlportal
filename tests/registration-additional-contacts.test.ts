import assert from "node:assert/strict";
import test from "node:test";

import { buildRegistrationCustomerNotes } from "../lib/register/build-registration-notes";
import {
  formatAdditionalContacts,
  parseStoredAdditionalContacts,
  readAdditionalContacts,
} from "../lib/register/additional-contacts";

function form(rows: Array<{ name?: string; email?: string; phone?: string; role?: string }>) {
  const data = new FormData();
  for (const row of rows) {
    data.append("additionalUserName", row.name ?? "");
    data.append("additionalUserEmail", row.email ?? "");
    data.append("additionalUserPhone", row.phone ?? "");
    data.append("additionalUserRole", row.role ?? "");
  }
  return data;
}

test("blank additional-user rows are ignored", () => {
  const result = readAdditionalContacts(form([{}, { name: "  ", email: "", phone: "", role: "" }]));
  assert.deepEqual(result, { contacts: [] });
});

test("an additional user requires name, email, and phone", () => {
  const result = readAdditionalContacts(
    form([{ name: "John Doe", email: "jdoe@email.com", phone: "", role: "driver" }]),
  );
  assert.deepEqual(result, {
    error: "Each additional user needs a name, email, and WhatsApp number. Role is optional.",
  });
});

test("role is optional and stored contacts round-trip", () => {
  const result = readAdditionalContacts(
    form([
      { name: " John Doe ", email: "jdoe@email.com", phone: "1758581999", role: " dispatcher " },
      { name: "Ann Ray", email: "ann@email.com", phone: "1758000111" },
    ]),
  );
  assert.deepEqual(result, {
    contacts: [
      { name: "John Doe", email: "jdoe@email.com", phone: "1758581999", role: "dispatcher" },
      { name: "Ann Ray", email: "ann@email.com", phone: "1758000111", role: null },
    ],
  });
  if (!("contacts" in result)) return;
  const stored = JSON.parse(JSON.stringify(result.contacts));
  assert.deepEqual(parseStoredAdditionalContacts(stored), result.contacts);
  assert.equal(
    formatAdditionalContacts(result.contacts),
    "John Doe  jdoe@email.com  1758581999  dispatcher\nAnn Ray  ann@email.com  1758000111",
  );
});

test("registration notes say structured additional users were added as contacts", () => {
  const notes = buildRegistrationCustomerNotes({
    submittedAt: new Date("2026-12-07T12:00:00.000Z"),
    vehicleDetails: "Toyota Vitz – PK1234",
    additionalUsers: "John Doe  jdoe@email.com  1758581999",
    additionalUsersAsContacts: true,
    subscriptionLabel: null,
    termInstallAfterPayment: true,
    termHardwarePerVehicle: true,
    termTravelFee: true,
  });
  assert.match(notes, /Additional users \(added as customer contacts\):/);
  assert.match(notes, /John Doe  jdoe@email.com  1758581999/);
});
