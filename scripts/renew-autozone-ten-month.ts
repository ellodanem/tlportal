/**
 * Owner-run renewal of Autozone Limited onto a 10-month agreement.
 *
 * Dry-run by default. --apply voids the unpaid 4-month renewal invoice, ends the
 * 4-month agreement, starts a 10-month agreement at EC$250 per vehicle, and
 * issues the first 10-month invoice without emailing the customer.
 *
 *   node --env-file=.env.local --import tsx --conditions=react-server \
 *     scripts/renew-autozone-ten-month.ts
 */
import "server-only";

import { prisma } from "../lib/db";
import { createDraftCanonicalSubscription } from "../lib/services/canonical-subscription-application-service";
import { activateCanonicalManualSubscription } from "../lib/services/canonical-subscription-activation-service";
import { transitionCanonicalSubscriptionLifecycle } from "../lib/services/canonical-subscription-application-service";
import { voidInvoice } from "../lib/services/native-invoice-service";

const CUSTOMER_ID = "9673afbf-6237-4619-b011-9b2995b5bc5e";
const SOURCE_SUBSCRIPTION_ID = "275b506d-458e-44ab-a94d-e01ebfb9d442";
const SOURCE_INVOICE_ID = "29a8534f-85ed-4865-ae7b-29b1ccf5bbf5";
const SOURCE_INVOICE_NUMBER = "TL-INV-100997";
const STAFF_EMAIL = "dane.elrus1@gmail.com";
const START = "2026-12-24";
const NEXT = "2027-10-24";
const AMOUNT = "250.00";
const CYCLE_TOTAL = "500.00";
const REFERENCE = "autozone-10-month-renewal-2026-12-24";
const APPLY_CONFIRMATION = "APPLY_AUTOZONE_TEN_MONTH_RENEWAL";

const SERVICES = [
  {
    itemId: "d502f2f4-26fc-4a72-ab04-bb38646e9dd3",
    assignmentId: "2d1f626f-2dfe-4546-88b4-dccd869237fd",
    imei: "868577072080797",
    label: "GPS tracking service — PJ1390 Honda CRV",
  },
  {
    itemId: "c598598a-d78e-4340-91b5-6b8c3836b080",
    assignmentId: "bcfd9269-b3a7-4a92-b762-03c36a1e037d",
    imei: "868577072080359",
    label: "GPS tracking service — PQ816 Toyota RAV4",
  },
] as const;

function day(value: Date | null | undefined) {
  return value?.toISOString().slice(0, 10) ?? null;
}

async function loadState() {
  const [customer, source, invoice, existing] = await Promise.all([
    prisma.customer.findUnique({
      where: { id: CUSTOMER_ID },
      select: { id: true, company: true, archivedAt: true },
    }),
    prisma.customerSubscription.findUnique({
      where: { id: SOURCE_SUBSCRIPTION_ID },
      select: {
        id: true,
        customerId: true,
        name: true,
        lifecycleStatus: true,
        billingIntervalMonths: true,
        nextBillingDate: true,
        collectionMethod: true,
        items: {
          select: {
            id: true,
            label: true,
            status: true,
            serviceAssignments: {
              where: { endDate: null },
              select: { id: true, intervalMonths: true, device: { select: { imei: true } } },
            },
          },
        },
        recurringSchedules: { select: { id: true, status: true, intervalMonths: true, nextIssueDate: true } },
      },
    }),
    prisma.invoice.findUnique({
      where: { id: SOURCE_INVOICE_ID },
      select: {
        id: true,
        number: true,
        status: true,
        total: true,
        amountDue: true,
        customerId: true,
        customerSubscriptionId: true,
      },
    }),
    prisma.customerSubscription.findFirst({
      where: { customerId: CUSTOMER_ID, reference: REFERENCE },
      select: { id: true, lifecycleStatus: true, billingIntervalMonths: true, nextBillingDate: true },
    }),
  ]);

  if (!customer || customer.archivedAt || customer.company !== "Autozone Limited") {
    throw new Error("Expected active customer Autozone Limited.");
  }
  if (!source || source.customerId !== CUSTOMER_ID) throw new Error("Autozone 4-month agreement was not found.");
  if (source.billingIntervalMonths !== 4 || source.collectionMethod !== "manual_invoice") {
    throw new Error("Autozone agreement is no longer the expected 4-month manual-invoice arrangement.");
  }
  if (!invoice || invoice.customerId !== CUSTOMER_ID || invoice.number !== SOURCE_INVOICE_NUMBER) {
    throw new Error("The reviewed 4-month renewal invoice changed.");
  }
  if (existing) {
    return { customer, source, invoice, existing, alreadyRenewed: true as const };
  }
  if (source.lifecycleStatus !== "active") throw new Error("The 4-month agreement is no longer active.");
  if (day(source.nextBillingDate) !== START) throw new Error("The 4-month renewal date changed.");
  if (invoice.status !== "open" || invoice.amountDue.toFixed(2) !== "200.00") {
    throw new Error("TL-INV-100997 is no longer the unpaid EC$200 renewal invoice.");
  }
  for (const expected of SERVICES) {
    const item = source.items.find((candidate) => candidate.id === expected.itemId);
    const assignment = item?.serviceAssignments.find((candidate) => candidate.id === expected.assignmentId);
    if (!item || item.status !== "active" || !assignment || assignment.device.imei !== expected.imei) {
      throw new Error(`Reviewed Autozone service ${expected.label} changed.`);
    }
  }
  return { customer, source, invoice, existing, alreadyRenewed: false as const };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const state = await loadState();
  const preview = {
    dryRun: !apply,
    customer: state.customer.company,
    currentAgreement: {
      id: state.source.id,
      cadenceMonths: state.source.billingIntervalMonths,
      nextBillingDate: day(state.source.nextBillingDate),
      status: state.source.lifecycleStatus,
    },
    unpaidFourMonthInvoice: {
      number: state.invoice.number,
      status: state.invoice.status,
      amountDue: state.invoice.amountDue.toFixed(2),
    },
    plannedTenMonthAgreement: {
      start: START,
      nextBillingDate: NEXT,
      amountPerVehicle: AMOUNT,
      cycleTotal: CYCLE_TOTAL,
      services: SERVICES.map((service) => service.label),
      invoiceEmailed: false,
    },
    existingRenewal: state.existing,
  };

  if (state.alreadyRenewed) {
    console.log(JSON.stringify({ ...preview, alreadyRenewed: true }, null, 2));
    return;
  }
  if (!apply) {
    console.log(JSON.stringify(preview, null, 2));
    return;
  }
  if (process.env.AUTOZONE_TEN_MONTH_CONFIRMATION !== APPLY_CONFIRMATION) {
    throw new Error(`Set AUTOZONE_TEN_MONTH_CONFIRMATION=${APPLY_CONFIRMATION} to apply this renewal.`);
  }
  if (process.env.CANONICAL_SUBSCRIPTION_OPERATIONS_ENABLED !== "true") {
    throw new Error("CANONICAL_SUBSCRIPTION_OPERATIONS_ENABLED=true is required to activate the 10-month agreement.");
  }

  const staff = await prisma.user.findUnique({ where: { email: STAFF_EMAIL }, select: { id: true, email: true } });
  if (!staff) throw new Error("The approving staff user was not found.");

  await voidInvoice(SOURCE_INVOICE_ID);
  await transitionCanonicalSubscriptionLifecycle(SOURCE_SUBSCRIPTION_ID, "ended");

  const draft = await createDraftCanonicalSubscription({
    customerId: CUSTOMER_ID,
    name: "Autozone Limited 10-month tracking services",
    reference: REFERENCE,
    billingIntervalMonths: 10,
    collectionMethod: "manual_invoice",
    currency: "XCD",
    defaultAgreedAmountPerCycle: CYCLE_TOTAL,
    commercialStartDate: START,
    billingAnchorDate: START,
    nextBillingDate: NEXT,
    gracePeriodDays: 7,
    controlMode: "canonical",
    items: SERVICES.map((service) => ({
      label: service.label,
      serviceActivatedDate: START,
      billingEffectiveFrom: START,
      rateEffectiveFrom: START,
      agreedAmountPerCycle: AMOUNT,
      rateClassification: "negotiated" as const,
      rateChangeReason: "Owner-approved Autozone renewal onto a 10-month term at EC$250 per vehicle.",
      serviceAssignmentId: service.assignmentId,
      createdById: staff.id,
    })),
  });

  await prisma.serviceAssignment.updateMany({
    where: { id: { in: SERVICES.map((service) => service.assignmentId) }, customerId: CUSTOMER_ID },
    data: { intervalMonths: 10, nextDueDate: new Date(`${NEXT}T00:00:00.000Z`) },
  });

  const activation = await activateCanonicalManualSubscription({
    subscriptionId: draft.id,
    staffUserId: staff.id,
    confirmationNote: "Owner-approved Autozone renewal from the unpaid 4-month invoice onto a 10-month term at EC$250 per vehicle. First invoice issued unsent.",
    initialBilling: {
      mode: "advance_invoice",
      periodStart: new Date(`${START}T00:00:00.000Z`),
      periodEnd: new Date(`${NEXT}T00:00:00.000Z`),
      issueDate: new Date(),
      dueDaysAfterIssue: 7,
    },
    environment: {
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      CANONICAL_SUBSCRIPTION_OPERATIONS_ENABLED: process.env.CANONICAL_SUBSCRIPTION_OPERATIONS_ENABLED,
    },
  });

  const invoice = activation.initialInvoiceId
    ? await prisma.invoice.findUnique({
        where: { id: activation.initialInvoiceId },
        select: { number: true, status: true, total: true, amountDue: true, sentAt: true },
      })
    : null;

  console.log(JSON.stringify({
    applied: true,
    sourceSubscriptionId: SOURCE_SUBSCRIPTION_ID,
    voidedInvoice: SOURCE_INVOICE_NUMBER,
    subscriptionId: draft.id,
    scheduleId: activation.scheduleId,
    invoice,
  }, null, 2));
}

void main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
