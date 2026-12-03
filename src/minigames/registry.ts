import type { ActionType, MiniGame } from "../core/types";
import type { LoadedConfigs } from "../data/schemas";
import { createStubGame } from "./stubGame";

/** Milestone 1: every action is a stub. Later milestones replace entries. */
export function createRegistry(_configs: LoadedConfigs): (id: ActionType) => MiniGame {
  const games: Record<ActionType, MiniGame> = {
    blackjack: createStubGame("blackjack"),
    stock: createStubGame("stock"),
    work: createStubGame("work"),
  };
  return (id) => games[id];
}
