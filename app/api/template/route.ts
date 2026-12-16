import { getCtx, type TenantCtx } from "@/lib/auth";
import { tenantMetrics } from "@/lib/accounts";
import { lookups } from "@/lib/queries";
import { FORMAT_LABEL, metricOptions } from "@/lib/metric-utils";
import { safe, stamp, xlsxResponse } from "@/lib/xlsx-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getCtx();
  if (!ctx?.tenant || !ctx.isAdmin) return new Response("Unauthorized", { status: 401 });
  const t = (ctx as TenantCtx).tenant;
  const metrics = tenantMetrics(t.id);
  const { users, bus } = lookups(t.id);
  const header = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "Parent Account Name", "Child Segment Label", ...metrics.map((m) => m.name)];
  const example = [
    "(delete this row) Example Account", users.find((u) => u.status === "active")?.email ?? "owner@company.com", bus[0]?.name ?? "", "2027-03-31", "", "",
    ...metrics.map((m) => m.format === "picklist" ? metricOptions(m)[0] ?? "" : m.format === "boolean" ? "Yes" : m.format === "percent" ? 65 : m.format === "currency" ? 120000 : 10),
  ];
  const guide: unknown[][] = [
    ["Column", "Format / Unit", "Allowed values / notes", "Direction", "Editable by"],
    ["Account Name", "Text", "Required. Existing accounts are matched by name and updated.", "", ""],
    ["Account Owner", "Email or full name", "Must match an active user (see Users sheet).", "", ""],
    ["Business Unit", "Text (your internal team)", bus.map((b) => b.name).join(", ") || "Define units in Roles & Business Units", "", ""],
    ["Renewal Date", "Date (YYYY-MM-DD)", "", "", ""],
    ["Parent Account Name", "Text (optional)", "Customer hierarchy: name of this account's Parent account (another row in the file or an existing account). Leave blank for top-level / standalone accounts. A new child with no owner inherits the parent's CSM.", "", ""],
    ["Child Segment Label", "Text (optional)", "The child's slice of the parent, e.g. Germany, North, Automobile.", "", ""],
    ...metrics.map((m) => [
      m.name, FORMAT_LABEL[m.format],
      m.format === "picklist" ? metricOptions(m).join(" | ") : m.format === "boolean" ? "Yes | No" : m.format === "percent" ? "0–100 (e.g. 45 or 45%)" : m.format === "currency" ? "Number, e.g. 120000" : "Number",
      m.direction === "higher" ? "Higher is better" : "Lower is better", m.editable_by === "csm" ? "CSM & Manager" : "Import / Admin",
    ]),
  ];
  const usersSheet: unknown[][] = [["Name", "Email"], ...users.filter((u) => u.status === "active").map((u) => [u.name, u.email])];
  return xlsxResponse({ Accounts: [header, example], Guide: guide, Users: usersSheet }, `${safe(t.name)}-import-template-${stamp()}.xlsx`);
}
