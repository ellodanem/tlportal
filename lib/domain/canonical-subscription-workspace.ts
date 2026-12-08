/**
 * Presentation-only grouping for the main Subscriptions listing.
 *
 * Every canonical subscription record stays an independent record (own id,
 * cadence, renewal date, collection method). This module only decides how the
 * existing admin rows are filtered, grouped under their canonical customer id
 * (never the display name), sorted, paginated, and summarised. It performs no
 * reads or writes and introduces no new billing calculation: recurring amounts
 * and MRR come straight from the rows produced by the existing admin service.
 */
import { Prisma } from "@prisma/client";

import { startOfUtcDay } from "@/lib/billing/recurring-period";

import {
  canonicalSubscriptionDisplayName,
  canonicalSubscriptionWorkspacePresentation,
  isOperationalCanonicalSubscription,
  type CanonicalSubscriptionAdminRow,
} from "./canonical-subscription-admin";
import {
  collectionCardLinkStartDate,
  collectionLastAutomaticSendDate,
  collectionSendCutoffApplies,
} from "./canonical-collection-program";

export const WORKSPACE_STATUS_FILTERS = ["all", "active", "attention", "waiting", "scheduled", "paused", "history"] as const;
export type WorkspaceStatusFilter = (typeof WORKSPACE_STATUS_FILTERS)[number];

export const WORKSPACE_STATUS_LABELS: Record<WorkspaceStatusFilter, string> = {
  all: "All statuses",
  active: "Active",
  attention: "Needs attention",
  waiting: "Waiting on customer",
  scheduled: "Scheduled",
  paused: "Paused",
  history: "Ended / history",
};

export const WORKSPACE_SORT_KEYS = ["customer", "services", "recurring", "renewal", "status"] as const;
export type WorkspaceSortKey = (typeof WORKSPACE_SORT_KEYS)[number];
export type WorkspaceSortDirection = "asc" | "desc";

export const WORKSPACE_DEFAULT_PAGE_SIZE = 25;

export type WorkspaceQuery = {
  query?: string;
  /** Narrow to one customer by canonical customer id. */
  customerId?: string;
  status?: WorkspaceStatusFilter;
  /** Billing interval in months, or "none" for subscriptions without a configured cadence. */
  cadence?: number | "none" | null;
  sort?: WorkspaceSortKey;
  direction?: WorkspaceSortDirection;
  page?: number;
  pageSize?: number;
  /** Clock for date-based statuses (Scheduled, Awaiting, Overdue). Defaults to now. */
  now?: Date;
};

/** Normalises raw URL search params. Unknown values fall back to safe defaults. */
export function parseWorkspaceSearchParams(raw: {
  q?: string;
  customer?: string;
  status?: string;
  view?: string;
  cadence?: string;
  sort?: string;
  dir?: string;
  page?: string;
}): Required<Pick<WorkspaceQuery, "query" | "customerId" | "status" | "cadence" | "direction" | "page">> & {
  /** Null when the URL has no column sort. The list then uses the billing-queue default. */
  sort: WorkspaceSortKey | null;
} {
  // Earlier bookmarks used `view=`; keep them landing somewhere sensible.
  const legacyView: Record<string, WorkspaceStatusFilter> = {
    current: "all", active: "active", setup: "attention", review: "attention",
    alerts: "attention", paused: "paused", history: "history",
  };
  const status = (WORKSPACE_STATUS_FILTERS as readonly string[]).includes(raw.status ?? "")
    ? raw.status as WorkspaceStatusFilter
    : legacyView[raw.view ?? ""] ?? "all";
  const cadenceNumber = Number(raw.cadence);
  const cadence = raw.cadence === "none"
    ? "none" as const
    : Number.isInteger(cadenceNumber) && cadenceNumber > 0 ? cadenceNumber : null;
  const sort = (WORKSPACE_SORT_KEYS as readonly string[]).includes(raw.sort ?? "")
    ? raw.sort as WorkspaceSortKey
    : null;
  const direction: WorkspaceSortDirection = raw.dir === "desc" ? "desc" : "asc";
  return {
    query: raw.q?.trim() ?? "",
    customerId: raw.customer?.trim() ?? "",
    status,
    cadence,
    sort,
    direction,
    page: Math.max(1, Math.trunc(Number(raw.page)) || 1),
  };
}

/* ------------------------------------------------------------------ */
/* Row-level classification (shared by summary, filters, and display) */
/* ------------------------------------------------------------------ */

export function isSetupRequired(row: CanonicalSubscriptionAdminRow): boolean {
  return !row.historical && row.controlMode === "canonical" && row.access === "editable_draft";
}

export function isBillingReviewRequired(row: CanonicalSubscriptionAdminRow): boolean {
  return !row.historical
    && (row.controlMode === "shadow" || ["migrated_shadow_read_only", "shadow_read_only"].includes(row.access));
}

export type WorkspaceStatusTone = "active" | "attention" | "alert" | "paused" | "neutral" | "ended";

/**
 * Who has to act next:
 * - `needs_you`: staff must do something (setup, a failure, an overdue balance).
 * - `waiting`: the customer (or Stripe's retries) must act; nothing for staff yet.
 * - `scheduled`: collection is set up and waiting for a date.
 */
export type WorkspaceStatusGroup = "needs_you" | "waiting" | "scheduled" | "ok" | "paused" | "other" | "ended";

export type WorkspaceStatusView = {
  label: string;
  tone: WorkspaceStatusTone;
  detail: string | null;
  /** Lower sorts first. Problems staff must fix come before things that are only waiting. */
  rank: number;
  group: WorkspaceStatusGroup;
};

/** Sort order, most urgent first. Several statuses can apply; the lowest rank wins. */
const STATUS_RANK = {
  providerIssue: 0,
  paymentFailed: 1,
  overdue: 2,
  needsReview: 3,
  paymentRetrying: 4,
  awaitingPayment: 5,
  awaitingCard: 6,
  setupRequired: 7,
  readyToSchedule: 8,
  scheduled: 9,
  active: 10,
  paused: 11,
  other: 12,
  ended: 13,
} as const;

function titleCase(value: string): string {
  const text = value.replaceAll("_", " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Unknown";
}

function dateText(value: Date): string {
  return formatWorkspaceDate(value) ?? "";
}

function linksSentText(count: number): string {
  return count > 0 ? ` ${count} checkout link${count === 1 ? "" : "s"} sent so far.` : "";
}

/**
 * A draft that is ready to be scheduled for collection: card billing, a first charge date,
 * a billing cadence, at least one service, and no Collection program yet. A canceled program
 * sends the draft back to Setup required, so it is not "ready" until someone reviews it.
 */
export function isReadyToSchedule(row: CanonicalSubscriptionAdminRow): boolean {
  const facts = row.collectionFacts;
  return isSetupRequired(row)
    && row.collectionMethod === "stripe_autocharge"
    && row.nextBillingDate != null
    && row.billingIntervalMonths != null
    && row.itemCount > 0
    && !facts?.hasCardOnFile
    && !facts?.program;
}

/**
 * The one status shown for a subscription. It reads the same facts the Collection tab
 * does, so the list never claims "Setup required" for an agreement that is already
 * scheduled. Priority is top to bottom; see STATUS_RANK.
 *
 * Stripe mapping assumes the usual retry behavior: `past_due` means Stripe is still
 * retrying the card, and `unpaid` or `canceled` means the retries are finished.
 */
export function subscriptionStatusView(row: CanonicalSubscriptionAdminRow, now: Date = new Date()): WorkspaceStatusView {
  if (row.historical) {
    return { label: "Ended", tone: "ended", detail: titleCase(row.lifecycleStatus), rank: STATUS_RANK.ended, group: "ended" };
  }
  if (isBillingReviewRequired(row)) {
    return {
      label: "Needs review",
      tone: "attention",
      detail: "Billing authority for this record is still being reviewed.",
      rank: STATUS_RANK.needsReview,
      group: "needs_you",
    };
  }

  const facts = row.collectionFacts;
  const program = facts?.program ?? null;
  const today = startOfUtcDay(now);

  if (row.providerStatus === "attention") {
    return {
      label: "Provider issue",
      tone: "alert",
      detail: "A Stripe link or operation failed and needs review. This is not a declined card.",
      rank: STATUS_RANK.providerIssue,
      group: "needs_you",
    };
  }

  if (facts?.stripeStatus === "unpaid" || facts?.stripeStatus === "canceled") {
    return {
      label: "Payment failed",
      tone: "alert",
      detail: "Stripe could not collect the payment and has finished retrying.",
      rank: STATUS_RANK.paymentFailed,
      group: "needs_you",
    };
  }

  // A scheduled program that has not produced a card yet.
  const armed = program && program.status === "armed" && !facts?.hasCardOnFile ? program : null;
  const firstCharge = armed ? startOfUtcDay(armed.firstChargeDate) : null;
  const lastAutomaticSend = firstCharge ? collectionLastAutomaticSendDate(firstCharge, facts?.gracePeriodDays ?? 0) : null;
  const payNowOverdue = Boolean(firstCharge && lastAutomaticSend && today.getTime() > lastAutomaticSend.getTime());
  // Rows built without collection facts fall back to the combined attention flag, after setup.
  const invoiceOverdue = facts ? facts.invoicePastGrace : row.attentionRequired && !isSetupRequired(row);

  if (invoiceOverdue) {
    return {
      label: "Overdue",
      tone: "alert",
      detail: "An invoice is past its due date and the grace period.",
      rank: STATUS_RANK.overdue,
      group: "needs_you",
    };
  }
  if (payNowOverdue && firstCharge && lastAutomaticSend) {
    const stopped = collectionSendCutoffApplies(firstCharge);
    return {
      label: "Overdue",
      tone: "alert",
      detail: stopped
        ? `No card on file after the ${facts?.gracePeriodDays ?? 0}-day grace period. Automatic links stopped after ${dateText(lastAutomaticSend)}.${linksSentText(facts?.linksSent ?? 0)}`
        : `No card on file after the grace period. Pay-now links are still being sent daily.${linksSentText(facts?.linksSent ?? 0)}`,
      rank: STATUS_RANK.overdue,
      group: "needs_you",
    };
  }

  if (facts?.stripeStatus === "past_due") {
    return {
      label: "Payment retrying",
      tone: "attention",
      detail: "The card payment failed and Stripe is retrying it.",
      rank: STATUS_RANK.paymentRetrying,
      group: "waiting",
    };
  }

  if (armed && firstCharge && lastAutomaticSend) {
    const cardLinkStart = collectionCardLinkStartDate(firstCharge, armed.leadDays);
    if (today.getTime() >= firstCharge.getTime()) {
      const sent = armed.lastPayNowSentOn
        ? `Pay-now link sent ${dateText(armed.lastPayNowSentOn)}.`
        : "Pay-now link goes out with the next daily run.";
      const resend = collectionSendCutoffApplies(firstCharge)
        ? ` A new link goes out daily until ${dateText(lastAutomaticSend)}.`
        : " A new link goes out daily.";
      return {
        label: "Awaiting payment",
        tone: "attention",
        detail: `${sent}${resend}${linksSentText(facts?.linksSent ?? 0)}`,
        rank: STATUS_RANK.awaitingPayment,
        group: "waiting",
      };
    }
    if (today.getTime() >= cardLinkStart.getTime()) {
      return {
        label: "Awaiting card",
        tone: "attention",
        detail: `${armed.lastCardLinkSentOn ? `Card link sent ${dateText(armed.lastCardLinkSentOn)}.` : "Card link goes out with the next daily run."} First charge ${dateText(firstCharge)}.`,
        rank: STATUS_RANK.awaitingCard,
        group: "waiting",
      };
    }
    return {
      label: "Scheduled",
      tone: "neutral",
      detail: `Card link goes out ${dateText(cardLinkStart)}. First charge ${dateText(firstCharge)}.`,
      rank: STATUS_RANK.scheduled,
      group: "scheduled",
    };
  }

  if (isSetupRequired(row)) {
    if (isReadyToSchedule(row)) {
      return {
        label: "Ready to schedule",
        tone: "attention",
        detail: row.nextBillingDate
          ? `Card collection can be scheduled. First charge ${dateText(row.nextBillingDate)}.`
          : "Card collection can be scheduled.",
        rank: STATUS_RANK.readyToSchedule,
        group: "needs_you",
      };
    }
    return {
      label: "Setup required",
      tone: "attention",
      detail: program?.status === "canceled"
        ? "Collection was canceled. Review the setup, then schedule it again."
        : canonicalSubscriptionWorkspacePresentation(row).issueDetail,
      rank: STATUS_RANK.setupRequired,
      group: "needs_you",
    };
  }

  if (row.lifecycleStatus === "paused") return { label: "Paused", tone: "paused", detail: null, rank: STATUS_RANK.paused, group: "paused" };
  if (row.lifecycleStatus === "active") return { label: "Active", tone: "active", detail: null, rank: STATUS_RANK.active, group: "ok" };
  return { label: titleCase(row.lifecycleStatus), tone: "neutral", detail: null, rank: STATUS_RANK.other, group: "other" };
}

/** Staff must act: setup, review, a failure, or an overdue balance. */
export function subscriptionNeedsAttention(row: CanonicalSubscriptionAdminRow, now: Date = new Date()): boolean {
  return !row.historical && subscriptionStatusView(row, now).group === "needs_you";
}

export function subscriptionWaitingOnCustomer(row: CanonicalSubscriptionAdminRow, now: Date = new Date()): boolean {
  return !row.historical && subscriptionStatusView(row, now).group === "waiting";
}

export function subscriptionIsScheduled(row: CanonicalSubscriptionAdminRow, now: Date = new Date()): boolean {
  return !row.historical && subscriptionStatusView(row, now).group === "scheduled";
}

export function cadenceLabel(months: number | null): string {
  if (months == null) return "Not configured";
  if (months === 1) return "Monthly";
  if (months === 3) return "Quarterly";
  if (months === 12) return "Annual";
  return `Every ${months} months`;
}

export function cadencePeriodSuffix(months: number | null): string {
  if (months == null) return "";
  if (months === 1) return "/ month";
  if (months === 3) return "/ quarter";
  if (months === 12) return "/ year";
  return `/ ${months} months`;
}

const COLLECTION_LABELS: Record<string, string> = {
  stripe_autocharge: "Card billing",
  manual_invoice: "Manual invoice",
};

export function collectionMethodLabel(value: string | null): string {
  return (value && COLLECTION_LABELS[value]) || "Not configured";
}

/**
 * Icon keys shown beside a subscription name: `stripe` = automatic card billing,
 * `recurring` = recurring invoices issued by TL Portal. An empty list means no
 * collection method has been chosen yet (rendered as a dash).
 */
export type CollectionKind = "stripe" | "recurring";

const COLLECTION_KINDS: Record<string, CollectionKind> = {
  stripe_autocharge: "stripe",
  manual_invoice: "recurring",
};

/** Distinct kinds in a stable order (Stripe first) so a customer with both always reads the same. */
export function collectionKinds(methods: ReadonlyArray<string | null | undefined>): CollectionKind[] {
  const found = new Set<CollectionKind>();
  for (const method of methods) {
    const kind = method ? COLLECTION_KINDS[method] : undefined;
    if (kind) found.add(kind);
  }
  return (["stripe", "recurring"] as const).filter((kind) => found.has(kind));
}

/** `@db.Date` values are UTC midnights; format in UTC so the calendar day never shifts. */
export function formatWorkspaceDate(value: Date | null): string | null {
  if (!value) return null;
  return value.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/* ------------------------------------------------------------------ */
/* Filtering, grouping, sorting, pagination                            */
/* ------------------------------------------------------------------ */

function matchesStatus(row: CanonicalSubscriptionAdminRow, status: WorkspaceStatusFilter, now: Date): boolean {
  switch (status) {
    // The working list. Ended and canceled records stay on Ended / history.
    case "all": return !row.historical;
    // Same predicate as the Active Subscriptions summary figure.
    case "active": return isOperationalCanonicalSubscription(row);
    case "attention": return subscriptionNeedsAttention(row, now);
    case "waiting": return subscriptionWaitingOnCustomer(row, now);
    case "scheduled": return subscriptionIsScheduled(row, now);
    case "paused": return !row.historical && row.lifecycleStatus === "paused";
    case "history": return row.historical;
  }
}

function matchesCadence(row: CanonicalSubscriptionAdminRow, cadence: WorkspaceQuery["cadence"]): boolean {
  if (cadence == null) return true;
  if (cadence === "none") return row.billingIntervalMonths == null;
  return row.billingIntervalMonths === cadence;
}

function matchesText(row: CanonicalSubscriptionAdminRow, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const haystack = [
    row.customer,
    row.name,
    canonicalSubscriptionDisplayName(row.name, row.billingIntervalMonths),
    row.reference ?? "",
    row.id,
  ].join(" ").toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export type WorkspaceGroup = {
  customerId: string;
  customer: string;
  /** Canonical subscriptions for this customer that the current list is choosing among. Ended records count only when a filter is applied. */
  totalSubscriptionCount: number;
  /** Subscriptions that match the current search and filters. */
  rows: CanonicalSubscriptionAdminRow[];
};

export type WorkspaceMetrics = {
  /** Canonical subscription records (not customers, not services). */
  totalCount: number;
  /** Active canonical subscription records, retained for workspace filtering/tests. */
  activeCount: number;
  /** Distinct devices assigned to currently active canonical subscription services. */
  activeDeviceCount: number;
  needsAttentionCount: number;
  /** Null when active subscriptions span several currencies. */
  operationalMrr: number | null;
  operationalMrrCurrency: string | null;
  currencyCount: number;
};

export function computeWorkspaceMetrics(rows: CanonicalSubscriptionAdminRow[], now: Date = new Date()): WorkspaceMetrics {
  const canonical = rows.filter((row) => row.controlMode !== "legacy");
  const operational = canonical.filter((row) => !row.historical && isOperationalCanonicalSubscription(row));
  const currencies = [...new Set(operational.map((row) => row.currency).filter(Boolean))].sort();
  const mrr = operational.reduce((sum, row) => sum.plus(new Prisma.Decimal(row.normalizedMrr ?? 0)), new Prisma.Decimal(0));
  return {
    // Ended records stay on the history filter, so the headline count matches the default list.
    totalCount: canonical.filter((row) => !row.historical).length,
    activeCount: operational.length,
    activeDeviceCount: 0,
    needsAttentionCount: canonical.filter((row) => subscriptionNeedsAttention(row, now)).length,
    operationalMrr: currencies.length === 1 ? Number(mrr.toFixed(2)) : null,
    operationalMrrCurrency: currencies.length === 1 ? currencies[0] : null,
    currencyCount: currencies.length,
  };
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right, undefined, { sensitivity: "base", numeric: true });
}

/** Within a customer: current subscriptions first, then by next cycle, cadence, and name. */
function compareWithinGroup(left: CanonicalSubscriptionAdminRow, right: CanonicalSubscriptionAdminRow): number {
  if (left.historical !== right.historical) return left.historical ? 1 : -1;
  const leftDate = left.nextBillingDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const rightDate = right.nextBillingDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
  return leftDate - rightDate
    || (right.billingIntervalMonths ?? 0) - (left.billingIntervalMonths ?? 0)
    || compareText(left.name, right.name)
    || left.id.localeCompare(right.id);
}

function currentRows(group: WorkspaceGroup): CanonicalSubscriptionAdminRow[] {
  const current = group.rows.filter((row) => !row.historical);
  return current.length ? current : group.rows;
}

function groupSortValue(group: WorkspaceGroup, key: WorkspaceSortKey, now: Date): number | null {
  const rows = currentRows(group);
  switch (key) {
    case "customer": return null;
    case "services": return rows.reduce((sum, row) => sum + row.itemCount, 0);
    // Ordering only (never displayed): MRR is already normalised to a month.
    case "recurring": return rows.reduce((sum, row) => sum + Number(row.normalizedMrr ?? 0), 0);
    case "renewal": {
      const dates = rows.map((row) => row.nextBillingDate?.getTime()).filter((value): value is number => value != null);
      return dates.length ? Math.min(...dates) : null;
    }
    case "status": return Math.min(...group.rows.map((row) => subscriptionStatusView(row, now).rank));
  }
}

function earliestNextBillingDate(group: WorkspaceGroup): number | null {
  const dates = currentRows(group)
    .map((row) => row.nextBillingDate?.getTime())
    .filter((value): value is number => value != null);
  return dates.length ? Math.min(...dates) : null;
}

/** Active only when every current subscription is Active. One problem keeps the customer in the top band. */
function groupIsActive(group: WorkspaceGroup, now: Date): boolean {
  const rows = currentRows(group);
  return rows.length > 0 && rows.every((row) => subscriptionStatusView(row, now).group === "ok");
}

/**
 * Default order when no column is chosen: every customer who is not Active,
 * soonest next bill date first, then Active customers the same way. A missing
 * date stays at the end of its band. The same date breaks by customer name.
 */
export function sortGroupsByBillingQueue(groups: WorkspaceGroup[], now: Date = new Date()): WorkspaceGroup[] {
  return [...groups].sort((left, right) => {
    const leftActive = groupIsActive(left, now);
    const rightActive = groupIsActive(right, now);
    if (leftActive !== rightActive) return leftActive ? 1 : -1;
    const leftDate = earliestNextBillingDate(left);
    const rightDate = earliestNextBillingDate(right);
    if (leftDate == null && rightDate != null) return 1;
    if (leftDate != null && rightDate == null) return -1;
    if (leftDate != null && rightDate != null && leftDate !== rightDate) return leftDate - rightDate;
    return compareText(left.customer, right.customer) || left.customerId.localeCompare(right.customerId);
  });
}

export function sortWorkspaceGroups(
  groups: WorkspaceGroup[],
  key: WorkspaceSortKey,
  direction: WorkspaceSortDirection,
  now: Date = new Date(),
): WorkspaceGroup[] {
  const sign = direction === "desc" ? -1 : 1;
  return [...groups].sort((left, right) => {
    if (key !== "customer") {
      const a = groupSortValue(left, key, now);
      const b = groupSortValue(right, key, now);
      // Unscheduled / empty values always sit last regardless of direction.
      if (a == null && b != null) return 1;
      if (a != null && b == null) return -1;
      if (a != null && b != null && a !== b) return (a - b) * sign;
    }
    const byName = compareText(left.customer, right.customer);
    if (key === "customer" && byName !== 0) return byName * sign;
    return byName || left.customerId.localeCompare(right.customerId);
  });
}

export type WorkspaceResult = {
  metrics: WorkspaceMetrics;
  /** Customer groups on the requested page. Groups are never split across pages. */
  groups: WorkspaceGroup[];
  groupTotal: number;
  subscriptionTotal: number;
  page: number;
  pageSize: number;
  pageCount: number;
  /** Billing cadences that exist in the data, for the filter control. */
  cadenceOptions: { value: string; label: string }[];
  /** True when the unfiltered data set has no canonical subscriptions at all. */
  isEmpty: boolean;
};

export function buildSubscriptionWorkspace(
  allRows: CanonicalSubscriptionAdminRow[],
  query: WorkspaceQuery = {},
): WorkspaceResult {
  // Legacy rows are not canonical subscriptions; they stay on their existing pages.
  const rows = allRows.filter((row) => row.controlMode !== "legacy");
  const status = query.status ?? "all";
  const now = query.now ?? new Date();
  // On the working list, ended records are not a hidden filter result. Other filters still
  // count them so "1 of 2 subscriptions" stays true when staff narrow the list.
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (status === "all" && row.historical) continue;
    totals.set(row.customerId, (totals.get(row.customerId) ?? 0) + 1);
  }

  const tokens = (query.query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const matching = rows.filter((row) =>
    (!query.customerId || row.customerId === query.customerId) &&
    matchesText(row, tokens) && matchesStatus(row, status, now) && matchesCadence(row, query.cadence));

  // Group by canonical customer id. The display name is never used as a key.
  const byCustomer = new Map<string, WorkspaceGroup>();
  for (const row of matching) {
    const existing = byCustomer.get(row.customerId);
    if (existing) existing.rows.push(row);
    else byCustomer.set(row.customerId, {
      customerId: row.customerId,
      customer: row.customer,
      totalSubscriptionCount: totals.get(row.customerId) ?? 1,
      rows: [row],
    });
  }
  const groups = [...byCustomer.values()];
  for (const group of groups) group.rows.sort(compareWithinGroup);

  const sorted = query.sort
    ? sortWorkspaceGroups(groups, query.sort, query.direction ?? "asc", now)
    : sortGroupsByBillingQueue(groups, now);
  const pageSize = Math.min(Math.max(query.pageSize ?? WORKSPACE_DEFAULT_PAGE_SIZE, 1), 100);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(query.page ?? 1, 1), pageCount);

  const cadences = new Set<number | null>([1, 3, 12]);
  for (const row of rows) cadences.add(row.billingIntervalMonths);
  const cadenceOptions = [...cadences]
    .sort((a, b) => (a ?? Number.MAX_SAFE_INTEGER) - (b ?? Number.MAX_SAFE_INTEGER))
    .map((months) => ({ value: months == null ? "none" : String(months), label: cadenceLabel(months) }));

  return {
    metrics: computeWorkspaceMetrics(rows, now),
    groups: sorted.slice((page - 1) * pageSize, page * pageSize),
    groupTotal: sorted.length,
    subscriptionTotal: matching.length,
    page,
    pageSize,
    pageCount,
    cadenceOptions,
    isEmpty: rows.length === 0,
  };
}

/* ------------------------------------------------------------------ */
/* Serializable view models                                            */
/* ------------------------------------------------------------------ */

export type SubscriptionRowView = {
  id: string;
  /** Existing Subscription Details URL; unchanged by this redesign. */
  href: string;
  name: string;
  cadence: string;
  reference: string | null;
  collection: string;
  collectionKinds: CollectionKind[];
  services: number;
  servicesLabel: string;
  recurring: string | null;
  recurringPeriod: string | null;
  nextCycle: string;
  status: WorkspaceStatusView;
};

export type CustomerGroupView = {
  /** Canonical customer id. */
  key: string;
  customer: string;
  initials: string;
  /** "single": one row, navigates directly. "group": expandable parent with children. */
  kind: "single" | "group";
  context: string;
  servicesLabel: string;
  recurring: string | null;
  recurringPeriod: string | null;
  nextCycle: string;
  collection: string;
  collectionKinds: CollectionKind[];
  reference: string | null;
  status: WorkspaceStatusView;
  subscriptions: SubscriptionRowView[];
};

export type WorkspaceFormatters = {
  money: (amount: number, currency: string) => string;
  /** Clock for date-based statuses. Defaults to now. */
  now?: Date;
};

export const SUBSCRIPTION_DETAILS_PATH = "/admin/subscriptions/canonical";

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function subscriptionRowView(
  row: CanonicalSubscriptionAdminRow,
  formatters: WorkspaceFormatters,
): SubscriptionRowView {
  const recurringTotal = row.recurringCycleTotal;
  const hasRecurring = recurringTotal != null && Number.isFinite(Number(recurringTotal));
  return {
    id: row.id,
    href: `${SUBSCRIPTION_DETAILS_PATH}/${row.id}`,
    name: canonicalSubscriptionDisplayName(row.name, row.billingIntervalMonths),
    cadence: cadenceLabel(row.billingIntervalMonths),
    reference: row.reference,
    collection: collectionMethodLabel(row.collectionMethod),
    collectionKinds: collectionKinds([row.collectionMethod]),
    services: row.itemCount,
    servicesLabel: plural(row.itemCount, "service"),
    recurring: hasRecurring ? formatters.money(Number(recurringTotal), row.currency) : null,
    recurringPeriod: hasRecurring ? cadencePeriodSuffix(row.billingIntervalMonths) || null : null,
    nextCycle: formatWorkspaceDate(row.nextBillingDate) ?? "\u2014",
    status: subscriptionStatusView(row, formatters.now),
  };
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join("");
  return letters || "?";
}

export const MULTIPLE_SCHEDULES_LABEL = "Multiple schedules";

export function customerGroupView(group: WorkspaceGroup, formatters: WorkspaceFormatters): CustomerGroupView {
  const hasCurrent = group.rows.some((row) => !row.historical);
  // Ended/canceled husks stay in the database and on the history filter. They are omitted from the
  // live customer group so a current agreement is not buried under empty predecessors.
  const displayRows = hasCurrent ? group.rows.filter((row) => !row.historical) : group.rows;
  const subscriptions = displayRows.map((row) => subscriptionRowView(row, formatters));
  const base = { key: group.customerId, customer: group.customer, initials: initialsOf(group.customer), subscriptions };
  const omittedByFilter = group.rows.length < group.totalSubscriptionCount;

  // A customer with one visible subscription opens Details directly, unless a filter is hiding
  // other current agreements of the same customer (those stay a group: "1 of 2 subscriptions").
  if (subscriptions.length === 1 && !omittedByFilter) {
    const only = subscriptions[0];
    return {
      ...base,
      kind: "single",
      context: `${only.name} \u00b7 ${only.cadence}`,
      servicesLabel: only.servicesLabel,
      recurring: only.recurring,
      recurringPeriod: only.recurringPeriod,
      nextCycle: only.nextCycle,
      collection: only.collection,
      collectionKinds: only.collectionKinds,
      reference: only.reference,
      status: only.status,
    };
  }

  const current = currentRows(group);
  const services = current.reduce((sum, row) => sum + row.itemCount, 0);

  const cadences = [...new Set(current.map((row) => row.billingIntervalMonths))]
    .sort((a, b) => (b ?? 0) - (a ?? 0))
    .map((months) => cadenceLabel(months));
  const subscriptionPart = omittedByFilter
    ? `${group.rows.length} of ${group.totalSubscriptionCount} subscriptions`
    : plural(displayRows.length, "subscription");
  const context = [
    plural(services, "service"),
    subscriptionPart,
    cadences.join(" + "),
  ].filter(Boolean).join(" \u00b7 ");

  // One date only if every current subscription shares it; otherwise the schedules differ.
  const cycleKeys = new Set(current.map((row) => row.nextBillingDate?.toISOString() ?? "none"));
  const nextCycle = !hasCurrent || cycleKeys.size === 0
    ? "\u2014"
    : cycleKeys.size > 1
      ? MULTIPLE_SCHEDULES_LABEL
      : formatWorkspaceDate(current[0].nextBillingDate) ?? "\u2014";

  // Customer-level status shows the most urgent status among the visible subscriptions, so a
  // customer never reads "Active" while one of its subscriptions needs attention.
  const statusViews = current.map((row) => subscriptionStatusView(row, formatters.now));
  const labels = [...new Set(statusViews.map((view) => view.label))];
  const worst = [...statusViews].sort((a, b) => a.rank - b.rank)[0];
  const needsYou = statusViews.filter((view) => view.group === "needs_you").length;
  const waiting = statusViews.filter((view) => view.group === "waiting").length;
  let status: WorkspaceStatusView;
  if (!hasCurrent) {
    status = { label: "Ended", tone: "ended", detail: null, rank: STATUS_RANK.ended, group: "ended" };
  } else if (labels.length === 1) {
    status = statusViews[0];
  } else if (needsYou > 0) {
    status = {
      ...worst,
      detail: `${needsYou} of ${plural(current.length, "subscription")} need attention. ${labels.join(", ")}.`,
    };
  } else if (waiting > 0) {
    status = {
      ...worst,
      detail: `${waiting} of ${plural(current.length, "subscription")} waiting on the customer. ${labels.join(", ")}.`,
    };
  } else {
    status = { label: "Mixed", tone: "neutral", detail: labels.join(", "), rank: STATUS_RANK.other, group: "other" };
  }

  const collections = [...new Set(current.map((row) => collectionMethodLabel(row.collectionMethod)))];
  return {
    ...base,
    kind: "group",
    context,
    servicesLabel: plural(services, "service"),
    // Never a combined amount: cadences, renewals and collection methods are independent.
    recurring: null,
    recurringPeriod: null,
    nextCycle,
    collection: collections.length === 1 ? collections[0] : collections.length ? "Mixed" : "\u2014",
    collectionKinds: collectionKinds(current.map((row) => row.collectionMethod)),
    reference: null,
    status,
  };
}
