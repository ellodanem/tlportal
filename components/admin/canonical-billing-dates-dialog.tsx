"use client";

import { useState } from "react";

import { CanonicalBillingDatesForm } from "@/components/admin/canonical-billing-dates-form";
import { ServiceActionDialog } from "@/components/admin/canonical-subscription/service-action-dialog";

/**
 * Opens the start-date form in a dialog. Scheduling (no dates yet) is a primary
 * post-install step; correcting existing dates stays a small “Wrong date?” link.
 */
export function CanonicalBillingDatesDialog({
  subscriptionId,
  startDate,
  renewalDate,
  intervalMonths,
  mode = "correct",
}: {
  subscriptionId: string;
  startDate: string;
  renewalDate: string;
  intervalMonths: number;
  mode?: "schedule" | "correct";
}) {
  const [open, setOpen] = useState(false);
  const scheduling = mode === "schedule";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={scheduling
          ? "inline-flex min-h-11 items-center rounded-lg border border-emerald-300 px-4 py-2 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:text-emerald-300"
          : "inline-flex min-h-11 items-center rounded px-1 text-sm font-medium text-emerald-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:min-h-0 dark:text-emerald-400"}
      >
        {scheduling ? "Set start date" : "Wrong date?"}
      </button>
      {open ? (
        <ServiceActionDialog
          title={scheduling ? "Set start date" : "Correct billing dates"}
          description={scheduling
            ? "Set the billable start after a successful install. Services, rates and assigned devices pick up this date. Nothing is invoiced until you activate."
            : "Use this instead of recreating the subscription. Services, rates, the recurring schedule and installed devices move to the new dates together. It is refused once an invoice, provider link or billing operation exists for the current dates."}
          onClose={() => setOpen(false)}
        >
          <CanonicalBillingDatesForm bare mode={mode} subscriptionId={subscriptionId} startDate={startDate} renewalDate={renewalDate} intervalMonths={intervalMonths} />
        </ServiceActionDialog>
      ) : null}
    </>
  );
}
