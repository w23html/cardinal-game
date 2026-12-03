import type { ActionType, MiniGame } from "../core/types";
import type { LoadedConfigs } from "../data/schemas";
import { createBlackjackGame } from "./blackjack/BlackjackGame";
import { createStubGame } from "./stubGame";
import { createWorkGame } from "./work/WorkGame";

/** Stocks stay a stub until the last milestone. */
export function createRegistry(configs: LoadedConfigs): (id: ActionType) => MiniGame {
  const games: Record<ActionType, MiniGame> = {
    blackjack: createBlackjackGame(configs.blackjack),
    stock: createStubGame("stock"),
    work: createWorkGame(configs.work, configs.fatigue),
  };
  return (id) => games[id];
}
