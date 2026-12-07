import "server-only";

import {
  extractTwilioContentPreview,
  localQuickWhatsAppPreview,
} from "@/lib/communications/quick-send-whatsapp-preview";
import type { QuickWhatsAppTemplateDef } from "@/lib/communications/quick-send-whatsapp-templates";
import { getTwilioContentSid } from "@/lib/twilio/config";

const CACHE_MS = 60_000;
const FETCH_TIMEOUT_MS = 4_000;

type LivePreview = { body: string; buttons: QuickWhatsAppTemplateDef["previewButtons"] };

const cache = new Map<string, { expires: number; preview: LivePreview | null }>();

function isContentSid(sid: string): boolean {
  return /^HX[0-9a-f]{32}$/i.test(sid);
}

async function fetchTwilioContentPreview(sid: string): Promise<LivePreview | null> {
  const hit = cache.get(sid);
  if (hit && hit.expires > Date.now()) return hit.preview;

  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  let preview: LivePreview | null = null;

  if (accountSid && authToken && isContentSid(sid)) {
    try {
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
      const response = await fetch(`https://content.twilio.com/v1/Content/${sid}`, {
        headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        cache: "no-store",
      });
      if (response.ok) {
        const extracted = extractTwilioContentPreview(await response.json());
        if (extracted.body) preview = { body: extracted.body, buttons: extracted.buttons };
      }
    } catch (err) {
      console.error("Twilio Content preview fetch failed", err instanceof Error ? err.message : err);
    }
  }

  cache.set(sid, { expires: Date.now() + CACHE_MS, preview });
  return preview;
}

/** Attach a customer-facing preview to each quick-send template. Twilio wins when the Content API responds. */
export async function resolveQuickWhatsAppTemplatePreviews(
  templates: QuickWhatsAppTemplateDef[],
): Promise<QuickWhatsAppTemplateDef[]> {
  return Promise.all(
    templates.map(async (template) => {
      const local = localQuickWhatsAppPreview(template.kind);
      const sid = getTwilioContentSid(template.kind);
      const live = sid ? await fetchTwilioContentPreview(sid) : null;
      if (live?.body) {
        return {
          ...template,
          previewBody: live.body,
          previewButtons: live.buttons ?? [],
          previewSource: "twilio" as const,
        };
      }
      return {
        ...template,
        previewBody: local.body,
        previewButtons: local.buttons,
        previewSource: local.body ? ("local" as const) : ("variables" as const),
      };
    }),
  );
}
