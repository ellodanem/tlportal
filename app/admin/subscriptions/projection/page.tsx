import { notFound, redirect } from "next/navigation";

import { SubscriptionProjection } from "@/components/admin/subscription-projection";
import { canonicalSubscriptionUiVisible } from "@/lib/domain/canonical-subscription-admin";
import { projectionMonthKey } from "@/lib/domain/subscription-projection";
import { canonicalSubscriptionUiStaffViewer } from "@/lib/services/canonical-subscription-admin-service";
import { getSubscriptionProjection } from "@/lib/services/subscription-projection-service";

type Props = { searchParams: Promise<{ ym?: string; currency?: string }> };

export default async function SubscriptionProjectionPage({ searchParams }: Props) {
  if (!canonicalSubscriptionUiVisible()) notFound();
  if (!await canonicalSubscriptionUiStaffViewer()) redirect("/login");

  const sp = await searchParams;
  const asOf = new Date();
  const projection = await getSubscriptionProjection(asOf);
  const requested = sp.currency?.trim().toUpperCase() ?? "";
  const currency = projection.currencies.includes(requested) ? requested : projection.currencies[0] ?? "";
  const months = currency ? projection.monthsByCurrency[currency] ?? [] : [];
  const currentKey = projectionMonthKey(asOf.getUTCFullYear(), asOf.getUTCMonth() + 1);
  const selectedKey = months.some((month) => month.key === sp.ym) ? sp.ym! : currentKey;
  const asOfLabel = asOf.toLocaleDateString("en-029", { dateStyle: "long", timeZone: "UTC" });

  return (
    <SubscriptionProjection
      currencies={projection.currencies}
      currency={currency}
      months={months}
      selectedKey={selectedKey}
      asOfLabel={asOfLabel}
    />
  );
}
