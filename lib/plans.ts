/** Shared by client and server. OBS-0007: each plan tier allows a range of seats. */
export const PLAN_SEATS: Record<string, readonly [min: number, max: number]> = {
  Starter: [1, 9],
  Growth: [10, 99],
  Enterprise: [100, 100000],
};

/** Error message when `seats` is outside the tier's range, else null (unknown legacy tiers are not checked). */
export function planSeatError(plan: string, seats: number): string | null {
  const r = PLAN_SEATS[plan];
  if (!r || (seats >= r[0] && seats <= r[1])) return null;
  return `Seat limit for ${plan} must be ${r[0].toLocaleString("en-IN")} to ${r[1] === 100000 ? "100,000" : r[1].toLocaleString("en-IN")}.`;
}

export const planRangeLabel = (plan: string) => {
  const r = PLAN_SEATS[plan];
  return r ? (r[1] >= 100000 ? `${r[0]}+ seats` : `${r[0]}–${r[1]} seats`) : "";
};
