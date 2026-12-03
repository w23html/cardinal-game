import { mulberry32 } from "../../core/rng";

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

const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/**
 * Opening layouts shared by wins and losses. The rolled outcome is completed
 * with the hole card and the draw pile, which the player cannot see yet.
 */
const VISIBLES: Array<{ p1: Rank; p2: Rank; up: Rank }> = [
  { p1: "10", p2: "7", up: "10" },
  { p1: "10", p2: "7", up: "6" },
  { p1: "9", p2: "8", up: "9" },
  { p1: "10", p2: "9", up: "10" },
  { p1: "10", p2: "8", up: "5" },
  { p1: "10", p2: "8", up: "10" },
  { p1: "10", p2: "5", up: "6" },
  { p1: "9", p2: "6", up: "4" },
  { p1: "10", p2: "2", up: "5" },
  { p1: "9", p2: "5", up: "9" },
  { p1: "10", p2: "6", up: "10" },
  { p1: "10", p2: "4", up: "7" },
  { p1: "8", p2: "6", up: "8" },
  { p1: "5", p2: "6", up: "10" },
  { p1: "9", p2: "2", up: "6" },
  { p1: "4", p2: "3", up: "9" },
];

function pick<T>(items: readonly T[], rng: () => number): T {
  const index = Math.floor(rng() * items.length);
  return items[index] ?? items[0];
}

function randomCard(rng: () => number): PlayingCard {
  return { rank: pick(RANKS, rng), suit: pick(SUITS, rng) };
}

/** A shoe with no outcome filter. Advice on these can push. */
export function unfilteredShoe(rng: () => number): Shoe {
  return {
    player: [randomCard(rng), randomCard(rng)],
    dealerUp: randomCard(rng),
    dealerHole: randomCard(rng),
    rest: Array.from({ length: 8 }, () => randomCard(rng)),
  };
}

function shoeWithVisible(
  visible: { p1: Rank; p2: Rank; up: Rank },
  hole: Rank,
  rest: Rank[],
  rng: () => number,
): Shoe {
  const paint = (rank: Rank): PlayingCard => ({
    rank: rank === "10" ? pick(TEN_RANKS, rng) : rank,
    suit: pick(SUITS, rng),
  });
  return {
    player: [paint(visible.p1), paint(visible.p2)],
    dealerUp: paint(visible.up),
    dealerHole: paint(hole),
    rest: rest.map(paint),
  };
}

function randomCompletion(visible: { p1: Rank; p2: Rank; up: Rank }, rng: () => number): Shoe {
  const rest = Array.from({ length: 8 }, () => pick(RANKS, rng));
  return shoeWithVisible(visible, pick(RANKS, rng), rest, rng);
}

const canon = new Map<string, { win: Shoe; lose: Shoe }>();

function visibleKey(visible: { p1: Rank; p2: Rank; up: Rank }): string {
  return `${visible.p1}|${visible.p2}|${visible.up}`;
}

function findCompletion(visible: { p1: Rank; p2: Rank; up: Rank }, rolled: "win" | "lose", rng: () => number): Shoe {
  for (let i = 0; i < 400; i++) {
    const shoe = randomCompletion(visible, rng);
    const played = playShoe(shoe, advicePolicy);
    if (played.actual === rolled && !played.isNatural) return shoe;
  }
  throw new Error(`no ${rolled} completion for ${visibleKey(visible)}`);
}

function ensureCanon(): void {
  if (canon.size > 0) return;
  const rng = mulberry32(20261203);
  for (const visible of VISIBLES) {
    canon.set(visibleKey(visible), {
      win: findCompletion(visible, "win", rng),
      lose: findCompletion(visible, "lose", rng),
    });
  }
}

function cloneShoe(shoe: Shoe): Shoe {
  const copy = (card: PlayingCard): PlayingCard => ({ rank: card.rank, suit: card.suit });
  return {
    player: [copy(shoe.player[0]), copy(shoe.player[1])],
    dealerUp: copy(shoe.dealerUp),
    dealerHole: copy(shoe.dealerHole),
    rest: shoe.rest.map(copy),
  };
}

function naturalShoe(rng: () => number): Shoe {
  const upRank = pick(["2", "3", "4", "5", "6", "7", "8", "9"] as Rank[], rng);
  const upValue = rankValue(upRank);
  const holeRank: Rank = upValue >= 7 ? "7" : "10";
  return {
    player: [
      { rank: "A", suit: pick(SUITS, rng) },
      { rank: pick(TEN_RANKS, rng), suit: pick(SUITS, rng) },
    ],
    dealerUp: { rank: upRank, suit: pick(SUITS, rng) },
    dealerHole: { rank: holeRank, suit: pick(SUITS, rng) },
    rest: Array.from({ length: 6 }, () => randomCard(rng)),
  };
}

/**
 * Legal shoe whose basic-strategy line equals `rolled`.
 * The opening cards are chosen from a pool shared by wins and losses, so the
 * visible situation does not identify the roll. Hidden cards are fixed here
 * and are not rewritten if the player leaves the recommended line.
 * Pushes are not dealt on the advice line (`generatePush` is false); an
 * unfiltered shoe can still tie, and deviation can tie on a dealt shoe.
 */
export function buildShoe(rolled: "win" | "lose", natural: boolean, rng: () => number): Shoe {
  if (natural) {
    for (let i = 0; i < 20; i++) {
      const shoe = naturalShoe(rng);
      const played = playShoe(shoe, advicePolicy);
      if (played.isNatural && played.actual === "win") return shoe;
    }
    return naturalShoe(() => 0.1);
  }
  ensureCanon();
  const visible = pick(VISIBLES, rng);
  for (let i = 0; i < 24; i++) {
    const shoe = randomCompletion(visible, rng);
    const played = playShoe(shoe, advicePolicy);
    if (played.actual === rolled && !played.isNatural) return shoe;
  }
  const known = canon.get(visibleKey(visible));
  if (!known) throw new Error(`missing canon ${visibleKey(visible)}`);
  return cloneShoe(rolled === "win" ? known.win : known.lose);
}

/** Clip used by live blackjack. Reads `blackjack.json` `clip`, not the helper in types.ts. */
export function clipToRange(p: number, clip: readonly [number, number]): number {
  if (!Number.isFinite(p)) return clip[0];
  return Math.max(clip[0], Math.min(clip[1], p));
}

export function rollWithClip(winRate: number, rng: () => number, clip: readonly [number, number]): "win" | "lose" {
  return rng() < clipToRange(winRate, clip) ? "win" : "lose";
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

/** Whole-gold stake inside [min, cap] and not above the balance. Non-finite input is rejected. */
export function clampBetCents(requested: number, goldCents: number, minCents: number, capCents: number): number {
  if (!Number.isFinite(requested) || !Number.isFinite(goldCents) || !Number.isFinite(minCents) || !Number.isFinite(capCents)) {
    return 0;
  }
  const upper = Math.min(goldCents, capCents);
  if (upper < minCents) return 0;
  let bet = Math.floor(requested / 100) * 100;
  if (bet < minCents) bet = minCents;
  if (bet > upper) bet = Math.floor(upper / 100) * 100;
  if (!Number.isFinite(bet) || bet < minCents || bet > upper) return 0;
  return bet;
}

export function rollHand(winRate: number, rng: () => number, clip: readonly [number, number] = [0.05, 0.97]): "win" | "lose" {
  return rollWithClip(winRate, rng, clip);
}
