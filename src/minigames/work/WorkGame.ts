import type { MiniGame, MiniGameResult } from "../../core/types";
import { formatGold } from "../../core/economy/money";
import type { FatigueConfig, WorkFile } from "../../data/schemas";
import { resolveWorkMaxMarks } from "../../core/types";
import { buildLedger, type LedgerRow } from "./puzzle";
import { canMarkAnother, scoreWork } from "./scoring";

export function createWorkGame(work: WorkFile, fatigue: FatigueConfig): MiniGame {
  return {
    id: "work",
    start(config, host, onResult) {
      const diff = work.difficulty[config.difficulty];
      const spots = diff.spotsByDay[config.day - 1];
      const rows = buildLedger(config.day, spots);
      const selected = new Set<string>();
      const markCap = resolveWorkMaxMarks(spots, work.maxMarks);
      let finished = false;
      let delivered = false;
      let pendingResult: MiniGameResult | null = null;

      host.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "stub-game";
      const title = document.createElement("h2");
      title.textContent = "周记账房 · 查错账";
      const lede = document.createElement("p");
      lede.className = "lede";
      const wageNote =
        config.fatigueTier === 0
          ? ""
          : config.fatigueTier === 1
            ? ` 疲惫 I，工资 ×${fatigue.tier1.wageMul}。`
            : ` 疲惫 II，工资 ×${fatigue.tier2.wageMul}。`;
      lede.textContent = `标出记错的行，最多勾 ${markCap} 处。实发按正确勾选减去误标，除以错处数后向下取整到整金。底薪 ${diff.base} 金，错处 ${spots}。${wageNote}`;
      const table = document.createElement("table");
      table.className = "work-table";
      const body = document.createElement("tbody");
      for (const row of rows) {
        body.append(renderRow(row, selected, markCap));
      }
      table.append(body);
      const report = document.createElement("div");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "primary";
      button.textContent = "交卷";

      const submit = () => {
        if (finished) return;
        const score = scoreWork({
          rows,
          selectedIds: selected,
          day: config.day,
          baseGold: diff.base,
          perSpotGold: diff.perSpot,
          fatigueTier: config.fatigueTier,
          wageMulTier1: fatigue.tier1.wageMul,
          wageMulTier2: fatigue.tier2.wageMul,
          fatigueWageMulApplies: work.fatigueWageMulApplies,
          falseMarkPenalty: work.falseMarkPenalty,
          hintAt2: work.d1Hints.hintAt2,
          hintAt3: work.d1Hints.hintAt3,
        });
        finished = true;
        for (const box of body.querySelectorAll("input")) box.disabled = true;
        paintAnswers(body, rows, selected);
        report.innerHTML = "";
        const line = document.createElement("p");
        line.textContent = `找对 ${score.found} / ${score.spots}，误标 ${score.falsePositives}。实发 ${formatGold(score.paidCents)} 金。`;
        report.append(line);
        for (const hint of score.hints) {
          const p = document.createElement("p");
          p.className = "banner";
          p.textContent = hint;
          report.append(p);
        }
        button.textContent = "带回结算";
        pendingResult = {
          gameId: "work",
          difficulty: config.difficulty,
          outcome: "complete",
          deltaCents: score.paidCents,
          detail: {
            spots: score.spots,
            found: score.found,
            falsePositives: score.falsePositives,
            maxMarks: score.maxMarks,
            falseMarkPenalty: score.falseMarkPenalty,
            fullCents: score.fullCents,
            paidCents: score.paidCents,
            baseCents: score.baseCents,
            perSpotCents: score.perSpotCents,
            hints: score.hints,
          },
        };
      };
      const onClick = () => {
        if (!finished) {
          submit();
          return;
        }
        if (delivered || !pendingResult) return;
        delivered = true;
        onResult(pendingResult);
      };
      const leave = document.createElement("button");
      leave.type = "button";
      leave.textContent = "离开";
      const onLeave = () => {
        if (finished || delivered) return;
        delivered = true;
        onResult({
          gameId: "work",
          difficulty: config.difficulty,
          outcome: "complete",
          deltaCents: 0,
          detail: {
            spots,
            found: 0,
            falsePositives: 0,
            maxMarks: markCap,
            falseMarkPenalty: work.falseMarkPenalty ?? 1,
            fullCents: 0,
            paidCents: 0,
            baseCents: 0,
            perSpotCents: 0,
            hints: [],
          },
          flags: { earlyAbort: true },
        });
      };
      button.addEventListener("click", onClick);
      leave.addEventListener("click", onLeave);
      const actions = document.createElement("div");
      actions.className = "row-btns";
      actions.append(button, leave);
      wrap.append(title, lede, table, report, actions);
      host.append(wrap);
      return {
        stop() {
          button.removeEventListener("click", onClick);
          leave.removeEventListener("click", onLeave);
          host.innerHTML = "";
        },
      };
    },
  };
}

function renderRow(row: LedgerRow, selected: Set<string>, maxMarks: number): HTMLTableRowElement {
  const tr = document.createElement("tr");
  const mark = document.createElement("td");
  const box = document.createElement("input");
  box.type = "checkbox";
  box.addEventListener("change", () => {
    if (box.checked && !canMarkAnother(selected.size, maxMarks)) {
      box.checked = false;
      return;
    }
    if (box.checked) selected.add(row.id);
    else selected.delete(row.id);
    tr.classList.toggle("marked", box.checked);
  });
  mark.append(box);
  const text = document.createElement("td");
  text.textContent = row.text;
  tr.append(mark, text);
  return tr;
}

function paintAnswers(body: HTMLTableSectionElement, rows: LedgerRow[], selected: Set<string>): void {
  const trs = [...body.querySelectorAll("tr")];
  rows.forEach((row, index) => {
    const tr = trs[index];
    if (!tr) return;
    const picked = selected.has(row.id);
    if (row.isError && picked) tr.style.outline = "1px solid #8dcead";
    else if (!row.isError && picked) tr.style.outline = "1px solid #e07a7a";
    else if (row.isError && !picked) tr.style.outline = "1px dashed #e4c56a";
  });
}
