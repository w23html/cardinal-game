import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  computeBlackjackWinRate,
  recommendedBetCents,
  resolveGuidedBetFraction,
  type BlackjackStartExtra,
  type MiniGameStartConfig,
} from "../../core/types";
import { mulberry32 } from "../../core/rng";
import type { BlackjackFile } from "../../data/schemas";
import {
  advicePolicy,
  buildShoe,
  clampBetCents,
  clipToRange,
  handNetCents,
  handValue,
  playShoe,
  rankValue,
  rollHand,
  rollWithClip,
  settleMoney,
  unfilteredShoe,
  type PlayingCard,
  type Policy,
  type Rank,
  type Shoe,
} from "./dealControl";
import { BlackjackSession } from "./session";

const file = JSON.parse(
  readFileSync(new URL("../../../public/data/blackjack.json", import.meta.url), "utf8"),
) as BlackjackFile;

function card(rank: Rank): PlayingCard {
  return { rank, suit: "spade" };
}

function sample(p: number, n: number, seed: number): number {
  const rng = mulberry32(seed);
  let wins = 0;
  let mismatches = 0;
  for (let i = 0; i < n; i++) {
    const rolled = rollHand(p, rng);
    const natural = rolled === "win" && rng() < file.payout.naturalAmongWins;
    const shoe = buildShoe(rolled, natural, rng);
    const played = playShoe(shoe, advicePolicy);
    if (played.actual !== rolled) mismatches += 1;
    if (played.actual === "win") wins += 1;
  }
  expect(mismatches).toBe(0);
  return wins / n;
}

function startConfig(extra: Partial<BlackjackStartExtra> & Pick<BlackjackStartExtra, "winRate">): MiniGameStartConfig {
  const full: BlackjackStartExtra = {
    handsLeftToday: 5,
    tellActive: false,
    minBetCents: 100,
    betCapCents: 300,
    guidedBetFraction: 0.65,
    newbieProtectionApplies: false,
    tellWinRateBonus: 0,
    tellRefundFirstLoss: false,
    ...extra,
  };
  return {
    gameId: "blackjack",
    difficulty: "standard",
    day: 1,
    slot: "night",
    skillBand: "normal",
    goldCents: 100_000,
    fatigueTier: 0,
    extra: full,
  };
}

function playOut(session: BlackjackSession, act: (session: BlackjackSession) => void): void {
  let guard = 0;
  while (session.snapshot().phase !== "over" && guard < 80) {
    const phase = session.snapshot().phase;
    if (phase === "bet") session.placeBet(100);
    else if (phase === "play") act(session);
    else session.nextHand();
    guard += 1;
  }
}

describe("blackjack independent hands", () => {
  it("matches the published win-rate table and clips the tell bonus", () => {
    expect(file.sessionModel).toBe("per_hand_independent_bernoulli");
    expect(file.allowDouble).toBe(false);
    expect(file.allowSplit).toBe(false);
    expect(file.allowInsurance).toBe(false);
    expect(file.clip).toEqual([0.05, 0.97]);
    for (const skill of ["novice", "normal", "expert"] as const) {
      for (const difficulty of ["easy", "standard", "hard"] as const) {
        const p = computeBlackjackWinRate({
          skillBase: file.skillBaseWinRate[skill],
          difficultyDelta: file.difficulty[difficulty].winRateDelta,
          tellActive: false,
          tellWinRateBonus: 0,
        });
        expect(p).toBeCloseTo(file.winRate[skill][difficulty], 5);
      }
    }
    expect(
      computeBlackjackWinRate({
        skillBase: 0.8,
        difficultyDelta: 0,
        tellActive: true,
        tellWinRateBonus: file.dealerTellEffect.winRateBonus,
      }),
    ).toBeCloseTo(0.92, 5);
    expect(
      computeBlackjackWinRate({
        skillBase: 0.93,
        difficultyDelta: 0,
        tellActive: true,
        tellWinRateBonus: 0.12,
      }),
    ).toBeCloseTo(0.97, 5);
    expect(file.dealerTellEffect.winRateBonus).toBe(0.12);
    expect(file.dealerTellEffect.refundFirstLoss).toBe(true);
    expect(file.dealerTellEffect.status).toBe("pending_producer_confirm");
    expect(file.tableRules.newbieProtection.enabled).toBe(true);
    expect(file.tableRules.newbieProtection.changesSampling).toBe(false);
    expect(file.tableRules.newbieProtection.status).toBe("pending_producer_confirm");
  });

  it("reads the bet cap directly and treats the guided fraction as a recommendation", () => {
    expect(file.tableRules.betCapEffectiveByDiff.standard).toEqual([3, 8, 40]);
    expect(file.tableRules.betCapEffectiveByDiff.easy).toEqual([2, 6, 28]);
    expect(file.tableRules.betCapEffectiveByDiff.hard).toEqual([4, 12, 60]);
    expect(file.difficulty.hard.capMul).toBe(1.5);
    expect(file.tableRules.minBet).toBe(1);
    expect(resolveGuidedBetFraction(900, file.tableRules.guidedBetFraction)).toBe(0.5);
    expect(resolveGuidedBetFraction(1000, file.tableRules.guidedBetFraction)).toBe(0.65);
    const rec = recommendedBetCents(300, 100, 300, 0.5);
    expect(rec).toBe(150);
    expect(clampBetCents(rec, 300, 100, 300)).toBe(100);
    expect(clampBetCents(10_000, 50_000, 100, 400)).toBe(400);
  });

  it("lands near 0.80 for standard/normal and near 0.85 for easy/normal", () => {
    const standard = sample(0.8, 20_000, 7);
    const easy = sample(0.85, 20_000, 11);
    expect(Math.abs(standard - 0.8)).toBeLessThan(0.02);
    expect(Math.abs(easy - 0.85)).toBeLessThan(0.02);
  });

  it("keeps later cards fixed when the player leaves the recommended line", () => {
    const winShoe = {
      player: [card("10"), card("9")] as [PlayingCard, PlayingCard],
      dealerUp: card("10"),
      dealerHole: card("7"),
      rest: [card("10"), card("2"), card("2"), card("2"), card("2")],
    };
    expect(playShoe(winShoe, advicePolicy).actual).toBe("win");
    const bust = playShoe(winShoe, () => "hit");
    expect(bust.followedAdvice).toBe(false);
    expect(bust.actual).toBe("lose");
    expect(bust.player[2]?.rank).toBe("10");
    expect(winShoe.rest[0]?.rank).toBe("10");

    const loseShoe = {
      player: [card("10"), card("7")] as [PlayingCard, PlayingCard],
      dealerUp: card("10"),
      dealerHole: card("8"),
      rest: [card("4"), card("2"), card("2"), card("2"), card("2")],
    };
    expect(playShoe(loseShoe, advicePolicy).actual).toBe("lose");
    const overturn: Policy = (player) => (player.length === 2 ? "hit" : "stand");
    const lucky = playShoe(loseShoe, overturn);
    expect(lucky.followedAdvice).toBe(false);
    expect(lucky.actual).toBe("win");
    expect(lucky.player[2]?.rank).toBe("4");

    const push = {
      player: [card("10"), card("7")] as [PlayingCard, PlayingCard],
      dealerUp: card("10"),
      dealerHole: card("7"),
      rest: [card("2")],
    };
    expect(playShoe(push, advicePolicy).actual).toBe("push");
    expect(handNetCents("win", 100, true)).toBe(150);
    expect(handNetCents("win", 100, false)).toBe(100);
  });

  it("refunds the first loss once and does not let the refund change the roll", () => {
    const once = settleMoney({
      actual: "lose",
      betCents: 100,
      isNatural: false,
      firstLossUsed: false,
      newbieRefund: true,
      tellRefund: true,
    });
    expect(once.refunded).toBe(true);
    expect(once.netCents).toBe(0);
    const again = settleMoney({
      actual: "lose",
      betCents: 100,
      isNatural: false,
      firstLossUsed: once.firstLossUsed,
      newbieRefund: true,
      tellRefund: true,
    });
    expect(again.refunded).toBe(false);
    expect(again.netCents).toBe(-100);
    const push = settleMoney({
      actual: "push",
      betCents: 100,
      isNatural: false,
      firstLossUsed: false,
      newbieRefund: true,
      tellRefund: true,
    });
    expect(push.refunded).toBe(false);
    expect(push.firstLossUsed).toBe(false);

    const session = new BlackjackSession(
      startConfig({
        winRate: 0.8,
        handsLeftToday: 5,
        newbieProtectionApplies: true,
        tellActive: true,
        tellRefundFirstLoss: true,
        tellWinRateBonus: 0.12,
      }),
      () => 0.99,
      0.08,
    );
    playOut(session, (current) => current.followAdviceOnce());
    const detail = session.result().detail;
    if (!("handLogs" in detail)) throw new Error("missing logs");
    expect(detail.handsPlayed).toBe(5);
    expect(detail.handLogs[0]?.refunded).toBe(true);
    expect(detail.handLogs.filter((log) => log.refunded)).toHaveLength(1);
    expect(detail.handLogs.every((log) => log.rolled === "lose")).toBe(true);
    expect(detail.refundTotalCents).toBe(100);
    expect(session.result().deltaCents).toBe(-400);
  });

  it("stops at five hands and makes advised play match the roll", () => {
    const session = new BlackjackSession(startConfig({ winRate: 0.8, betCapCents: 100 }), mulberry32(21), 0.08);
    playOut(session, (current) => current.followAdviceOnce());
    const detail = session.result().detail;
    if (!("handLogs" in detail)) throw new Error("missing logs");
    expect(detail.handsPlayed).toBe(5);
    for (const log of detail.handLogs) {
      expect(log.followedAdvice).toBe(true);
      if (log.actual !== "push") expect(log.actual).toBe(log.rolled);
    }
    const blocked = new BlackjackSession(startConfig({ winRate: 0.8, handsLeftToday: 0 }), mulberry32(1), 0.08);
    expect(blocked.snapshot().phase).toBe("over");
    const empty = blocked.result().detail;
    if (!("handsPlayed" in empty)) throw new Error("missing detail");
    expect(empty.handsPlayed).toBe(0);
  });

  it("does not let a visible-card exploit beat the configured rate", () => {
    const exploit: Policy = (player, up) => {
      const total = handValue(player).total;
      const upValue = rankValue(up.rank);
      if (total === 17 && upValue === 10) return "hit";
      if (total === 14 && upValue === 9) return "stand";
      return advicePolicy(player, up);
    };
    const alwaysStand: Policy = () => "stand";
    const hitTeen: Policy = (player, up) => {
      const total = handValue(player).total;
      if (total >= 12 && total <= 16) return "hit";
      return advicePolicy(player, up);
    };
    for (const [p, seed] of [
      [0.8, 7],
      [0.85, 11],
      [0.92, 3],
    ] as const) {
      for (const policy of [exploit, alwaysStand, hitTeen]) {
        const rate = samplePolicy(p, 8_000, seed, policy);
        expect(rate).toBeLessThan(p + 0.03);
      }
    }
    const wins = visibleCounts("win", 1_200, 21);
    const losses = visibleCounts("lose", 1_200, 22);
    expect(wins.get("17v10") ?? 0).toBeGreaterThan(0);
    expect(losses.get("17v10") ?? 0).toBeGreaterThan(0);
    expect(wins.get("14v9") ?? 0).toBeGreaterThan(0);
    expect(losses.get("14v9") ?? 0).toBeGreaterThan(0);
  });

  it("reads the configured probability clip and rejects a non-finite bet", () => {
    expect(clipToRange(0.99, file.clip)).toBeCloseTo(0.97, 5);
    expect(clipToRange(0.99, [0.05, 0.5])).toBeCloseTo(0.5, 5);
    expect(rollWithClip(0.99, () => 0.6, [0.05, 0.5])).toBe("lose");
    expect(clampBetCents(Number.NaN, 1_000, 100, 300)).toBe(0);
    expect(clampBetCents(Number.POSITIVE_INFINITY, 1_000, 100, 300)).toBe(0);
    const session = new BlackjackSession(startConfig({ winRate: 0.8 }), mulberry32(1), 0.08);
    session.placeBet(Number.NaN);
    expect(session.snapshot().phase).toBe("bet");
    expect(session.snapshot().handsDone).toBe(0);
  });

  it("settles an in-progress hand on leave and redeals an accidental push", () => {
    const loseShoe: Shoe = {
      player: [card("10"), card("7")],
      dealerUp: card("10"),
      dealerHole: card("9"),
      rest: [card("2"), card("2"), card("2"), card("2")],
    };
    const session = new BlackjackSession(startConfig({ winRate: 0.8, newbieProtectionApplies: false }), () => 0.99, 0.08, {
      deal: () => loseShoe,
    });
    session.placeBet(100);
    expect(session.snapshot().phase).toBe("play");
    const left = session.cashOut();
    const detail = left.detail;
    if (!("handsPlayed" in detail)) throw new Error("missing detail");
    expect(detail.handsPlayed).toBe(1);
    expect(detail.handLogs[0]?.actual).toBe("lose");
    expect(left.deltaCents).toBe(-100);

    const pushShoe: Shoe = {
      player: [card("10"), card("8")],
      dealerUp: card("10"),
      dealerHole: card("8"),
      rest: [card("2"), card("2"), card("2"), card("2")],
    };
    let deals = 0;
    const redeal = new BlackjackSession(startConfig({ winRate: 0.8, newbieProtectionApplies: false }), () => 0.01, 0.08, {
      pushRedealLimit: 2,
      deal: (rolled) => {
        deals += 1;
        if (deals < 3) return pushShoe;
        return buildShoe(rolled, false, mulberry32(99));
      },
    });
    redeal.placeBet(100);
    let guard = 0;
    while (redeal.snapshot().phase === "play" && guard < 6) {
      redeal.followAdviceOnce();
      guard += 1;
    }
    expect(deals).toBeGreaterThanOrEqual(2);
    expect(redeal.snapshot().phase).toBe("reveal");
    const settled = redeal.cashOut().detail;
    if (!("handsPlayed" in settled)) throw new Error("missing detail");
    expect(settled.handsPlayed).toBe(1);
    expect(settled.handLogs[0]?.actual).not.toBe("push");

    let pushes = 0;
    const rng = mulberry32(5);
    for (let i = 0; i < 2_000; i++) {
      if (playShoe(unfilteredShoe(rng), advicePolicy).actual === "push") pushes += 1;
    }
    expect(pushes).toBeGreaterThan(0);
  });
});

function samplePolicy(p: number, n: number, seed: number, policy: Policy): number {
  const rng = mulberry32(seed);
  let wins = 0;
  for (let i = 0; i < n; i++) {
    const rolled = rollHand(p, rng, [0.05, 0.97]);
    const natural = rolled === "win" && rng() < 0.08;
    const played = playShoe(buildShoe(rolled, natural, rng), policy);
    if (played.actual === "win") wins += 1;
  }
  return wins / n;
}

function visibleCounts(rolled: "win" | "lose", n: number, seed: number): Map<string, number> {
  const rng = mulberry32(seed);
  const counts = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const shoe = buildShoe(rolled, false, rng);
    const key = `${handValue(shoe.player).total}v${rankValue(shoe.dealerUp.rank)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
