"use client";

import Link from "next/link";
import type { DeviceUsagePurpose } from "@prisma/client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { registerDevice } from "@/app/admin/devices/actions";
import { deviceFormInitialState } from "@/app/admin/devices/device-form-state";
import { useDeviceFormActionNav } from "@/components/admin/use-device-form-action-nav";
import { UnlinkedSimPicker } from "@/components/admin/unlinked-sim-picker";
import {
  DEVICE_OBJECT_TYPE_LABEL,
  DEVICE_OBJECT_TYPE_ORDER,
} from "@/lib/admin/device-object-type";
import type { UnlinkedSimRow } from "@/lib/admin/unlinked-sim-filter";
import { isAssignablePurpose } from "@/lib/admin/device-usage-purpose";
import { formatPlanTerm, SUBSCRIPTION_PLAN_MONTHS } from "@/lib/subscription-options/display";

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50";

type DeviceModelOption = { id: string; name: string; manufacturer: string | null };
type CustomerOption = { id: string; label: string };

function SubmitButton({ modelsEmpty }: { modelsEmpty: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || modelsEmpty}
      className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-500 dark:hover:bg-emerald-400"
    >
      {pending ? "Saving…" : "Register device"}
    </button>
  );
}

export function DeviceRegisterForm({
  deviceModels,
  unlinkedSims,
  customers,
}: {
  deviceModels: DeviceModelOption[];
  unlinkedSims: UnlinkedSimRow[];
  customers: CustomerOption[];
}) {
  const [state, formAction] = useActionState(registerDevice, deviceFormInitialState);
  const [usagePurpose, setUsagePurpose] = useState<DeviceUsagePurpose>("customer");
  useDeviceFormActionNav(state);
  const modelsEmpty = deviceModels.length === 0;
  const canAssignOnRegister = isAssignablePurpose(usagePurpose);

  return (
    <form action={formAction} className="max-w-2xl space-y-8">
      {state.error ? (
        <p
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      {modelsEmpty ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          No active device models yet.{" "}
          <Link href="/admin/device-models/new" className="font-medium text-amber-900 underline dark:text-amber-100">
            Add a device model
          </Link>{" "}
          (or run <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/80">npm run db:seed</code> for a default).
        </p>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Device</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">IMEI and model are required. Everything else is optional.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="deviceModelId">
            Device model <span className="text-red-600 dark:text-red-400">*</span>
          </label>
          <select
            id="deviceModelId"
            name="deviceModelId"
            required={!modelsEmpty}
            disabled={modelsEmpty}
            className={inputClass}
            defaultValue=""
            autoComplete="off"
          >
            <option value="" disabled>
              Select model…
            </option>
            {deviceModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.manufacturer?.trim() ? `${m.manufacturer.trim()} — ${m.name}` : m.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            <Link href="/admin/device-models" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Manage device models
            </Link>
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="imei">
            IMEI <span className="text-red-600 dark:text-red-400">*</span>
          </label>
          <input
            id="imei"
            name="imei"
            required
            autoComplete="off"
            placeholder="e.g. 35xxxxxxxxxxxx"
            className={`${inputClass} font-mono`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="serialNumber">
              Serial number
            </label>
            <input id="serialNumber" name="serialNumber" autoComplete="off" className={`${inputClass} font-mono`} />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="label">
              Friendly label
            </label>
            <input id="label" name="label" placeholder="e.g. Van-12" autoComplete="off" className={inputClass} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="condition">
              Condition
            </label>
            <select id="condition" name="condition" className={inputClass} defaultValue="new">
              <option value="new">New</option>
              <option value="refurbished">Refurbished</option>
              <option value="faulty">Faulty</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="firmwareVersion">
              Firmware version
            </label>
            <input id="firmwareVersion" name="firmwareVersion" autoComplete="off" className={inputClass} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="objectType">
            Object type
          </label>
          <select id="objectType" name="objectType" className={inputClass} defaultValue="">
            <option value="">Not set</option>
            {DEVICE_OBJECT_TYPE_ORDER.map((t) => (
              <option key={t} value={t}>
                {DEVICE_OBJECT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            What the tracker is installed on (car, boat, etc.). Shown as an icon in the admin UI.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="notes">
            Notes
          </label>
          <textarea id="notes" name="notes" rows={3} className={inputClass} />
        </div>
      </section>

      <section className="space-y-4 border-t border-zinc-200 pt-8 dark:border-zinc-700">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Commercial context</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Separate production customer hardware from internal demos, field tests, or personal devices. Only production
            units can be assigned to a customer; internal units stay out of assignable stock.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="usagePurpose">
            Usage purpose
          </label>
          <select
            id="usagePurpose"
            name="usagePurpose"
            className={inputClass}
            value={usagePurpose}
            onChange={(event) => setUsagePurpose(event.target.value as DeviceUsagePurpose)}
          >
            <option value="customer">Production (customer)</option>
            <option value="internal_demo">Internal demo</option>
            <option value="field_test">Field test</option>
            <option value="personal">Personal</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="tags">
            Tags (optional)
          </label>
          <input
            id="tags"
            name="tags"
            autoComplete="off"
            placeholder="e.g. demo-booth, test-vehicle-a"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Comma-separated labels for search.</p>
        </div>
      </section>

      <section className="space-y-4 border-t border-zinc-200 pt-8 dark:border-zinc-700">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">SIM (optional)</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            The list only includes SIMs not linked to a device or an open service. Import inventory from{" "}
            <Link href="/admin/sims" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              SIM cards
            </Link>
            .
          </p>
        </div>

        <UnlinkedSimPicker sims={unlinkedSims} />
      </section>

      <section className="space-y-4 border-t border-zinc-200 pt-8 dark:border-zinc-700">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Installation intent (optional)</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Registration defaults to <strong>in stock</strong>. Choosing a customer creates an explicit legacy hardware assignment only; it never starts billing or a new commercial service.
            {!canAssignOnRegister
              ? " Internal, demo, field-test, and personal devices cannot be assigned — they stay in stock."
              : null}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="customerId">
            Customer
          </label>
          <select
            id="customerId"
            name="customerId"
            className={inputClass}
            defaultValue=""
            disabled={!canAssignOnRegister}
          >
            <option value="">Keep in stock (unassigned)</option>
            {canAssignOnRegister
              ? customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))
              : null}
          </select>
          {customers.length === 0 ? (
            <p className="mt-1 text-xs text-zinc-500">
              No customers yet —{" "}
              <Link href="/admin/customers/new" className="text-emerald-700 hover:underline dark:text-emerald-400">
                add a customer
              </Link>{" "}
              first.
            </p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="installIntent">
            Registration intent
          </label>
          <select id="installIntent" name="installIntent" defaultValue="stock" className={inputClass}>
            <option value="stock">Register in stock only</option>
            <option value="legacy_existing_service">Install for an existing legacy/manual service</option>
          </select>
          <p className="mt-1 text-xs text-zinc-500">Starting a new commercial service is intentionally unavailable here; use the authorized Subscriptions onboarding workflow.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="startDate">
            Service start date
          </label>
          <input id="startDate" name="startDate" type="date" className={inputClass} />
          <p className="mt-1 text-xs text-zinc-500">Optional. Leave blank if you don&apos;t have a start date yet.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="reg-intervalMonths">
            Billing term
          </label>
          <select id="reg-intervalMonths" name="intervalMonths" defaultValue="" className={inputClass}>
            <option value="">Not set (add later on Manage device)</option>
            {SUBSCRIPTION_PLAN_MONTHS.map((m) => (
              <option key={m} value={String(m)}>
                {formatPlanTerm(m)}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-zinc-500">
            Used when a customer is selected above. Ignored for in-stock devices.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4 border-t border-zinc-200 pt-6 dark:border-zinc-700">
        <SubmitButton modelsEmpty={modelsEmpty} />
        <Link
          href="/admin/devices"
          className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
