import type { ActionType, MiniGame, MiniGameResult, MiniGameStartConfig } from "../core/types";

function detailFor(id: ActionType, config: MiniGameStartConfig): MiniGameResult["detail"] {
  if (id === "blackjack") {
    const extra = config.extra as { winRate?: number };
    return {
      handsPlayed: 0,
      handsWon: 0,
      handsLost: 0,
      naturalBlackjacks: 0,
      tellUsed: false,
      winRate: extra.winRate ?? 0,
      firstLossRefunded: false,
      refundTotalCents: 0,
      handLogs: [],
    };
  }
  if (id === "stock") {
    return {
      stockId: "goldport_appraisal",
      ticks: 0,
      startPositionCents: 0,
      endPositionCents: 0,
      usedClueStock: false,
      discoveredThisVisit: false,
    };
  }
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

const LABELS: Record<ActionType, string> = {
  blackjack: "赌场 21 点",
  stock: "交易所炒股",
  work: "账房查错账",
};

/**
 * Milestone-1 stand-in. Returns a zero-delta MiniGameResult and never touches gold.
 * Replaced per minigame in later milestones.
 */
export function createStubGame(id: ActionType): MiniGame {
  return {
    id,
    start(config, host, onResult) {
      const result: MiniGameResult = {
        gameId: id,
        difficulty: config.difficulty,
        outcome: "complete",
        deltaCents: 0,
        detail: detailFor(id, config),
        flags: { earlyAbort: true },
      };
      const auto = (host as HTMLElement & { dataset?: DOMStringMap }).dataset?.auto;
      if (auto === "1") {
        onResult(result);
        return { stop() {} };
      }
      host.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "stub-game";
      const title = document.createElement("h2");
      title.textContent = LABELS[id];
      const note = document.createElement("p");
      note.textContent = "这一步先把日程跑通。结算时不进出金币。";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "结束并返回";
      const finish = () => onResult(result);
      button.addEventListener("click", finish);
      wrap.append(title, note, button);
      host.append(wrap);
      return {
        stop() {
          button.removeEventListener("click", finish);
          host.innerHTML = "";
        },
      };
    },
  };
}
