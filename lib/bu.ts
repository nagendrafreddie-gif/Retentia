import "server-only";
import { db } from "./db";

export interface BuRow { id: number; name: string; parent_bu_id: number | null; country: string | null; industry_sector: string | null }
export interface BuNode extends BuRow {
  depth: number;
  /** indented name for <option> lists */
  label: string;
  /** ids of every ancestor, root first */
  path: number[];
  /** own country, or the nearest ancestor's */
  effective_country: string | null;
}

/** All units of a tenant in depth-first tree order (siblings alphabetical). Orphans/cycles fall back to roots. */
export function buTree(tenantId: number): BuNode[] {
  const rows = db().prepare(
    "SELECT id, name, parent_bu_id, country, industry_sector FROM business_units WHERE tenant_id = ? ORDER BY name COLLATE NOCASE"
  ).all(tenantId) as BuRow[];
  const ids = new Set(rows.map((r) => r.id));
  const kids = new Map<number | null, BuRow[]>();
  for (const r of rows) {
    const p = r.parent_bu_id != null && ids.has(r.parent_bu_id) && r.parent_bu_id !== r.id ? r.parent_bu_id : null;
    kids.set(p, [...(kids.get(p) ?? []), r]);
  }
  const out: BuNode[] = [];
  const seen = new Set<number>();
  const walk = (parent: number | null, depth: number, path: number[], inherited: string | null) => {
    for (const r of kids.get(parent) ?? []) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      const effective_country = r.country ?? inherited;
      out.push({ ...r, depth, path, effective_country, label: `${depth ? "  ".repeat(depth) + "└ " : ""}${r.name}` });
      walk(r.id, depth + 1, [...path, r.id], effective_country);
    }
  };
  walk(null, 0, [], null);
  // defensive: anything unreachable (a cycle written by hand in the DB) is listed as a root
  for (const r of rows) if (!seen.has(r.id)) { seen.add(r.id); out.push({ ...r, depth: 0, path: [], effective_country: r.country, label: r.name }); walk(r.id, 1, [r.id], r.country); }
  return out;
}

/** The unit plus all of its descendants (tenant-bound). */
export function buDescendantIds(tenantId: number, buId: number): number[] {
  return (db().prepare(
    `WITH RECURSIVE d(id) AS (
       SELECT id FROM business_units WHERE id = ? AND tenant_id = ?
       UNION SELECT b.id FROM business_units b JOIN d ON b.parent_bu_id = d.id WHERE b.tenant_id = ?
     ) SELECT id FROM d`
  ).all(buId, tenantId, tenantId) as { id: number }[]).map((r) => r.id);
}

/** SQL fragment: "<col> IN (unit + descendants)" with its params. */
export function buSubtreeSql(col: string, tenantId: number, buId: number): { sql: string; params: number[] } {
  return {
    sql: `${col} IN (WITH RECURSIVE d(id) AS (
            SELECT id FROM business_units WHERE id = ? AND tenant_id = ?
            UNION SELECT b.id FROM business_units b JOIN d ON b.parent_bu_id = d.id WHERE b.tenant_id = ?
          ) SELECT id FROM d)`,
    params: [buId, tenantId, tenantId],
  };
}

/** True if making `parentId` the parent of `buId` would create a loop (a unit cannot be its own ancestor). */
export function buWouldCycle(tenantId: number, buId: number, parentId: number | null): boolean {
  if (parentId == null) return false;
  return buDescendantIds(tenantId, buId).includes(parentId);
}
