import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { MiniGameStartConfig, StockStartExtra } from "../../core/types";
import { mulberry32 } from "../../core/rng";
import type { StocksFile } from "../../data/schemas";
import { clueBoardSubtitle, evaluateClueDiscovery, isAtOrAfterEarliest } from "./discovery";
import { featherEdge, lanyuLogoSvg } from "./logo";
import {
  buildTicks,
  clueSigns,
  openingPositionCents,
  ordinarySigns,
  stepPosition,
  stockAccuracy,
  tickMagnitude,
} from "./priceEngine";
import { StockSession } from "./session";

const file = JSON.parse(
  readFileSync(new URL("../../../public/data/stocks.json", import.meta.url), "utf8"),
) as StocksFile;

function config(over: Partial<MiniGameStartConfig> = {}, extra: Partial<StockStartExtra> = {}): MiniGameStartConfig {
  return {
    gameId: "stock",
    difficulty: "standard",
    day: 2,
    slot: "day",
    skillBand: "normal",
    goldCents: 2_000,
    fatigueTier: 0,
    extra: { clueFound: false, holdings: [], ...extra },
    ...over,
  };
}

describe("clue stock discovery", () => {
  it("refuses D1 examine and accepts any one condition from D2 day, with no question points", () => {
    const d1 = evaluateClueDiscovery(
      {
        day: 1,
        slot: "night",
        action: "examine",
        hasE1OrE1aSealMatch: true,
        heardClerkOrAiviLine: true,
        alreadyFound: false,
      },
      file.discovery,
    );
    expect(d1.discovered).toBe(false);
    expect(d1.questionPointsCost).toBe(0);
    expect(d1.message).toBe(file.discovery.d1);

    const look = evaluateClueDiscovery(
      {
        day: 2,
        slot: "day",
        action: "inspect",
        hasE1OrE1aSealMatch: false,
        heardClerkOrAiviLine: false,
        alreadyFound: false,
      },
      file.discovery,
    );
    expect(look.discovered).toBe(true);
    expect(look.via).toBe(1);
    expect(look.questionPointsCost).toBe(0);

    const seal = evaluateClueDiscovery(
      {
        day: 2,
        slot: "night",
        action: "none",
        hasE1OrE1aSealMatch: true,
        heardClerkOrAiviLine: false,
        alreadyFound: false,
      },
      file.discovery,
    );
    expect(seal.via).toBe(2);

    const heard = evaluateClueDiscovery(
      {
        day: 3,
        slot: "day",
        action: "none",
        hasE1OrE1aSealMatch: false,
        heardClerkOrAiviLine: true,
        alreadyFound: false,
      },
      file.discovery,
    );
    expect(heard.via).toBe(3);
    expect(file.discovery.automatic).toBe(false);
    expect(file.discovery.anyOneOf.map((row) => row.id)).toEqual([1, 2, 3]);
    expect(isAtOrAfterEarliest(2, "day", file.discovery)).toBe(true);
    expect(isAtOrAfterEarliest(1, "night", file.discovery)).toBe(false);
    const later = { ...file.discovery, earliest: "D3_day", earliestSlot: "d3_day" };
    expect(isAtOrAfterEarliest(2, "night", later)).toBe(false);
    expect(isAtOrAfterEarliest(3, "day", later)).toBe(true);
    expect(evaluateClueDiscovery({ ...d1Look(), day: 2, slot: "night" }, later).discovered).toBe(false);
    expect(clueBoardSubtitle(false, file.clueStock.business)).toBe("无名黄铜牌");
    expect(clueBoardSubtitle(true, file.clueStock.business)).toBe(file.clueStock.business);
  });

  it("uses 0.90 accuracy at every skill once the clue stock is found", () => {
    for (const skill of ["novice", "normal", "expert"] as const) {
      expect(stockAccuracy(file, skill, "standard", true, true)).toBe(0.9);
      expect(stockAccuracy(file, skill, "hard", true, true)).toBe(0.9);
    }
    expect(stockAccuracy(file, "normal", "standard", false, true)).toBe(0.7);
    expect(stockAccuracy(file, "normal", "easy", false, false)).toBe(0.78);
  });
});

function d1Look() {
  return {
    day: 1 as const,
    slot: "day" as const,
    action: "examine" as const,
    hasE1OrE1aSealMatch: false,
    heardClerkOrAiviLine: false,
    alreadyFound: false,
  };
}

describe("prices and logo", () => {
  it("keeps ordinary jumps inside the current tick and switches 澜羽 to 25% after discovery", () => {
    expect(file.ordinaryStocks.map((stock) => stock.name)).toEqual(["金港公估", "北矶航业"]);
    expect(file.clueStock.revealedName).toBe("澜羽托运");
    expect(file.persistHoldingsAcrossVisits).toBe(false);
    const values = file.clueStock.scriptedReturns.values;
    expect(clueSigns(1, values)).toEqual([1, -1, 1, 1, -1]);
    expect(clueSigns(2, values)).toEqual([1, 1, -1, 1, 1]);
    expect(clueSigns(3, values)).toEqual([1, 1, 1, -1, 1]);

    const rng = mulberry32(4);
    for (const difficulty of ["easy", "standard", "hard"] as const) {
      const magnitude = tickMagnitude(file, difficulty, false, false);
      const ticks = buildTicks(ordinarySigns(5, rng), magnitude, 12);
      for (const tick of ticks) {
        expect(Math.abs(tick.close / tick.open - 1)).toBeCloseTo(magnitude, 8);
        expect(magnitude).toBeLessThanOrEqual(0.1);
      }
    }
    expect(tickMagnitude(file, "standard", true, false)).toBe(0.1);
    expect(tickMagnitude(file, "standard", true, true)).toBe(0.25);
    expect(tickMagnitude(file, "easy", true, true)).toBe(0.15);
    expect(tickMagnitude(file, "hard", true, true)).toBe(0.35);

    const signs = clueSigns(2, values);
    const hidden = buildTicks(signs, 0.1, 10);
    const revealed = buildTicks(signs, 0.25, 10);
    expect(hidden.map((tick) => tick.sign)).toEqual(revealed.map((tick) => tick.sign));
    expect(openingPositionCents(300, 8)).toBe(300);
    expect(openingPositionCents(20_000, 8)).toBe(800);
    expect(openingPositionCents(50, 8)).toBe(0);
    expect(stepPosition(1_000, 0.25, true)).toBe(1_250);
    expect(stepPosition(1_000, 0.25, false)).toBe(750);
  });

  it("draws the feather edge from the day's five signs", () => {
    const d1 = clueSigns(1, file.clueStock.scriptedReturns.values);
    const d2 = clueSigns(2, file.clueStock.scriptedReturns.values);
    const edge1 = featherEdge(d1);
    const edge2 = featherEdge(d2);
    expect(edge1).toHaveLength(10);
    expect(edge1).not.toEqual(edge2);
    expect(lanyuLogoSvg(d1)).toContain("<circle");
    expect(lanyuLogoSvg(d1)).not.toBe(lanyuLogoSvg(d2));
    const up = featherEdge([1]);
    const down = featherEdge([-1]);
    expect(up[1]?.y).toBeLessThan(up[0]!.y);
    expect(down[1]?.y).toBeGreaterThan(down[0]!.y);
  });

  it("does not carry a position into the next visit, and D1 examine does not unlock the large tick", () => {
    const carried = new StockSession(
      config({ day: 2, goldCents: 3_000 }, { holdings: [{ stockId: "lanyu_forwarding", amountCents: 99_999 }], clueFound: true }),
      file,
      mulberry32(1),
    );
    carried.select("lanyu_forwarding");
    expect(carried.snapshot().startPositionCents).toBe(2_500);

    const early = new StockSession(config({ day: 1, slot: "day", goldCents: 3_000 }), file, mulberry32(2));
    const looked = early.examine("examine");
    expect(looked.discovered).toBe(false);
    early.select("lanyu_forwarding");
    expect(early.snapshot().ticks[0]?.magnitude).toBe(0.1);

    const later = new StockSession(config({ day: 2, slot: "day", goldCents: 3_000 }), file, mulberry32(3));
    expect(later.examine("examine").via).toBe(1);
    later.select("lanyu_forwarding");
    expect(later.snapshot().ticks.every((tick) => tick.magnitude === 0.25)).toBe(true);
    const detail = later.result().detail;
    if (!("discoveredThisVisit" in detail)) throw new Error("missing detail");
    expect(detail.discoveredThisVisit).toBe(true);
    expect(detail.usedClueStock).toBe(true);
    expect(later.result().flags?.clueDiscovered).toBe(true);
  });
});
