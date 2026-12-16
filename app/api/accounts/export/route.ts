import { getCtx, type TenantCtx } from "@/lib/auth";
import { scopedAccounts, valuesByAccount } from "@/lib/queries";
import { tenantMetrics } from "@/lib/accounts";
import { rawMetricValue } from "@/lib/metric-utils";
import { safe, stamp, xlsxResponse } from "@/lib/xlsx-server";
import { statusLabel } from "@/lib/status";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ctx = await getCtx();
  if (!ctx?.tenant) return new Response("Unauthorized", { status: 401 });
  const tctx = ctx as TenantCtx;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rows = scopedAccounts(tctx, sp);
  const metrics = tenantMetrics(tctx.tenant.id);
  const vals = valuesByAccount(tctx.tenant.id, rows.map((r) => r.id));
  const data = rows.map((a) => ({
    "Account Name": a.name, "Account Owner": a.owner_name ?? "", "Business Unit": a.bu_name ?? "", "Renewal Date": a.renewal_date ?? "",
    "Parent Account Name": a.parent_name ?? "", "Child Segment Label": a.child_segment_label ?? "",
    "Hierarchy Type": a.parent_account_id != null ? "Child" : a.child_count > 0 ? "Parent" : "Standalone",
    Status: statusLabel(a.status, ""), Score: a.score ?? "",
    ...Object.fromEntries(metrics.map((m) => {
      const raw = rawMetricValue(m, vals.get(a.id)?.get(m.id));
      return [m.name, raw !== "" && m.format !== "picklist" && m.format !== "boolean" ? Number(raw) : raw];
    })),
  }));
  return xlsxResponse({ Accounts: data }, `${safe(tctx.tenant.name)}-accounts-${stamp()}.xlsx`, { Accounts: ["Account Name"] });
}
