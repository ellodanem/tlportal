import { notFound } from "next/navigation";

import { SubscriptionServiceDetails } from "@/components/admin/canonical-subscription/service-details";
import { loadManageableServiceOperationTargets, loadServiceHistory, requireSubscriptionPage } from "@/lib/admin/canonical-subscription-page-data";
import { listAssignableDevicesForCustomer } from "@/lib/services/subscription-service-addition-service";

type Props = { params: Promise<{ subscriptionId: string; itemId: string }> };

export default async function CanonicalServiceDetailsPage({ params }: Props) {
  const { subscriptionId, itemId } = await params;
  const { subscription, permissions } = await requireSubscriptionPage(subscriptionId);
  // The item must belong to this subscription; a service id from another agreement is never shown here.
  const item = subscription.items.find((candidate) => candidate.id === itemId);
  if (!item) notFound();
  const needsTracker = !item.serviceAssignments.some((assignment) => assignment.endDate == null && assignment.status !== "cancelled");
  const [{ transferTargets, replacementAssignments }, history, availableDevices] = await Promise.all([
    loadManageableServiceOperationTargets(subscription, permissions.canManage),
    loadServiceHistory(item),
    permissions.canManage && needsTracker ? listAssignableDevicesForCustomer(subscription.customerId) : Promise.resolve([]),
  ]);
  return <SubscriptionServiceDetails subscription={subscription} item={item} permissions={permissions} replacementAssignments={replacementAssignments} availableDevices={availableDevices} transferTargets={transferTargets} history={history} />;
}
