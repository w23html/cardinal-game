import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GameController } from "./GameController";
import { assembleConfigs } from "../data/loadConfig";
import type { BlackjackFile, EndingsFile, GameFile, ItemsFile, StocksFile, WorkFile } from "../data/schemas";
import { applyCents } from "../core/economy/EconomyService";
import { memoryStore } from "../core/state/save";
import { createGameState } from "../core/state/GameStore";
import { tellItem } from "../core/state/GameStore";
import type { ActionType, BlackjackStartExtra, MiniGame, MiniGameResult } from "../core/types";

function loadRaw() {
  const read = <T,>(name: string) =>
    JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf8")) as T;
  return assembleConfigs({
    game: read<GameFile>("game.json"),
    blackjack: read<BlackjackFile>("blackjack.json"),
    stocks: read<StocksFile>("stocks.json"),
    work: read<WorkFile>("work.json"),
    items: read<ItemsFile>("items.json"),
    endings: read<EndingsFile>("endings.json"),
  });
}

const host = {
  dataset: {} as DOMStringMap,
  addEventListener() {},
  removeEventListener() {},
} as unknown as HTMLElement;

function zeroHand(id: ActionType): MiniGame {
  return {
    id,
    start(config, _host, onResult) {
      const result: MiniGameResult =
        id === "blackjack"
          ? {
              gameId: "blackjack",
              difficulty: config.difficulty,
              outcome: "complete",
              deltaCents: 0,
              detail: {
                handsPlayed: 0,
                handsWon: 0,
                handsLost: 0,
                naturalBlackjacks: 0,
                tellUsed: true,
                winRate: 0.8,
                firstLossRefunded: false,
                refundTotalCents: 0,
                handLogs: [],
              },
              flags: { tellConsumed: true, earlyAbort: true },
            }
          : {
              gameId: "work",
              difficulty: config.difficulty,
              outcome: "complete",
              deltaCents: 0,
              detail: {
                spots: 0,
                found: 0,
                falsePositives: 0,
                maxMarks: 1,
                falseMarkPenalty: 1,
                fullCents: 0,
                paidCents: 0,
                baseCents: 0,
                perSpotCents: 0,
                hints: [],
              },
            };
      onResult(result);
      return { stop() {} };
    },
  };
}

describe("zero-hand casino visit", () => {
  const configs = loadRaw();

  it("returns to the schedule without charging 这一眼 or spending the action", () => {
    expect(configs.blackjack.fatigueAffectsWinRate.enabled).toBe(false);
    const game = new GameController(configs, (id) => zeroHand(id), memoryStore());
    game.newGame(3);
    game.acknowledgeSealReceipt();
    game.selectAction("work");
    game.selectDifficulty("standard");
    game.attachHost(host);
    game.acknowledgeSettlement();
    expect(game.snapshot.slot).toBe("night");
    expect(game.snapshot.dealerTellGranted).toBe(true);
    const gold = game.snapshot.economy.goldCents;
    const ap = game.snapshot.days[1].apRemaining;
    game.selectAction("blackjack");
    game.useDealerTell();
    expect(tellItem(game.snapshot).usesLeft).toBe(0);
    game.selectDifficulty("standard");
    game.attachHost(host);
    expect(game.snapshot.phase).toBe("schedule");
    expect(game.snapshot.economy.goldCents).toBe(gold);
    expect(game.snapshot.days[1].apRemaining).toBe(ap);
    expect(game.snapshot.days[1].casinoHandsLeft).toBe(5);
    expect(tellItem(game.snapshot).usesLeft).toBe(1);
    expect(tellItem(game.snapshot).pendingChargeCents).toBe(0);
    expect(game.snapshot.economy.ledger.some((entry) => entry.source === "item")).toBe(false);
  });

  it("counts a visit only after at least one hand, and then charges 这一眼", () => {
    const game = new GameController(
      configs,
      (id) =>
        id === "work"
          ? zeroHand("work")
          : {
              id: "blackjack",
              start(config, _host, onResult) {
                onResult({
                  gameId: "blackjack",
                  difficulty: config.difficulty,
                  outcome: "lose",
                  deltaCents: -100,
                  detail: {
                    handsPlayed: 1,
                    handsWon: 0,
                    handsLost: 1,
                    naturalBlackjacks: 0,
                    tellUsed: true,
                    winRate: 0.8,
                    firstLossRefunded: false,
                    refundTotalCents: 0,
                    handLogs: [],
                  },
                  flags: { tellConsumed: true, earlyAbort: false, countedAsVisit: true },
                });
                return { stop() {} };
              },
            },
      memoryStore(),
    );
    game.newGame(3);
    game.acknowledgeSealReceipt();
    game.selectAction("work");
    game.selectDifficulty("standard");
    game.attachHost(host);
    game.acknowledgeSettlement();
    game.selectAction("blackjack");
    game.useDealerTell();
    game.selectDifficulty("standard");
    game.attachHost(host);
    expect(game.snapshot.phase).toBe("action_settle");
    expect(game.snapshot.days[1].apRemaining).toBe(0);
    expect(game.snapshot.days[1].casinoHandsLeft).toBe(0);
    expect(tellItem(game.snapshot).usesLeft).toBe(0);
    expect(tellItem(game.snapshot).pendingChargeCents).toBe(0);
    expect(game.snapshot.economy.ledger.some((entry) => entry.source === "item")).toBe(true);
  });
});

describe("live win-rate clip", () => {
  it("uses blackjack.json clip instead of the hardcoded helper", () => {
    const configs = loadRaw();
    const narrowed = structuredClone(configs);
    narrowed.blackjack.clip = [0.05, 0.5];
    let seen = -1;
    const game = new GameController(
      narrowed,
      () => ({
        id: "blackjack",
        start(config, _host, onResult) {
          seen = (config.extra as BlackjackStartExtra).winRate;
          onResult({
            gameId: "blackjack",
            difficulty: config.difficulty,
            outcome: "complete",
            deltaCents: 0,
            detail: {
              handsPlayed: 0,
              handsWon: 0,
              handsLost: 0,
              naturalBlackjacks: 0,
              tellUsed: false,
              winRate: seen,
              firstLossRefunded: false,
              refundTotalCents: 0,
              handLogs: [],
            },
            flags: { earlyAbort: true },
          });
          return { stop() {} };
        },
      }),
      memoryStore(),
    );
    game.newGame(1);
    game.acknowledgeSealReceipt();
    game.selectAction("blackjack");
    game.selectDifficulty("standard");
    game.attachHost(host);
    expect(seen).toBeCloseTo(0.5, 5);
  });
});

describe("ledger rejects non-finite amounts", () => {
  it("does not write NaN into the balance", () => {
    const configs = loadRaw();
    const state = createGameState(configs.game, 1, 800);
    state.economy.goldCents = 300;
    const entry = applyCents(state, Number.NaN, "debug", "bad");
    expect(state.economy.goldCents).toBe(300);
    expect(Number.isFinite(entry.amountCents)).toBe(true);
    expect(Number.isFinite(entry.balanceAfterCents)).toBe(true);
  });
});
