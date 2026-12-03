import type { DayIndex, TimeSlot } from "../../core/types";
import type { StockDiscoveryFile } from "../../data/schemas";

export type DiscoverAction = "examine" | "inspect" | "none";

export interface DiscoveryInput {
  day: DayIndex;
  slot: TimeSlot;
  /** 端详 / 验货. Demo badge. Costs no question points. */
  action: DiscoverAction;
  /** Condition 2. Demo has no evidence cards, so the table never sets this. */
  hasE1OrE1aSealMatch: boolean;
  /** Condition 3. Reserved; the demo does not play the clerk line. */
  heardClerkOrAiviLine: boolean;
  alreadyFound: boolean;
}

export interface DiscoveryResult {
  discovered: boolean;
  via: 1 | 2 | 3 | null;
  questionPointsCost: 0;
  message: string;
}

/** Earliest discovery is D2 daytime. Any one of the three configured conditions is enough. */
export function evaluateClueDiscovery(input: DiscoveryInput, discovery: StockDiscoveryFile): DiscoveryResult {
  if (input.alreadyFound) {
    return {
      discovered: true,
      via: null,
      questionPointsCost: 0,
      message: "澜羽托运已经对上了。",
    };
  }
  const earliestOk = input.day >= 2;
  if (!earliestOk) {
    const looked = input.action === "examine" || input.action === "inspect";
    return {
      discovered: false,
      via: null,
      questionPointsCost: 0,
      message: looked ? discovery.d1 : "牌子还挂着，今天对不上可交易的名字。",
    };
  }
  if (input.action === "examine" || input.action === "inspect") {
    return {
      discovered: true,
      via: 1,
      questionPointsCost: 0,
      message: "羽纹就是这一日的行情。牌子上的名字是澜羽托运。",
    };
  }
  if (input.hasE1OrE1aSealMatch) {
    return {
      discovered: true,
      via: 2,
      questionPointsCost: 0,
      message: "底单上的蜡封和户名缩写对上了徽标。这是澜羽托运。",
    };
  }
  if (input.heardClerkOrAiviLine) {
    return {
      discovered: true,
      via: 3,
      questionPointsCost: 0,
      message: "羽纹看着是饰，有人当行情读。牌子是澜羽托运。",
    };
  }
  return {
    discovered: false,
    via: null,
    questionPointsCost: 0,
    message: "黄铜牌还是没有名字。可以端详，也可以先验别的。",
  };
}
