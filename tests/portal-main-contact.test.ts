import assert from "node:assert/strict";
import test from "node:test";

import {
  hasPortalMainContact,
  portalUserDraftFromMainContact,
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
      traqcareUsername: "delcock",
    },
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
