import type { GameConfig } from "../core/types";
import { goldToCents } from "../core/economy/money";
import {
  DEMO_RUNTIME_FILES,
  type BlackjackFile,
  type EndingsFile,
  type GameFile,
  type ItemsFile,
  type LoadedConfigs,
  type StocksFile,
  type WorkFile,
} from "./schemas";

async function fetchJson<T>(file: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${file}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`无法读取 ${file}（${res.status}）`);
  return res.json() as Promise<T>;
}

export function assembleConfigs(raw: {
  game: GameFile;
  blackjack: BlackjackFile;
  stocks: StocksFile;
  work: WorkFile;
  items: ItemsFile;
  endings: EndingsFile;
}): LoadedConfigs {
  const gameFile = raw.game;
  const game: GameConfig = {
    paramsVersion: "v0.3.7",
    alignedStory: gameFile.alignedStory,
    officeName: gameFile.officeName,
    heroName: gameFile.heroName,
    startGoldCents: goldToCents(gameFile.startGold),
    thresholdGoldCents: goldToCents(gameFile.thresholdGold),
    days: gameFile.days,
    apPerDay: gameFile.apPerDay,
    lodgeCostCents: goldToCents(gameFile.lodgeCost),
    sleepPlace: gameFile.sleepPlace,
    maxCasinoHandsPerDay: gameFile.maxCasinoHandsPerDay,
    stockTicksPerVisit: gameFile.stockTicksPerVisit,
    allowDeposit: gameFile.allowDeposit,
    allowPawn: gameFile.allowPawn,
    sealReceipt: {
      status: gameFile.sealReceipt.status,
      number: gameFile.sealReceipt.number,
      requiredScene: gameFile.sealReceipt.requiredScene,
      optionalScene: gameFile.sealReceipt.optionalScene,
      firstReadAs: gameFile.sealReceipt.firstReadAs,
      afterBoxOpens: gameFile.sealReceipt.afterBoxOpens,
      mustNot: gameFile.sealReceipt.mustNot,
    },
    chapterRestart: {
      status: gameFile.chapterRestart.status,
      rule: gameFile.chapterRestart.rule,
      inRunSaveOrRewrite: gameFile.chapterRestart.inRunSaveOrRewrite,
      countsAsSaveLoad: gameFile.chapterRestart.countsAsSaveLoad,
      keepSubmittedLetter: gameFile.chapterRestart.keepSubmittedLetter,
      easyMode: gameFile.chapterRestart.easyMode,
    },
    demoEvidenceBundleCents: goldToCents(gameFile.demoEvidenceBundle.gold),
  };

  return {
    game,
    fatigue: gameFile.fatigue,
    fatigueEnabled: gameFile.fatigueEnabled,
    actions: gameFile.actions,
    evidenceBundle: gameFile.demoEvidenceBundle,
    evidenceDisplayNames: gameFile.evidenceDisplayNames,
    sealDemoNote: gameFile.sealReceipt.demoNote,
    chapterRestartNote: gameFile.chapterRestart.note,
    shenQiu: gameFile.npc_shen_qiu,
    blackjack: raw.blackjack,
    stocks: raw.stocks,
    work: raw.work,
    items: raw.items,
    endings: raw.endings,
    runtimeFiles: [...DEMO_RUNTIME_FILES],
  };
}

/** Demo milestone loader. Does not fetch setup.json. */
export async function loadConfigs(): Promise<LoadedConfigs> {
  const [game, blackjack, stocks, work, items, endings] = await Promise.all([
    fetchJson<GameFile>("game.json"),
    fetchJson<BlackjackFile>("blackjack.json"),
    fetchJson<StocksFile>("stocks.json"),
    fetchJson<WorkFile>("work.json"),
    fetchJson<ItemsFile>("items.json"),
    fetchJson<EndingsFile>("endings.json"),
  ]);
  return assembleConfigs({ game, blackjack, stocks, work, items, endings });
}
