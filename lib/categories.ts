// Shared (client + server): metric categories and the category of a health rule.
import type { ConditionNode } from "./types";

/** Every metric belongs to one category; rules take theirs from the metrics they test. */
export const METRIC_CATEGORIES = ["adoption", "operational", "engagement", "sentiment", "commercial", "other"] as const;
export type MetricCategory = (typeof METRIC_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<MetricCategory, string> = {
  adoption: "Adoption", operational: "Operational", engagement: "Engagement", sentiment: "Sentiment", commercial: "Commercial", other: "Other",
};

export function isMetricCategory(v: unknown): v is MetricCategory {
  return typeof v === "string" && (METRIC_CATEGORIES as readonly string[]).includes(v);
}

export function categoryLabel(c: string | null | undefined): string {
  return isMetricCategory(c) ? CATEGORY_LABEL[c] : CATEGORY_LABEL.other;
}

/**
 * A rule's category: the category of the metrics in its condition, the most frequent one (each condition
 * line counts once); on a tie, the category of the first metric in the condition. No metrics: "other".
 */
export function ruleCategory(node: ConditionNode, metrics: Map<number, { category?: string | null }>): MetricCategory {
  const order: MetricCategory[] = [];
  const walk = (n: ConditionNode) => {
    if (n.type === "group") n.children.forEach(walk);
    else { const c = metrics.get(n.metricId)?.category; order.push(isMetricCategory(c) ? c : "other"); }
  };
  walk(node);
  if (!order.length) return "other";
  const count = new Map<MetricCategory, number>();
  order.forEach((c) => count.set(c, (count.get(c) ?? 0) + 1));
  const top = Math.max(...count.values());
  return order.find((c) => count.get(c) === top)!;
}
