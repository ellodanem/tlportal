import type { DeviceStatus } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeviceAssignToCustomerForm } from "@/components/admin/device-assign-customer-form";
import { DeviceCommercialEditForm } from "@/components/admin/device-commercial-edit-form";
import { DeviceGpsLinkForm } from "@/components/admin/device-gps-link-form";
import { DevicePauseServiceForm } from "@/components/admin/device-pause-service-form";
import { DeviceReplaceForm } from "@/components/admin/device-replace-form";
import { DeviceResumeServiceForm } from "@/components/admin/device-resume-service-form";
import { DeviceSimEditSection } from "@/components/admin/device-sim-edit-section";
import { UsagePurposeBadge } from "@/components/admin/device/usage-purpose-badge";
import { ObjectTypeIcon } from "@/components/device/object-type-icon";
import { DeviceServiceAssignmentEditForm } from "@/components/admin/device-service-assignment-edit-form";
import { MarkAssignmentPaidForm } from "@/components/admin/mark-assignment-paid-form";
import { DeviceSetupCommands } from "@/components/admin/device-setup-commands";
import { DeviceAssetLossForm } from "@/components/admin/device-asset-loss-form";
import { DeviceUnassignForm } from "@/components/admin/device-unassign-form";
import { SectionTabs } from "@/components/admin/section-tabs";
import { customerDisplayName } from "@/lib/admin/customer-list";
import { activeCustomerWhere } from "@/lib/admin/active-customer-filter";
import { DEVICE_STATUS_LABEL } from "@/lib/admin/device-status-labels";
import { isAssignablePurpose, nonAssignablePurposeMessage } from "@/lib/admin/device-usage-purpose";
import { fetchSimsAvailableForDeviceSwap } from "@/lib/admin/sims-available-for-device";
import { parseQueryTab } from "@/lib/admin/query-tab";
import { SERVICE_PAUSE_REASON_LABEL } from "@/lib/domain/service-pause";
import { applySetupCommandTokens } from "@/lib/admin/setup-commands";
import { getGpsLink, resolveGpsPortalUrl } from "@/lib/services/device-link-service";
import { formatMegabytes } from "@/lib/format/mbytes";
import { prisma } from "@/lib/db";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const DEVICE_EDIT_TABS = ["overview", "assignment", "details", "sim", "gps", "setup", "history"] as const;
type DeviceEditTab = (typeof DEVICE_EDIT_TABS)[number];

const DEVICE_EDIT_TAB_ITEMS: { id: DeviceEditTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "assignment", label: "Assignment" },
  { id: "details", label: "Details" },
  { id: "sim", label: "SIM" },
  { id: "gps", label: "GPS" },
  { id: "setup", label: "Setup" },
  { id: "history", label: "History" },
];

function dateInputValue(d: Date | null | undefined): string {
  if (!d) {
    return "";
  }
  return d.toISOString().slice(0, 10);
}

function deviceStatusPillClass(status: DeviceStatus): string {
  switch (status) {
    case "assigned":
      return "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
    case "in_stock":
      return "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200";
    case "suspended":
      return "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200";
    case "returned":
      return "bg-sky-100 text-sky-900 dark:bg-sky-950/50 dark:text-sky-200";
    case "decommissioned":
      return "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200";
    case "lost":
      return "bg-rose-100 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200";
    default:
      return "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200";
  }
}

export default async function EditDeviceCommercialPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { tab: tabParam } = await searchParams;
  const activeTab = parseQueryTab(tabParam, DEVICE_EDIT_TABS, "overview");
  const [device, customerRows, openAssignment, simsForSwap, gpsLink, events, replacementDevices] = await Promise.all([
    prisma.device.findUnique({
      where: { id },
      include: {
        deviceModel: {
          include: {
            setupCommands: { orderBy: { sortOrder: "asc" } },
          },
        },
        simCard: true,
      },
    }),
    prisma.customer.findMany({
      where: activeCustomerWhere,
      orderBy: [{ company: "asc" }, { lastName: "asc" }],
      select: { id: true, company: true, firstName: true, lastName: true },
    }),
    prisma.serviceAssignment.findFirst({
      where: {
        deviceId: id,
        endDate: null,
        status: { not: "cancelled" },
      },
      select: {
        id: true,
        customerId: true,
        status: true,
        intervalMonths: true,
        startDate: true,
        nextDueDate: true,
        frozenNextDueDate: true,
        pausedAt: true,
        pauseReason: true,
        pauseNote: true,
        invoilessRecurringId: true,
        subscriptionItemId: true,
        updatedAt: true,
        customer: {
          select: {
            id: true,
            company: true,
            firstName: true,
            lastName: true,
            traqcareClientId: true,
            billingMode: true,
          },
        },
      },
    }),
    fetchSimsAvailableForDeviceSwap(),
    getGpsLink(id, "traqcare"),
    prisma.operationalEvent.findMany({
      where: { deviceId: id },
      orderBy: { occurredAt: "desc" },
      take: 12,
    }),
    prisma.device.findMany({
      where: { id: { not: id }, usagePurpose: "customer", status: "in_stock", condition: { not: "faulty" }, serviceAssignments: { none: { endDate: null, status: { not: "cancelled" } } } },
      orderBy: [{ deviceModel: { name: "asc" } }, { imei: "asc" }],
      select: { id: true, imei: true, label: true, deviceModel: { select: { name: true } }, simCard: { select: { iccid: true } } },
    }),
  ]);

  if (!device) {
    notFound();
  }

  const title = device.label?.trim() || device.imei;
  const customers = customerRows.map((c) => ({ id: c.id, label: customerDisplayName(c) }));
  const canAssign =
    !openAssignment &&
    device.status !== "decommissioned" &&
    device.status !== "lost" &&
    isAssignablePurpose(device.usagePurpose);
  const isPaused = openAssignment?.status === "suspended";
  const isCanonicalAssignment = Boolean(openAssignment?.subscriptionItemId);
  const setupCommands = device.deviceModel.setupCommands.map((command) => ({
    id: command.id,
    name: command.name,
    note: command.note,
    body: applySetupCommandTokens(command.body, {
      imei: device.imei,
      serial: device.serialNumber,
      msisdn: device.simCard?.msisdn,
    }),
  }));

  const openTrackingUrl = gpsLink
    ? resolveGpsPortalUrl(gpsLink)
    : resolveGpsPortalUrl({
        provider: "traqcare",
        portalUrl: null,
        externalAccountRef: null,
        externalDeviceId: null,
      });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
        <Link href="/admin/devices" className="text-sm text-emerald-700 hover:underline dark:text-emerald-400">
          ← Devices
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{title}</h1>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${deviceStatusPillClass(device.status)}`}
          >
            {DEVICE_STATUS_LABEL[device.status]}
          </span>
          <UsagePurposeBadge purpose={device.usagePurpose} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <ObjectTypeIcon type={device.objectType} className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
          <span>
            {device.deviceModel.name} · IMEI {device.imei}
            {device.serialNumber ? ` · Serial ${device.serialNumber}` : ""}
          </span>
        </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {gpsLink ? <a href={openTrackingUrl ?? undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800">Open GPS portal ↗</a> : null}
          <Link href={`/admin/devices/${device.id}/edit?tab=assignment`} className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800">More actions</Link>
        </div>
      </div>

      <SectionTabs
        tabs={DEVICE_EDIT_TAB_ITEMS}
        active={activeTab}
        hrefFor={(tabId) => `/admin/devices/${device.id}/edit?tab=${tabId}`}
        ariaLabel="Device sections"
      />

      {activeTab === "overview" ? (
        <div className="space-y-5">
          <section className="grid overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 md:grid-cols-3">
            <div className="border-b border-zinc-200 p-5 dark:border-zinc-800 md:border-b-0 md:border-r"><p className="text-xs font-medium text-zinc-500">Current customer</p><p className="mt-1 font-semibold text-emerald-700 dark:text-emerald-400">{openAssignment ? <Link href={`/admin/customers/${openAssignment.customerId}`} className="hover:underline">{customerDisplayName(openAssignment.customer)} ↗</Link> : "Unassigned"}</p><p className="mt-1 text-xs text-zinc-500">{openAssignment ? "Active hardware assignment" : "No active service assignment"}</p></div>
            <div className="border-b border-zinc-200 p-5 dark:border-zinc-800 md:border-b-0 md:border-r"><p className="text-xs font-medium text-zinc-500">Tracking service</p><p className="mt-1 font-semibold text-zinc-900 dark:text-zinc-50">{title} {openAssignment ? <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900">{isPaused ? "Paused" : "Active"}</span> : null}</p><p className="mt-1 text-xs text-zinc-500">Commercial changes remain in the assignment workflow.</p></div>
            <div className="p-5"><p className="text-xs font-medium text-zinc-500">Linked SIM</p><p className="mt-1 font-mono font-semibold text-zinc-900 dark:text-zinc-50">{device.simCard ? <Link href={`/admin/sims/${device.simCard.id}`} className="text-emerald-700 hover:underline dark:text-emerald-400">{device.simCard.iccid}</Link> : "No SIM linked"}</p><p className="mt-1 text-xs text-zinc-500">{device.simCard ? `${device.simCard.providerName ?? "Provider unknown"} · ${device.simCard.lastSyncedAt ? "synced" : "not synced"}` : "Link a SIM from the SIM tab."}</p></div>
          </section>
          <div className="grid gap-5 xl:grid-cols-2">
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-2">
            <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Current assignment</h2>{openAssignment ? <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-900">{isPaused ? "Paused" : "Active installation"}</span> : null}</div>
            <dl className="mt-4 divide-y divide-zinc-100 text-sm dark:divide-zinc-800"><div className="flex justify-between gap-4 py-2"><dt className="text-zinc-500">Customer</dt><dd className="font-medium">{openAssignment ? <Link href={`/admin/customers/${openAssignment.customerId}`} className="text-emerald-700 hover:underline dark:text-emerald-400">{customerDisplayName(openAssignment.customer)} ↗</Link> : "—"}</dd></div><div className="flex justify-between gap-4 py-2"><dt className="text-zinc-500">Service start</dt><dd className="font-medium">{openAssignment?.startDate ? openAssignment.startDate.toLocaleDateString() : "Not recorded"}</dd></div><div className="flex justify-between gap-4 py-2"><dt className="text-zinc-500">Commercial relationship</dt><dd><Link href={`/admin/devices/${device.id}/edit?tab=assignment`} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">View assignment ↗</Link></dd></div></dl>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
              <div><dt className="text-zinc-500 dark:text-zinc-400">Model / IMEI</dt><dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-50">{device.deviceModel.name} · <span className="font-mono">{device.imei}</span></dd></div>
              <div><dt className="text-zinc-500 dark:text-zinc-400">Inventory / condition</dt><dd className="mt-1 font-medium capitalize text-zinc-900 dark:text-zinc-50">{DEVICE_STATUS_LABEL[device.status]} · {device.condition}</dd></div>
              <div><dt className="text-zinc-500 dark:text-zinc-400">Current customer</dt><dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-50">{openAssignment ? <Link href={`/admin/customers/${openAssignment.customerId}`} className="text-emerald-700 hover:underline dark:text-emerald-400">{customerDisplayName(openAssignment.customer)}</Link> : "No active service assignment"}</dd></div>
              <div><dt className="text-zinc-500 dark:text-zinc-400">Linked SIM</dt><dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-50">{device.simCard ? <Link href={`/admin/sims/${device.simCard.id}`} className="font-mono text-emerald-700 hover:underline dark:text-emerald-400">{device.simCard.iccid}</Link> : "No SIM linked"}</dd></div>
            </dl>
            <p className="mt-5 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-950/50 dark:text-zinc-400">Hardware assignment is separate from commercial service. Billing and subscription controls remain in their authorized service workflow.</p>
          </section>
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"><div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Linked SIM</h2>{device.simCard?.providerName ? <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-900">{device.simCard.providerName}</span> : null}</div>{device.simCard ? <><Link href={`/admin/sims/${device.simCard.id}`} className="mt-4 block break-all font-mono font-semibold text-emerald-700 hover:underline dark:text-emerald-400">{device.simCard.iccid} ↗</Link><p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Provider status: <strong className="text-zinc-900 dark:text-zinc-50">{device.simCard.status}</strong></p><div className="mt-4"><div className="flex justify-between gap-3 text-sm font-medium"><span>Reported quota usage</span><span>{formatMegabytes(device.simCard.usedDataMB)} / {formatMegabytes(device.simCard.totalDataMB)}</span></div>{device.simCard.usedDataMB != null && device.simCard.totalDataMB != null && device.simCard.totalDataMB > 0 ? <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, device.simCard.usedDataMB / device.simCard.totalDataMB * 100)}%` }} /></div> : <p className="mt-2 text-xs text-zinc-500">Quota unknown</p>}</div><dl className="mt-4 divide-y divide-zinc-100 text-sm dark:divide-zinc-800"><div className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">Last synchronized</dt><dd>{device.simCard.lastSyncedAt ? device.simCard.lastSyncedAt.toLocaleString() : "Not synced"}</dd></div><div className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">Quota reset period</dt><dd>Not verified</dd></div></dl><div className="mt-4 flex flex-wrap gap-2"><Link href={`/admin/sims/${device.simCard.id}`} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100">View SIM details ↗</Link><Link href={`/admin/devices/${device.id}/edit?tab=sim`} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100">Open SIM tab →</Link></div></> : <p className="mt-4 text-sm text-zinc-500">No SIM is currently linked.</p>}<p className="mt-4 text-xs text-zinc-500">Reported provider quota is not necessarily monthly consumption.</p></section>
          </div>
          <section><h2 className="mb-3 text-base font-semibold text-zinc-900 dark:text-zinc-50">Quick actions</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{openAssignment ? <Link href={`/admin/devices/${device.id}/replace`} className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30"><p className="font-semibold text-emerald-950 dark:text-emerald-100">Replace device</p><p className="mt-1 text-xs text-emerald-800 dark:text-emerald-200">Guided hardware replacement; service terms stay intact.</p></Link> : <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950"><p className="font-semibold">Replace device</p><p className="mt-1 text-xs">No active installation.</p></div>}<Link href={`/admin/devices/${device.id}/swap-sim`} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-zinc-800 dark:bg-zinc-900"><p className="font-semibold text-zinc-900 dark:text-zinc-50">{device.simCard ? "Swap SIM" : "Link SIM"}</p><p className="mt-1 text-xs text-zinc-500">Guided eligible-SIM selection and review.</p></Link>{openAssignment ? <Link href={`/admin/customers/${openAssignment.customerId}`} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-zinc-800 dark:bg-zinc-900"><p className="font-semibold text-zinc-900 dark:text-zinc-50">View customer</p><p className="mt-1 text-xs text-zinc-500">Open customer record.</p></Link> : <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950"><p className="font-semibold">View customer</p><p className="mt-1 text-xs">No customer assigned.</p></div>}<Link href={`/admin/devices/${device.id}/edit?tab=history`} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-zinc-800 dark:bg-zinc-900"><p className="font-semibold text-zinc-900 dark:text-zinc-50">View history</p><p className="mt-1 text-xs text-zinc-500">Assignments and recorded changes.</p></Link></div><p className="mt-2 text-xs text-zinc-500">End service remains in its safeguarded assignment workflow.</p></section>
          {openAssignment ? <section id="replace-device" className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Replace device</h2><p className="mt-1 text-sm text-zinc-500">Safeguarded hardware replacement for this active installation.</p></div>{isCanonicalAssignment ? <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-900">Canonical service safeguards</span> : null}</div><DeviceReplaceForm assignmentId={openAssignment.id} devices={replacementDevices.map((replacement) => ({ id: replacement.id, label: `${replacement.label?.trim() || replacement.deviceModel.name} · ${replacement.imei}`, simIccid: replacement.simCard?.iccid ?? null }))} currentSimId={device.simCardId} availableSims={simsForSwap} /></section> : null}
          <div className="grid gap-5 xl:grid-cols-2"><section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"><div className="flex items-center justify-between"><h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Device details</h2><Link href={`/admin/devices/${device.id}/edit?tab=details`} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">Edit details →</Link></div><dl className="mt-4 divide-y divide-zinc-100 text-sm dark:divide-zinc-800"><div className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">Model / IMEI</dt><dd className="font-medium">{device.deviceModel.name} · {device.imei}</dd></div><div className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">Inventory status</dt><dd><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${deviceStatusPillClass(device.status)}`}>{DEVICE_STATUS_LABEL[device.status]}</span></dd></div><div className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">Physical condition</dt><dd className="capitalize font-medium">{device.condition}</dd></div><div className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">Purpose</dt><dd className="font-medium">{device.usagePurpose === "customer" ? "Production" : device.usagePurpose.replace(/_/g, " ")}</dd></div></dl></section><section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"><h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Operational tools</h2><div className="mt-4 divide-y divide-zinc-100 text-sm dark:divide-zinc-800"><div className="flex items-center justify-between gap-3 py-3"><span>GPS provider configuration</span><Link href={`/admin/devices/${device.id}/edit?tab=gps`} className="rounded-lg border border-zinc-200 px-3 py-2 font-medium text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">Open GPS tab →</Link></div><div className="flex items-center justify-between gap-3 py-3"><span>Device setup commands</span><Link href={`/admin/devices/${device.id}/edit?tab=setup`} className="rounded-lg border border-zinc-200 px-3 py-2 font-medium text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">Open Setup tab →</Link></div><div className="flex items-center justify-between gap-3 py-3"><span>Service and hardware assignment</span><Link href={`/admin/devices/${device.id}/edit?tab=assignment`} className="rounded-lg border border-zinc-200 px-3 py-2 font-medium text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">Open Assignment →</Link></div></div></section></div>
        </div>
      ) : null}

      {activeTab === "history" ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Device history</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Recorded inventory and SIM changes. Earlier changes are only shown where a record exists.</p>
          {events.length === 0 ? <p className="mt-6 rounded-lg bg-zinc-50 px-4 py-5 text-sm text-zinc-500 dark:bg-zinc-950/50">No operational events have been recorded for this device yet.</p> : <ol className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">{events.map((event) => <li key={event.id} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"><div><p className="font-medium text-zinc-900 dark:text-zinc-50">{event.summary}</p><p className="mt-1 text-xs text-zinc-500">{event.category}</p></div><time className="shrink-0 text-sm text-zinc-500" dateTime={event.occurredAt.toISOString()}>{event.occurredAt.toLocaleString()}</time></li>)}</ol>}
        </section>
      ) : null}

      {activeTab === "assignment" ? (
        <div className="flex flex-col gap-6">
          {openAssignment ? (
            <section
              id="active-service"
              className="scroll-mt-6 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {isPaused ? "Paused service" : "Active service"}
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Customer{" "}
                <Link
                  href={`/admin/customers/${openAssignment.customerId}`}
                  className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  {customerDisplayName(openAssignment.customer)}
                </Link>
                {isPaused ? (
                  <>. Service is paused — renewal reminders are off until you resume.</>
                ) : (
                  <>. {isCanonicalAssignment ? "Canonical terms stay in the subscription workflow." : "Legacy renewal controls remain available below."}</>
                )}
              </p>

              {isPaused ? (
                <div className="mt-4 rounded-md border border-zinc-200 bg-zinc-50/80 p-4 text-sm dark:border-zinc-700 dark:bg-zinc-950/40">
                  {openAssignment.pauseReason ? (
                    <p className="text-zinc-800 dark:text-zinc-200">
                      <span className="font-medium">Reason:</span>{" "}
                      {SERVICE_PAUSE_REASON_LABEL[openAssignment.pauseReason]}
                    </p>
                  ) : null}
                  {openAssignment.pausedAt ? (
                    <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                      Paused{" "}
                      {openAssignment.pausedAt.toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  ) : null}
                  {openAssignment.pauseNote ? (
                    <p className="mt-2 text-zinc-600 dark:text-zinc-400">{openAssignment.pauseNote}</p>
                  ) : null}
                  {openAssignment.frozenNextDueDate ? (
                    <p className="mt-2 text-zinc-600 dark:text-zinc-400">
                      Next due frozen at{" "}
                      {openAssignment.frozenNextDueDate.toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  ) : null}
                  <DeviceResumeServiceForm
                    deviceId={device.id}
                    assignmentId={openAssignment.id}
                    billingMode={openAssignment.customer.billingMode}
                  />
                </div>
              ) : (
                <div className="mt-4">
                  {isCanonicalAssignment ? <p className="rounded-md border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100">This is a canonical-controlled service. Hardware replacement is available below; commercial terms, renewal anchors, and payments remain in <Link href="/admin/subscriptions/canonical" className="font-semibold underline">Subscriptions</Link>.</p> : null}
                  {!isCanonicalAssignment ? <><h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Legacy service &amp; renewal controls</h3><p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">“Mark period paid” advances this legacy assignment’s next due date only. It does not settle an Invoice or create a Payment.</p></> : null}
                  {!isCanonicalAssignment ? <>
                  <DeviceServiceAssignmentEditForm
                    key={`${openAssignment.id}-${openAssignment.updatedAt.toISOString()}`}
                    deviceId={device.id}
                    assignmentId={openAssignment.id}
                    defaultIntervalMonths={openAssignment.intervalMonths}
                    defaultStartDate={dateInputValue(openAssignment.startDate)}
                    defaultNextDueDate={dateInputValue(openAssignment.nextDueDate)}
                    defaultInvoilessRecurringId={openAssignment.invoilessRecurringId ?? ""}
                  />
                  <MarkAssignmentPaidForm
                    key={`paid-${openAssignment.id}-${openAssignment.intervalMonths ?? "x"}-${openAssignment.updatedAt.toISOString()}`}
                    assignmentId={openAssignment.id}
                    customerId={openAssignment.customerId}
                    deviceId={device.id}
                    intervalMonths={openAssignment.intervalMonths}
                    nextDueDate={openAssignment.nextDueDate}
                  />
                  </> : null}
                  <DevicePauseServiceForm
                    deviceId={device.id}
                    assignmentId={openAssignment.id}
                    billingMode={openAssignment.customer.billingMode}
                  />
                  <div id="replace-device" className="scroll-mt-6"><DeviceReplaceForm assignmentId={openAssignment.id} currentSimId={device.simCardId} availableSims={simsForSwap} devices={replacementDevices.map((row) => ({ id: row.id, label: `${row.label?.trim() || row.imei} — ${row.deviceModel.name} · ${row.imei}`, simIccid: row.simCard?.iccid ?? null }))} /></div>
                </div>
              )}
              {device.status !== "decommissioned" && device.status !== "lost" ? (
                <DeviceUnassignForm deviceId={device.id} canonical={isCanonicalAssignment} />
              ) : null}
            </section>
          ) : (
            <section
              id="assign-customer"
              className="scroll-mt-6 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Customer assignment</h2>
              {canAssign ? (
                <>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Install hardware for an explicit legacy/manual service only. This does not create a subscription, invoice, recurring schedule, or payment. Status will change to{" "}
                    <strong className="font-medium text-zinc-800 dark:text-zinc-200">assigned</strong>.
                  </p>
                  <div className="mt-4">
                    <DeviceAssignToCustomerForm deviceId={device.id} customers={customers} />
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {device.status === "decommissioned" || device.status === "lost"
                    ? "Devices marked decommissioned or lost cannot be assigned to a customer."
                    : `${nonAssignablePurposeMessage(device.usagePurpose)} Set usage purpose to Production on the Details tab first if this unit should go into the customer fleet.`}
                </p>
              )}
            </section>
          )}
          <DeviceAssetLossForm
            deviceId={device.id}
            mode={!openAssignment || device.status === "decommissioned" || device.status === "lost" ? "none" : isCanonicalAssignment ? "canonical" : "legacy"}
          />
        </div>
      ) : null}

      {activeTab === "details" ? (
        <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Device name, purpose &amp; tags</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Friendly name, commercial classification, and labels for search and reporting.
          </p>
          <div className="mt-4">
            <DeviceCommercialEditForm
              key={device.updatedAt.toISOString()}
              deviceId={device.id}
              defaultLabel={device.label ?? ""}
              objectType={device.objectType}
              usagePurpose={device.usagePurpose}
              tags={device.tags}
              hasOpenAssignment={Boolean(openAssignment)}
            />
          </div>
        </section>
      ) : null}

      {activeTab === "sim" ? (
        <DeviceSimEditSection
          deviceId={device.id}
          canEditSim={device.status !== "decommissioned" && device.status !== "lost"}
          currentSim={
            device.simCard
              ? {
                  id: device.simCard.id,
                  iccid: device.simCard.iccid,
                  msisdn: device.simCard.msisdn,
                  label: device.simCard.label,
                  providerName: device.simCard.providerName,
                  status: device.simCard.status,
                  lastSyncedAt: device.simCard.lastSyncedAt,
                }
              : null
          }
          swapSims={simsForSwap}
        />
      ) : null}

      {activeTab === "gps" ? (
        <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">GPS provider (Traqcare)</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Tracking portal for this device. API integration is not connected yet — staff use the vendor portal directly.
          </p>
          <DeviceGpsLinkForm
            deviceId={device.id}
            defaults={{
              portalUrl: gpsLink?.portalUrl ?? "",
              externalDeviceId: gpsLink?.externalDeviceId ?? "",
              externalAccountRef: gpsLink?.externalAccountRef ?? "",
            }}
            customerTraqcareClientId={openAssignment?.customer.traqcareClientId}
            customerLabel={openAssignment ? customerDisplayName(openAssignment.customer) : null}
            openTrackingUrl={openTrackingUrl}
          />
        </section>
      ) : null}

      {activeTab === "setup" ? (
        setupCommands.length > 0 ? (
          <DeviceSetupCommands
            modelName={device.deviceModel.name}
            modelId={device.deviceModel.id}
            commands={setupCommands}
          />
        ) : (
          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Setup commands</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              No setup commands on {device.deviceModel.name} yet.
            </p>
            <Link
              href={`/admin/device-models/${device.deviceModel.id}/edit#setup-commands`}
              className="mt-3 inline-flex text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Add commands on the device model →
            </Link>
          </section>
        )
      ) : null}
    </div>
  );
}
