import { describe, expect, it } from "vitest";
import { buildLedger } from "./puzzle";
import { adjustedWorkAccuracy, scoreWork } from "./scoring";
import type { WorkScoreInput } from "./scoring";

function input(over: Partial<WorkScoreInput> & Pick<WorkScoreInput, "rows" | "selectedIds" | "day" | "baseGold" | "perSpotGold">): WorkScoreInput {
  return {
    fatigueTier: 0,
    wageMulTier1: 0.8,
    wageMulTier2: 0.6,
    fatigueWageMulApplies: true,
    payForFalsePositive: false,
    deductBaseOnFalsePositive: false,
    hintAt2: "佣金那一页，总像不想被人看见。",
    hintAt3: "底单上还有一条经过托管户的路径。（正片此处发放完整 E1。）",
    ...over,
  };
}

describe("work scoring", () => {
  it("pays standard D1 inside 4–7 gold and ignores false marks", () => {
    const rows = buildLedger(1, 3);
    expect(rows.filter((row) => row.isError)).toHaveLength(3);
    const none = scoreWork(input({ rows, selectedIds: new Set(), day: 1, baseGold: 4, perSpotGold: 1 }));
    expect(none.deltaCents).toBe(400);
    const allIds = new Set(rows.filter((row) => row.isError).map((row) => row.id));
    const all = scoreWork(input({ rows, selectedIds: allIds, day: 1, baseGold: 4, perSpotGold: 1 }));
    expect(all.found).toBe(3);
    expect(all.deltaCents).toBe(700);
    expect(all.hints).toHaveLength(2);
    const messy = new Set<string>([...allIds, ...rows.filter((row) => !row.isError).map((row) => row.id)]);
    const marked = scoreWork(input({ rows, selectedIds: messy, day: 1, baseGold: 4, perSpotGold: 1 }));
    expect(marked.falsePositives).toBe(3);
    expect(marked.deltaCents).toBe(700);
    expect(marked.found).toBe(3);
  });

  it("uses two spots on easy D1 and does not repeat D1 hints later", () => {
    const easy = buildLedger(1, 2);
    expect(easy.filter((row) => row.isError).map((row) => row.errorId)).toEqual([
      "predated_sale",
      "fee_unpaid_but_outflow",
    ]);
    const later = buildLedger(2, 2);
    const found = new Set(later.filter((row) => row.isError).map((row) => row.id));
    const score = scoreWork(input({ rows: later, selectedIds: found, day: 2, baseGold: 4, perSpotGold: 1 }));
    expect(score.spots).toBe(2);
    expect(score.hints).toEqual([]);
    expect(score.deltaCents).toBe(600);
  });

  it("scales wages for fatigue I and II without paying evidence", () => {
    const rows = buildLedger(1, 3);
    const ids = new Set(rows.filter((row) => row.isError).map((row) => row.id));
    const tired = scoreWork(
      input({ rows, selectedIds: ids, day: 1, baseGold: 4, perSpotGold: 1, fatigueTier: 1 }),
    );
    expect(tired.deltaCents).toBe(560);
    const worse = scoreWork(
      input({ rows, selectedIds: ids, day: 1, baseGold: 4, perSpotGold: 1, fatigueTier: 2 }),
    );
    expect(worse.deltaCents).toBe(420);
    expect(adjustedWorkAccuracy(0.7, -0.1)).toBeCloseTo(0.6);
    expect(adjustedWorkAccuracy(0.7, -0.2)).toBeCloseTo(0.5);
  });

  it("matches the hard day-3 spot count", () => {
    expect(buildLedger(3, 3).filter((row) => row.isError)).toHaveLength(3);
    const score = scoreWork(
      input({
        rows: buildLedger(3, 3),
        selectedIds: new Set(),
        day: 3,
        baseGold: 2,
        perSpotGold: 2,
      }),
    );
    expect(score.deltaCents).toBe(200);
  });
});
