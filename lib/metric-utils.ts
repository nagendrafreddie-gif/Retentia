// Shared (client + server) helpers for dynamic metrics.
import type { Comparator, ConditionNode, Metric, MetricFormat } from "./types";

export const FORMAT_LABEL: Record<MetricFormat, string> = {
  percent: "Percentage (%)",
  number: "Number (#)",
  currency: "Currency ($)",
  picklist: "Picklist / Dropdown",
  boolean: "Boolean (Yes/No)",
};

export function isNumericFormat(f: MetricFormat) {
  return f === "percent" || f === "number" || f === "currency";
}

export function metricOptions(m: Pick<Metric, "options_json">): string[] {
  try {
    const v = JSON.parse(m.options_json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function comparatorsFor(f: MetricFormat): Comparator[] {
  if (isNumericFormat(f)) return ["<", "<=", ">", ">=", "==", "!=", "between"];
  return ["==", "!="];
}

export type StoredValue = { value_num: number | null; value_text: string | null };

/** Sensible ranges: a percentage is 0-100, money is never negative, any number stays below a trillion. */
export const NUMBER_LIMITS = { percent: [0, 100], currency: [0, 1e12], number: [-1e12, 1e12] } as const;

/**
 * A number typed as text. Commas are accepted only as thousands separators, in the international
 * (1,200,000) or Indian (12,00,000) style; a currency symbol, spaces and a trailing % are ignored.
 * Anything else that could be misread is refused instead of guessed: 1.200,50 (European decimal
 * comma would otherwise become 1.2005), 1,2, (500), 1e5.
 */
export function parseNumberText(raw: string, label: string): number {
  const s = raw.trim().replace(/^(rs\.?|inr|usd)\s*/i, "").replace(/[$€£₹\s]/g, "").replace(/%$/, "");
  const sign = s.startsWith("-") ? -1 : 1;
  const body = s.replace(/^[-+]/, "");
  const plain = /^\d+(\.\d+)?$/.test(body) || /^\.\d+$/.test(body);
  const western = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(body);
  const indian = /^\d{1,2}(,\d{2})*,\d{3}(\.\d+)?$/.test(body);
  if (!plain && !western && !indian) {
    const hint = /^\d{1,3}(\.\d{3})+,\d+$/.test(body) || /^\d+,\d{1,2}$/.test(body)
      ? " (a comma as decimal point is not accepted: write 1200.50)" : "";
    throw new Error(`"${raw.trim()}" is not a valid number for ${label}${hint}`);
  }
  return sign * Number(body.replace(/,/g, ""));
}

/** Parse user / spreadsheet input into a stored value. Returns null for blank, or throws on invalid. */
export function parseMetricInput(m: Pick<Metric, "format" | "options_json" | "name">, input: unknown, formatted?: string): StoredValue | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "string" && input.trim() === "") return null;
  if (isNumericFormat(m.format)) {
    let n: number;
    if (typeof input === "number") {
      n = input;
      // spreadsheet cell formatted as % holds a fraction (0.45 => 45%)
      if (m.format === "percent" && formatted && formatted.trim().endsWith("%")) n = Math.round(n * 100 * 1e6) / 1e6;
    } else {
      n = parseNumberText(String(input), m.name);
    }
    if (!Number.isFinite(n)) throw new Error(`"${String(input)}" is not a valid number for ${m.name}`);
    const [lo, hi] = NUMBER_LIMITS[m.format as "percent" | "number" | "currency"];
    if (n < lo || n > hi)
      throw new Error(`${m.name} must be between ${lo.toLocaleString("en-US")} and ${hi.toLocaleString("en-US")}${m.format === "percent" ? "%" : ""} (got ${String(input).trim()})`);
    return { value_num: n, value_text: null };
  }
  if (m.format === "boolean") {
    const s = String(input).trim().toLowerCase();
    if (["yes", "y", "true", "1"].includes(s)) return { value_num: 1, value_text: null };
    if (["no", "n", "false", "0"].includes(s)) return { value_num: 0, value_text: null };
    throw new Error(`"${String(input)}" is not Yes/No for ${m.name}`);
  }
  // picklist
  const s = String(input).trim();
  const opts = metricOptions(m);
  const match = opts.find((o) => o.toLowerCase() === s.toLowerCase());
  if (!match) throw new Error(`"${s}" is not an allowed option for ${m.name} (${opts.join(", ")})`);
  return { value_num: null, value_text: match };
}

export function formatMetricValue(m: Pick<Metric, "format">, v: StoredValue | null | undefined): string {
  if (!v) return "—";
  switch (m.format) {
    case "percent":
      return v.value_num == null ? "—" : `${round(v.value_num)}%`;
    case "currency":
      return v.value_num == null ? "—" : `$${v.value_num.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
    case "number":
      return v.value_num == null ? "—" : `${round(v.value_num)}`;
    case "boolean":
      return v.value_num == null ? "—" : v.value_num ? "Yes" : "No";
    default:
      return v.value_text ?? "—";
  }
}

/** Raw editable string for inputs */
export function rawMetricValue(m: Pick<Metric, "format">, v: StoredValue | null | undefined): string {
  if (!v) return "";
  if (m.format === "boolean") return v.value_num == null ? "" : v.value_num ? "Yes" : "No";
  if (m.format === "picklist") return v.value_text ?? "";
  return v.value_num == null ? "" : String(v.value_num);
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

// ---------- rule evaluation (pure) ----------

export function compareCond(
  m: Pick<Metric, "format" | "options_json">,
  v: StoredValue | undefined,
  cmp: Comparator,
  value: string,
  value2?: string
): boolean {
  if (!v) return false; // missing data never fires a rule
  if (isNumericFormat(m.format)) {
    const x = v.value_num;
    const a = Number(value);
    if (x == null || !Number.isFinite(a)) return false;
    switch (cmp) {
      case "<": return x < a;
      case "<=": return x <= a;
      case ">": return x > a;
      case ">=": return x >= a;
      case "==": return x === a;
      case "!=": return x !== a;
      case "between": {
        const b = Number(value2);
        if (!Number.isFinite(b)) return false;
        return x >= Math.min(a, b) && x <= Math.max(a, b);
      }
    }
  }
  let actual: string | null;
  let expected: string;
  if (m.format === "boolean") {
    actual = v.value_num == null ? null : v.value_num ? "yes" : "no";
    expected = ["yes", "true", "1"].includes(value.toLowerCase()) ? "yes" : "no";
  } else {
    actual = v.value_text?.toLowerCase() ?? null;
    expected = value.toLowerCase();
  }
  if (actual == null) return false;
  if (cmp === "==") return actual === expected;
  if (cmp === "!=") return actual !== expected;
  return false;
}

export function evalNode(node: ConditionNode, metrics: Map<number, Metric>, values: Map<number, StoredValue>): boolean {
  if (node.type === "group") {
    if (node.children.length === 0) return false;
    return node.op === "AND"
      ? node.children.every((c) => evalNode(c, metrics, values))
      : node.children.some((c) => evalNode(c, metrics, values));
  }
  const m = metrics.get(node.metricId);
  if (!m) return false;
  return compareCond(m, values.get(node.metricId), node.cmp, node.value, node.value2);
}

export function describeNode(node: ConditionNode, metrics: Map<number, Metric>, top = true): string {
  if (node.type === "group") {
    const inner = node.children.map((c) => describeNode(c, metrics, false)).join(` ${node.op} `);
    return top || node.children.length < 2 ? inner : `(${inner})`;
  }
  const m = metrics.get(node.metricId);
  const name = m?.name ?? `[deleted metric #${node.metricId}]`;
  const fmt = (s: string) =>
    m?.format === "percent" ? `${s}%` : m?.format === "currency" ? `$${s}` : m && !isNumericFormat(m.format) ? `"${s}"` : s;
  if (node.cmp === "between") return `${name} between ${fmt(node.value)} and ${fmt(node.value2 ?? "")}`;
  return `${name} ${node.cmp} ${fmt(node.value)}`;
}

export function nodeMetricIds(node: ConditionNode, acc: Set<number> = new Set()): Set<number> {
  if (node.type === "group") node.children.forEach((c) => nodeMetricIds(c, acc));
  else acc.add(node.metricId);
  return acc;
}
