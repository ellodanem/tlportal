import assert from "node:assert/strict";
import test from "node:test";

import {
  PAY_LINK_PLACEHOLDER,
  buildStripeCheckoutWhatsAppPreview,
} from "@/lib/billing/checkout-message-preview";
import {
  extractTwilioContentPreview,
  localQuickWhatsAppPreview,
  previewWhatsAppText,
} from "@/lib/communications/quick-send-whatsapp-preview";
import { CHECKOUT_LINK_VALID_HOURS } from "@/lib/stripe/checkout-messaging";

test("payment link preview matches the checkout send preview", () => {
  const vars = {
    "1": "Newman",
    "2": "EC$330 listed · 12 months · 1 vehicle",
    "3": PAY_LINK_PLACEHOLDER,
    "4": `${CHECKOUT_LINK_VALID_HOURS} hours`,
    "5": "12 months",
  };

  assert.equal(
    previewWhatsAppText(localQuickWhatsAppPreview("stripe_payment_link").body ?? "", vars),
    buildStripeCheckoutWhatsAppPreview({
      firstName: "Newman",
      amountLine: vars["2"],
      durationMonths: 12,
      isResend: false,
    }),
  );
  assert.equal(
    previewWhatsAppText(localQuickWhatsAppPreview("stripe_payment_link_resend").body ?? "", vars),
    buildStripeCheckoutWhatsAppPreview({
      firstName: "Newman",
      amountLine: vars["2"],
      durationMonths: 12,
      isResend: true,
    }),
  );
});

test("empty template values stay visible as their field labels", () => {
  const text = previewWhatsAppText(
    "Hello {{1}}, pay {{3}}.",
    { "1": "  Nicholas  ", "3": "  " },
    [
      { key: "1", label: "First name" },
      { key: "3", label: "Pay link" },
    ],
  );
  assert.equal(text, "Hello Nicholas, pay {{Pay link}}.");
});

test("Twilio Content resources yield the body and URL button", () => {
  const extracted = extractTwilioContentPreview({
    types: {
      "twilio/text": { body: "Ignore this shorter copy" },
      "twilio/call-to-action": {
        body: "Hi {{1}}",
        actions: [{ type: "URL", title: "Pay now", url: "https://tlportal.vercel.app/pay/go/{{5}}" }],
      },
    },
  });
  assert.equal(extracted.body, "Hi {{1}}");
  assert.deepEqual(extracted.buttons, [
    { title: "Pay now", url: "https://tlportal.vercel.app/pay/go/{{5}}" },
  ]);
});
