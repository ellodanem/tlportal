import { addUtcMonths, startOfUtcDay } from "@/lib/billing/recurring-period";

/**
 * What a month produced: the renewal that falls in that month, and what has
 * been collected against it. Collected follows the charge, so a November
 * invoice paid in December stays in November. A month that has not started
 * has no collected figure. A blank is not zero.
 */

export const PROJECTION_PAST_MONTHS = 6;
export const PROJECTION_FUTURE_MONTHS = 6;

export type ProjectionPhase = "past" | "current" | "future";

export type ProjectionLineState =
  | "paid"
  | "partial"
  | "outstanding"
  | "still_to_bill"
  | "not_invoiced"
  | "written_off";

export type ProjectionChargeSource = "renewal" | "adjustment" | "invoice";

export type ProjectionCharge = {
  id: string;
  subscriptionId: string;
  customerName: string;
  subscriptionName: string;
  currency: string;
  billedOn: Date;
  /** A cycle invoice stands in for the scheduled renewal in the same month. */
  cycle: boolean;
  source: ProjectionChargeSource;
  status: "open" | "partial" | "paid" | "written_off";
  totalCents: number;
  paidCents: number;
  dueCents: number;
  invoiceNumber: string | null;
  invoiceHref: string | null;
  subscriptionHref: string;
};

export type ProjectionRenewal = {
  id: string;
  subscriptionId: string;
  customerName: string;
  subscriptionName: string;
  currency: string;
  billedOn: Date;
  amountCents: number;
  subscriptionHref: string;
};

export type ProjectionLine = {
  id: string;
  subscriptionId: string;
  customerName: string;
  subscriptionName: string;
  currency: string;
  billedOn: string;
  source: ProjectionChargeSource;
  state: ProjectionLineState;
  expectedCents: number;
  /** Null when nothing has been invoiced yet. */
  collectedCents: number | null;
  outstandingCents: number;
  invoiceNumber: string | null;
  invoiceHref: string | null;
  subscriptionHref: string;
};

export type ProjectionFigures = {
  expectedCents: number;
  /** Null when the month has not started and nothing has been invoiced early. */
  collectedCents: number | null;
  /** Null for a past month: the renewal date is no longer ahead. */
  stillToBillCents: number | null;
  /** Null for a future month: a missed invoice cannot exist yet. */
  notInvoicedCents: number | null;
  /** Null for a future month with no invoice. */
  outstandingCents: number | null;
  /** Null for a future month with no invoice. */
  writtenOffCents: number | null;
  lineCount: number;
};

export type ProjectionMonth = {
  key: string;
  year: number;
  month: number;
  phase: ProjectionPhase;
  figures: ProjectionFigures;
  lines: ProjectionLine[];
};

export type SubscriptionProjection = {
  currencies: string[];
  monthsByCurrency: Record<string, ProjectionMonth[]>;
};

export function utcDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function projectionMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function projectionWindow(asOf: Date, pastMonths: number, futureMonths: number): {
  start: Date;
  endExclusive: Date;
  months: { year: number; month: number; key: string; phase: ProjectionPhase }[];
} {
  const year = asOf.getUTCFullYear();
  const monthIndex = asOf.getUTCMonth();
  const start = new Date(Date.UTC(year, monthIndex - pastMonths, 1));
  const endExclusive = new Date(Date.UTC(year, monthIndex + futureMonths + 1, 1));
  const months: { year: number; month: number; key: string; phase: ProjectionPhase }[] = [];
  for (let offset = -pastMonths; offset <= futureMonths; offset += 1) {
    const cursor = new Date(Date.UTC(year, monthIndex + offset, 1));
    const entryYear = cursor.getUTCFullYear();
    const entryMonth = cursor.getUTCMonth() + 1;
    months.push({
      year: entryYear,
      month: entryMonth,
      key: projectionMonthKey(entryYear, entryMonth),
      phase: monthPhase(offset),
    });
  }
  return { start, endExclusive, months };
}

/**
 * A legacy card subscription is not projected forward when a canonical agreement
 * already bills that customer on the same cadence. Past invoices stay on the
 * record that was actually charged.
 */
export function canonicalSupersedesLegacy(input: {
  customerId: string;
  intervalMonths: number;
  activeCanonical: { customerId: string; intervalMonths: number }[];
}): boolean {
  return input.activeCanonical.some((row) =>
    row.customerId === input.customerId && row.intervalMonths === input.intervalMonths);
}

/** Renewal dates from the next billing date forward. Dates before that, and before the window, are not invented. */
export function renewalDates(input: {
  nextBillingDate: Date;
  intervalMonths: number;
  windowStart: Date;
  windowEndExclusive: Date;
  billThrough: Date | null;
}): Date[] {
  if (!Number.isInteger(input.intervalMonths) || input.intervalMonths < 1) return [];
  const start = startOfUtcDay(input.windowStart);
  const end = startOfUtcDay(input.windowEndExclusive);
  const through = input.billThrough ? startOfUtcDay(input.billThrough) : null;
  let cursor = startOfUtcDay(input.nextBillingDate);
  const dates: Date[] = [];
  for (let guard = 0; guard < 240 && cursor < end; guard += 1) {
    if (cursor >= start && (through == null || cursor < through)) dates.push(new Date(cursor));
    const next = startOfUtcDay(addUtcMonths(cursor, input.intervalMonths));
    if (next.getTime() <= cursor.getTime()) break;
    cursor = next;
  }
  return dates;
}

function monthPhase(offset: number): ProjectionPhase {
  if (offset < 0) return "past";
  if (offset > 0) return "future";
  return "current";
}

function monthKeyOf(date: Date): string {
  return projectionMonthKey(date.getUTCFullYear(), date.getUTCMonth() + 1);
}

function currencyRank(code: string): string {
  return code === "XCD" ? `0${code}` : `1${code}`;
}

function chargeState(charge: ProjectionCharge): ProjectionLineState {
  if (charge.status === "written_off") return "written_off";
  if (charge.dueCents > 0 && charge.paidCents > 0) return "partial";
  if (charge.dueCents > 0) return "outstanding";
  return "paid";
}

function renewalState(billedOn: string, asOfKey: string): "still_to_bill" | "not_invoiced" {
  return billedOn >= asOfKey ? "still_to_bill" : "not_invoiced";
}

function emptyFigures(phase: ProjectionPhase): ProjectionFigures {
  const ahead = phase === "future";
  return {
    expectedCents: 0,
    collectedCents: ahead ? null : 0,
    stillToBillCents: phase === "past" ? null : 0,
    notInvoicedCents: ahead ? null : 0,
    outstandingCents: ahead ? null : 0,
    writtenOffCents: ahead ? null : 0,
    lineCount: 0,
  };
}

export function buildSubscriptionProjection(input: {
  asOf: Date;
  pastMonths?: number;
  futureMonths?: number;
  charges: ProjectionCharge[];
  renewals: ProjectionRenewal[];
}): SubscriptionProjection {
  const pastMonths = input.pastMonths ?? PROJECTION_PAST_MONTHS;
  const futureMonths = input.futureMonths ?? PROJECTION_FUTURE_MONTHS;
  const window = projectionWindow(input.asOf, pastMonths, futureMonths);
  const monthIndex = new Map(window.months.map((month) => [month.key, month]));
  const asOfKey = utcDateKey(input.asOf);

  const coveredCycles = new Set(
    input.charges
      .filter((charge) => charge.cycle && charge.totalCents > 0 && monthIndex.has(monthKeyOf(charge.billedOn)))
      .map((charge) => `${charge.currency}:${charge.subscriptionId}:${monthKeyOf(charge.billedOn)}`),
  );

  const linesByCurrency = new Map<string, Map<string, ProjectionLine[]>>();

  function bucket(currency: string, key: string): ProjectionLine[] {
    let months = linesByCurrency.get(currency);
    if (!months) {
      months = new Map();
      linesByCurrency.set(currency, months);
    }
    let lines = months.get(key);
    if (!lines) {
      lines = [];
      months.set(key, lines);
    }
    return lines;
  }

  for (const charge of input.charges) {
    if (charge.totalCents <= 0) continue;
    const key = monthKeyOf(charge.billedOn);
    if (!monthIndex.has(key)) continue;
    const state = chargeState(charge);
    bucket(charge.currency, key).push({
      id: charge.id,
      subscriptionId: charge.subscriptionId,
      customerName: charge.customerName,
      subscriptionName: charge.subscriptionName,
      currency: charge.currency,
      billedOn: utcDateKey(charge.billedOn),
      source: charge.source,
      state,
      expectedCents: charge.totalCents,
      collectedCents: charge.paidCents,
      outstandingCents: state === "outstanding" || state === "partial" ? charge.dueCents : 0,
      invoiceNumber: charge.invoiceNumber,
      invoiceHref: charge.invoiceHref,
      subscriptionHref: charge.subscriptionHref,
    });
  }

  for (const renewal of input.renewals) {
    if (renewal.amountCents <= 0) continue;
    const key = monthKeyOf(renewal.billedOn);
    if (!monthIndex.has(key)) continue;
    if (coveredCycles.has(`${renewal.currency}:${renewal.subscriptionId}:${key}`)) continue;
    const billedOn = utcDateKey(renewal.billedOn);
    bucket(renewal.currency, key).push({
      id: renewal.id,
      subscriptionId: renewal.subscriptionId,
      customerName: renewal.customerName,
      subscriptionName: renewal.subscriptionName,
      currency: renewal.currency,
      billedOn,
      source: "renewal",
      state: renewalState(billedOn, asOfKey),
      expectedCents: renewal.amountCents,
      collectedCents: null,
      outstandingCents: 0,
      invoiceNumber: null,
      invoiceHref: null,
      subscriptionHref: renewal.subscriptionHref,
    });
  }

  const currencies = [...linesByCurrency.keys()].sort((left, right) => currencyRank(left).localeCompare(currencyRank(right)));
  const monthsByCurrency: Record<string, ProjectionMonth[]> = {};

  for (const currency of currencies) {
    const grouped = linesByCurrency.get(currency)!;
    monthsByCurrency[currency] = window.months.map((month) => {
      const lines = (grouped.get(month.key) ?? []).sort((left, right) =>
        left.billedOn.localeCompare(right.billedOn)
        || left.customerName.localeCompare(right.customerName)
        || left.subscriptionName.localeCompare(right.subscriptionName)
        || left.id.localeCompare(right.id));
      return { ...month, figures: figuresFor(month.phase, lines), lines };
    });
  }

  return { currencies, monthsByCurrency };
}

function figuresFor(phase: ProjectionPhase, lines: ProjectionLine[]): ProjectionFigures {
  if (!lines.length) return emptyFigures(phase);
  let expectedCents = 0;
  let collectedCents = 0;
  let stillToBillCents = 0;
  let notInvoicedCents = 0;
  let outstandingCents = 0;
  let writtenOffCents = 0;
  let invoiced = false;

  for (const line of lines) {
    expectedCents += line.expectedCents;
    if (line.collectedCents != null) {
      collectedCents += line.collectedCents;
      invoiced = true;
    }
    if (line.state === "still_to_bill") stillToBillCents += line.expectedCents;
    if (line.state === "not_invoiced") notInvoicedCents += line.expectedCents;
    outstandingCents += line.outstandingCents;
    if (line.state === "written_off") writtenOffCents += Math.max(0, line.expectedCents - (line.collectedCents ?? 0));
  }

  const ahead = phase === "future" && !invoiced;
  return {
    expectedCents,
    collectedCents: ahead ? null : collectedCents,
    stillToBillCents: phase === "past" ? null : stillToBillCents,
    notInvoicedCents: phase === "future" ? null : notInvoicedCents,
    outstandingCents: ahead ? null : outstandingCents,
    writtenOffCents: ahead ? null : writtenOffCents,
    lineCount: lines.length,
  };
}
