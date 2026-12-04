import type { ActionType, MiniGame } from "../core/types";
import type { LoadedConfigs } from "../data/schemas";
import { createBlackjackGame } from "./blackjack/BlackjackGame";
import { createStockGame } from "./stock/StockGame";
import { createWorkGame } from "./work/WorkGame";

export function createRegistry(configs: LoadedConfigs): (id: ActionType) => MiniGame {
  const games: Record<ActionType, MiniGame> = {
    blackjack: createBlackjackGame(configs.blackjack),
    stock: createStockGame(configs.stocks),
    work: createWorkGame(configs.work, configs.fatigue),
  };
  return (id) => games[id];
}
