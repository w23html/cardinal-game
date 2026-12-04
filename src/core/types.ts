/**
 * 玩法 Demo 核心类型与接口。
 * 与 /workspace/architecture/demo-architecture.md v0.8.1 第 3 节保持一致。
 * 复制到仓库 src/core/types.ts 即可。
 *
 * 股票公司与发现条件属于 Demo 必做。
 * 文末 ChapterSetup* / 半引导类型仅供第一章正式版预留；Demo 里程碑不实现设局玩法。
 */

/** 金币用「分」的整数，1 金 = 100，避免浮点误差；展示时 / 100 */
export type GoldCents = number;

export type DayIndex = 1 | 2 | 3;
export type TimeSlot = "day" | "night"; // 白 / 夜
export type Difficulty = "easy" | "standard" | "hard";
export type SkillBand = "novice" | "normal" | "expert"; // 发挥：校准 / 调试用
export type ActionType = "blackjack" | "stock" | "work";
export type Phase =
  | "title"
  | "seal_receipt"                 // D1 白天出门前交印回执，不占 AP，必经
  | "schedule"
  | "difficulty"
  | "minigame"
  | "action_settle"
  | "day_settle"
  | "ending";

export type EndingId = "success_threshold" | "fail_threshold";

export interface GameConfig {
  paramsVersion: "v0.3.7";
  /** 以 JSON aligned_story 为准，不要写成单独的「剧情 v0.4.2」。 */
  alignedStory: "剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）";
  officeName: "月鉴事务所";
  heroName: "幻月";
  startGoldCents: GoldCents;       // 300（3 金）
  thresholdGoldCents: GoldCents;   // 10000（100 金）
  days: 3;
  apPerDay: 2;
  lodgeCostCents: GoldCents;       // 200（2 金 / 夜）
  sleepPlace: "月鉴事务所廊下";
  maxCasinoHandsPerDay: 5;
  stockTicksPerVisit: 5;
  allowDeposit: false;
  allowPawn: false;
  sealReceipt: SealReceipt;
  chapterRestart: ChapterRestart;
  /**
   * D3 夜食宿之后、判 100 之前扣除的占位证据费。
   * 推荐 25 金。待制作人拍板。
   */
  demoEvidenceBundleCents: GoldCents;
}

export interface DayState {
  day: DayIndex;
  slot: TimeSlot;
  apRemaining: number;             // 当日剩余 AP，开日 = 2
  casinoHandsLeft: number;         // 当日剩余可打把数，开日 = 5
  lodgePaid: boolean;
  sleptInHall: boolean;
}

export interface LedgerEntry {
  id: string;
  day: DayIndex;
  slot: TimeSlot | "boot" | "ending";
  source:
    | "boot"
    | "blackjack"
    | "stock"
    | "work"
    | "lodge"
    | "item"
    | "blackjack_refund"
    | "demo_evidence_bundle"
    | "debug";
  amountCents: GoldCents;          // 入正出负
  balanceAfterCents: GoldCents;
  note: string;
  meta?: Record<string, unknown>;
}

export interface Economy {
  goldCents: GoldCents;
  ledger: LedgerEntry[];
}

export interface Item {
  id: "dealer_tell";
  name: "这一眼";
  priceCents: GoldCents;           // 800
  granted: boolean;                // D1 夜门口必得
  owned: boolean;
  usesLeft: number;                // 全章 1 次，用完为 0
  pendingChargeCents: GoldCents;   // 先用后扣：场后扣，不够扣到 0
}

export interface Action {
  id: string;
  type: ActionType;
  day: DayIndex;
  slot: TimeSlot;
  difficulty: Difficulty;
  apCost: 1;
}

export interface MiniGameStartConfig {
  gameId: ActionType;
  difficulty: Difficulty;
  day: DayIndex;
  slot: TimeSlot;
  /** 正式环境固定 'normal'。新手/高手仅 import.meta.env.DEV 或 ?debug=1 时显示 */
  skillBand: SkillBand;
  goldCents: GoldCents;
  fatigueTier: 0 | 1 | 2;
  extra: BlackjackStartExtra | StockStartExtra | WorkStartExtra;
}

export type BlackjackWinRateTable = Record<SkillBand, Record<Difficulty, number>>;

/**
 * 破绽效果。建议值来自 params v0.3.6（`dealer_tell.win_rate_bonus_pp`、`refund_first_loss`）。
 * 待制作人确认，不得写成已拍板。
 */
export interface DealerTellEffect {
  status: "pending_producer_confirm";
  note: "待制作人确认。以下为 params v0.3.6 建议值。";
  /** 建议 0.12。取 0 视为关闭加成。对应 dealerTell.effect.winRateBonus */
  winRateBonus: number;
  /** 建议 true。为 false 则破绽不退本场首输。对应 dealerTell.effect.refundFirstLoss */
  refundFirstLoss: boolean;
}

/**
 * 新客保本（v0.5 空的破产保护配置位已并入此结构）。
 * 建议值来自 `blackjack.table_rules.newbie_protection`。待制作人确认。
 */
export interface NewbieProtection {
  status: "pending_producer_confirm";
  note: "待制作人确认。以下为 params v0.3.6 建议值。关闭 enabled 则不退本金。";
  enabled: boolean;                // 建议 true
  days: number[];                  // 建议 [1, 2]
  rule: "每场第一次输的那把退回本金";
  changesSampling: false;          // 仍按 p 抽样，只改金币
}

export interface GuidedBetFraction {
  goldBelow: number | null;        // 10；末档为 null 表示否则
  fraction: number;                // 0.50 / 0.65
}

export interface BlackjackTableRules {
  minBet: 1;
  standardBetCapByDay: [3, 8, 40];
  betCapEffectiveByDiff: Record<Difficulty, [number, number, number]>;
  guidedBetFraction: GuidedBetFraction[];
  guidedBetNote: string;
  newbieProtection: NewbieProtection;
}

export interface BlackjackStartExtra {
  handsLeftToday: number;
  tellActive: boolean;
  minBetCents: GoldCents;          // 100（1 金）
  betCapCents: GoldCents;          // 按当日与难度取 table_rules.bet_cap_effective_by_diff
  guidedBetFraction: number;       // 余额不足 10 金为 0.50，否则 0.65；仅推荐
  newbieProtectionApplies: boolean;
  tellWinRateBonus: number;        // 破绽未启用或开关关闭时为 0
  tellRefundFirstLoss: boolean;
  winRate: number;                 // 本把独立胜率（含难度修正与已启用的破绽加成，已经 clip）
}

export interface StockHolding {
  stockId: string;
  amountCents: GoldCents;
}

export interface StockStartExtra {
  clueFound: boolean;
  holdings: StockHolding[];        // 每次访问独立开仓，开场为空
}

export interface WorkStartExtra {
  /* 预留 */
}

export type MiniGameOutcome = "win" | "lose" | "draw" | "complete";

export interface MiniGameResult {
  gameId: ActionType;
  difficulty: Difficulty;
  outcome: MiniGameOutcome;
  deltaCents: GoldCents;           // 本场净变化（含黑杰克 3:2，不含事后扣「这一眼」）
  detail: BlackjackResultDetail | StockResultDetail | WorkResultDetail;
  flags?: {
    clueDiscovered?: boolean;
    tellConsumed?: boolean;
    /** 0 把 / 未开局离场：必须为 true，且 deltaCents=0、tellConsumed 不得为 true */
    earlyAbort?: boolean;
    countedAsVisit?: boolean;      // 21 点：handsPlayed >= 1 才为 true
  };
}

export interface BlackjackResultDetail {
  handsPlayed: number;
  handsWon: number;
  handsLost: number;
  naturalBlackjacks: number;
  tellUsed: boolean;
  winRate: number;                 // 本场每把使用的独立胜率（含已启用破绽加成）
  firstLossRefunded: boolean;
  refundTotalCents: GoldCents;
  handLogs: Array<{
    index: number;
    betCents: GoldCents;
    rolled: "win" | "lose";        // 本把按 winRate 掷出的结果
    actual: "win" | "lose" | "push";
    isNatural: boolean;
    playerTotal: number;
    dealerTotal: number;
    followedAdvice: boolean;
    refunded: boolean;             // 本场首输且保护/破绽退本金生效
    refundCents: GoldCents;
  }>;
}

export interface StockResultDetail {
  stockId: string;
  ticks: number;
  startPositionCents: GoldCents;
  endPositionCents: GoldCents;
  usedClueStock: boolean;
  discoveredThisVisit: boolean;
}

/** 查错账配置。falseMarkPenalty / maxMarks 将对应 params v0.3.8 的 audit.*；缺省用默认值。 */
export interface WorkConfig {
  /** 默认 1。对应即将发布的 audit.false_mark_penalty */
  falseMarkPenalty?: number;
  /** 勾选上限。缺省为该日错误行数 + 1。对应即将发布的 audit.max_marks */
  maxMarks?: number;
}

export const WORK_FALSE_MARK_PENALTY_DEFAULT = 1 as const;

export function resolveWorkMaxMarks(errorRows: number, configured?: number): number {
  return configured ?? errorRows + 1;
}

/**
 * 实发向下取整到整金，整个比例只在最后取整一次（v0.8.2）。
 * paidCents = floor(fullCents × score / errorRows / 100) × 100
 * score = max(0, 正确勾选数 − falseMarkPenalty × 误标数)
 * fullCents 已是满额（底薪 + 每处 × 错误行数）乘过疲惫工资倍率后的分，中间不再取整。
 * v0.3.8 发布前使用默认 penalty=1。
 */
export function workPaidCents(opts: {
  fullCents: GoldCents;
  correctMarks: number;
  falseMarks: number;
  errorRows: number;
  falseMarkPenalty?: number;
}): GoldCents {
  if (opts.errorRows <= 0) return 0;
  const penalty = opts.falseMarkPenalty ?? WORK_FALSE_MARK_PENALTY_DEFAULT;
  const score = Math.max(0, opts.correctMarks - penalty * opts.falseMarks);
  return Math.floor((opts.fullCents * score) / opts.errorRows / 100) * 100;
}

export interface WorkResultDetail {
  spots: number;                   // 错误行总数
  found: number;                   // 正确勾选数
  falsePositives: number;          // 误标数
  maxMarks: number;                // 勾选上限（默认 spots+1）
  falseMarkPenalty: number;        // 默认 1
  fullCents: GoldCents;            // 满额（含疲惫工资倍率）
  paidCents: GoldCents;            // 实发，写入 MiniGameResult.deltaCents
  baseCents: GoldCents;
  perSpotCents: GoldCents;
  hints: string[];
}

export interface MiniGame {
  readonly id: ActionType;
  start(
    config: MiniGameStartConfig,
    hostEl: HTMLElement,
    onResult: (result: MiniGameResult) => void,
  ): { stop: () => void };
}

export interface FatigueState {
  streak: 0 | 1 | 2;
  /** 0 = 无；1 = 疲惫 I（工资 ×0.8）；2 = 疲惫 II（工资 ×0.6，商店 ×1.5）。accuracy_pp 不进 21 点。 */
  tier: 0 | 1 | 2;
}

/**
 * 疲惫正确率扣减（simOnly）。
 * appliesTo 预留：下一版 params 将写 accuracy_pp.applies_to = ["stock","audit"]。
 * 缺省时按只用于股票与查账模拟解释，不作用于 21 点。
 */
export interface FatigueAccuracyPp {
  accuracyPp: -10 | -20;
  appliesTo?: Array<"stock" | "audit">;
}

export interface Ending {
  id: EndingId;
  title: string;
  body: string;
  passed: boolean;
  finalGoldCents: GoldCents;
}

export interface GameState {
  schemaVersion: 4;
  phase: Phase;
  day: DayIndex;
  slot: TimeSlot;
  days: Record<DayIndex, DayState>;
  economy: Economy;
  inventory: Item[];
  fatigue: FatigueState;
  clueFound: boolean;
  dealerTellGranted: boolean;
  /** D1 出门前交印回执已看过（不占 AP） */
  sealReceiptSeen: boolean;
  ending: Ending | null;
  lastAction: Action | null;
  lastResult: MiniGameResult | null;
  seed: number;
  createdAt: string;               // ISO，含时区偏移
}

export type GameEvents = {
  "game:started": { seed: number };
  "game:reset": { reason: "title" | "ending_retry" };
  "phase:changed": { from: Phase; to: Phase };
  "day:started": { day: DayIndex };
  "day:ended": { day: DayIndex; goldCents: GoldCents; sleptInHall: boolean };
  "ap:consumed": { day: DayIndex; slot: TimeSlot; actionType: ActionType; remaining: number };
  "action:selected": { action: Action };
  "difficulty:selected": { actionType: ActionType; difficulty: Difficulty };
  "selection:cancelled": { from: "difficulty" | "minigame_unplayed" };
  "seal:acknowledged": { number: "三印·己巳·一七四" };
  "minigame:started": { config: MiniGameStartConfig };
  "minigame:finished": { result: MiniGameResult };
  "economy:changed": { entry: LedgerEntry };
  "item:granted": { itemId: "dealer_tell"; reason: "d1_night_gate" };
  "item:used": { itemId: "dealer_tell"; day: DayIndex; slot: TimeSlot };
  "item:charged": { itemId: "dealer_tell"; chargedCents: GoldCents };
  "stock:discovered": { stockId: "lanyu_forwarding" };
  "ending:triggered": { ending: Ending };
  "save:requested": { slot: "auto" };
  "save:loaded": { atPhase: Phase };
};

export interface EventBus {
  on<K extends keyof GameEvents>(event: K, handler: (payload: GameEvents[K]) => void): () => void;
  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void;
}

export interface GameCommands {
  newGame(seed?: number): void;
  continueGame(): void;
  /** D1 出门前交印回执确认，不占 AP。 */
  acknowledgeSealReceipt(): void;
  selectAction(type: ActionType): void;
  selectDifficulty(difficulty: Difficulty): void;
  /**
   * 从难度页退回日程。不扣行动点、当天次数、金币，也不启用或扣「这一眼」。
   * 已进入小游戏但 0 把 / 未开仓 / 未开始查账即离开，必须走同一实现（不算有效进一次）。
   */
  cancelSelection(): void;
  useDealerTell(): void;           // 本场启用已授予的「这一眼」；0 把离场不得消耗或扣费
  acknowledgeSettlement(): void;
  retryFromDay1(): void;
}

/* ========== Demo 必做：股票公司与发现条件 ========== */

export interface StockDiscoveryOption {
  id: 1 | 2 | 3;
  how: string;
  note?: string;
  optionalHook?: string;
}

export interface StockDiscovery {
  automatic: false;
  earliest: "D2_day";
  earliestSlot: "d2_day";
  /** D1：徽标已挂，端详/验货也不能完成发现，不能按大波动交易 */
  d1: string;
  anyOneOf: StockDiscoveryOption[];
  simFoundAtActionIndex: 2;
}

export interface OrdinaryStockDef {
  id: "goldport_appraisal" | "northreef_shipping";
  name: "金港公估" | "北矶航业";
  color: string;
  initialPrice: number;
  tickMax: 0.1;
  logo: string;
  maxTickIsNormal: true;
}

export interface ClueStockDef {
  id: "lanyu_forwarding";
  hiddenName: "???";
  revealedName: "澜羽托运";
  clueName: "澜羽托运";
  business: string;                // 奥瑞港仓储托运行……
  initialPrice: number;
  ticksPerDay: 5;
  totalTicks: 15;
  earliestDiscoverSlot: "d2_day";
  profitCapped: false;
  discovery: StockDiscovery;
}

/* ========== 以下仅第一章正式版：Demo 里程碑不实现玩法 ========== */

export type ConfessionSentenceRole = "真" | "主张，开匣杠杆" | "故意错";

/** 有/无 E9 时各显示一套；每套 2–3 条、只一条推荐，不同时列出两套。 */
export interface E9CandidateSet {
  recommended: string;
  otherCandidates: string[];
}

export interface ConfessionCandidateSentence {
  n: 1 | 2 | 3 | 4 | 5 | 6;
  role: ConfessionSentenceRole;
  /** 第 1–3 句的单一推荐。第 5、第 6 句不得再使用单一 recommended（第 6 句该键已删除）。 */
  recommended?: string;
  /** 第 5、第 6 句：持有 E9 时的推荐 */
  recommendedWithE9?: string;
  /** 第 5、第 6 句：未持有 E9 时的推荐 */
  recommendedWithoutE9?: string;
  /** 把 recommended_* 与 otherCandidates 收成两套，供 UI 按是否持有 E9 只展示一套 */
  candidateSetsByE9?: {
    withE9: E9CandidateSet;
    withoutE9: E9CandidateSet;
  };
  display?: string;
  withoutE9Note?: string;
  haleCorrection?: string;
  /** 第 4 句杠杆正文；未选中则设局失败 */
  leverCandidate?: string;
  proof: string[];
  notProof?: string[];
  otherCandidates: string[];
  note?: string;
}

export interface SemiGuidance {
  positionsLocked: true;
  cannotDelete: true;
  cannotReorder: true;
  candidatesPerSentence: "2-3";
  pickOnePerSentence: true;
  status: "暂定，待制作人确认";
  rule: string;
  display: string;
}

/** 开匣前提示门槛：（完整 E1 或 Q9）+（E9×E5 对照 或 Q12）+ Q10。E8 不进门槛。 */
export interface PreBoxHintThresholdExpr {
  all: Array<{ any: string[] } | "asked_Q10">;
}

export interface PreBoxHint {
  threshold: string;
  thresholdExpr: PreBoxHintThresholdExpr;
  e8InThreshold: false;
  intentionallyStricterThanPerfect: true;
  line: string;
  notForcedB: true;
  reason: string;
}

export interface ConfessionLetter {
  status: string;
  structure: string;
  semiGuidance: SemiGuidance;
  sentences: ConfessionCandidateSentence[];
  perfectReversal: {
    must: string[];
    optional: string[];
    effect: string;
  };
  partialReversal: string;
  trapFailIf: string[];
  trapFailConsequence: string;
  /** 选中第 4 句杠杆，且第 5、第 6 句至少中一句可当场纠正的故意错句 */
  flowCompleteIf: string;
  ratingUnaffectedByHowManyErrors: true;
  /** 第 5、第 6 句都选中错句时的过场台词，不影响评级 */
  bothErrorsHitExtraLine: string;
  preBoxHint: PreBoxHint;
  /** JSON 现值：暂定，待制作人确认。设局失败不可读档仍为已拍板。 */
  preLetterUi: PreLetterUi;
  trapFailEndings: TrapFailEndings;
  trapFailNoSaveLoad: true;
}

export interface RolandKui {
  line: "印模在所内被调用过";
  prerequisite: string;
  noE2NoLine: true;
  auctionNight: string;
}

export interface CharterException {
  normal: string;
  onlyPublicOpening: string;
}

export interface EvidenceTriad {
  wash: string[];
  fact: string[];
  factMin: 2;
  factExcludes: string[];
  habit: string[];
}

export type SetupEndingId = "perfect" | "partial" | "setup_fail" | "jia" | "yi" | "bing";

/** 已拍板。对应 decided.truth_plan。加强演出仅正式版实现。 */
export interface TruthPlan {
  name: "铜印加强版";
  status: "已拍板";
  source: "经 Cardinal 转达";
  meaning: "就是剧情提案 v0.4.1 的方案一正文，没有另外的版本";
  strengthening: string[];
}

/** Demo 必做流程占位。对应 seal_receipt。D2 缴回册与开匣对号仅正式版。 */
export interface SealReceipt {
  status: "正式（铜印加强版已拍板后转为正式伏笔）";
  number: "三印·己巳·一七四";
  requiredScene: "D1 白天出门前，月鉴事务所抽屉，不占行动点，必经";
  optionalScene: string;           // 仅正式版：D2 白天褚鉴窗口办理 E2 时
  firstReadAs: string;
  afterBoxOpens: string;
  mustNot: string;
}

/**
 * Demo 必做重开规则。对应 chapter_restart。
 * status 仍为「暂定，待制作人确认」，按推荐值实现，不得写成已拍板。
 */
export interface ChapterRestart {
  status: "暂定，待制作人确认";
  rule: "允许从第 1 天清晨整章重开，已递出的信不保留，不算读档；不做简易模式";
  inRunSaveOrRewrite: false;
  countsAsSaveLoad: false;
  keepSubmittedLetter: false;
  easyMode: false;
}

/** 仅正式版。对应 confession_letter.pre_letter_ui。 */
export interface PreLetterUi {
  when: "缴 100 之后、进入逐句选择之前";
  riskPrompt: string;
  riskPromptBy: string;
  ifAskedQ7: string;
  ifReadE5OrHeardE6: string;
  huanYueLine: string;
  bothFactualOn5And6: "走结局丙";
  teachingMustNot: string;
}

export interface TrapFailEnding {
  name: string;
  trigger: string;
  closing: string;
  shows: "只露印号一角，不说破";
}

/** 仅正式版。甲乙丙都只露印号一角。Demo 失败占位可对应甲的触发（凑不满 100），不要出印面特写。 */
export interface TrapFailEndings {
  jia: TrapFailEnding;
  yi: TrapFailEnding;
  bing: TrapFailEnding;
}

export interface ChapterSetupConfig {
  scope: "chapter1_full";
  notInDemoMilestones: true;
  /** 以 JSON aligned_story 为准，不要写成单独的「剧情 v0.4.2」。 */
  alignedStory: "剧情提案 v0.4.1（铜印加强版已由 Cardinal 转达定为第一章真相；v0.4.2 仅定稿收尾、结构不变，不必等）";
  confession: ConfessionLetter;
  rolandKui: RolandKui;
  charterException: CharterException;
  triad: EvidenceTriad;
  /** 待制作人拍板。推荐做成可配置；默认 true 走半引导。 */
  halfGuideEnabled: boolean;
  halfGuideEnabledStatus: "pending_producer_confirm";
  /** 已定：设局失败不可读档，直接进入失败结局。 */
  allowLoadAfterSetupFail: false;
  /** 已拍板：decided.truth_plan，铜印加强版。 */
  truthPlan: TruthPlan;
  preLetterUi: PreLetterUi;
  trapFailEndings: TrapFailEndings;
  chapterRestart: ChapterRestart;  // status 仍为暂定，待制作人确认
}

/** 仅第一章正式版。Demo 不实现，徽标端详/验货不扣点。 */
export interface QuestionPointsConfig {
  scope: "chapter1_full";
  notInDemoMilestones: true;
  budgetByDay: [3, 4, 5];
  total: 12;
  carryOver: false;
  costPerQuestion: 1;
  keyQuestionsMustFit: Array<"Q9" | "Q10" | "Q11" | "Q12">;
}

/** 仅第一章正式版。全章第一次 0 点。 */
export interface InspectionConfig {
  scope: "chapter1_full";
  notInDemoMilestones: true;
  firstInspectionCost: 0;
  firstInspectionScope: "全章第一次";
  selfInspectionCost: 1;
  otherInspectionCost: 2;
}

export function clipProb(p: number): number {
  return Math.max(0.05, Math.min(0.97, p));
}

/** 每把独立判定。不要再实现按期望赢把数取整场 k。 */
export function rollIndependentHand(
  winRate: number,
  rng: () => number,
): "win" | "lose" {
  return rng() < clipProb(winRate) ? "win" : "lose";
}

/** p = clip(skillBase + difficultyDelta + (tellActive ? winRateBonus : 0)) */
/** p 不含疲惫。fatigueAffectsWinRate 已定为 false；accuracy_pp 只用于 stock/audit 模拟。 */
export function computeBlackjackWinRate(opts: {
  skillBase: number;
  difficultyDelta: number;
  tellActive: boolean;
  tellWinRateBonus: number;        // 来自 dealerTell.effect.winRateBonus；待确认或关闭时传 0
}): number {
  const bonus = opts.tellActive ? opts.tellWinRateBonus : 0;
  return clipProb(opts.skillBase + opts.difficultyDelta + bonus);
}

/** 发挥档 UI：仅 Vite DEV 或 URL ?debug=1 时显示。正式界面隐藏，固定 normal。 */
export function shouldShowDebugSkillBand(opts: {
  viteDev: boolean;                // import.meta.env.DEV
  urlSearch: string;
}): boolean {
  return opts.viteDev || new URLSearchParams(opts.urlSearch).get("debug") === "1";
}

/** 引导下注比例：余额不足 10 金 → 0.50，否则 0.65。仅推荐，不强制。 */
export function resolveGuidedBetFraction(
  goldCents: GoldCents,
  rules: GuidedBetFraction[],
): number {
  for (const row of rules) {
    if (row.goldBelow == null || goldCents < row.goldBelow * 100) return row.fraction;
  }
  return 0.65;
}

/** 推荐下注（金向下取整到分）。玩家仍可在 [minBet, cap] 且不超过余额内自选。 */
export function recommendedBetCents(
  goldCents: GoldCents,
  minBetCents: GoldCents,
  capCents: GoldCents,
  fraction: number,
): GoldCents {
  const raw = Math.floor(goldCents * fraction);
  return Math.min(capCents, Math.max(minBetCents, raw), goldCents);
}
