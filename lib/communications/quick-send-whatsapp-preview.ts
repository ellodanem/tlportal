import type {
  QuickWhatsAppPreviewButton,
  QuickWhatsAppTemplateKind,
  QuickWhatsAppVariableField,
} from "@/lib/communications/quick-send-whatsapp-templates";

export type WhatsAppPreviewPart =
  | { type: "text"; text: string }
  | { type: "missing"; label: string };

function templateTokenPattern(): RegExp {
  return /\{\{\s*(\d+)\s*\}\}/g;
}

/**
 * Local copies of Meta-approved bodies. Payment-link wording matches
 * `buildStripeCheckoutWhatsAppPreview`. Other templates stay empty until
 * Twilio Content returns the live body — guessing that copy would show a
 * message the customer will not receive.
 */
const LOCAL_BODIES: Partial<
  Record<QuickWhatsAppTemplateKind, { body: string; buttons?: QuickWhatsAppPreviewButton[] }>
> = {
  stripe_payment_link: {
    body: [
      "Hello {{1}},",
      "",
      "This is an automated message from Track Lucia. Use the link below to complete your subscription payment.",
      "",
      "Amount: {{2}}",
      "",
      "Pay now: {{3}}",
      "",
      "Once this payment link is paid, your card will *automatically* be charged every *{{5}}* from the payment date.",
      "",
      "This link expires in about {{4}}. If you already paid, you can ignore this message.",
      "",
      "— Track Lucia",
      "",
      "AUTOMATED MESSAGE — PLEASE DO NOT REPLY",
    ].join("\n"),
  },
  stripe_payment_link_resend: {
    body: [
      "Hello {{1}},",
      "",
      "This is an automated follow-up from Track Lucia. Your subscription payment is still pending.",
      "",
      "Amount: {{2}}",
      "",
      "Pay now: {{3}}",
      "",
      "Once this payment link is paid, your card will *automatically* be charged every *{{5}}* from the payment date.",
      "",
      "This link expires in about {{4}}. If you have already paid, you can ignore this message.",
      "",
      "— Track Lucia",
      "",
      "AUTOMATED MESSAGE — PLEASE DO NOT REPLY",
    ].join("\n"),
  },
  payment_declined: {
    body: [
      "Hi {{1}}, we tried to process your card payment for {{3}} ({{4}}), but {{2}}. No money was taken.",
      "",
      "Tap below to complete your payment securely. Need help? Just reply to this message.",
      "",
      "— Track Lucia",
    ].join("\n"),
    buttons: [{ title: "Pay now", url: "/pay/go/{{5}}" }],
  },
};

export function localQuickWhatsAppPreview(kind: QuickWhatsAppTemplateKind): {
  body: string | null;
  buttons: QuickWhatsAppPreviewButton[];
} {
  const local = LOCAL_BODIES[kind];
  return {
    body: local?.body ?? null,
    buttons: local?.buttons ?? [],
  };
}

export function previewWhatsAppParts(
  template: string,
  vars: Record<string, string>,
  fields: QuickWhatsAppVariableField[],
): WhatsAppPreviewPart[] {
  const parts: WhatsAppPreviewPart[] = [];
  let last = 0;
  for (const match of template.matchAll(templateTokenPattern())) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ type: "text", text: template.slice(last, index) });
    const key = match[1] ?? "";
    const value = vars[key]?.trim() ?? "";
    if (value) {
      parts.push({ type: "text", text: value });
    } else {
      const label = fields.find((field) => field.key === key)?.label ?? key;
      parts.push({ type: "missing", label });
    }
    last = index + match[0].length;
  }
  if (last < template.length) parts.push({ type: "text", text: template.slice(last) });
  return parts;
}

export function previewWhatsAppText(
  template: string,
  vars: Record<string, string>,
  fields: QuickWhatsAppVariableField[] = [],
): string {
  return previewWhatsAppParts(template, vars, fields)
    .map((part) => (part.type === "text" ? part.text : `{{${part.label}}}`))
    .join("");
}

type TwilioContentAction = {
  title?: unknown;
  text?: unknown;
  url?: unknown;
};

const PREFERRED_CONTENT_TYPES = [
  "twilio/call-to-action",
  "whatsapp/card",
  "twilio/card",
  "twilio/text",
  "twilio/media",
  "twilio/quick-reply",
];

/** Pull the customer-facing body and buttons out of a Twilio Content resource. */
export function extractTwilioContentPreview(payload: unknown): {
  body: string | null;
  buttons: QuickWhatsAppPreviewButton[];
} {
  if (!payload || typeof payload !== "object") return { body: null, buttons: [] };
  const types = (payload as { types?: unknown }).types;
  if (!types || typeof types !== "object") return { body: null, buttons: [] };

  const entries = Object.entries(types as Record<string, unknown>);
  entries.sort((a, b) => {
    const ai = PREFERRED_CONTENT_TYPES.indexOf(a[0]);
    const bi = PREFERRED_CONTENT_TYPES.indexOf(b[0]);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  for (const [, value] of entries) {
    if (!value || typeof value !== "object") continue;
    const record = value as { body?: unknown; actions?: unknown; buttons?: unknown };
    if (typeof record.body !== "string" || !record.body.trim()) continue;
    const actions = Array.isArray(record.actions)
      ? record.actions
      : Array.isArray(record.buttons)
        ? record.buttons
        : [];
    const buttons: QuickWhatsAppPreviewButton[] = [];
    for (const action of actions) {
      if (!action || typeof action !== "object") continue;
      const item = action as TwilioContentAction;
      const title = typeof item.title === "string" ? item.title : typeof item.text === "string" ? item.text : "";
      if (!title.trim()) continue;
      buttons.push({
        title: title.trim(),
        url: typeof item.url === "string" && item.url.trim() ? item.url : null,
      });
    }
    return { body: record.body, buttons };
  }

  return { body: null, buttons: [] };
}
