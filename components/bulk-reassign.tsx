"use client";

import { useEffect, useState } from "react";
import { ActionForm, Submit } from "@/components/forms";
import { bulkReassignAccountsAction } from "@/app/actions/accounts";

const FORM = "bulk-reassign";
const boxes = () => Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${FORM}"][name="ids"]`));

/** Select several accounts in the list and give them to one owner (restructuring, downsizing). */
export function BulkReassignBar({ owners }: { owners: { id: number; name: string }[] }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(boxes().filter((b) => b.checked).length);
    document.addEventListener("change", update);
    const f = document.getElementById(FORM);
    const clear = () => { boxes().forEach((b) => (b.checked = false)); update(); };
    f?.addEventListener("reset", clear);
    update();
    return () => { document.removeEventListener("change", update); f?.removeEventListener("reset", clear); };
  }, []);
  return (
    <ActionForm id={FORM} action={bulkReassignAccountsAction} resetOnSuccess className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
      <span className="font-medium text-slate-700" aria-live="polite">{count ? `${count} selected` : "Tick accounts to reassign them together"}</span>
      {count > 0 && (
        <>
          <label htmlFor="bulk-owner" className="sr-only">New owner</label>
          <select id="bulk-owner" name="owner_id" required className="input w-56" defaultValue="">
            <option value="" disabled>New owner…</option>
            {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <input type="checkbox" name="cascade_children" value="1" defaultChecked /> Also move their child accounts that had the same owner
          </label>
          <Submit className="btn-primary" pendingText="Reassigning…">Reassign</Submit>
        </>
      )}
    </ActionForm>
  );
}

/** Tick-all for the rows on this page. */
export function SelectAllAccounts() {
  return (
    <input type="checkbox" aria-label="Select all accounts on this page"
      onChange={(e) => { boxes().forEach((b) => (b.checked = e.target.checked)); document.dispatchEvent(new Event("change")); }} />
  );
}
