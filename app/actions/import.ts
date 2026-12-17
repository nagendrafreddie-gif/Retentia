"use server";
import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { requireTenantAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { tenantMetrics, writeMetricValue } from "@/lib/accounts";
import { inSlices, recalcAccountsAsync } from "@/lib/scoring";
import { parseMetricInput } from "@/lib/metric-utils";
import { renewalDrivenDate, syncRenewalCountdown } from "@/lib/renewal-sync";
import { assertValidParent } from "@/lib/hierarchy";
import { cleanLabel } from "@/lib/hierarchy-shared";
import { dupKey, formulaError, lengthError, TEXT_LIMITS } from "@/lib/text-input";
import { parseCalendarDate, type DateOrder } from "@/lib/dates";

export interface ImportRow {
  name: string;
  /** row number in the spreadsheet (header = 1); defaults to the position in the list + 2 */
  line?: number;
  ownerId?: number | null; // undefined = not mapped (leave as is)
  buId?: number | null;
  renewal?: string | null;
  /** customer hierarchy: name of the Parent account (matched case-insensitively in this company); undefined = not mapped */
  parentName?: string | null;
  childSegment?: string | null;
  metrics: Record<string, { v: unknown; w?: string }>;
}
export interface ImportResult { error?: string; created?: number; updated?: number; unchanged?: number; errors?: string[]; fileName?: string }

/** companies with an import in progress (this server process) */
const importing = new Set<number>();

/** Renewal dates are calendar dates: read as written, never through the server's local time (H5). */
function toDate(s: string, order?: DateOrder): string {
  const r = parseCalendarDate(s, order);
  if ("error" in r) throw new Error(`renewal date ${r.error}`);
  return r.date;
}

export async function importAccountsAction(payload: { fileName: string; rows: ImportRow[]; blankClears: boolean; dateOrder?: DateOrder }): Promise<ImportResult> {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  if (!Array.isArray(payload.rows) || payload.rows.length === 0) return { error: "No rows to import." };
  if (payload.rows.length > 50000) return { error: "Too many rows (max 50,000 per file)." };
  payload.fileName = String(payload.fileName ?? "").slice(0, TEXT_LIMITS.name);
  const validUsers = new Set((db().prepare("SELECT id FROM users WHERE tenant_id = ?").all(t) as { id: number }[]).map((r) => r.id));
  const validBus = new Set((db().prepare("SELECT id FROM business_units WHERE tenant_id = ?").all(t) as { id: number }[]).map((r) => r.id));
  const metrics = new Map(tenantMetrics(t).map((m) => [String(m.id), m]));
  let created = 0, updated = 0, unchanged = 0;
  const errors: string[] = [];
  const touched: number[] = [];
  const findAcc = db().prepare("SELECT * FROM accounts WHERE tenant_id = ? AND name = ? COLLATE NOCASE");
  // per row: account id, whether it was created now, and the change log (written after both passes)
  const done: { line: number; name: string; id: number; isNew: boolean; changes: string[] }[] = [];
  const lineOf = (r: ImportRow, i: number) => (Number.isInteger(r.line) && r.line! > 1 ? r.line! : i + 2);
  // the same account twice in one file is never merged silently: the preview asks which row to keep,
  // and any duplicates that still arrive here are all skipped with a message
  const byName = new Map<string, number[]>();
  payload.rows.forEach((r, i) => { const k = dupKey(r.name); if (k) byName.set(k, [...(byName.get(k) ?? []), lineOf(r, i)]); });

  // H2: the work runs in ~12 ms slices (one transaction each) so other companies are served in between;
  // only one import per company at a time
  if (importing.has(t)) return { error: "An import is already running for this company. Try again when it has finished." };
  importing.add(t);
  try {
    // pass 1: create / update every account and its metrics
    await inSlices(payload.rows, (r, i) => {
      const line = lineOf(r, i); // header is row 1
      const name = String(r.name ?? "").trim();
      if (!name) { errors.push(`Row ${line}: missing Account Name — skipped`); return; }
      const shown = name.length > 60 ? name.slice(0, 57) + "…" : name; // keep messages readable
      const twins = byName.get(dupKey(name))!;
      if (twins.length > 1) {
        errors.push(`Row ${line} (${shown}): duplicate Account Name, also on row ${twins.filter((x) => x !== line).join(", ")}; choose which row to keep in the import preview — skipped`);
        return;
      }
      try {
        // H4: over-long text is refused, not cut short silently
        for (const e of [lengthError("Account Name", name), lengthError("Parent Account Name", r.parentName), lengthError("Child segment", r.childSegment, TEXT_LIMITS.segment)])
          if (e) throw new Error(e);
        for (const [mid, cell] of Object.entries(r.metrics ?? {})) { const e = lengthError(`Value for ${metrics.get(mid)?.name ?? "a metric"}`, cell?.v, TEXT_LIMITS.name); if (e) throw new Error(e); }
        // H3: a name that starts like a formula would run in Excel when someone opens an export
        if (!findAcc.get(t, name)) { const fe = formulaError("Account Name", name); if (fe) throw new Error(fe); }
        if (r.childSegment) { const fe = formulaError("Child segment", String(r.childSegment).trim()); if (fe) throw new Error(fe); }
        if (r.ownerId != null && !validUsers.has(r.ownerId)) throw new Error("unknown owner");
        if (r.buId != null && !validBus.has(r.buId)) throw new Error("unknown internal business unit");
        const renewal = r.renewal === undefined ? undefined : r.renewal ? toDate(String(r.renewal), payload.dateOrder === "dmy" || payload.dateOrder === "mdy" ? payload.dateOrder : undefined) : null;
        // every value is checked before anything is written: a row with one bad value is skipped as a whole
        for (const [mid, cell] of Object.entries(r.metrics ?? {})) {
          const m = metrics.get(mid);
          if (!m || cell.v === null || cell.v === undefined || String(cell.v).trim() === "") continue;
          parseMetricInput(m, cell.v, cell.w);
        }
        const changes: string[] = [];
        let acc = findAcc.get(t, name) as { id: number; owner_id: number | null; bu_id: number | null; renewal_date: string | null } | undefined;
        const isNew = !acc;
        if (!acc) {
          const id = Number(db().prepare("INSERT INTO accounts (tenant_id, name, owner_id, bu_id, renewal_date) VALUES (?,?,?,?,?)")
            .run(t, name, r.ownerId ?? null, r.buId ?? null, renewal ?? null).lastInsertRowid);
          acc = { id, owner_id: r.ownerId ?? null, bu_id: r.buId ?? null, renewal_date: renewal ?? null };
          changes.push("Created via import");
        } else {
          const sets: string[] = [], vals: unknown[] = [];
          if (r.ownerId !== undefined && (r.ownerId !== null || payload.blankClears) && r.ownerId !== acc.owner_id) { sets.push("owner_id = ?"); vals.push(r.ownerId); changes.push("Owner changed"); }
          if (r.buId !== undefined && (r.buId !== null || payload.blankClears) && r.buId !== acc.bu_id) { sets.push("bu_id = ?"); vals.push(r.buId); changes.push("Internal Business Unit changed"); }
          if (renewal !== undefined && (renewal !== null || payload.blankClears) && renewal !== acc.renewal_date) { sets.push("renewal_date = ?"); vals.push(renewal); changes.push(`Renewal date: ${acc.renewal_date ?? "—"} → ${renewal ?? "—"}`); }
          if (sets.length) db().prepare(`UPDATE accounts SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...vals, acc.id);
        }
        for (const [mid, cell] of Object.entries(r.metrics ?? {})) {
          const m = metrics.get(mid);
          if (!m) continue;
          const blank = cell.v === null || cell.v === undefined || String(cell.v).trim() === "";
          if (blank && !payload.blankClears) continue;
          if (renewalDrivenDate(t, acc.id, m.id)) continue; // the Renewal Date wins: counted down after the import
          try {
            const c = writeMetricValue(t, acc.id, m, cell.v, ctx.user.id, "import", cell.w);
            if (c) changes.push(c);
          } catch (e) {
            errors.push(`Row ${line} (${shown}): ${(e as Error).message}`);
          }
        }
        done.push({ line, name, id: acc.id, isNew, changes });
      } catch (e) {
        errors.push(`Row ${line} (${shown}): ${(e as Error).message} — skipped`);
      }
    });

    const byLine = new Map(done.map((x) => [x.line, x]));
    // pass 2: link Child accounts to Parents (a parent may appear anywhere in the file, or already exist)
    await inSlices(payload.rows, (r, i) => {
      if (r.parentName === undefined && r.childSegment === undefined) return;
      const d = byLine.get(lineOf(r, i));
      if (!d) return;
      try {
        const cur = db().prepare("SELECT parent_account_id, child_segment_label, owner_id FROM accounts WHERE id = ? AND tenant_id = ?")
          .get(d.id, t) as { parent_account_id: number | null; child_segment_label: string | null; owner_id: number | null };
        let parentId = cur.parent_account_id;
        const pn = cleanLabel(r.parentName, 200);
        if (r.parentName !== undefined) {
          if (pn) {
            const p = findAcc.get(t, pn) as { id: number } | undefined;
            if (!p) throw new Error(`parent account "${pn}" not found (add it as its own row or create it first)`);
            parentId = p.id;
          } else if (payload.blankClears) parentId = null;
        }
        const parent = assertValidParent(t, d.id, parentId);
        let segment = cur.child_segment_label;
        const seg = cleanLabel(r.childSegment);
        if (r.childSegment !== undefined && (seg || payload.blankClears)) segment = seg;
        if (parentId == null) segment = null;
        let owner = cur.owner_id;
        // CSM inheritance: a new Child without an owner in the file takes its Parent's CSM
        if (parent && d.isNew && r.ownerId == null && owner == null && parent.owner_id != null) owner = parent.owner_id;
        if (parentId !== cur.parent_account_id || segment !== cur.child_segment_label || owner !== cur.owner_id) {
          db().prepare("UPDATE accounts SET parent_account_id = ?, child_segment_label = ?, owner_id = ?, child_dimension_type = CASE WHEN ? IS NULL THEN child_dimension_type ELSE NULL END, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?")
            .run(parentId, segment, owner, parentId, d.id, t);
          if (parentId !== cur.parent_account_id) d.changes.push(parent ? `Linked as Child of ${parent.name}` : "Unlinked from Parent account");
          if (segment !== cur.child_segment_label) d.changes.push(`Child segment: ${cur.child_segment_label ?? "—"} → ${segment ?? "—"}`);
          if (owner !== cur.owner_id) d.changes.push("CSM inherited from Parent account");
        }
      } catch (e) {
        errors.push(`Row ${d.line} (${d.name}): hierarchy not applied — ${(e as Error).message}`);
      }
    });

    await inSlices(done, (d) => {
      if (d.isNew) created++;
      else if (d.changes.length) updated++;
      else unchanged++;
      if (d.changes.length) {
        touched.push(d.id);
        audit(ctx, "company", "account.import", `${payload.fileName}: ${d.changes.join("; ")}`, { accountId: d.id });
      }
    });
    if (touched.length) {
      syncRenewalCountdown(t, touched); // Days to Renewal follows the renewal date
      await recalcAccountsAsync(t, touched);
    }
  } finally {
    importing.delete(t);
  }
  audit(ctx, "company", "import.complete", { file: payload.fileName, rows: payload.rows.length, created, updated, unchanged, errors: errors.length });
  revalidatePath("/w", "layout");
  return { created, updated, unchanged, errors: errors.slice(0, 200), fileName: payload.fileName };
}
