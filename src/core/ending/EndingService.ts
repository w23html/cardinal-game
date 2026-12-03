import type { Ending, GameState } from "../types";
import type { EndingsFile } from "../../data/schemas";
import { applyCents } from "../economy/EconomyService";

export interface JudgeInput {
  thresholdCents: number;
  bundleCents: number;
  bundleLabel: string;
  bundleNote: string;
  endings: EndingsFile;
}

/**
 * D3 only, after lodging: deduct the placeholder evidence bundle (to zero if short),
 * then compare the balance to the 100-gold line.
 * The failure copy is the placeholder for 结局甲's trigger. No seal, no seal number.
 */
export function judgeAfterD3(state: GameState, input: JudgeInput): Ending {
  applyCents(
    state,
    -input.bundleCents,
    "demo_evidence_bundle",
    `${input.bundleLabel}（${input.bundleNote}）`,
    "ending",
  );
  const passed = state.economy.goldCents >= input.thresholdCents;
  const copy = passed ? input.endings.success : input.endings.fail;
  const ending: Ending = {
    id: copy.id,
    title: copy.title,
    body: copy.body,
    passed,
    finalGoldCents: state.economy.goldCents,
  };
  state.ending = ending;
  return ending;
}
