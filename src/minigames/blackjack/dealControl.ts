import { rollIndependentHand } from "../../core/types";

export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";
export type Suit = "spade" | "heart" | "diamond" | "club";

export interface PlayingCard {
  rank: Rank;
  suit: Suit;
}

export interface Shoe {
  player: [PlayingCard, PlayingCard];
  dealerUp: PlayingCard;
  dealerHole: PlayingCard;
  /** Shared draw pile. Player hits consume it first; the dealer then takes what is left. */
  rest: PlayingCard[];
}

export interface HandValue {
  total: number;
  bust: boolean;
  natural: boolean;
}

const TEN_RANKS: Rank[] = ["10", "J", "Q", "K"];
const SUITS: Suit[] = ["spade", "heart", "diamond", "club"];

export function rankValue(rank: Rank): number {
  if (rank === "A") return 11;
  if (rank === "10" || rank === "J" || rank === "Q" || rank === "K") return 10;
  return Number(rank);
}

export function handValue(cards: PlayingCard[]): HandValue {
  let sum = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === "A") {
      aces += 1;
      sum += 11;
    } else {
      sum += rankValue(card.rank);
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return {
    total: sum,
    bust: sum > 21,
    natural: cards.length === 2 && sum === 21,
  };
}

/** 12 以下要牌；17 及以上停；12–16 对庄家 7+ 要、6- 停。A 的明牌按 11。 */
export function adviceHit(player: PlayingCard[], dealerUp: PlayingCard): boolean {
  const total = handValue(player).total;
  if (total > 21) return false;
  if (total < 12) return true;
  if (total >= 17) return false;
  return rankValue(dealerUp.rank) >= 7;
}

export type Policy = (player: PlayingCard[], dealerUp: PlayingCard) => "hit" | "stand";

export const advicePolicy: Policy = (player, dealerUp) => (adviceHit(player, dealerUp) ? "hit" : "stand");

export interface PlayedHand {
  actual: "win" | "lose" | "push";
  player: PlayingCard[];
  dealer: PlayingCard[];
  followedAdvice: boolean;
  playerTotal: number;
  dealerTotal: number;
  isNatural: boolean;
}

/**
 * Play a fixed shoe. Later cards are never rewritten: a hit takes the next
 * card of `rest`, and standing leaves that card for the dealer.
 */
export function playShoe(shoe: Shoe, policy: Policy): PlayedHand {
  const player = [shoe.player[0], shoe.player[1]];
  const pile = [...shoe.rest];
  const draw = (): PlayingCard => pile.shift() ?? { rank: "2", suit: "club" };
  let followedAdvice = true;
  while (true) {
    const current = handValue(player);
    if (current.bust) break;
    const suggestion = adviceHit(player, shoe.dealerUp) ? "hit" : "stand";
    const choice = policy(player, shoe.dealerUp);
    if (choice !== suggestion) followedAdvice = false;
    if (choice === "stand") break;
    player.push(draw());
  }
  const playerValue = handValue(player);
  let dealer = [shoe.dealerUp, shoe.dealerHole];
  if (!playerValue.bust) {
    while (handValue(dealer).total < 17) dealer.push(draw());
  }
  const dealerValue = handValue(dealer);
  let actual: PlayedHand["actual"];
  if (playerValue.bust) actual = "lose";
  else if (dealerValue.bust) actual = "win";
  else if (playerValue.total > dealerValue.total) actual = "win";
  else if (playerValue.total < dealerValue.total) actual = "lose";
  else actual = "push";
  const isNatural = playerValue.natural && !dealerValue.natural && actual === "win";
  return {
    actual,
    player,
    dealer,
    followedAdvice,
    playerTotal: playerValue.total,
    dealerTotal: dealerValue.total,
    isNatural,
  };
}

interface ShoeSpec {
  player: [Rank, Rank];
  up: Rank;
  hole: Rank;
  rest: Rank[];
}

/** Advice path wins. Ranks of 10 may be painted as J/Q/K without changing the total. */
const WIN_SPECS: ShoeSpec[] = [
  { player: ["10", "9"], up: "10", hole: "7", rest: ["10", "2", "2", "2", "2"] },
  { player: ["10", "8"], up: "6", hole: "10", rest: ["8", "2", "2", "2", "2"] },
  { player: ["10", "5"], up: "6", hole: "10", rest: ["9", "2", "2", "2", "2"] },
  { player: ["9", "8"], up: "9", hole: "7", rest: ["6", "2", "2", "2", "2"] },
];

/** Advice path loses. Deviation may overturn some of these; the pile is not rewritten. */
const LOSE_SPECS: ShoeSpec[] = [
  { player: ["10", "7"], up: "10", hole: "8", rest: ["4", "2", "2", "2", "2"] },
  { player: ["10", "6"], up: "10", hole: "7", rest: ["8", "2", "2", "2", "2"] },
  { player: ["9", "5"], up: "9", hole: "7", rest: ["10", "2", "2", "2", "2"] },
  { player: ["10", "9"], up: "10", hole: "10", rest: ["10", "2", "2", "2", "2"] },
];

const NATURAL_SPEC: ShoeSpec = {
  player: ["A", "10"],
  up: "9",
  hole: "8",
  rest: ["10", "2", "2", "2", "2"],
};

function paintRank(rank: Rank, rng: () => number): Rank {
  if (rank !== "10") return rank;
  return TEN_RANKS[Math.floor(rng() * TEN_RANKS.length)] ?? "10";
}

function paintCard(rank: Rank, rng: () => number): PlayingCard {
  return {
    rank: paintRank(rank, rng),
    suit: SUITS[Math.floor(rng() * SUITS.length)] ?? "spade",
  };
}

function fromSpec(spec: ShoeSpec, rng: () => number): Shoe {
  return {
    player: [paintCard(spec.player[0], rng), paintCard(spec.player[1], rng)],
    dealerUp: paintCard(spec.up, rng),
    dealerHole: paintCard(spec.hole, rng),
    rest: spec.rest.map((rank) => paintCard(rank, rng)),
  };
}

/** Build a legal-looking shoe whose basic-strategy line equals `rolled`. */
export function buildShoe(rolled: "win" | "lose", natural: boolean, rng: () => number): Shoe {
  if (natural) return fromSpec(NATURAL_SPEC, rng);
  const list = rolled === "win" ? WIN_SPECS : LOSE_SPECS;
  const spec = list[Math.floor(rng() * list.length)] ?? list[0];
  return fromSpec(spec, rng);
}

export function handNetCents(actual: "win" | "lose" | "push", betCents: number, isNatural: boolean): number {
  if (actual === "push") return 0;
  if (actual === "lose") return -betCents;
  if (isNatural) return Math.floor((betCents * 3) / 2);
  return betCents;
}

export interface MoneySettlement {
  netCents: number;
  refunded: boolean;
  refundCents: number;
  firstLossUsed: boolean;
}

/** At most one first-loss refund. A push is not that refund and does not consume it. */
export function settleMoney(opts: {
  actual: "win" | "lose" | "push";
  betCents: number;
  isNatural: boolean;
  firstLossUsed: boolean;
  newbieRefund: boolean;
  tellRefund: boolean;
}): MoneySettlement {
  if (opts.actual === "push") {
    return { netCents: 0, refunded: false, refundCents: 0, firstLossUsed: opts.firstLossUsed };
  }
  const net = handNetCents(opts.actual, opts.betCents, opts.isNatural);
  if (opts.actual === "lose" && !opts.firstLossUsed && (opts.newbieRefund || opts.tellRefund)) {
    return { netCents: 0, refunded: true, refundCents: opts.betCents, firstLossUsed: true };
  }
  return { netCents: net, refunded: false, refundCents: 0, firstLossUsed: opts.firstLossUsed };
}

/** Whole-gold stake inside [min, cap] and not above the balance. 3:2 then stays an integer. */
export function clampBetCents(requested: number, goldCents: number, minCents: number, capCents: number): number {
  const upper = Math.min(goldCents, capCents);
  if (upper < minCents) return 0;
  let bet = Math.floor(requested / 100) * 100;
  if (bet < minCents) bet = minCents;
  if (bet > upper) bet = Math.floor(upper / 100) * 100;
  if (bet < minCents || bet > upper) bet = minCents;
  return bet;
}

export function rollHand(winRate: number, rng: () => number): "win" | "lose" {
  return rollIndependentHand(winRate, rng);
}
