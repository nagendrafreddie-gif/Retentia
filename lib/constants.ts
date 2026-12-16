export const PLAN_TIERS = ["Starter", "Growth", "Enterprise"];

/** OBS-0008: why a user is being deleted ("Other" needs a free-text reason). */
export const USER_DELETE_REASONS = ["Promotion", "Transfer", "Assigned a different project", "Employee exit", "Leave", "Other"] as const;
