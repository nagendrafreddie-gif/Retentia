/** Shared by client and server: customer Parent / Child account hierarchy vocabulary. */

/** Suggested ways a Parent account's children are categorized; admins may type any custom category. */
export const CHILD_DIMENSIONS = ["Geography", "Region", "Business Unit", "Industry Vertical"] as const;

/** Suggested slice values per suggested dimension (Geography uses the full country list instead). */
export const SEGMENT_SUGGESTIONS: Record<string, string[]> = {
  Region: ["North", "South", "East", "West", "Central", "EMEA", "APAC", "Americas"],
  "Industry Vertical": ["Automobile", "Medical", "IT", "Banking", "Retail", "Manufacturing", "Pharma", "Logistics"],
  "Business Unit": ["Corporate", "Consumer", "Enterprise", "Services"],
};

export type HierarchyType = "parent" | "child" | "standalone";

export const HIERARCHY_TYPE_LABEL: Record<HierarchyType, string> = {
  parent: "Parent account", child: "Child account", standalone: "Standalone",
};

/** Trim, collapse inner whitespace, cap length; empty -> null. */
export function cleanLabel(v: unknown, max = 60): string | null {
  const s = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  return s || null;
}
