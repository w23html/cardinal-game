import type { DayIndex, GameState, LedgerEntry, TimeSlot } from "../types";

export function applyCents(
  state: GameState,
  requestedCents: number,
  source: LedgerEntry["source"],
  note: string,
  slot: LedgerEntry["slot"] = state.slot,
  meta?: Record<string, unknown>,
): LedgerEntry {
  if (!Number.isFinite(requestedCents)) requestedCents = 0;
  if (!Number.isFinite(state.economy.goldCents)) state.economy.goldCents = 0;
  const before = state.economy.goldCents;
  let next = before + requestedCents;
  if (!Number.isFinite(next)) next = before;
  if (next < 0) next = 0;
  const actual = next - before;
  state.economy.goldCents = next;
  const entry: LedgerEntry = {
    id: `led-${state.seed}-${state.economy.ledger.length}-${source}`,
    day: state.day,
    slot,
    source,
    amountCents: actual,
    balanceAfterCents: next,
    note,
    meta,
  };
  state.economy.ledger.push(entry);
  return entry;
}

export interface LodgeResult {
  paid: boolean;
  sleptInHall: boolean;
  chargedCents: number;
}

/**
 * Night lodging. Balance >= cost pays in full and clears the unpaid streak.
 * Otherwise the balance is taken to 0, the hero sleeps in the corridor, and
 * the unpaid streak steps up (capped at 2).
 */
export function applyLodging(
  state: GameState,
  costCents: number,
  sleepPlace: string,
  fatigueEnabled: boolean,
): LodgeResult {
  const before = state.economy.goldCents;
  const day = state.days[state.day];
  if (before >= costCents) {
    const entry = applyCents(state, -costCents, "lodge", `食宿 −${costCents / 100} 金`, "night");
    day.lodgePaid = true;
    day.sleptInHall = false;
    if (fatigueEnabled) {
      state.fatigue.streak = 0;
      state.fatigue.tier = 0;
    }
    return { paid: true, sleptInHall: false, chargedCents: -entry.amountCents };
  }
  const entry = applyCents(
    state,
    -before,
    "lodge",
    `食宿不足，扣至 0，宿于${sleepPlace}`,
    "night",
  );
  day.lodgePaid = false;
  day.sleptInHall = true;
  if (fatigueEnabled) {
    const next = Math.min(2, state.fatigue.streak + 1) as 0 | 1 | 2;
    state.fatigue.streak = next;
    state.fatigue.tier = next;
  }
  return { paid: false, sleptInHall: true, chargedCents: -entry.amountCents };
}

export function wageMultiplier(tier: 0 | 1 | 2, tier1: number, tier2: number): number {
  if (tier === 2) return tier2;
  if (tier === 1) return tier1;
  return 1;
}

export function accuracyDeltaForFatigue(tier: 0 | 1 | 2, tier1: number, tier2: number): number {
  if (tier === 2) return tier2;
  if (tier === 1) return tier1;
  return 0;
}

export function slotLabel(slot: TimeSlot | "boot" | "ending"): string {
  if (slot === "day") return "白";
  if (slot === "night") return "夜";
  if (slot === "boot") return "开局";
  return "结局";
}

export function dayLabel(day: DayIndex): string {
  return `第 ${day} 天`;
}
