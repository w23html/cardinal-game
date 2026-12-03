import type {
  ActionType,
  ChapterRestart,
  DayIndex,
  Difficulty,
  GameConfig,
  GuidedBetFraction,
  SealReceipt,
  SkillBand,
} from "../core/types";

export interface FatigueTierConfig {
  afterUnpaidNights: number;
  accuracyDelta: number;
  /** −10 / −20. Sim only. Absent appliesTo means stock and audit. */
  accuracyPp?: -10 | -20;
  appliesTo?: Array<"stock" | "audit">;
  wageMul: number;
  shopMul: number;
}

export interface FatigueConfig {
  tier1: FatigueTierConfig;
  tier2: FatigueTierConfig;
  cap: number;
}

export interface ActionDef {
  id: ActionType;
  label: string;
  apCost: 1;
  place: string;
}

export interface EvidenceBundleConfig {
  status: "pending_producer";
  note: string;
  gold: number;
  label: string;
  composition: Record<string, number>;
  ifCannotPayBundle: "deduct_to_zero_then_judge";
}

export interface GameFile {
  paramsVersion: "v0.3.7";
  alignedStory: GameConfig["alignedStory"];
  officeName: GameConfig["officeName"];
  heroName: GameConfig["heroName"];
  startGold: number;
  thresholdGold: number;
  days: 3;
  apPerDay: 2;
  lodgeCost: number;
  fatigueEnabled: boolean;
  sleepPlace: GameConfig["sleepPlace"];
  maxCasinoHandsPerDay: 5;
  stockTicksPerVisit: 5;
  allowDeposit: false;
  allowPawn: false;
  fatigue: FatigueConfig;
  judgeAt: string;
  demoEvidenceBundle: EvidenceBundleConfig;
  actions: ActionDef[];
  npc_shen_qiu: { name: string; alias: string; gender: string };
  alignedStoryNote?: string;
  evidenceDisplayNames: { F1: string; F3: string; E4_half: string };
  sealReceipt: SealReceipt & { demoRequired: boolean; demoNote: string };
  chapterRestart: ChapterRestart & { note: string };
}

export interface BlackjackFile {
  sessionModel: "per_hand_independent_bernoulli";
  winRateDefinition: string;
  payout: { win: number; naturalBlackjack: number; naturalAmongWins: number; push: number };
  maxHandsPerDay: number;
  apCost: 1;
  allowDouble: false;
  allowSplit: false;
  allowInsurance: false;
  generatePush: false;
  ignorePush: true;
  accidentalPush: "refund_count_as_hand_no_redeal";
  generatorMaxRetries: number;
  loseHandValidation: "no_deviate_branch_can_win_push_allowed";
  winHandValidation: "recommended_play_wins";
  cardBookNotKeyedByUpcard: true;
  /** 待策划确认。默认关闭，不把疲惫正确率写进 21 点 p。 */
  fatigueAffectsWinRate: {
    status: "decided";
    enabled: false;
    note: string;
  };
  skillBaseWinRate: Record<SkillBand, number>;
  difficulty: Record<Difficulty, { winRateDelta: number; capMul: number }>;
  winRate: Record<SkillBand, Record<Difficulty, number>>;
  clip: [number, number];
  tableRules: {
    minBet: 1;
    standardBetCapByDay: [number, number, number];
    betCapEffectiveByDiff: Record<Difficulty, [number, number, number]>;
    guidedBetFraction: GuidedBetFraction[];
    guidedBetNote: string;
    newbieProtection: {
      status: "pending_producer_confirm";
      note: string;
      enabled: boolean;
      days: number[];
      rule: "每场第一次输的那把退回本金";
      changesSampling: false;
    };
  };
  dealerTellEffect: {
    status: "pending_producer_confirm";
    note: string;
    winRateBonus: number;
    refundFirstLoss: boolean;
  };
  livePlay: {
    liveSkillBand: SkillBand;
    noviceExpertAreDebugOnly: boolean;
    hiddenCrossSessionSkillDetect: boolean;
    followAdviceEqualsRolled: boolean;
    deviateUsesRealCompare: boolean;
  };
}

export interface StockDiscoveryFile {
  automatic: false;
  earliest: "D2_day";
  earliestSlot: "d2_day";
  d1: string;
  anyOneOf: Array<{ id: 1 | 2 | 3; how: string; note?: string; optionalHook?: string }>;
  simFoundAtActionIndex: number;
}

export interface StocksFile {
  ticksPerVisit: number;
  positionCapByDay: [number, number, number];
  persistHoldingsAcrossVisits: false;
  skillBaseAccuracy: Record<SkillBand, number>;
  clueCorrectRateIfFound: number;
  foundAccuracyRule: number;
  difficulty: Record<
    Difficulty,
    {
      normalTick: number;
      clueTick: number;
      accuracyDelta: number;
      normalAccuracy: Record<SkillBand, number>;
    }
  >;
  ordinaryStocks: Array<{
    id: "goldport_appraisal" | "northreef_shipping";
    name: "金港公估" | "北矶航业";
    color: string;
    initialPrice: number;
    tickMax: 0.1;
    logo: string;
    maxTickIsNormal: true;
  }>;
  clueStock: {
    id: "lanyu_forwarding";
    hiddenName: "???";
    revealedName: "澜羽托运";
    clueName: "澜羽托运";
    business: string;
    initialPrice: number;
    ticksPerDay: 5;
    totalTicks: 15;
    earliestDiscoverSlot: "d2_day";
    profitCapped: false;
    scriptedReturns: { values: number[]; slices: { d1: number[]; d2: number[]; d3: number[] } };
    discovery: StockDiscoveryFile;
  };
  logo: { motif: string; viewBox: number; klineMapping: string };
  discovery: StockDiscoveryFile;
}

export interface WorkDifficulty {
  base: number;
  perSpot: number;
  accuracyDelta: number;
  spotsByDay: [number, number, number];
  accuracy: Record<SkillBand, number>;
}

export interface WorkFile {
  skillBaseAccuracy: Record<SkillBand, number>;
  demoGrantsEvidenceItems: false;
  misMark: { payForThatSpot: false; deductBase: false };
  payout: string;
  fatigueWageMulApplies: boolean;
  falseMarkPenalty?: number;
  /** Numeric cap. Omit to use error rows + 1. */
  maxMarks?: number;
  accuracySimOnly?: boolean;
  difficulty: Record<Difficulty, WorkDifficulty>;
  errorDefs: {
    d1: Array<{ id: string; text: string; grants?: string }>;
    d2d3: string;
  };
  d1Hints: {
    grantHintAt: number;
    hintAt2: string;
    grantFullHintAt: number;
    hintAt3: string;
  };
}

export interface ItemsFile {
  items: Array<{
    id: "dealer_tell";
    name: "这一眼";
    price: number;
    usesPerRun: number;
    apCost: 0;
    npc: string;
    chargeTiming: "use_then_charge";
    tellPriceFatigueScaled: false;
    effect: {
      status: "pending_producer_confirm";
      note: string;
      winRateBonus: number;
      refundFirstLoss: boolean;
    };
    demoAcquire: { type: "forced_on_d1_night_gate"; notOptionalShop: true; canUseIfBroke: true };
  }>;
}

export interface EndingsFile {
  judgeAt: string;
  chapterRestart: ChapterRestart & { note?: string };
  success: { id: "success_threshold"; when: string; title: string; body: string };
  fail: {
    id: "fail_threshold";
    when: string;
    title: string;
    body: string;
    retry: string;
    mapsToFormal: string;
  };
}

export interface LoadedConfigs {
  game: GameConfig;
  fatigue: FatigueConfig;
  fatigueEnabled: boolean;
  actions: ActionDef[];
  evidenceBundle: EvidenceBundleConfig;
  evidenceDisplayNames: GameFile["evidenceDisplayNames"];
  sealDemoNote: string;
  chapterRestartNote: string;
  shenQiu: GameFile["npc_shen_qiu"];
  blackjack: BlackjackFile;
  stocks: StocksFile;
  work: WorkFile;
  items: ItemsFile;
  endings: EndingsFile;
  /** Files the demo loader is allowed to fetch. setup.json is intentionally absent. */
  runtimeFiles: string[];
}

export const DEMO_RUNTIME_FILES = [
  "game.json",
  "blackjack.json",
  "stocks.json",
  "work.json",
  "items.json",
  "endings.json",
] as const;

export function dayCapGold(
  caps: Record<Difficulty, [number, number, number]> | [number, number, number],
  difficulty: Difficulty | undefined,
  day: DayIndex,
): number {
  const row = Array.isArray(caps) ? caps : caps[difficulty ?? "standard"];
  return row[day - 1];
}
