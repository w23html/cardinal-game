import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GameController } from "./GameController";
import { assembleConfigs } from "../data/loadConfig";
import type { BlackjackFile, EndingsFile, GameFile, ItemsFile, StocksFile, WorkFile } from "../data/schemas";
import { memoryStore } from "../core/state/save";
import { mulberry32 } from "../core/rng";
import type { ActionType, MiniGame, MiniGameResult, WorkResultDetail } from "../core/types";
import { BlackjackSession } from "../minigames/blackjack/session";
import { buildLedger } from "../minigames/work/puzzle";
import { scoreWork } from "../minigames/work/scoring";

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

function advisedBlackjack(seed: number): MiniGame {
  return {
    id: "blackjack",
    start(config, _host, onResult) {
      const session = new BlackjackSession(
        config,
        mulberry32(seed + config.day * 20 + (config.slot === "night" ? 1 : 0)),
        0.08,
      );
      let guard = 0;
      while (session.snapshot().phase !== "over" && guard < 80) {
        const phase = session.snapshot().phase;
        if (phase === "bet") session.placeBet(session.recommended());
        else if (phase === "play") session.followAdviceOnce();
        else session.nextHand();
        guard += 1;
      }
      onResult(session.result());
      return { stop() {} };
    },
  };
}

function emptyWork(configs: ReturnType<typeof loadRaw>): MiniGame {
  return {
    id: "work",
    start(config, _host, onResult) {
      const diff = configs.work.difficulty[config.difficulty];
      const rows = buildLedger(config.day, diff.spotsByDay[config.day - 1]);
      const score = scoreWork({
        rows,
        selectedIds: new Set(rows.filter((row) => row.isError).map((row) => row.id)),
        day: config.day,
        baseGold: diff.base,
        perSpotGold: diff.perSpot,
        fatigueTier: config.fatigueTier,
        wageMulTier1: configs.fatigue.tier1.wageMul,
        wageMulTier2: configs.fatigue.tier2.wageMul,
        fatigueWageMulApplies: configs.work.fatigueWageMulApplies,
        falseMarkPenalty: configs.work.falseMarkPenalty,
        hintAt2: configs.work.d1Hints.hintAt2,
        hintAt3: configs.work.d1Hints.hintAt3,
      });
      const detail: WorkResultDetail = {
        spots: score.spots,
        found: score.found,
        falsePositives: score.falsePositives,
        maxMarks: score.maxMarks,
        falseMarkPenalty: score.falseMarkPenalty,
        fullCents: score.fullCents,
        paidCents: score.paidCents,
        baseCents: score.baseCents,
        perSpotCents: score.perSpotCents,
        hints: score.hints,
      };
      const result: MiniGameResult = {
        gameId: "work",
        difficulty: config.difficulty,
        outcome: "complete",
        deltaCents: score.deltaCents,
        detail,
      };
      onResult(result);
      return { stop() {} };
    },
  };
}

function play(game: GameController, type: ActionType, tell = false) {
  game.selectAction(type);
  if (tell) game.useDealerTell();
  game.selectDifficulty("standard");
  game.attachHost(host);
  game.acknowledgeSettlement();
}

function finishThreeDays(game: GameController, night: ActionType, tellOnDay3Casino: boolean) {
  for (let day = 1; day <= 3; day++) {
    play(game, "blackjack", tellOnDay3Casino && day === 3);
    play(game, night);
    if (day < 3) game.acknowledgeSettlement();
  }
  game.acknowledgeSettlement();
}

describe("full routes", () => {
  const configs = loadRaw();

  it("can clear 100 gold with one advised casino visit per day plus base wages", () => {
    const passed: number[] = [];
    for (const seed of [1, 2, 3, 4, 5, 7, 8, 9]) {
      const game = new GameController(
        configs,
        (id) => (id === "blackjack" ? advisedBlackjack(seed) : emptyWork(configs)),
        memoryStore(),
      );
      game.newGame(seed);
      game.acknowledgeSealReceipt();
      finishThreeDays(game, "work", true);
      if (game.snapshot.ending?.passed) passed.push(game.snapshot.ending.finalGoldCents);
      expect(game.snapshot.dealerTellGranted).toBe(true);
      expect(game.snapshot.days[1].casinoHandsLeft).toBe(0);
    }
    expect(passed.length).toBeGreaterThan(0);
  });

  it("fails the line on base wages alone", () => {
    const game = new GameController(configs, () => emptyWork(configs), memoryStore());
    game.newGame(4);
    game.acknowledgeSealReceipt();
    for (let day = 1; day <= 3; day++) {
      play(game, "work");
      play(game, "work");
      if (day < 3) game.acknowledgeSettlement();
    }
    game.acknowledgeSettlement();
    expect(game.snapshot.ending?.id).toBe("fail_threshold");
    expect(game.snapshot.ending?.body.includes("三印")).toBe(false);
  });
});
