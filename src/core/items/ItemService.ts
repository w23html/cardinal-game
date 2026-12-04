import type { GameState, Item } from "../types";
import { tellItem } from "../state/GameStore";
import { applyCents } from "../economy/EconomyService";

/** D1 night gate. Grants the tell without charging. Idempotent. */
export function grantDealerTell(state: GameState, uses: number): { item: Item; fresh: boolean } | null {
  if (state.dealerTellGranted) return { item: tellItem(state), fresh: false };
  if (!(state.day === 1 && state.slot === "night")) return null;
  const item = tellItem(state);
  item.granted = true;
  item.owned = true;
  item.usesLeft = uses;
  item.pendingChargeCents = 0;
  state.dealerTellGranted = true;
  return { item, fresh: true };
}

/** Arms the tell for the current session. Charge happens later. */
export function armDealerTell(state: GameState): boolean {
  const item = tellItem(state);
  if (!item.granted || !item.owned || item.usesLeft <= 0) return false;
  if (item.pendingChargeCents > 0) return false;
  item.usesLeft = 0;
  item.pendingChargeCents = item.priceCents;
  return true;
}

/** Undo an arm that was never charged (0-hand leave). A completed charge is not restored. */
export function releaseDealerTell(state: GameState, uses: number): boolean {
  const item = tellItem(state);
  if (item.pendingChargeCents <= 0) return false;
  item.usesLeft = uses;
  item.pendingChargeCents = 0;
  return true;
}

/** Use-then-charge. Deducts the pending price, floored at 0. Fatigue does not scale it. */
export function chargeDealerTell(state: GameState): number {
  const item = tellItem(state);
  const due = item.pendingChargeCents;
  if (due <= 0) return 0;
  const entry = applyCents(state, -due, "item", "这一眼 · 先用后扣（待制作人确认效果）");
  item.pendingChargeCents = 0;
  return -entry.amountCents;
}
