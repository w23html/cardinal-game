import type {
  Action,
  ActionType,
  BlackjackResultDetail,
  BlackjackStartExtra,
  Difficulty,
  GameCommands,
  GameState,
  MiniGame,
  MiniGameResult,
  MiniGameStartConfig,
  SkillBand,
  StockResultDetail,
  StockStartExtra,
  WorkResultDetail,
} from "../core/types";
import { resolveGuidedBetFraction } from "../core/types";
import { clipToRange } from "../minigames/blackjack/dealControl";
import { SimpleEventBus } from "../core/events/EventBus";
import { applyCents } from "../core/economy/EconomyService";
import { applyLodging } from "../core/economy/EconomyService";
import { judgeAfterD3 } from "../core/ending/EndingService";
import { armDealerTell, chargeDealerTell, grantDealerTell, releaseDealerTell } from "../core/items/ItemService";
import { casinoOpen, consumeActionPoint, openNextMorning } from "../core/schedule/ScheduleService";
import { createGameState, tellItem } from "../core/state/GameStore";
import { browserStore, clearSave, memoryStore, readSave, writeSave, type KeyValueStore } from "../core/state/save";
import type { LoadedConfigs } from "../data/schemas";
import { formatGold } from "../core/economy/money";

const CONTINUABLE = new Set<GameState["phase"]>(["seal_receipt", "schedule", "action_settle", "day_settle"]);

export class GameController implements GameCommands {
  readonly bus = new SimpleEventBus();
  readonly configs: LoadedConfigs;

  private state: GameState;
  private readonly kv: KeyValueStore;
  private readonly resolveGame: (id: ActionType) => MiniGame;
  private readonly listeners = new Set<() => void>();

  private pendingAction: ActionType | null = null;
  private activeConfig: MiniGameStartConfig | null = null;
  private tellArmed = false;
  private running = false;
  private resultApplied = false;
  private stopGame: (() => void) | undefined;
  private skillBand: SkillBand;

  /** Shown once on the night schedule after the gate grant. */
  banner: string | null = null;

  constructor(configs: LoadedConfigs, resolveGame: (id: ActionType) => MiniGame, kv?: KeyValueStore) {
    this.configs = configs;
    this.resolveGame = resolveGame;
    this.kv = kv ?? browserStore() ?? memoryStore();
    this.skillBand = configs.blackjack.livePlay.liveSkillBand;
    this.state = createGameState(configs.game, 0, this.tellPriceCents());
    this.state.phase = "title";
  }

  get snapshot(): GameState {
    return this.state;
  }

  get playSkill(): SkillBand {
    return this.skillBand;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  hasContinue(): boolean {
    const saved = readSave(this.kv);
    return !!saved && CONTINUABLE.has(saved.phase);
  }

  /** Debug only. Live play stays on the configured band (`normal`). */
  setSkillBand(band: SkillBand): void {
    this.skillBand = band;
    this.notify();
  }

  newGame(seed?: number): void {
    this.bus.emit("game:reset", { reason: "title" });
    this.beginRun(seed);
  }

  continueGame(): void {
    const saved = readSave(this.kv);
    if (!saved || !CONTINUABLE.has(saved.phase)) return;
    this.pendingAction = null;
    this.activeConfig = null;
    this.tellArmed = tellItem(saved).pendingChargeCents > 0;
    this.banner = null;
    this.running = false;
    this.state = saved;
    this.bus.emit("save:loaded", { atPhase: saved.phase });
    this.notify();
  }

  /**
   * Whole-chapter restart from D1 morning. Flags come from `chapterRestart`.
   * Status remains「暂定，待制作人确认」. This is not a save-load.
   */
  retryFromDay1(): void {
    const restart = this.configs.game.chapterRestart;
    if (!restart.inRunSaveOrRewrite) clearSave(this.kv);
    this.bus.emit("game:reset", { reason: "ending_retry" });
    // keepSubmittedLetter is false: nothing from the ended run is copied.
    // easyMode is false: no alternate morning schedule is unlocked.
    this.beginRun(undefined);
    if (restart.countsAsSaveLoad) {
      this.bus.emit("save:loaded", { atPhase: this.state.phase });
    }
  }

  /** D1 drawer. Costs no AP and no gold. */
  acknowledgeSealReceipt(): void {
    if (this.state.phase !== "seal_receipt") return;
    const beforeGold = this.state.economy.goldCents;
    const beforeAp = this.state.days[1].apRemaining;
    this.state.sealReceiptSeen = true;
    if (this.state.economy.goldCents !== beforeGold || this.state.days[1].apRemaining !== beforeAp) {
      throw new Error("交印回执不得改金币或行动点");
    }
    this.bus.emit("seal:acknowledged", { number: "三印·己巳·一七四" });
    this.bus.emit("day:started", { day: 1 });
    this.setPhase("schedule");
    this.persist();
  }

  /**
   * Back out of difficulty, or out of a minigame that never started a hand,
   * a position, or the ledger. No AP, no casino entry, no tell charge.
   */
  cancelSelection(): void {
    if (this.state.phase !== "difficulty" && this.state.phase !== "minigame") return;
    const from = this.state.phase === "difficulty" ? "difficulty" : "minigame_unplayed";
    this.abandonUnplayed(from);
  }

  private abandonUnplayed(from: "difficulty" | "minigame_unplayed"): void {
    releaseDealerTell(this.state, this.tellUses());
    this.tellArmed = false;
    this.pendingAction = null;
    this.activeConfig = null;
    this.running = false;
    this.bus.emit("selection:cancelled", { from });
    this.setPhase("schedule");
  }

  selectAction(type: ActionType): void {
    if (this.state.phase !== "schedule") return;
    const day = this.state.days[this.state.day];
    if (day.apRemaining <= 0) return;
    if (type === "blackjack" && !casinoOpen(this.state)) return;
    this.banner = null;
    const action: Action = {
      id: `${type}-d${this.state.day}-${this.state.slot}-${this.state.economy.ledger.length}`,
      type,
      day: this.state.day,
      slot: this.state.slot,
      difficulty: "standard",
      apCost: 1,
    };
    this.pendingAction = type;
    this.state.lastAction = action;
    this.bus.emit("action:selected", { action });
    this.setPhase("difficulty");
  }

  selectDifficulty(difficulty: Difficulty): void {
    if (this.state.phase !== "difficulty" || !this.pendingAction) return;
    if (this.state.lastAction) this.state.lastAction.difficulty = difficulty;
    this.bus.emit("difficulty:selected", { actionType: this.pendingAction, difficulty });
    this.activeConfig = this.buildStartConfig(this.pendingAction, difficulty);
    this.bus.emit("minigame:started", { config: this.activeConfig });
    this.resultApplied = false;
    this.running = false;
    this.setPhase("minigame");
  }

  useDealerTell(): void {
    const phase = this.state.phase;
    const choosingBlackjack = phase === "difficulty" && this.pendingAction === "blackjack";
    const playingBlackjack = phase === "minigame" && this.activeConfig?.gameId === "blackjack";
    if (!choosingBlackjack && !playingBlackjack) return;
    if (playingBlackjack) {
      const extra = this.activeConfig!.extra as BlackjackStartExtra;
      if (extra.tellActive) return;
    }
    if (!this.tellArmed) {
      if (!armDealerTell(this.state)) return;
      this.tellArmed = true;
      this.bus.emit("item:used", {
        itemId: "dealer_tell",
        day: this.state.day,
        slot: this.state.slot,
      });
    }
    this.patchTellExtra();
    this.notify();
  }

  acknowledgeSettlement(): void {
    const phase = this.state.phase;
    if (phase === "action_settle") {
      if (this.state.days[this.state.day].apRemaining > 0) {
        this.setPhase("schedule");
        this.persist();
      } else {
        this.beginDaySettle();
      }
      return;
    }
    if (phase === "day_settle") {
      if (this.state.day < 3) {
        const next = openNextMorning(this.state, this.configs.game);
        this.bus.emit("day:started", { day: next });
        this.setPhase("schedule");
        this.persist();
      } else {
        this.setPhase("ending");
        this.persist();
      }
    }
  }

  attachHost(host: HTMLElement): void {
    if (this.state.phase !== "minigame" || !this.activeConfig || this.running) return;
    this.running = true;
    this.resultApplied = false;
    if (host.dataset) {
      host.dataset.seed = String(this.state.seed);
      host.dataset.draw = String(this.state.economy.ledger.length);
    }
    const onTell = () => this.useDealerTell();
    host.addEventListener("request-dealer-tell", onTell);
    const game = this.resolveGame(this.activeConfig.gameId);
    const handle = game.start(this.activeConfig, host, (result) => {
      if (this.resultApplied) return;
      this.resultApplied = true;
      this.running = false;
      this.applyResult(result);
    });
    this.stopGame = () => {
      host.removeEventListener("request-dealer-tell", onTell);
      handle.stop();
    };
  }

  detachHost(): void {
    this.stopGame?.();
    this.stopGame = undefined;
    this.running = false;
  }

  private beginRun(seed?: number): void {
    const nextSeed = seed ?? Math.floor(Math.random() * 0x7fffffff) + 1;
    const fresh = createGameState(this.configs.game, nextSeed, this.tellPriceCents());
    this.state = fresh;
    this.pendingAction = null;
    this.activeConfig = null;
    this.tellArmed = false;
    this.banner = null;
    this.running = false;
    this.resultApplied = false;
    applyCents(this.state, this.configs.game.startGoldCents, "boot", "开局随身", "boot");
    this.bus.emit("game:started", { seed: nextSeed });
    this.bus.emit("economy:changed", { entry: this.state.economy.ledger[0] });
    this.setPhase("seal_receipt");
    this.persist();
  }

  private buildStartConfig(type: ActionType, difficulty: Difficulty): MiniGameStartConfig {
    const base = {
      gameId: type,
      difficulty,
      day: this.state.day,
      slot: this.state.slot,
      skillBand: this.skillBand,
      goldCents: this.state.economy.goldCents,
      fatigueTier: this.state.fatigue.tier,
    };
    if (type === "blackjack") return { ...base, extra: this.blackjackExtra(difficulty) };
    if (type === "stock") {
      const extra: StockStartExtra = { clueFound: this.state.clueFound, holdings: [] };
      return { ...base, extra };
    }
    return { ...base, extra: {} };
  }

  private blackjackExtra(difficulty: Difficulty): BlackjackStartExtra {
    const bj = this.configs.blackjack;
    const effect = bj.dealerTellEffect;
    const tellActive = this.tellArmed;
    const bonus = tellActive ? effect.winRateBonus : 0;
    const day = this.state.day;
    const capGold = bj.tableRules.betCapEffectiveByDiff[difficulty][day - 1];
    return {
      handsLeftToday: this.state.days[day].casinoHandsLeft,
      tellActive,
      minBetCents: bj.tableRules.minBet * 100,
      betCapCents: capGold * 100,
      guidedBetFraction: resolveGuidedBetFraction(
        this.state.economy.goldCents,
        bj.tableRules.guidedBetFraction,
      ),
      newbieProtectionApplies:
        bj.tableRules.newbieProtection.enabled && bj.tableRules.newbieProtection.days.includes(day),
      tellWinRateBonus: bonus,
      tellRefundFirstLoss: tellActive ? effect.refundFirstLoss : false,
      winRate: this.liveWinRate(difficulty, tellActive),
    };
  }

  private patchTellExtra(): void {
    if (!this.activeConfig || this.activeConfig.gameId !== "blackjack") return;
    const extra = this.activeConfig.extra as BlackjackStartExtra;
    const bj = this.configs.blackjack;
    extra.tellActive = true;
    extra.tellWinRateBonus = bj.dealerTellEffect.winRateBonus;
    extra.tellRefundFirstLoss = bj.dealerTellEffect.refundFirstLoss;
    extra.winRate = this.liveWinRate(this.activeConfig.difficulty, true);
  }

  /**
   * Live p is skill + difficulty + tell, clipped from blackjack.json.
   * Fatigue accuracy_pp is not included. fatigueAffectsWinRate is decided false.
   */
  private liveWinRate(difficulty: Difficulty, tellActive: boolean): number {
    const bj = this.configs.blackjack;
    const bonus = tellActive ? bj.dealerTellEffect.winRateBonus : 0;
    const raw = bj.skillBaseWinRate[this.skillBand] + bj.difficulty[difficulty].winRateDelta + bonus;
    return clipToRange(raw, bj.clip);
  }

  private applyResult(result: MiniGameResult): void {
    const state = this.state;
    if (this.isUnplayedExit(result)) {
      state.lastResult = result;
      this.bus.emit("minigame:finished", { result });
      this.abandonUnplayed("minigame_unplayed");
      return;
    }
    const mark = state.economy.ledger.length;
    state.lastResult = result;
    this.bus.emit("minigame:finished", { result });

    if (result.gameId === "blackjack") {
      const detail = result.detail as BlackjackResultDetail;
      const refund = detail.refundTotalCents;
      applyCents(state, result.deltaCents - refund, "blackjack", blackjackNote(detail), state.slot);
      if (refund > 0) {
        applyCents(state, refund, "blackjack_refund", "本场第一次输退回本金（待制作人确认）", state.slot);
      }
    } else if (result.gameId === "stock") {
      const detail = result.detail as StockResultDetail;
      const stockName = detail.usedClueStock
        ? "澜羽托运"
        : detail.stockId === "northreef_shipping"
          ? "北矶航业"
          : detail.stockId === "goldport_appraisal"
            ? "金港公估"
            : "未开仓";
      const stockNote = detail.ticks === 0 ? "未开仓" : stockName;
      applyCents(state, result.deltaCents, "stock", stockNote, state.slot);
    } else {
      const detail = result.detail as WorkResultDetail;
      applyCents(
        state,
        result.deltaCents,
        "work",
        `找出 ${detail.found}/${detail.spots}`,
        state.slot,
      );
    }

    if (result.flags?.tellConsumed) {
      const charged = chargeDealerTell(state);
      this.tellArmed = false;
      this.bus.emit("item:charged", { itemId: "dealer_tell", chargedCents: charged });
    }
    if (result.flags?.clueDiscovered) {
      state.clueFound = true;
      this.bus.emit("stock:discovered", { stockId: "lanyu_forwarding" });
    }
    this.emitLedgerSince(mark);

    const actionDay = state.day;
    const actionSlot = state.slot;
    const ap = consumeActionPoint(state, result.gameId);
    this.bus.emit("ap:consumed", {
      day: actionDay,
      slot: actionSlot,
      actionType: result.gameId,
      remaining: ap.remaining,
    });
    if (ap.enteredNight) {
      const granted = grantDealerTell(state, this.tellUses());
      if (granted?.fresh) {
        const npc = this.configs.shenQiu;
        this.banner = `${npc.name}（${npc.alias}）在赌场门口把「这一眼」按进你手里。先用后扣，不占行动点，现在不收钱。`;
        this.bus.emit("item:granted", { itemId: "dealer_tell", reason: "d1_night_gate" });
      }
    }
    this.pendingAction = null;
    this.activeConfig = null;
    this.setPhase("action_settle");
    this.persist();
  }

  private beginDaySettle(): void {
    const state = this.state;
    const mark = state.economy.ledger.length;
    const lodge = applyLodging(
      state,
      this.configs.game.lodgeCostCents,
      this.configs.game.sleepPlace,
      this.configs.fatigueEnabled,
    );
    this.bus.emit("day:ended", {
      day: state.day,
      goldCents: state.economy.goldCents,
      sleptInHall: lodge.sleptInHall,
    });
    if (state.day === 3) {
      const bundle = this.configs.evidenceBundle;
      const ending = judgeAfterD3(state, {
        thresholdCents: this.configs.game.thresholdGoldCents,
        bundleCents: this.configs.game.demoEvidenceBundleCents,
        bundleLabel: bundle.label,
        bundleNote: bundle.note,
        endings: this.configs.endings,
      });
      this.bus.emit("ending:triggered", { ending });
    }
    this.emitLedgerSince(mark);
    this.setPhase("day_settle");
    this.persist();
  }

  /** 0 hands, no stock position, or the ledger never started. Same as cancelSelection. */
  private isUnplayedExit(result: MiniGameResult): boolean {
    if (result.flags?.earlyAbort) return true;
    if (result.gameId !== "blackjack") return false;
    const detail = result.detail as BlackjackResultDetail;
    return detail.handsPlayed < 1 || result.flags?.countedAsVisit === false;
  }

  private emitLedgerSince(mark: number): void {
    for (let i = mark; i < this.state.economy.ledger.length; i++) {
      this.bus.emit("economy:changed", { entry: this.state.economy.ledger[i] });
    }
  }

  private persist(): void {
    if (this.state.phase === "title" || this.state.phase === "minigame" || this.state.phase === "difficulty") {
      return;
    }
    writeSave(this.kv, this.state);
    this.bus.emit("save:requested", { slot: "auto" });
  }

  private setPhase(to: GameState["phase"]): void {
    const from = this.state.phase;
    this.state.phase = to;
    if (from !== to) this.bus.emit("phase:changed", { from, to });
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }

  private tellPriceCents(): number {
    return Math.round(this.configs.items.items[0].price * 100);
  }

  private tellUses(): number {
    return this.configs.items.items[0].usesPerRun;
  }
}

function blackjackNote(detail: BlackjackResultDetail): string {
  return `${detail.handsWon} 胜 ${detail.handsLost} 负`;
}

export function describeGold(cents: number): string {
  return `${formatGold(cents)} 金`;
}
