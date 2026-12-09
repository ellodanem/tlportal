import Link from "next/link";

import { CollectCardOnFilePanel } from "@/components/admin/canonical-subscription/collect-card-on-file-panel";
import { CollectPayNowPanel } from "@/components/admin/canonical-subscription/collect-pay-now-panel";
import { TermRetargetPayNowPanel } from "@/components/admin/canonical-subscription/term-retarget-pay-now-panel";
import {
  ArmCollectionProgramForm,
  CancelCollectionProgramForm,
} from "@/components/admin/canonical-subscription/collection-program-controls";
import { cardClass, displayDate } from "@/components/admin/canonical-subscription/format";
import { subscriptionRecreatePath } from "@/lib/domain/canonical-subscription-navigation";
import { startOfUtcDay } from "@/lib/billing/recurring-period";
import {
  collectionCardLinkStartDate,
  collectionLastAutomaticSendDate,
  collectionSendCutoffApplies,
} from "@/lib/domain/canonical-collection-program";
import type { SubscriptionDetail, SubscriptionPermissions } from "@/lib/admin/canonical-subscription-page-data";

function openStripeLink(subscription: SubscriptionDetail) {
  return subscription.providerLinks.some((link) => link.provider === "stripe" && link.endedAt == null);
}

export async function SubscriptionCollectionTab({
  subscription,
  permissions,
  termNotice,
}: {
  subscription: SubscriptionDetail;
  permissions: SubscriptionPermissions;
  termNotice?: string;
}) {
  const firstCharge = subscription.nextBillingDate;
  const cardLinkDate = firstCharge ? collectionCardLinkStartDate(firstCharge) : null;
  const program = subscription.collectionProgram;
  // Automatic pay-now links stop after the grace period; the list then shows Overdue.
  const lastAutomaticSend = firstCharge && collectionSendCutoffApplies(firstCharge)
    ? collectionLastAutomaticSendDate(firstCharge, subscription.gracePeriodDays)
    : null;
  const linked = openStripeLink(subscription);
  const stripeStatus = subscription.providerLinks.find((link) => link.provider === "stripe" && link.endedAt == null)?.providerStatus ?? null;
  const stripeStillRetrying = stripeStatus != null && ["active", "trialing", "past_due", "unpaid"].includes(stripeStatus);
  const canSendCardOnFileNow = Boolean(
    firstCharge && startOfUtcDay(firstCharge).getTime() > startOfUtcDay(new Date()).getTime(),
  );

  return (
    <div className="flex flex-col gap-5">
      {termNotice === "sent" ? (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
          This is the new term. Pay-now Checkout was sent — copy or open the link below if they still need it.
        </p>
      ) : null}
      {termNotice === "checkout-failed" ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
          Services moved onto this agreement, but card Checkout could not be sent. Use Pay now below.
        </p>
      ) : null}
      <section className={`${cardClass} p-5`}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">When to ask for the card</h2>
        {linked ? (
          <div className="mt-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-300">A card is on file. Stripe will charge this subscription automatically. Collection does not send more Checkout links.</p>
            {permissions.canManage && !stripeStillRetrying && subscription.items.some((item) => !["ended", "canceled"].includes(item.status)) ? (
              <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
                <Link href={subscriptionRecreatePath(subscription.id)} className="font-semibold text-emerald-700 underline dark:text-emerald-400">Recreate subscription</Link>
                {" "}when Stripe has voided the invoice and will not retry. The same customer, plan, services and trackers are filled in. The old agreement closes when you confirm Review. Nothing is charged until you send a new Checkout link.
              </p>
            ) : null}
          </div>
        ) : program?.status === "armed" ? (
          <div className="mt-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              Collection is scheduled. Card-on-file Checkout starts {displayDate(cardLinkDate)}. Pay-now Checkout is sent on {displayDate(firstCharge)} if the card is still missing. Checkout links expire after 24 hours, so a fresh link is sent each day in that window.
              {lastAutomaticSend
                ? ` Automatic links stop after ${displayDate(lastAutomaticSend)} (${subscription.gracePeriodDays} grace days). After that the subscription shows as Overdue and you can send a link by hand.`
                : ""}
            </p>
            {program.lastCheckoutUrl ? (
              <p className="mt-3 break-all text-sm">
                Latest link ({program.lastCheckoutKind === "pay_now" ? "pay now" : "card on file"}): {program.lastCheckoutUrl}
              </p>
            ) : null}
            {program.lastNotifySummary ? <p className="mt-2 text-xs text-zinc-500">{program.lastNotifySummary}</p> : null}
            {permissions.canManage ? <CancelCollectionProgramForm subscriptionId={subscription.id} /> : null}
          </div>
        ) : (
          <div>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
              Pay now charges today at this agreement&apos;s current term and starts card billing. Collect card, bill later saves a card now and charges on {displayDate(firstCharge)}. To renew at a different length, use Change term and pay by card.
              {subscription.collectionMethod === "stripe_autocharge"
                ? ` You can also schedule Collection so the customer is asked three days before ${displayDate(firstCharge)}.`
                : " Pay now also switches this agreement off recurring invoices."}
            </p>
            {permissions.canManage && subscription.collectionMethod === "stripe_autocharge" && firstCharge && cardLinkDate ? (
              <ArmCollectionProgramForm
                subscriptionId={subscription.id}
                cardLinkDate={displayDate(cardLinkDate)}
                firstChargeDate={displayDate(firstCharge)}
              />
            ) : null}
            {permissions.canManage ? <TermRetargetPayNowPanel subscription={subscription} permissions={permissions} /> : null}
            {permissions.canManage ? <CollectPayNowPanel subscription={subscription} permissions={permissions} /> : null}
            {permissions.canManage && canSendCardOnFileNow ? <CollectCardOnFilePanel subscription={subscription} permissions={permissions} /> : null}
          </div>
        )}
      </section>
    </div>
  );
}
