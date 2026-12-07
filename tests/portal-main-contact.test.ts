import assert from "node:assert/strict";
import test from "node:test";

import {
  hasPortalMainContact,
  portalContactSources,
  portalUserDraftFromMainContact,
  traqcareUsernameFromFullName,
  traqcareUsernameFromPerson,
} from "../lib/admin/portal-main-contact";

test("username is the first letter of the first name plus the last name", () => {
  assert.equal(traqcareUsernameFromPerson("Dane", "Elcock"), "delcock");
  assert.equal(traqcareUsernameFromPerson("  Samiah ", " Mayers "), "smayers");
  assert.equal(traqcareUsernameFromPerson("José", "García"), "jgarcia");
  assert.equal(traqcareUsernameFromPerson("Mary Ann", "O'Brien"), "mobrien");
});

test("username stays empty when a name part is missing", () => {
  assert.equal(traqcareUsernameFromPerson("Dane", ""), "");
  assert.equal(traqcareUsernameFromPerson("", "Elcock"), "");
  assert.equal(traqcareUsernameFromPerson(null, null), "");
});

test("copy fills name, email, phone, and the generated username", () => {
  assert.deepEqual(
    portalUserDraftFromMainContact({
      firstName: "Dane",
      lastName: "Elcock",
      email: " dane@example.com ",
      phone: " 17581234567 ",
    }),
    {
      name: "Dane Elcock",
      email: "dane@example.com",
      phone: "17581234567",
      role: "",
      traqcareUsername: "delcock",
    },
  );
});

test("a full name uses the last word as the last name", () => {
  assert.equal(traqcareUsernameFromFullName("Meltus Desir"), "mdesir");
  assert.equal(traqcareUsernameFromFullName("Mary Ann O'Brien"), "mobrien");
  assert.equal(traqcareUsernameFromFullName("Samiah"), "");
});

test("several contacts are offered, with the profile first", () => {
  const sources = portalContactSources(
    { firstName: "Samiah", lastName: "Mayers", email: "samiah@gmail.com", phone: "17585190338" },
    [
      { id: "c1", name: "Meltus Desir", email: "meltus@gmail.com", phone: "17587238668", role: "dispatcher" },
      { id: "c2", name: "  ", email: null, phone: null, role: null },
    ],
  );
  assert.deepEqual(
    sources.map((source) => ({ id: source.id, label: source.label, isMain: source.isMain, draft: source.draft })),
    [
      {
        id: "main",
        label: "Samiah Mayers",
        isMain: true,
        draft: {
          name: "Samiah Mayers",
          email: "samiah@gmail.com",
          phone: "17585190338",
          role: "",
          traqcareUsername: "smayers",
        },
      },
      {
        id: "c1",
        label: "Meltus Desir",
        isMain: false,
        draft: {
          name: "Meltus Desir",
          email: "meltus@gmail.com",
          phone: "17587238668",
          role: "dispatcher",
          traqcareUsername: "mdesir",
        },
      },
    ],
  );
});

test("main contact is present when any profile field is filled", () => {
  assert.equal(
    hasPortalMainContact({ firstName: null, lastName: null, email: null, phone: "  " }),
    false,
  );
  assert.equal(
    hasPortalMainContact({ firstName: null, lastName: null, email: "a@b.co", phone: null }),
    true,
  );
});
