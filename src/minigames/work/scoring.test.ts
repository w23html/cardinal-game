import { describe, expect, it } from "vitest";
import { resolveWorkMaxMarks, workPaidCents } from "../../core/types";
import { buildLedger } from "./puzzle";
import { adjustedWorkAccuracy, canMarkAnother, scoreWork } from "./scoring";
import type { WorkScoreInput } from "./scoring";

function input(over: Partial<WorkScoreInput> & Pick<WorkScoreInput, "rows" | "selectedIds" | "day" | "baseGold" | "perSpotGold">): WorkScoreInput {
  return {
    fatigueTier: 0,
    wageMulTier1: 0.8,
    wageMulTier2: 0.6,
    fatigueWageMulApplies: true,
    hintAt2: "佣金那一页，总像不想被人看见。",
    hintAt3: "底单上还有一条经过托管户的路径。（正片此处发放完整 E1。）",
    ...over,
  };
}

describe("work payout", () => {
  it("pays the full 7 gold on standard D1 when every error is marked and none are false", () => {
    const rows = buildLedger(1, 3);
    const allIds = new Set(rows.filter((row) => row.isError).map((row) => row.id));
    const all = scoreWork(input({ rows, selectedIds: allIds, day: 1, baseGold: 4, perSpotGold: 1 }));
    expect(all.fullCents).toBe(700);
    expect(all.paidCents).toBe(700);
    expect(all.deltaCents).toBe(all.paidCents);
    expect(all.maxMarks).toBe(4);
    expect(all.falseMarkPenalty).toBe(1);
    expect(all.hints).toHaveLength(2);
    const none = scoreWork(input({ rows, selectedIds: new Set(), day: 1, baseGold: 4, perSpotGold: 1 }));
    expect(none.paidCents).toBe(0);
  });

  it("scales by correct marks minus false marks, and can pay nothing", () => {
    const rows = buildLedger(1, 3);
    const errors = rows.filter((row) => row.isError).map((row) => row.id);
    const decoy = rows.find((row) => !row.isError)!;
    const partial = scoreWork(
      input({ rows, selectedIds: new Set([errors[0], errors[1], decoy.id]), day: 1, baseGold: 4, perSpotGold: 1 }),
    );
    expect(partial.found).toBe(2);
    expect(partial.falsePositives).toBe(1);
    expect(partial.paidCents).toBe(200);
    const twoClean = scoreWork(
      input({ rows, selectedIds: new Set([errors[0], errors[1]]), day: 1, baseGold: 4, perSpotGold: 1 }),
    );
    expect(twoClean.found).toBe(2);
    expect(twoClean.falsePositives).toBe(0);
    expect(twoClean.paidCents).toBe(400);
    expect(twoClean.paidCents).toBe(
      workPaidCents({ fullCents: 700, correctMarks: 2, falseMarks: 0, errorRows: 3 }),
    );
    const wiped = scoreWork(
      input({
        rows,
        selectedIds: new Set([...errors, ...rows.filter((row) => !row.isError).map((row) => row.id)]),
        day: 1,
        baseGold: 4,
        perSpotGold: 1,
      }),
    );
    expect(wiped.paidCents).toBe(0);
    expect(canMarkAnother(4, resolveWorkMaxMarks(3))).toBe(false);
    expect(canMarkAnother(3, resolveWorkMaxMarks(3))).toBe(true);
  });

  it("multiplies the full amount by the fatigue wage before the ratio", () => {
    const rows = buildLedger(1, 3);
    const ids = new Set(rows.filter((row) => row.isError).map((row) => row.id));
    const tired = scoreWork(input({ rows, selectedIds: ids, day: 1, baseGold: 4, perSpotGold: 1, fatigueTier: 1 }));
    expect(tired.fullCents).toBe(560);
    expect(tired.paidCents).toBe(500);
    const twoAfterWage = scoreWork(
      input({
        rows,
        selectedIds: new Set([...ids].slice(0, 2)),
        day: 1,
        baseGold: 4,
        perSpotGold: 1,
        fatigueTier: 1,
      }),
    );
    expect(twoAfterWage.fullCents).toBe(560);
    expect(twoAfterWage.found).toBe(2);
    expect(twoAfterWage.falsePositives).toBe(0);
    // 560 × 2 / 3 / 100 = 3.733…, floored once to 3 gold. Flooring the 5.6金 full pay to 6金 first would pay 4.
    expect(twoAfterWage.paidCents).toBe(Math.floor((560 * 2) / 3 / 100) * 100);
    expect(twoAfterWage.paidCents).toBe(300);
    expect(twoAfterWage.paidCents).not.toBe(Math.floor((560 * 2) / 3));
    const worse = scoreWork(input({ rows, selectedIds: ids, day: 1, baseGold: 4, perSpotGold: 1, fatigueTier: 2 }));
    expect(worse.fullCents).toBe(420);
    expect(worse.paidCents).toBe(400);
    expect(adjustedWorkAccuracy(0.7, -0.1)).toBeCloseTo(0.6);
  });

  it("does not repeat day-1 hints on later days", () => {
    const later = buildLedger(2, 2);
    const found = new Set(later.filter((row) => row.isError).map((row) => row.id));
    const score = scoreWork(input({ rows: later, selectedIds: found, day: 2, baseGold: 4, perSpotGold: 1 }));
    expect(score.spots).toBe(2);
    expect(score.hints).toEqual([]);
    expect(score.paidCents).toBe(600);
  });
});
