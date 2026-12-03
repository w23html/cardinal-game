import type {
  DayIndex,
  DayState,
  GameConfig,
  GameState,
  Item,
  Phase,
} from "../types";
import { isoWithOffset } from "../time";

export function emptyDay(day: DayIndex, config: GameConfig): DayState {
  return {
    day,
    slot: "day",
    apRemaining: config.apPerDay,
    casinoHandsLeft: config.maxCasinoHandsPerDay,
    lodgePaid: false,
    sleptInHall: false,
  };
}

export function createDealerTellItem(priceCents: number): Item {
  return {
    id: "dealer_tell",
    name: "这一眼",
    priceCents,
    granted: false,
    owned: false,
    usesLeft: 0,
    pendingChargeCents: 0,
  };
}

export function createGameState(config: GameConfig, seed: number, tellPriceCents: number): GameState {
  return {
    schemaVersion: 4,
    phase: "title",
    day: 1,
    slot: "day",
    days: {
      1: emptyDay(1, config),
      2: emptyDay(2, config),
      3: emptyDay(3, config),
    },
    economy: { goldCents: 0, ledger: [] },
    inventory: [createDealerTellItem(tellPriceCents)],
    fatigue: { streak: 0, tier: 0 },
    clueFound: false,
    dealerTellGranted: false,
    sealReceiptSeen: false,
    ending: null,
    lastAction: null,
    lastResult: null,
    seed,
    createdAt: isoWithOffset(),
  };
}

export function tellItem(state: GameState): Item {
  const item = state.inventory.find((it) => it.id === "dealer_tell");
  if (!item) throw new Error("缺少道具「这一眼」");
  return item;
}

export function isPlayablePhase(phase: Phase): boolean {
  return phase !== "title" && phase !== "ending" && phase !== "minigame" && phase !== "difficulty";
}
