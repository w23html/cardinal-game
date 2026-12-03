import {
  resolveWorkMaxMarks,
  workPaidCents,
  WORK_FALSE_MARK_PENALTY_DEFAULT,
  type DayIndex,
  type WorkResultDetail,
} from "../../core/types";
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
  falseMarkPenalty?: number;
  /** When omitted, the cap is error rows + 1. */
  maxMarks?: number;
  hintAt2: string;
  hintAt3: string;
}

export interface WorkScore extends WorkResultDetail {
  deltaCents: number;
}

/**
 * 满额 = (底薪 + 每处 × 错误行数) × 疲惫工资倍率，记到分。
 * 实发向下取整到整金，只在最后取整一次：floor(fullCents × score / 错误行数 / 100) × 100。
 * Accuracy tables are sim-only and are not rolled here.
 */
export function scoreWork(input: WorkScoreInput): WorkScore {
  const spots = input.rows.filter((row) => row.isError).length;
  let found = 0;
  let falsePositives = 0;
  for (const row of input.rows) {
    if (!input.selectedIds.has(row.id)) continue;
    if (row.isError) found += 1;
    else falsePositives += 1;
  }
  const penalty = input.falseMarkPenalty ?? WORK_FALSE_MARK_PENALTY_DEFAULT;
  const maxMarks = resolveWorkMaxMarks(spots, input.maxMarks);
  const mul = input.fatigueWageMulApplies
    ? wageMultiplier(input.fatigueTier, input.wageMulTier1, input.wageMulTier2)
    : 1;
  const fullGold = input.baseGold + input.perSpotGold * spots;
  const fullCents = Math.round(fullGold * mul * 100);
  const paidCents = workPaidCents({
    fullCents,
    correctMarks: found,
    falseMarks: falsePositives,
    errorRows: spots,
    falseMarkPenalty: penalty,
  });
  const hints: string[] = [];
  if (input.day === 1 && found >= 2) hints.push(input.hintAt2);
  if (input.day === 1 && found >= 3) hints.push(input.hintAt3);
  return {
    spots,
    found,
    falsePositives,
    maxMarks,
    falseMarkPenalty: penalty,
    fullCents,
    paidCents,
    baseCents: Math.round(input.baseGold * 100),
    perSpotCents: Math.round(input.perSpotGold * 100),
    hints,
    deltaCents: paidCents,
  };
}

/** Sim-only accuracy adjustment. The playable ledger does not roll this. */
export function adjustedWorkAccuracy(base: number, fatigueAccuracyDelta: number): number {
  return Math.min(0.99, Math.max(0, base + fatigueAccuracyDelta));
}

export function canMarkAnother(selectedCount: number, maxMarks: number): boolean {
  return selectedCount < maxMarks;
}
