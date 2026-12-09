import { randomUUID } from "node:crypto";

import Link from "next/link";
import { notFound } from "next/navigation";

import { CanonicalCustomerOnboardingForm } from "@/components/admin/canonical-customer-onboarding-form";
import { recreateCanonicalSubscriptionAction } from "@/app/admin/subscriptions/canonical/actions";
import { requireSubscriptionPage } from "@/lib/admin/canonical-subscription-page-data";
import { CanonicalSubscriptionValidationError } from "@/lib/domain/canonical-subscription-application";
import { subscriptionCollectionPath } from "@/lib/domain/canonical-subscription-navigation";
import { reclaimableOpenAssignmentWhere } from "@/lib/domain/canonical-hardware-reclaim";
import { prisma } from "@/lib/db";
import { loadRecreatePrefill } from "@/lib/services/canonical-subscription-recreate-service";

export const dynamic = "force-dynamic";

export default async function RecreateSubscriptionPage({
  params,
}: {
  params: Promise<{ subscriptionId: string }>;
}) {
  const { subscriptionId } = await params;
  const { subscription, permissions } = await requireSubscriptionPage(subscriptionId);
  if (!permissions.canManage) notFound();

  const back = (
    <Link href={subscriptionCollectionPath(subscriptionId)} className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">← Collection</Link>
  );

  let loaded: Awaited<ReturnType<typeof loadRecreatePrefill>>;
  try {
    loaded = await loadRecreatePrefill(subscriptionId);
  } catch (error) {
    const message = error instanceof CanonicalSubscriptionValidationError || error instanceof Error
      ? error.message
      : "This agreement could not be recreated.";
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        {back}
        <h1 className="text-2xl font-semibold tracking-tight">Recreate subscription</h1>
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{message}</p>
      </div>
    );
  }
  if ("blocked" in loaded) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        {back}
        <h1 className="text-2xl font-semibold tracking-tight">Recreate subscription</h1>
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{loaded.blocked}</p>
      </div>
    );
  }

  const [plans, devices, installedAssignments] = await Promise.all([
    prisma.subscriptionOption.findMany({
      where: { isActive: true },
      orderBy: { durationMonths: "asc" },
      select: { durationMonths: true, priceXcd: true },
    }),
    prisma.device.findMany({
      where: {
        usagePurpose: "customer",
        status: { notIn: ["decommissioned", "lost"] },
        serviceAssignments: { none: { endDate: null, status: { not: "cancelled" } } },
      },
      orderBy: [{ label: "asc" }, { imei: "asc" }],
      select: { id: true, label: true, imei: true, deviceModel: { select: { name: true } }, simCard: { select: { label: true, msisdn: true, iccid: true } } },
    }),
    prisma.serviceAssignment.findMany({
      where: {
        ...reclaimableOpenAssignmentWhere,
        customerId: subscription.customerId,
        status: { in: ["active", "due_soon", "overdue"] },
        device: { usagePurpose: "customer" },
      },
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        device: {
          select: {
            id: true,
            label: true,
            imei: true,
            deviceModel: { select: { name: true } },
            simCard: { select: { label: true, msisdn: true, iccid: true } },
          },
        },
      },
    }),
  ]);

  const interval = loaded.prefill.billingIntervalMonths;
  const planRows = plans.map((plan) => ({ durationMonths: plan.durationMonths, priceXcd: plan.priceXcd.toFixed(2) }));
  if (!planRows.some((plan) => plan.durationMonths === interval)) {
    planRows.push({ durationMonths: interval, priceXcd: "" });
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        {back}
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Recreate subscription</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          The same six steps, already filled in. Confirming Review closes the old agreement. Nothing is charged until you send a new Checkout link.
        </p>
      </div>
      <CanonicalCustomerOnboardingForm
        customers={[{ id: subscription.customerId, label: subscription.customerLabel, email: subscription.customer.email }]}
        devices={devices.map((device) => ({
          id: device.id,
          label: device.label?.trim() || device.deviceModel.name,
          imei: device.imei,
          simLabel: device.simCard?.label?.trim() || device.simCard?.msisdn?.trim() || null,
          iccid: device.simCard?.iccid ?? null,
        }))}
        today={new Date().toISOString().slice(0, 10)}
        plans={planRows}
        existingSubscriptions={{
          [subscription.customerId]: subscription.siblings
            .filter((sibling) => !sibling.isCurrent)
            .map((sibling) => ({
              id: sibling.id,
              name: sibling.name,
              billingIntervalMonths: sibling.billingIntervalMonths,
              nextBillingDate: sibling.nextBillingDate?.toISOString().slice(0, 10) ?? null,
              serviceCount: sibling.serviceCount,
            })),
        }}
        installedDevices={{
          [subscription.customerId]: installedAssignments.map((assignment) => ({
            id: assignment.id,
            deviceId: assignment.device.id,
            label: assignment.device.label?.trim() || assignment.device.deviceModel.name,
            imei: assignment.device.imei,
            simLabel: assignment.device.simCard?.label?.trim() || assignment.device.simCard?.msisdn?.trim() || null,
            iccid: assignment.device.simCard?.iccid ?? null,
          })),
        }}
        creationKey={randomUUID()}
        recreate={loaded.prefill}
        submitAction={recreateCanonicalSubscriptionAction}
      />
    </div>
  );
}
