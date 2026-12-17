import Link from "next/link";

import { monthLabelUtc } from "@/lib/domain/billing-reports";
import { formatMoney } from "@/lib/domain/native-billing";
import type { ProjectionLine, ProjectionLineState, ProjectionMonth, ProjectionPhase } from "@/lib/domain/subscription-projection";

const PATH = "/admin/subscriptions/projection";

const STATE_LABEL: Record<ProjectionLineState, string> = {
  paid: "Paid",
  partial: "Partly paid",
  outstanding: "Outstanding",
  still_to_bill: "Still to bill",
  not_invoiced: "Not invoiced",
  written_off: "Written off",
};

const SOURCE_LABEL = {
  renewal: "Renewal",
  adjustment: "Adjustment",
  invoice: "Other charge",
} as const;

function projectionHref(currency: string, ym: string): string {
  const search = new URLSearchParams();
  if (currency) search.set("currency", currency);
  if (ym) search.set("ym", ym);
  const value = search.toString();
  return value ? `${PATH}?${value}` : PATH;
}

function moneyOrBlank(cents: number | null, currency: string): string {
  if (cents == null) return "—";
  return formatMoney(cents / 100, currency);
}

function stateClass(state: ProjectionLineState): string {
  if (state === "paid") return "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200";
  if (state === "outstanding") return "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200";
  if (state === "still_to_bill") return "bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-100";
  if (state === "written_off") return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200";
  return "bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100";
}

function phaseCopy(month: ProjectionMonth): string {
  if (month.phase === "past") return "What was due, and what has been collected against it.";
  if (month.phase === "current") return "What is due this month. Still to bill has not come due yet. Outstanding has been invoiced and not paid.";
  if (month.figures.collectedCents == null) return "Scheduled from current prices and renewal dates. Collected is blank because this month has not started.";
  return "Scheduled from current prices and renewal dates. A charge in this month was already invoiced.";
}

function displayDate(isoDay: string): string {
  return new Date(`${isoDay}T00:00:00.000Z`).toLocaleDateString("en-029", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function ChargeIdentity({ line }: { line: ProjectionLine }) {
  const invoice = line.invoiceNumber
    ? line.invoiceHref
      ? <Link href={line.invoiceHref} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">{line.invoiceNumber}</Link>
      : <span>{line.invoiceNumber}</span>
    : null;
  return (
    <div className="min-w-0">
      <Link href={line.subscriptionHref} className="font-semibold text-zinc-900 hover:underline dark:text-zinc-50">{line.customerName}</Link>
      <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">{line.subscriptionName}</p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
        {SOURCE_LABEL[line.source]}
        {invoice ? <span className="text-zinc-400"> · </span> : null}
        {invoice}
      </p>
    </div>
  );
}

export function SubscriptionProjection({
  currencies,
  currency,
  months,
  selectedKey,
  asOfLabel,
}: {
  currencies: string[];
  currency: string;
  months: ProjectionMonth[];
  selectedKey: string;
  asOfLabel: string;
}) {
  const selected = months.find((month) => month.key === selectedKey) ?? null;
  const showWrittenOff = months.some((month) => (month.figures.writtenOffCents ?? 0) > 0);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <header>
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          <Link href="/admin/subscriptions/canonical" className="hover:underline">Subscriptions</Link>
          <span className="mx-2 text-zinc-300 dark:text-zinc-600">/</span>
          Projection
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Subscription projection</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
          What each month&apos;s renewals produce. Collected follows the charge, so a payment that arrives later still belongs to the month that was due. As of {asOfLabel}.
        </p>
      </header>

      {currencies.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-100">
          <strong>Currency</strong>
          {currencies.map((code) => (
            <Link
              key={code}
              href={projectionHref(code, selectedKey)}
              className={`rounded-md px-2.5 py-1 font-semibold ${code === currency ? "bg-amber-200/80 dark:bg-amber-900/60" : "hover:bg-amber-100 dark:hover:bg-amber-900/30"}`}
            >
              {code}
            </Link>
          ))}
          <span className="text-xs">Totals stay in one currency.</span>
        </div>
      ) : null}

      {months.length === 0 ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          No billing subscriptions or subscription invoices in this window. Drafts and subscriptions that are not billing yet are left out.
        </section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="min-w-[760px] w-full text-sm">
              <caption className="sr-only">Expected and collected subscription charges by month</caption>
              <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
                <tr>
                  <th className="sticky left-0 bg-zinc-50 px-4 py-3 dark:bg-zinc-950">Month</th>
                  <th className="px-4 py-3 text-right" title="The renewal that falls in this month, at the full cycle amount. An invoice replaces the schedule.">Expected</th>
                  <th className="px-4 py-3 text-right" title="Paid against this month's charges. Blank when the month has not started.">Collected</th>
                  <th className="px-4 py-3 text-right" title="Renewal date is still ahead.">Still to bill</th>
                  <th className="px-4 py-3 text-right" title="Renewal date has passed and no invoice exists.">Not invoiced</th>
                  <th className="px-4 py-3 text-right" title="Invoiced and not fully paid.">Outstanding</th>
                  {showWrittenOff ? <th className="px-4 py-3 text-right">Written off</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {months.map((month) => {
                  const active = month.key === selected?.key;
                  const sticky = active ? "bg-emerald-50 dark:bg-emerald-950/30" : "bg-white dark:bg-zinc-900";
                  return (
                    <tr key={month.key} className={active ? "bg-emerald-50 dark:bg-emerald-950/30" : undefined}>
                      <th scope="row" className={`sticky left-0 px-4 py-3 text-left font-medium ${sticky}`}>
                        <Link href={projectionHref(currency, month.key)} className="inline-flex min-h-11 flex-col justify-center hover:underline">
                          <span>{monthLabelUtc(month.year, month.month)}</span>
                          <MonthMark phase={month.phase} />
                        </Link>
                      </th>
                      <Money currency={currency} cents={month.figures.expectedCents} />
                      <Money currency={currency} cents={month.figures.collectedCents} />
                      <Money currency={currency} cents={month.figures.stillToBillCents} />
                      <Money currency={currency} cents={month.figures.notInvoicedCents} />
                      <Money currency={currency} cents={month.figures.outstandingCents} />
                      {showWrittenOff ? <Money currency={currency} cents={month.figures.writtenOffCents} /> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selected ? (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{monthLabelUtc(selected.year, selected.month)}</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{phaseCopy(selected)}</p>
          </div>
          {selected.lines.length === 0 ? (
            <p className="px-4 py-6 text-sm text-zinc-500">Nothing is scheduled or invoiced for this month.</p>
          ) : (
            <>
              <ul className="divide-y divide-zinc-100 md:hidden dark:divide-zinc-800">
                {selected.lines.map((line) => (
                  <li key={line.id} className="flex flex-col gap-3 px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <ChargeIdentity line={line} />
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${stateClass(line.state)}`}>{STATE_LABEL[line.state]}</span>
                    </div>
                    <p className="text-sm text-zinc-500">{displayDate(line.billedOn)}</p>
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-zinc-500">Expected</dt>
                        <dd className="tabular-nums font-medium">{formatMoney(line.expectedCents / 100, line.currency)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-zinc-500">Collected</dt>
                        <dd className="tabular-nums font-medium">{moneyOrBlank(line.collectedCents, line.currency)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-[720px] w-full text-sm">
                  <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Expected</th>
                      <th className="px-4 py-3 text-right">Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {selected.lines.map((line) => (
                      <tr key={line.id}>
                        <td className="px-4 py-3"><ChargeIdentity line={line} /></td>
                        <td className="px-4 py-3 tabular-nums text-zinc-600 dark:text-zinc-300">{displayDate(line.billedOn)}</td>
                        <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stateClass(line.state)}`}>{STATE_LABEL[line.state]}</span></td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium">{formatMoney(line.expectedCents / 100, line.currency)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{moneyOrBlank(line.collectedCents, line.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ) : null}

      <p className="px-1 text-xs text-zinc-500 dark:text-zinc-400">
        Forward months keep the current price, cadence, and renewal. This does not predict new sales or cancellations.
        One-off charges stay in the month they were invoiced.{" "}
        <Link href="/admin/reports" className="font-medium hover:text-zinc-800 hover:underline dark:hover:text-zinc-200">Reports</Link>
        {" "}shows cash received in a calendar month.
      </p>
    </div>
  );
}

function MonthMark({ phase }: { phase: ProjectionPhase }) {
  if (phase === "current") return <span className="text-xs font-semibold normal-case text-emerald-700 dark:text-emerald-400">This month</span>;
  if (phase === "future") return <span className="text-xs font-normal normal-case text-zinc-500">Upcoming</span>;
  return <span className="text-xs font-normal normal-case text-zinc-500">Past</span>;
}

function Money({ cents, currency }: { cents: number | null; currency: string }) {
  const quiet = cents == null;
  return (
    <td className={`px-4 py-3 text-right tabular-nums ${quiet ? "text-zinc-400" : "font-medium text-zinc-900 dark:text-zinc-50"}`}>
      {moneyOrBlank(cents, currency)}
    </td>
  );
}
