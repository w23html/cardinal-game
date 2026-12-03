import type { ActionType, DayIndex, GameConfig, GameState } from "../types";
import { emptyDay } from "../state/GameStore";

export function casinoOpen(state: GameState): boolean {
  return state.days[state.day].casinoHandsLeft > 0;
}

export function consumeActionPoint(state: GameState, actionType: ActionType): {
  remaining: number;
  enteredNight: boolean;
  dayComplete: boolean;
} {
  const day = state.days[state.day];
  if (day.apRemaining <= 0) {
    return { remaining: 0, enteredNight: false, dayComplete: true };
  }
  day.apRemaining -= 1;
  let enteredNight = false;
  if (day.apRemaining > 0 && state.slot === "day") {
    state.slot = "night";
    day.slot = "night";
    enteredNight = true;
  }
  if (actionType === "blackjack") {
    day.casinoHandsLeft = 0;
  }
  return {
    remaining: day.apRemaining,
    enteredNight,
    dayComplete: day.apRemaining <= 0,
  };
}

export function openNextMorning(state: GameState, config: GameConfig): DayIndex {
  const next = (state.day + 1) as DayIndex;
  state.day = next;
  state.slot = "day";
  state.days[next] = emptyDay(next, config);
  return next;
}
