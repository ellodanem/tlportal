"use client";

import type { ReactNode } from "react";

import {
  previewWhatsAppParts,
  previewWhatsAppText,
  type WhatsAppPreviewPart,
} from "@/lib/communications/quick-send-whatsapp-preview";
import type {
  QuickWhatsAppPreviewButton,
  QuickWhatsAppPreviewSource,
  QuickWhatsAppVariableField,
} from "@/lib/communications/quick-send-whatsapp-templates";

function PreviewShell({
  footnote,
  warning,
  children,
}: {
  footnote: string;
  warning?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/30">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
        Preview
      </p>
      <div className="mt-2 max-h-80 overflow-auto rounded-lg bg-white px-3 py-2 text-sm leading-relaxed text-zinc-800 shadow-sm dark:bg-zinc-950 dark:text-zinc-200">
        {children}
      </div>
      <p className="mt-2 text-xs text-emerald-950/80 dark:text-emerald-200/80">{footnote}</p>
      {warning ? <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">{warning}</p> : null}
    </div>
  );
}

function WhatsAppRichText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*\n]+\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return (
            <strong key={index} className="font-semibold text-zinc-900 dark:text-zinc-50">
              {part.slice(1, -1)}
            </strong>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function mergeTextParts(parts: WhatsAppPreviewPart[]): WhatsAppPreviewPart[] {
  const merged: WhatsAppPreviewPart[] = [];
  for (const part of parts) {
    const previous = merged[merged.length - 1];
    if (part.type === "text" && previous?.type === "text") {
      previous.text += part.text;
      continue;
    }
    merged.push(part.type === "text" ? { type: "text", text: part.text } : part);
  }
  return merged;
}

function MissingToken({ label }: { label: string }) {
  return (
    <span className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
      {label}
    </span>
  );
}

const SOURCE_NOTE: Record<QuickWhatsAppPreviewSource, string> = {
  twilio: "Approved Twilio template with your values filled in. This is what the customer receives.",
  local: "Template copy stored in TL Portal, with your values filled in. If that template was edited in Twilio, the live wording can differ.",
  variables: "The approved wording lives in Twilio. These are the values that will be inserted.",
};

export function WhatsAppTemplatePreview({
  body,
  buttons,
  source,
  vars,
  fields,
  to,
}: {
  body: string | null;
  buttons: QuickWhatsAppPreviewButton[];
  source: QuickWhatsAppPreviewSource;
  vars: Record<string, string>;
  fields: QuickWhatsAppVariableField[];
  to: string | null;
}) {
  const parts = body ? mergeTextParts(previewWhatsAppParts(body, vars, fields)) : [];
  const renderedButtons = buttons.map((button) => ({
    title: button.title,
    url: button.url ? previewWhatsAppText(button.url, vars, fields) : null,
  }));
  const incompletePayLink = fields.some((field) => {
    if (field.label !== "Pay link") return false;
    const value = vars[field.key]?.trim();
    return Boolean(value) && !/^https?:\/\//i.test(value);
  });

  return (
    <PreviewShell
      footnote={SOURCE_NOTE[source]}
      warning={
        incompletePayLink
          ? "Pay link is not a full https URL. The value above is what the customer will receive."
          : null
      }
    >
      {to ? <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">To {to}</p> : null}
      {body ? (
        <p className="whitespace-pre-wrap">
          {parts.map((part, index) =>
            part.type === "missing" ? (
              <MissingToken key={index} label={part.label} />
            ) : (
              <WhatsAppRichText key={index} text={part.text} />
            ),
          )}
        </p>
      ) : (
        <ul className="space-y-1">
          {fields.map((field) => {
            const value = vars[field.key]?.trim();
            return (
              <li key={field.key}>
                <span className="text-zinc-500 dark:text-zinc-400">{field.label}: </span>
                {value ? value : <MissingToken label="missing" />}
              </li>
            );
          })}
        </ul>
      )}
      {renderedButtons.length > 0 ? (
        <div className="mt-3 flex flex-col gap-1 border-t border-zinc-200 pt-2 dark:border-zinc-800">
          {renderedButtons.map((button) => (
            <div
              key={`${button.title}-${button.url ?? ""}`}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-center dark:border-zinc-700 dark:bg-zinc-900"
            >
              <div className="text-sm font-medium text-sky-700 dark:text-sky-300">{button.title}</div>
              {button.url ? (
                <div className="mt-0.5 break-all text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                  {button.url}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </PreviewShell>
  );
}

export function PlainMessagePreview({
  to,
  subject,
  body,
  emptyLabel,
  footnote,
}: {
  to: string | null;
  subject?: string;
  body: string;
  emptyLabel: string;
  footnote: string;
}) {
  const text = body.trim();
  return (
    <PreviewShell footnote={footnote}>
      {to ? <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">To {to}</p> : null}
      {subject !== undefined ? (
        <p className="mb-2">
          <span className="text-zinc-500 dark:text-zinc-400">Subject: </span>
          <span className="font-medium text-zinc-900 dark:text-zinc-50">{subject.trim() || "—"}</span>
        </p>
      ) : null}
      {text ? (
        <p className="whitespace-pre-wrap">{text}</p>
      ) : (
        <p className="italic text-zinc-400">{emptyLabel}</p>
      )}
    </PreviewShell>
  );
}
