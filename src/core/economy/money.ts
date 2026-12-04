import type { GoldCents } from "../types";

/** 1 金 = 100 分. Display drops a trailing .00. */
export function formatGold(cents: GoldCents): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  if (frac === 0) return `${sign}${whole}`;
  return `${sign}${whole}.${String(frac).padStart(2, "0")}`;
}

export function goldToCents(gold: number): GoldCents {
  return Math.round(gold * 100);
}
