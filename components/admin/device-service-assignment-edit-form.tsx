"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { updateServiceAssignmentDates } from "@/app/admin/devices/actions";
import { deviceFormInitialState } from "@/app/admin/devices/device-form-state";
import { useDeviceFormRefreshOnSuccess } from "@/components/admin/use-device-form-refresh-on-success";
import { formatPlanTerm, SUBSCRIPTION_PLAN_MONTHS } from "@/lib/subscription-options/display";

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
    >
      {pending ? "Saving…" : "Save"}
    </button>
  );
}

export function DeviceServiceAssignmentEditForm({
  deviceId,
  assignmentId,
  defaultIntervalMonths,
  defaultStartDate,
  defaultNextDueDate,
  defaultInvoilessRecurringId,
}: {
  deviceId: string;
  assignmentId: string;
  /** null = not set in DB */
  defaultIntervalMonths: number | null;
  defaultStartDate: string;
  defaultNextDueDate: string;
  defaultInvoilessRecurringId: string;
}) {
  const [state, formAction, isPending] = useActionState(updateServiceAssignmentDates, deviceFormInitialState);
  useDeviceFormRefreshOnSuccess(state, isPending);

  return (
    <form action={formAction} className="max-w-md space-y-4">
      <input type="hidden" name="deviceId" value={deviceId} />
      <input type="hidden" name="assignmentId" value={assignmentId} />

      {state.error ? (
        <p
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="svc-intervalMonths">
          Billing term
        </label>
        <select
          id="svc-intervalMonths"
          name="intervalMonths"
          defaultValue={defaultIntervalMonths == null ? "" : String(defaultIntervalMonths)}
          className={inputClass}
        >
          <option value="">Not set</option>
          {SUBSCRIPTION_PLAN_MONTHS.map((m) => (
            <option key={m} value={String(m)}>
              {formatPlanTerm(m)}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-zinc-500">
          How often this device renews (1 / 3 / 4 / 6 / 10 / 12 months). You can set this before start and next-due dates.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="svc-startDate">
          Service start date
        </label>
        <input
          id="svc-startDate"
          name="startDate"
          type="date"
          key={defaultStartDate}
          defaultValue={defaultStartDate}
          className={inputClass}
        />
        <p className="mt-1 text-xs text-zinc-500">Optional. Clear the field to remove the start date.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="svc-nextDueDate">
          Next due
        </label>
        <input
          id="svc-nextDueDate"
          name="nextDueDate"
          type="date"
          key={defaultNextDueDate}
          defaultValue={defaultNextDueDate}
          className={inputClass}
        />
        <p className="mt-1 text-xs text-zinc-500">Optional. Clear to remove.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="svc-invoilessRecurringId">
          Invoiless recurring ID
        </label>
        <input
          id="svc-invoilessRecurringId"
          name="invoilessRecurringId"
          type="text"
          key={defaultInvoilessRecurringId}
          defaultValue={defaultInvoilessRecurringId}
          placeholder="e.g. ret_abc123"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-zinc-500">
          Paste the retainer / recurring schedule ID from Invoiless. Clear to unlink.
        </p>
      </div>

      <SubmitButton />
    </form>
  );
}
