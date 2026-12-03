import type { DayIndex } from "../../core/types";
import { wageMultiplier } from "../../core/economy/EconomyService";
import type { LedgerRow } from "./puzzle";

export interface WorkScoreInput {
  rows: LedgerRow[];
  selectedIds: ReadonlySet<string>;
  day: DayIndex;
  baseGold: number;
  perSpotGold: number;
  fatigueTier: 0 | 1 | 2;
  wageMulTier1: number;
  wageMulTier2: number;
  fatigueWageMulApplies: boolean;
  /** Mis-marks never pay and never cut the base while these stay false. */
  payForFalsePositive: boolean;
  deductBaseOnFalsePositive: boolean;
  hintAt2: string;
  hintAt3: string;
}

export interface WorkScore {
  spots: number;
  found: number;
  falsePositives: number;
  baseCents: number;
  perSpotCents: number;
  hints: string[];
  deltaCents: number;
}

export function scoreWork(input: WorkScoreInput): WorkScore {
  const spots = input.rows.filter((row) => row.isError).length;
  let found = 0;
  let falsePositives = 0;
  for (const row of input.rows) {
    if (!input.selectedIds.has(row.id)) continue;
    if (row.isError) found += 1;
    else falsePositives += 1;
  }
  let paidSpots = found;
  if (input.payForFalsePositive) paidSpots += falsePositives;
  let gold = input.baseGold + input.perSpotGold * paidSpots;
  if (input.deductBaseOnFalsePositive && falsePositives > 0) gold -= input.baseGold;
  if (gold < 0) gold = 0;
  const mul = input.fatigueWageMulApplies
    ? wageMultiplier(input.fatigueTier, input.wageMulTier1, input.wageMulTier2)
    : 1;
  const hints: string[] = [];
  if (input.day === 1 && found >= 2) hints.push(input.hintAt2);
  if (input.day === 1 && found >= 3) hints.push(input.hintAt3);
  return {
    spots,
    found,
    falsePositives,
    baseCents: Math.round(input.baseGold * 100),
    perSpotCents: Math.round(input.perSpotGold * 100),
    hints,
    deltaCents: Math.round(gold * mul * 100),
  };
}

/** Simulated finder. Fatigue accuracy is applied here; a human player's marks are not rewritten. */
export function adjustedWorkAccuracy(base: number, fatigueAccuracyDelta: number): number {
  return Math.min(0.99, Math.max(0, base + fatigueAccuracyDelta));
}
