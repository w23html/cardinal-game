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

export type TableActual = "win" | "lose" | "push";

function settled(player: PlayingCard[], dealerUp: PlayingCard, dealerHole: PlayingCard, pile: PlayingCard[]): TableActual {
  const playerValue = handValue(player);
  if (playerValue.bust) return "lose";
  const dealer = [dealerUp, dealerHole];
  const rest = [...pile];
  while (handValue(dealer).total < 17) {
    const next = rest.shift();
    if (!next) break;
    dealer.push(next);
  }
  const dealerValue = handValue(dealer);
  if (dealerValue.bust) return "win";
  if (playerValue.total > dealerValue.total) return "win";
  if (playerValue.total < dealerValue.total) return "lose";
  return "push";
}

/** Every hit/stand line from the opening cards. A bust is a loss. */
export function enumerateBranches(shoe: Shoe): Set<TableActual> {
  const found = new Set<TableActual>();
  const walk = (player: PlayingCard[], pile: PlayingCard[]) => {
    if (handValue(player).bust) {
      found.add("lose");
      return;
    }
    found.add(settled(player, shoe.dealerUp, shoe.dealerHole, pile));
    if (pile.length === 0) return;
    walk([...player, pile[0]], pile.slice(1));
  };
  walk([shoe.player[0], shoe.player[1]], [...shoe.rest]);
  return found;
}

/** A losing shoe: advice loses, and no hit/stand line can win. Push is allowed. */
export function isValidLoseShoe(shoe: Shoe): boolean {
  if (playShoe(shoe, advicePolicy).actual !== "lose") return false;
  return !enumerateBranches(shoe).has("win");
}

function tenCard(rng: () => number): PlayingCard {
  return { rank: pick(TEN_RANKS, rng), suit: pick(SUITS, rng) };
}

function aceCard(rng: () => number): PlayingCard {
  return { rank: "A", suit: pick(SUITS, rng) };
}

/**
 * Procedural lose shoe. The dealer has a natural 21, so no player line can
 * beat the table. The advice line is a loss, not a push.
 */
function proceduralLose(rng: () => number): Shoe {
  const dealerTenUp = rng() < 0.5;
  const dealerUp = dealerTenUp ? tenCard(rng) : aceCard(rng);
  const dealerHole = dealerTenUp ? aceCard(rng) : tenCard(rng);
  if (rng() < 0.55) {
    const pairs: Array<[Rank, Rank]> = [
      ["10", "7"],
      ["9", "8"],
      ["10", "8"],
      ["9", "9"],
      ["10", "9"],
      ["J", "9"],
      ["10", "10"],
      ["Q", "K"],
    ];
    const [a, b] = pick(pairs, rng);
    return {
      player: [
        { rank: a, suit: pick(SUITS, rng) },
        { rank: b, suit: pick(SUITS, rng) },
      ],
      dealerUp,
      dealerHole,
      rest: Array.from({ length: 6 }, () => randomCard(rng)),
    };
  }
  const low = pick(["2", "3", "4", "5", "6"] as Rank[], rng);
  return {
    player: [
      { rank: pick(TEN_RANKS, rng), suit: pick(SUITS, rng) },
      { rank: low, suit: pick(SUITS, rng) },
    ],
    dealerUp: tenCard(rng),
    dealerHole: aceCard(rng),
    rest: [tenCard(rng), ...Array.from({ length: 5 }, () => randomCard(rng))],
  };
}

function proceduralWin(rng: () => number): Shoe {
  return unfilteredShoe(rng);
}

function presetLose(rng: () => number): Shoe {
  return {
    player: [
      { rank: "10", suit: pick(SUITS, rng) },
      { rank: "9", suit: pick(SUITS, rng) },
    ],
    dealerUp: { rank: "K", suit: pick(SUITS, rng) },
    dealerHole: { rank: "A", suit: pick(SUITS, rng) },
    rest: Array.from({ length: 6 }, () => tenCard(rng)),
  };
}

function presetWin(rng: () => number): Shoe {
  return {
    player: [
      { rank: "10", suit: pick(SUITS, rng) },
      { rank: "Q", suit: pick(SUITS, rng) },
    ],
    dealerUp: { rank: "10", suit: pick(SUITS, rng) },
    dealerHole: { rank: "7", suit: pick(SUITS, rng) },
    rest: Array.from({ length: 6 }, () => tenCard(rng)),
  };
}

function presetNatural(rng: () => number): Shoe {
  return {
    player: [
      { rank: "A", suit: pick(SUITS, rng) },
      { rank: "K", suit: pick(SUITS, rng) },
    ],
    dealerUp: { rank: "9", suit: pick(SUITS, rng) },
    dealerHole: { rank: "8", suit: pick(SUITS, rng) },
    rest: Array.from({ length: 6 }, () => tenCard(rng)),
  };
}

/**
 * Shoe whose recommended line equals `rolled`, and is not a push.
 * Lose shoes are rejected unless every hit/stand branch loses or pushes.
 * After `maxRetries` the player-invisible preset is used.
 */
export function buildShoe(
  rolled: "win" | "lose",
  natural: boolean,
  rng: () => number,
  maxRetries = 50,
): Shoe {
  const tries = Math.max(1, maxRetries);
  if (rolled === "win" && natural) {
    for (let i = 0; i < tries; i++) {
      const shoe = presetNatural(rng);
      const played = playShoe(shoe, advicePolicy);
      if (played.isNatural && played.actual === "win") return shufflePresentation(shoe, rng);
    }
    return shufflePresentation(presetNatural(rng), rng);
  }
  if (rolled === "lose") {
    for (let i = 0; i < tries; i++) {
      const shoe = proceduralLose(rng);
      if (isValidLoseShoe(shoe)) return shufflePresentation(shoe, rng);
    }
    return shufflePresentation(presetLose(rng), rng);
  }
  for (let i = 0; i < tries; i++) {
    const shoe = proceduralWin(rng);
    const played = playShoe(shoe, advicePolicy);
    if (played.actual === "win" && !played.isNatural) return shufflePresentation(shoe, rng);
  }
  return shufflePresentation(presetWin(rng), rng);
}

/** Suits and the two player cards are shuffled. Rank order of the draw pile stays put. */
function shufflePresentation(shoe: Shoe, rng: () => number): Shoe {
  const paint = (card: PlayingCard): PlayingCard => ({ rank: card.rank, suit: pick(SUITS, rng) });
  const player = rng() < 0.5 ? [shoe.player[0], shoe.player[1]] : [shoe.player[1], shoe.player[0]];
  const shuffled: Shoe = {
    player: [paint(player[0]), paint(player[1])],
    dealerUp: paint(shoe.dealerUp),
    dealerHole: paint(shoe.dealerHole),
    rest: shoe.rest.map(paint),
  };
  return shuffled;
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
