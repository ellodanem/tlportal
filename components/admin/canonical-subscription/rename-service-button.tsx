"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";

import { renameCanonicalServiceAction, type CanonicalSubscriptionFormState } from "@/app/admin/subscriptions/canonical/actions";
import { ServiceActionDialog } from "@/components/admin/canonical-subscription/service-action-dialog";
import { Feedback, inputClass } from "@/components/admin/canonical-subscription-operations-form";

const initialState: CanonicalSubscriptionFormState = {};

const primaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-zinc-900";
const secondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:focus-visible:ring-offset-zinc-900";

function useSingleSubmit(state: CanonicalSubscriptionFormState) {
  const locked = useRef(false);
  useEffect(() => {
    if (state.error) locked.current = false;
  }, [state]);
  return (event: FormEvent<HTMLFormElement>): boolean => {
    if (locked.current) {
      event.preventDefault();
      return false;
    }
    locked.current = true;
    return true;
  };
}

function RenameServiceDialog({ subscriptionId, itemId, currentLabel, fallbackFocusId, onClose }: {
  subscriptionId: string;
  itemId: string;
  currentLabel: string;
  fallbackFocusId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(renameCanonicalServiceAction, initialState);
  const guard = useSingleSubmit(state);
  const close = () => {
    const succeeded = Boolean(state.message);
    onClose();
    if (succeeded) router.refresh();
  };

  return (
    <ServiceActionDialog
      title="Rename service"
      description="This is the name on the service and in the list above. Future invoices use it. Invoices already issued keep the name they were issued with."
      busy={pending}
      fallbackFocusId={fallbackFocusId}
      onClose={close}
    >
      {state.message ? (
        <div>
          <Feedback state={state} />
          <div className="mt-5 flex justify-end">
            <button type="button" onClick={close} autoFocus className={primaryButton}>Done</button>
          </div>
        </div>
      ) : (
        <form action={action} onSubmit={guard}>
          <input type="hidden" name="subscriptionId" value={subscriptionId} />
          <input type="hidden" name="subscriptionItemId" value={itemId} />
          <label className="block text-sm font-medium">
            Service name
            <input
              required
              name="label"
              defaultValue={currentLabel}
              maxLength={120}
              autoComplete="off"
              className={inputClass}
              placeholder="Toyota Hilux – SLG 4821"
            />
          </label>
          <Feedback state={state} />
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={pending} className={secondaryButton}>Cancel</button>
            <button type="submit" disabled={pending} className={primaryButton}>{pending ? "Saving…" : "Save name"}</button>
          </div>
        </form>
      )}
    </ServiceActionDialog>
  );
}

export function RenameServiceButton({ subscriptionId, itemId, currentLabel }: {
  subscriptionId: string;
  itemId: string;
  currentLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const buttonId = `rename-service-${itemId}`;
  return (
    <>
      <button
        id={buttonId}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-emerald-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400"
      >
        Rename
      </button>
      {open ? (
        <RenameServiceDialog
          subscriptionId={subscriptionId}
          itemId={itemId}
          currentLabel={currentLabel}
          fallbackFocusId={buttonId}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
