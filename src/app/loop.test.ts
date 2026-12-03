import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GameController } from "./GameController";
import { assembleConfigs } from "../data/loadConfig";
import { DEMO_RUNTIME_FILES, type BlackjackFile, type EndingsFile, type GameFile, type ItemsFile, type StocksFile, type WorkFile } from "../data/schemas";
import { memoryStore } from "../core/state/save";
import type { ActionType, MiniGame, MiniGameResult, WorkResultDetail } from "../core/types";
import { applyLodging } from "../core/economy/EconomyService";
import { judgeAfterD3 } from "../core/ending/EndingService";
import { createGameState } from "../core/state/GameStore";

function loadRaw() {
  const read = <T,>(name: string) => JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), "utf8")) as T;
  return assembleConfigs({
    game: read<GameFile>("game.json"),
    blackjack: read<BlackjackFile>("blackjack.json"),
    stocks: read<StocksFile>("stocks.json"),
    work: read<WorkFile>("work.json"),
    items: read<ItemsFile>("items.json"),
    endings: read<EndingsFile>("endings.json"),
  });
}

function workDetail(): WorkResultDetail {
  return {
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
  };
}

function scripted(deltaCents: number): (id: ActionType) => MiniGame {
  return (id) => ({
    id,
    start(config, _host, onResult) {
      const result: MiniGameResult = {
        gameId: id,
        difficulty: config.difficulty,
        outcome: "complete",
        deltaCents,
        detail: id === "work" ? workDetail() : id === "stock"
          ? { stockId: "goldport_appraisal", ticks: 0, startPositionCents: 0, endPositionCents: 0, usedClueStock: false, discoveredThisVisit: false }
          : { handsPlayed: 1, handsWon: 0, handsLost: 1, naturalBlackjacks: 0, tellUsed: false, winRate: 0, firstLossRefunded: false, refundTotalCents: 0, handLogs: [] },
        flags: { earlyAbort: false },
      };
      onResult(result);
      return { stop() {} };
    },
  });
}

const host = {
  dataset: {},
  addEventListener() {},
  removeEventListener() {},
} as unknown as HTMLElement;

function playAction(game: GameController, type: ActionType, difficulty: "easy" | "standard" | "hard" = "standard") {
  game.selectAction(type);
  game.selectDifficulty(difficulty);
  game.attachHost(host);
  game.acknowledgeSettlement();
}

describe("milestone 1 loop", () => {
  const configs = loadRaw();

  it("does not fetch setup.json", () => {
    expect(configs.runtimeFiles).toEqual([...DEMO_RUNTIME_FILES]);
    expect(configs.runtimeFiles).not.toContain("setup.json");
    const setup = JSON.parse(readFileSync(new URL("../../public/data/setup.json", import.meta.url), "utf8")) as {
      notInDemoMilestones: boolean;
      allowLoadAfterSetupFail: boolean;
    };
    expect(setup.notInDemoMilestones).toBe(true);
    expect(setup.allowLoadAfterSetupFail).toBe(false);
  });

  it("starts at 3 gold under the office name and requires the seal before the schedule", () => {
    const kv = memoryStore();
    const game = new GameController(configs, scripted(0), kv);
    expect(configs.game.officeName).toBe("月鉴事务所");
    expect(configs.game.startGoldCents).toBe(300);
    game.newGame(7);
    expect(game.snapshot.phase).toBe("seal_receipt");
    expect(game.snapshot.economy.goldCents).toBe(300);
    expect(game.snapshot.sealReceiptSeen).toBe(false);
    expect(game.snapshot.days[1].apRemaining).toBe(2);
    const gold = game.snapshot.economy.goldCents;
    game.acknowledgeSealReceipt();
    expect(game.snapshot.phase).toBe("schedule");
    expect(game.snapshot.sealReceiptSeen).toBe(true);
    expect(game.snapshot.economy.goldCents).toBe(gold);
    expect(game.snapshot.days[1].apRemaining).toBe(2);
    expect(configs.game.sealReceipt.number).toBe("三印·己巳·一七四");
  });

  it("a zero-income run fails after lodging and the 25-gold bundle, then restarts the chapter", () => {
    const kv = memoryStore();
    const seen: string[] = [];
    const game = new GameController(configs, scripted(0), kv);
    game.bus.on("save:loaded", () => seen.push("loaded"));
    game.bus.on("game:reset", (payload) => seen.push(payload.reason));
    game.newGame(11);
    game.acknowledgeSealReceipt();
    for (let day = 0; day < 3; day++) {
      playAction(game, "work");
      expect(game.snapshot.dealerTellGranted).toBe(true);
      expect(game.snapshot.phase).toBe("schedule");
      expect(game.snapshot.slot).toBe("night");
      playAction(game, "stock");
      if (day < 2) game.acknowledgeSettlement();
    }
    expect(game.snapshot.phase).toBe("day_settle");
    expect(game.snapshot.economy.goldCents).toBe(0);
    expect(game.snapshot.fatigue.tier).toBe(2);
    expect(game.snapshot.days[3].sleptInHall).toBe(true);
    game.acknowledgeSettlement();
    expect(game.snapshot.phase).toBe("ending");
    expect(game.snapshot.ending?.id).toBe("fail_threshold");
    expect(game.snapshot.ending?.passed).toBe(false);
    expect(game.snapshot.ending?.body).not.toContain("三印");
    expect(game.snapshot.ending?.title).toBe("真相的价钱被人付过了");

    game.retryFromDay1();
    expect(seen).not.toContain("loaded");
    expect(seen).toContain("ending_retry");
    expect(game.snapshot.phase).toBe("seal_receipt");
    expect(game.snapshot.day).toBe(1);
    expect(game.snapshot.economy.goldCents).toBe(300);
    expect(game.snapshot.sealReceiptSeen).toBe(false);
    expect(game.snapshot.clueFound).toBe(false);
    expect(configs.game.chapterRestart.status).toBe("暂定，待制作人确认");
    expect(configs.game.chapterRestart.easyMode).toBe(false);
    expect(configs.game.chapterRestart.inRunSaveOrRewrite).toBe(false);
    expect(configs.game.chapterRestart.countsAsSaveLoad).toBe(false);
  });

  it("reaches the success ending when the balance clears 100 after the bundle", () => {
    const game = new GameController(configs, scripted(5000), memoryStore());
    game.newGame(3);
    game.acknowledgeSealReceipt();
    for (let day = 0; day < 3; day++) {
      playAction(game, "work");
      playAction(game, "stock");
      if (day < 2) game.acknowledgeSettlement();
    }
    game.acknowledgeSettlement();
    expect(game.snapshot.ending?.id).toBe("success_threshold");
    expect(game.snapshot.ending?.passed).toBe(true);
    expect(game.snapshot.economy.goldCents).toBeGreaterThanOrEqual(10000);
  });

  it("disables the casino after one visit and still allows work at night", () => {
    const game = new GameController(configs, scripted(0), memoryStore());
    game.newGame(5);
    game.acknowledgeSealReceipt();
    playAction(game, "blackjack");
    expect(game.snapshot.days[1].casinoHandsLeft).toBe(0);
    expect(game.snapshot.slot).toBe("night");
    const phase = game.snapshot.phase;
    game.selectAction("blackjack");
    expect(game.snapshot.phase).toBe(phase);
    game.selectAction("work");
    expect(game.snapshot.phase).toBe("difficulty");
  });

  it("does not end the run when gold hits zero before day 3", () => {
    const state = createGameState(configs.game, 1, 800);
    state.day = 2;
    state.slot = "night";
    state.phase = "day_settle";
    state.economy.goldCents = 100;
    const lodge = applyLodging(state, configs.game.lodgeCostCents, configs.game.sleepPlace, true);
    expect(lodge.sleptInHall).toBe(true);
    expect(state.economy.goldCents).toBe(0);
    expect(state.phase).toBe("day_settle");
    expect(state.ending).toBeNull();
  });

  it("judges only after lodging and the evidence bundle", () => {
    const pass = createGameState(configs.game, 1, 800);
    pass.day = 3;
    pass.economy.goldCents = 12700;
    applyLodging(pass, 200, configs.game.sleepPlace, true);
    const ok = judgeAfterD3(pass, {
      thresholdCents: 10000,
      bundleCents: 2500,
      bundleLabel: configs.evidenceBundle.label,
      bundleNote: configs.evidenceBundle.note,
      endings: configs.endings,
    });
    expect(pass.economy.goldCents).toBe(10000);
    expect(ok.passed).toBe(true);

    const fail = createGameState(configs.game, 2, 800);
    fail.day = 3;
    fail.economy.goldCents = 12699;
    applyLodging(fail, 200, configs.game.sleepPlace, true);
    const no = judgeAfterD3(fail, {
      thresholdCents: 10000,
      bundleCents: 2500,
      bundleLabel: configs.evidenceBundle.label,
      bundleNote: configs.evidenceBundle.note,
      endings: configs.endings,
    });
    expect(no.passed).toBe(false);
    expect(fail.economy.goldCents).toBe(9999);
  });

  it("pays lodging in full at 2 gold and clears fatigue", () => {
    const state = createGameState(configs.game, 1, 800);
    state.fatigue = { streak: 2, tier: 2 };
    state.economy.goldCents = 250;
    const lodge = applyLodging(state, 200, configs.game.sleepPlace, true);
    expect(lodge.paid).toBe(true);
    expect(state.economy.goldCents).toBe(50);
    expect(state.fatigue.tier).toBe(0);
    expect(state.days[1].sleptInHall).toBe(false);
  });
});
