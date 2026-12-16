import "server-only";
import * as XLSX from "@e965/xlsx";
import { csvSafe, excelSafe } from "./text-input";
import { todayIn } from "./dates";

export function xlsxResponse(sheets: Record<string, Record<string, unknown>[] | unknown[][]>, filename: string, headersFor?: Record<string, string[]>) {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    let ws: XLSX.WorkSheet;
    // H4: a cell over Excel's 32,767-character limit would make the whole export fail: shorten it
    if (rows.length && Array.isArray(rows[0])) ws = XLSX.utils.aoa_to_sheet((rows as unknown[][]).map((r) => r.map(excelSafe)));
    else if (rows.length) ws = XLSX.utils.json_to_sheet((rows as Record<string, unknown>[]).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, excelSafe(v)]))));
    else ws = XLSX.utils.aoa_to_sheet([headersFor?.[name] ?? ["(no rows)"]]);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export function csvResponse(rows: Record<string, unknown>[], filename: string) {
  // CSV has no cell types: neutralise text that a spreadsheet would run as a formula (H3)
  const safeRows = rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [csvSafe(k), csvSafe(v)])));
  const ws = XLSX.utils.json_to_sheet(safeRows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  return new Response("﻿" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` },
  });
}

export const stamp = () => todayIn();
export const safe = (s: string) => s.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
