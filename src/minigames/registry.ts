import type { ActionType, MiniGame } from "../core/types";
import type { LoadedConfigs } from "../data/schemas";
import { createStubGame } from "./stubGame";
import { createWorkGame } from "./work/WorkGame";

/** Work is live. Blackjack and stocks stay stubs until their milestones. */
export function createRegistry(configs: LoadedConfigs): (id: ActionType) => MiniGame {
  const games: Record<ActionType, MiniGame> = {
    blackjack: createStubGame("blackjack"),
    stock: createStubGame("stock"),
    work: createWorkGame(configs.work, configs.fatigue),
  };
  return (id) => games[id];
}
