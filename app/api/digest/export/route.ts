import { getCtx, type TenantCtx } from "@/lib/auth";
import { buildDigest, digestSheets } from "@/lib/digest";
import { csvResponse, safe, stamp, xlsxResponse } from "@/lib/xlsx-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ctx = await getCtx();
  if (!ctx?.tenant) return new Response("Unauthorized", { status: 401 });
  const tctx = ctx as TenantCtx;
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const sheets = digestSheets(buildDigest(tctx));
  const base = `${safe(tctx.tenant.name)}-digest-${stamp()}`;
  if (format === "csv") {
    const rows = Object.entries(sheets).flatMap(([section, rs]) => rs.map((r) => ({ Section: section, ...r })));
    return csvResponse(rows, `${base}.csv`);
  }
  return xlsxResponse(sheets, `${base}.xlsx`, {
    "Risks & Score Drops": ["Account", "Owner", "Status", "Score"],
    "Open Alerts": ["Account", "Owner", "Severity", "Status", "Alert", "Recommended action"],
    "Upcoming Renewals": ["Account", "Owner", "Renewal Date"],
    "Stale Manual Fields": ["Account", "Owner", "Field", "Last updated"],
  });
}
