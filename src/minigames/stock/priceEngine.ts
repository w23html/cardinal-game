import type { DayIndex, Difficulty, SkillBand } from "../../core/types";
import type { StocksFile } from "../../data/schemas";

export interface QuoteTick {
  sign: 1 | -1;
  magnitude: number;
  open: number;
  close: number;
}

export function clueSigns(day: DayIndex, values: number[]): Array<1 | -1> {
  const start = (day - 1) * 5;
  return values.slice(start, start + 5).map((value) => (value < 0 ? -1 : 1));
}

export function ordinarySigns(count: number, rng: () => number): Array<1 | -1> {
  const signs: Array<1 | -1> = [];
  for (let i = 0; i < count; i++) signs.push(rng() < 0.5 ? -1 : 1);
  return signs;
}

/** Each jump is exactly ±magnitude. Ordinary play passes normalTick, which is at most 0.10. */
export function buildTicks(signs: Array<1 | -1>, magnitude: number, initialPrice: number): QuoteTick[] {
  let price = initialPrice;
  return signs.map((sign) => {
    const open = price;
    const close = price * (1 + sign * magnitude);
    price = close;
    return { sign, magnitude, open, close };
  });
}

export function tickMagnitude(file: StocksFile, difficulty: Difficulty, clue: boolean, found: boolean): number {
  const row = file.difficulty[difficulty];
  if (clue && found) return row.clueTick;
  return row.normalTick;
}

/** min(gold, day's cap). Below 1 gold cannot open. Holdings from another visit are ignored. */
export function openingPositionCents(goldCents: number, capGold: number): number {
  const capped = Math.min(goldCents, Math.round(capGold * 100));
  return capped >= 100 ? capped : 0;
}

export function stepPosition(cents: number, magnitude: number, correct: boolean): number {
  return Math.round(cents * (correct ? 1 + magnitude : 1 - magnitude));
}

/**
 * Direction accuracy. After the clue stock is found, every skill band uses
 * clueCorrectRateIfFound (0.90). The playable table still lets the player choose;
 * this is the configured rate a simulated reader would hit.
 */
export function stockAccuracy(
  file: StocksFile,
  skill: SkillBand,
  difficulty: Difficulty,
  usedClue: boolean,
  clueFound: boolean,
): number {
  if (usedClue && clueFound) return file.clueCorrectRateIfFound;
  return file.difficulty[difficulty].normalAccuracy[skill];
}
