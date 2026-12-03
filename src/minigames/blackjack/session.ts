import {
  recommendedBetCents,
  type BlackjackResultDetail,
  type BlackjackStartExtra,
  type MiniGameResult,
  type MiniGameStartConfig,
} from "../../core/types";
import {
  adviceHit,
  buildShoe,
  clampBetCents,
  handValue,
  rollHand,
  settleMoney,
  type PlayingCard,
  type Shoe,
} from "./dealControl";

export type ShoeDeal = (rolled: "win" | "lose", natural: boolean, rng: () => number) => Shoe;

export interface SessionOptions {
  pushRedealLimit?: number;
  clip?: readonly [number, number];
  deal?: ShoeDeal;
}

export interface TableSnapshot {
  phase: "bet" | "play" | "reveal" | "over";
  playerCards: PlayingCard[];
  dealerCards: Array<PlayingCard | null>;
  playerTotal: number;
  dealerTotal: number | null;
  advice: "hit" | "stand" | null;
  message: string;
  debug: string;
  sessionGoldCents: number;
  handsDone: number;
  maxHands: number;
  minBetCents: number;
  capCents: number;
  recommendedCents: number;
  canDeal: boolean;
  tellActive: boolean;
  winRate: number;
}

interface OpenHand {
  rolled: "win" | "lose";
  naturalIntent: boolean;
  betCents: number;
  player: PlayingCard[];
  dealerUp: PlayingCard;
  dealerHole: PlayingCard;
  pile: PlayingCard[];
  followed: boolean;
  shownDealer: PlayingCard[];
}

export class BlackjackSession {
  private readonly extra: BlackjackStartExtra;
  private readonly naturalRate: number;
  private readonly startGold: number;
  private readonly pushRedealLimit: number;
  private readonly clip: readonly [number, number];
  private readonly deal: ShoeDeal;
  private sessionGold: number;
  private handsDone = 0;
  private firstLossUsed = false;
  private refundTotal = 0;
  private pushStreak = 0;
  private logs: BlackjackResultDetail["handLogs"] = [];
  private open: OpenHand | null = null;
  private phase: TableSnapshot["phase"] = "bet";
  private message = "下注。推荐比例只是建议，注码可以自己改。";
  private debug = "";
  private finished: MiniGameResult | null = null;

  constructor(
    private readonly config: MiniGameStartConfig,
    private readonly rng: () => number,
    naturalAmongWins: number,
    options: SessionOptions = {},
  ) {
    this.extra = config.extra as BlackjackStartExtra;
    this.naturalRate = naturalAmongWins;
    this.pushRedealLimit = options.pushRedealLimit ?? 8;
    this.clip = options.clip ?? [0.05, 0.97];
    this.deal = options.deal ?? buildShoe;
    this.startGold = config.goldCents;
    this.sessionGold = config.goldCents;
    if (!this.canDeal()) {
      this.phase = "over";
      this.message = "余额不足 1 金，这一场提前结束。";
      this.finished = this.buildResult(true);
    }
  }

  snapshot(): TableSnapshot {
    const player = this.open?.player ?? [];
    const holeHidden = this.phase === "play";
    const dealerCards: Array<PlayingCard | null> = this.open
      ? holeHidden
        ? [this.open.dealerUp, null]
        : this.open.shownDealer
      : [];
    const advice =
      this.open && this.phase === "play"
        ? adviceHit(this.open.player, this.open.dealerUp)
          ? "hit"
          : "stand"
        : null;
    return {
      phase: this.phase,
      playerCards: player,
      dealerCards,
      playerTotal: player.length ? handValue(player).total : 0,
      dealerTotal: this.open && !holeHidden ? handValue(this.open.shownDealer).total : null,
      advice,
      message: this.message,
      debug: this.debug,
      sessionGoldCents: this.sessionGold,
      handsDone: this.handsDone,
      maxHands: this.extra.handsLeftToday,
      minBetCents: this.extra.minBetCents,
      capCents: this.extra.betCapCents,
      recommendedCents: this.recommended(),
      canDeal: this.canDeal(),
      tellActive: this.extra.tellActive,
      winRate: this.extra.winRate,
    };
  }

  recommended(): number {
    return clampBetCents(
      recommendedBetCents(
        this.sessionGold,
        this.extra.minBetCents,
        this.extra.betCapCents,
        this.extra.guidedBetFraction,
      ),
      this.sessionGold,
      this.extra.minBetCents,
      this.extra.betCapCents,
    );
  }

  placeBet(requestedCents: number): void {
    if (this.phase !== "bet") return;
    if (!Number.isFinite(requestedCents)) {
      this.message = "请输入有效注码。";
      return;
    }
    const bet = clampBetCents(requestedCents, this.sessionGold, this.extra.minBetCents, this.extra.betCapCents);
    if (bet <= 0) {
      if (this.sessionGold < this.extra.minBetCents) {
        this.phase = "over";
        this.message = "余额不足最小注，这一场结束。";
        this.finished = this.buildResult(this.handsDone === 0);
        return;
      }
      this.message = "注码要在最小注和上限之间。";
      return;
    }
    const rolled = rollHand(this.extra.winRate, this.rng, this.clip);
    const naturalIntent = rolled === "win" && this.rng() < this.naturalRate;
    this.pushStreak = 0;
    this.open = this.freshHand(rolled, naturalIntent, bet);
    this.phase = "play";
    this.debug = "";
    this.message = adviceHit(this.open.player, this.open.dealerUp) ? "推荐要牌。" : "推荐停牌。";
  }

  hit(): void {
    if (this.phase !== "play" || !this.open) return;
    const suggestion = adviceHit(this.open.player, this.open.dealerUp) ? "hit" : "stand";
    if (suggestion !== "hit") this.open.followed = false;
    this.open.player.push(this.draw());
    const value = handValue(this.open.player);
    if (value.bust || value.total >= 21) this.finishOpen(true);
    else this.message = adviceHit(this.open.player, this.open.dealerUp) ? "推荐要牌。" : "推荐停牌。";
  }

  stand(): void {
    if (this.phase !== "play" || !this.open) return;
    const suggestion = adviceHit(this.open.player, this.open.dealerUp) ? "hit" : "stand";
    if (suggestion !== "stand") this.open.followed = false;
    this.finishOpen(true);
  }

  /** One advised action. Tests drive a whole hand by calling this until the phase leaves "play". */
  followAdviceOnce(): void {
    if (this.phase !== "play" || !this.open) return;
    if (adviceHit(this.open.player, this.open.dealerUp)) this.hit();
    else this.stand();
  }

  nextHand(): void {
    if (this.phase !== "reveal") return;
    if (!this.canDeal()) {
      this.phase = "over";
      this.message =
        this.handsDone >= this.extra.handsLeftToday ? "今天的 5 把已经打完。" : "余额不足最小注，这一场结束。";
      this.finished = this.buildResult(false);
      return;
    }
    this.phase = "bet";
    this.message = "下一注。";
    this.open = null;
  }

  cashOut(): MiniGameResult {
    if (this.finished) return this.finished;
    if (this.phase === "play" && this.open) {
      const suggestion = adviceHit(this.open.player, this.open.dealerUp) ? "hit" : "stand";
      if (suggestion !== "stand") this.open.followed = false;
      this.finishOpen(false);
    }
    if (this.finished) return this.finished;
    this.phase = "over";
    this.finished = this.buildResult(this.handsDone === 0);
    return this.finished;
  }

  result(): MiniGameResult {
    return this.finished ?? this.cashOut();
  }

  private canDeal(): boolean {
    return this.handsDone < this.extra.handsLeftToday && this.sessionGold >= this.extra.minBetCents;
  }

  private draw(): PlayingCard {
    return this.open?.pile.shift() ?? { rank: "2", suit: "club" };
  }

  private freshHand(rolled: "win" | "lose", naturalIntent: boolean, betCents: number): OpenHand {
    const shoe = this.deal(rolled, naturalIntent, this.rng);
    return {
      rolled,
      naturalIntent,
      betCents,
      player: [shoe.player[0], shoe.player[1]],
      dealerUp: shoe.dealerUp,
      dealerHole: shoe.dealerHole,
      pile: [...shoe.rest],
      followed: true,
      shownDealer: [shoe.dealerUp],
    };
  }

  private finishOpen(redealPush: boolean): void {
    const hand = this.open;
    if (!hand) return;
    const playerValue = handValue(hand.player);
    const dealer = [hand.dealerUp, hand.dealerHole];
    if (!playerValue.bust) {
      while (handValue(dealer).total < 17) dealer.push(this.draw());
    }
    const dealerValue = handValue(dealer);
    hand.shownDealer = dealer;
    let actual: "win" | "lose" | "push";
    if (playerValue.bust) actual = "lose";
    else if (dealerValue.bust) actual = "win";
    else if (playerValue.total > dealerValue.total) actual = "win";
    else if (playerValue.total < dealerValue.total) actual = "lose";
    else actual = "push";

    if (actual === "push" && redealPush && this.pushStreak < this.pushRedealLimit) {
      this.pushStreak += 1;
      this.message = "点数打平。退回本金，不另掷输赢，按同一结果重新发牌。";
      this.open = this.freshHand(hand.rolled, hand.naturalIntent, hand.betCents);
      this.phase = "play";
      return;
    }

    const money = settleMoney({
      actual,
      betCents: hand.betCents,
      isNatural: playerValue.natural && !dealerValue.natural && actual === "win",
      firstLossUsed: this.firstLossUsed,
      newbieRefund: this.extra.newbieProtectionApplies,
      tellRefund: this.extra.tellActive && this.extra.tellRefundFirstLoss,
    });
    this.firstLossUsed = money.firstLossUsed;
    this.refundTotal += money.refundCents;
    this.sessionGold += money.netCents;
    this.handsDone += 1;
    this.pushStreak = 0;
    this.logs.push({
      index: this.handsDone,
      betCents: hand.betCents,
      rolled: hand.rolled,
      actual,
      isNatural: playerValue.natural && !dealerValue.natural && actual === "win",
      playerTotal: playerValue.total,
      dealerTotal: dealerValue.total,
      followedAdvice: hand.followed,
      refunded: money.refunded,
      refundCents: money.refundCents,
    });
    this.debug = `rolled=${hand.rolled} actual=${actual} 退本=${money.refunded ? "是" : "否"} 跟牌=${hand.followed ? "是" : "否"}`;
    const verb = actual === "win" ? "赢" : actual === "lose" ? "输" : "平";
    this.message = `${verb}。你 ${playerValue.total}，庄家 ${dealerValue.total}。${money.refunded ? "这一把退回本金。" : ""}`;
    this.phase = "reveal";
  }

  private buildResult(earlyAbort: boolean): MiniGameResult {
    const won = this.logs.filter((log) => log.actual === "win").length;
    const lost = this.logs.filter((log) => log.actual === "lose").length;
    const detail: BlackjackResultDetail = {
      handsPlayed: this.logs.length,
      handsWon: won,
      handsLost: lost,
      naturalBlackjacks: this.logs.filter((log) => log.isNatural).length,
      tellUsed: this.extra.tellActive,
      winRate: this.extra.winRate,
      firstLossRefunded: this.logs.some((log) => log.refunded),
      refundTotalCents: this.refundTotal,
      handLogs: this.logs,
    };
    return {
      gameId: "blackjack",
      difficulty: this.config.difficulty,
      outcome: won > lost ? "win" : lost > won ? "lose" : this.logs.length === 0 ? "complete" : "draw",
      deltaCents: this.sessionGold - this.startGold,
      detail,
      flags: { tellConsumed: this.extra.tellActive && this.logs.length > 0, earlyAbort },
    };
  }
}
