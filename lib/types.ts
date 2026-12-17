import type { MetricCategory } from "./categories";

/** Stored enum. "yellow" is shown as "Amber" in the UI (see lib/status.ts); the value stays for compatibility. */
export type Status = "green" | "yellow" | "red";
export type MetricFormat = "percent" | "number" | "currency" | "picklist" | "boolean";
export type Comparator = "<" | "<=" | ">" | ">=" | "==" | "!=" | "between";

export interface Tenant {
  id: number; name: string; slug: string; status: "active" | "suspended";
  plan_tier: string; seat_limit: number; report_schedule: "daily" | "weekly" | "monthly";
  base_score: number; green_min: number; yellow_min: number;
  renewal_window_days: number; stale_days: number; created_at: string;
  /** days the company may stay suspended before its data is deleted; null = kept until deleted by hand */
  retention_days: number | null; suspended_at: string | null;
}

export interface User {
  id: number; tenant_id: number | null; email: string; name: string; password_hash: string;
  must_change_password?: number;
  mfa_secret?: string | null; mfa_enabled?: number; mfa_last_step?: number | null;
  is_super_admin: number; is_company_admin: number; role_id: number | null; bu_id: number | null;
  reports_to: number | null; status: "active" | "disabled"; created_at: string;
  designation: string | null; joining_date: string | null; date_of_birth: string | null;
  gender: string | null; country: string | null; avatar_url: string | null;
}

export interface Metric {
  id: number; tenant_id: number; name: string; kind: "quantitative" | "qualitative";
  format: MetricFormat; options_json: string; direction: "higher" | "lower";
  editable_by: "admin" | "csm"; description: string; sort_order: number;
  /** Adoption, Operational, ... (see lib/categories.ts) */
  category: MetricCategory;
}

export interface Account {
  id: number; tenant_id: number; name: string; owner_id: number | null; bu_id: number | null;
  renewal_date: string | null; score: number | null; status: Status | null;
  explain_json: string | null; scored_at: string | null; created_at: string; updated_at: string;
  /** customer hierarchy: NULL = top-level (standalone or Parent); else Child of that account (same tenant) */
  parent_account_id: number | null; child_dimension_type: string | null; child_segment_label: string | null;
}

export type ConditionNode =
  | { type: "group"; op: "AND" | "OR"; children: ConditionNode[] }
  | { type: "cond"; metricId: number; cmp: Comparator; value: string; value2?: string };

export interface Rule {
  id: number; tenant_id: number; name: string; condition_json: string; points: number;
  flag: "none" | "yellow" | "red"; active: number; sort_order: number;
  /** what the account owner should do when this rule fires (shown in explanations, the Digest and alerts) */
  recommendation: string;
  /** 1 = an alert is opened while this rule fires */
  raise_alert: number;
  /** metric = condition on metric values (adds points); score_drop = trend alert, no points, no condition */
  kind: "metric" | "score_drop";
  /** score_drop only: alert when the health score falls by at least drop_points within lookback_days */
  drop_points: number | null; lookback_days: number | null;
}

/** A score-drop rule that is met: the score fell by `drop` points within `days` days (from the highest score then). */
export interface TrendAlert {
  ruleId: number; name: string; flag: "none" | "yellow" | "red"; drop: number; from: number; to: number; days: number; recommendation?: string;
}

export interface FiredRule {
  ruleId: number; name: string; points: number; flag: "none" | "yellow" | "red"; reason: string;
  /** recommended action at scoring time (older explanations have none) */
  recommendation?: string;
  /** category of the metrics in the rule's condition, at scoring time (older explanations have none) */
  category?: MetricCategory;
}
export interface Explain {
  base: number; fired: FiredRule[]; rawScore: number; score: number;
  thresholdStatus: Status; flagStatus: Status | null; status: Status; computedAt: string;
  /** score-drop rules that are met (no points; their flag can worsen the status like any rule flag) */
  trend?: TrendAlert[];
}

export type ActionResult = { ok?: string; error?: string } | null;
