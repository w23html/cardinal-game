import type { GameState, Phase } from "../types";

export const SAVE_KEY = "cardinal-game-demo-v4";

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const PHASES: Phase[] = [
  "title",
  "seal_receipt",
  "schedule",
  "difficulty",
  "minigame",
  "action_settle",
  "day_settle",
  "ending",
];

export function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

export function browserStore(): KeyValueStore | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function writeSave(store: KeyValueStore, state: GameState): void {
  store.setItem(SAVE_KEY, JSON.stringify(state));
}

export function clearSave(store: KeyValueStore): void {
  store.removeItem(SAVE_KEY);
}

export function readSave(store: KeyValueStore): GameState | null {
  const raw = store.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as GameState;
    if (parsed.schemaVersion !== 4) return null;
    if (!PHASES.includes(parsed.phase)) return null;
    if (!parsed.economy || typeof parsed.economy.goldCents !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}
