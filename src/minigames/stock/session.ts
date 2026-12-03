import type { MiniGameResult, MiniGameStartConfig, StockResultDetail } from "../../core/types";
import type { StocksFile } from "../../data/schemas";
import { evaluateClueDiscovery, type DiscoverAction, type DiscoveryResult } from "./discovery";
import { featherEdge, type LogoPoint } from "./logo";
import {
  buildTicks,
  clueSigns,
  openingPositionCents,
  ordinarySigns,
  stepPosition,
  tickMagnitude,
  type QuoteTick,
} from "./priceEngine";

export interface StockSnapshot {
  phase: "board" | "trade" | "done";
  found: boolean;
  message: string;
  positionCents: number;
  startPositionCents: number;
  cursor: number;
  ticks: QuoteTick[];
  revealed: number;
  selectedId: string | null;
  logo: LogoPoint[] | null;
}

export class StockSession {
  private found: boolean;
  private discoveredThisVisit = false;
  private phase: StockSnapshot["phase"] = "board";
  private message = "行情板上两只有名字，边上还挂着一块没有名字的黄铜牌。";
  private position = 0;
  private startPosition = 0;
  private cursor = 0;
  private ticks: QuoteTick[] = [];
  private revealed = 0;
  private selectedId: string | null = null;
  private finished: MiniGameResult | null = null;

  constructor(
    private readonly config: MiniGameStartConfig,
    private readonly file: StocksFile,
    private readonly rng: () => number,
  ) {
    const extra = config.extra as { clueFound?: boolean; holdings?: unknown[] };
    this.found = extra.clueFound === true;
    if (this.found) this.message = "澜羽托运已经写在牌子上。仓位仍从这一趟重新算。";
  }

  snapshot(): StockSnapshot {
    const clue = this.selectedId === "lanyu_forwarding";
    const signs = clue ? clueSigns(this.config.day, this.file.clueStock.scriptedReturns.values) : [];
    return {
      phase: this.phase,
      found: this.found,
      message: this.message,
      positionCents: this.position,
      startPositionCents: this.startPosition,
      cursor: this.cursor,
      ticks: this.ticks,
      revealed: this.revealed,
      selectedId: this.selectedId,
      logo: clue ? featherEdge(signs) : null,
    };
  }

  /** Badge interaction. 端详 and 验货 are the playable path; the other two conditions stay on the pure function. */
  examine(action: DiscoverAction): DiscoveryResult {
    const result = evaluateClueDiscovery(
      {
        day: this.config.day,
        slot: this.config.slot,
        action,
        hasE1OrE1aSealMatch: false,
        heardClerkOrAiviLine: false,
        alreadyFound: this.found,
      },
      this.file.discovery,
    );
    if (result.discovered && !this.found) {
      this.found = true;
      this.discoveredThisVisit = true;
    }
    if (result.message) this.message = result.message;
    return result;
  }

  select(stockId: string): void {
    if (this.phase !== "board") return;
    const cap = this.file.positionCapByDay[this.config.day - 1];
    const open = openingPositionCents(this.config.goldCents, cap);
    if (open <= 0) {
      this.message = "不足 1 金，不能开仓。";
      return;
    }
    const clue = stockId === "lanyu_forwarding";
    const stock = clue
      ? this.file.clueStock
      : this.file.ordinaryStocks.find((row) => row.id === stockId);
    if (!stock) return;
    const magnitude = tickMagnitude(this.file, this.config.difficulty, clue, this.found);
    const signs = clue
      ? clueSigns(this.config.day, this.file.clueStock.scriptedReturns.values)
      : ordinarySigns(this.file.ticksPerVisit, this.rng);
    this.selectedId = stockId;
    this.startPosition = open;
    this.position = open;
    this.ticks = buildTicks(signs, magnitude, stock.initialPrice);
    this.cursor = 0;
    this.revealed = 0;
    this.phase = "trade";
    this.message = `开仓 ${open / 100} 金。先看这一跳的方向。`;
  }

  guess(up: boolean): void {
    if (this.phase !== "trade") return;
    const tick = this.ticks[this.cursor];
    if (!tick) return;
    const correct = up === (tick.sign > 0);
    this.position = stepPosition(this.position, tick.magnitude, correct);
    this.revealed = this.cursor + 1;
    this.cursor += 1;
    if (this.cursor >= this.ticks.length) {
      this.phase = "done";
      const delta = this.position - this.startPosition;
      this.message = `五跳走完。仓位 ${this.startPosition / 100} → ${(this.position / 100).toFixed(2)}，净 ${(delta / 100).toFixed(2)} 金。`;
      return;
    }
    this.message = correct ? "看对了。" : "看反了。";
  }

  result(): MiniGameResult {
    if (this.finished) return this.finished;
    const detail: StockResultDetail = {
      stockId: this.selectedId ?? "goldport_appraisal",
      ticks: this.revealed,
      startPositionCents: this.startPosition,
      endPositionCents: this.position,
      usedClueStock: this.selectedId === "lanyu_forwarding",
      discoveredThisVisit: this.discoveredThisVisit,
    };
    this.finished = {
      gameId: "stock",
      difficulty: this.config.difficulty,
      outcome: "complete",
      deltaCents: this.position - this.startPosition,
      detail,
      flags: {
        clueDiscovered: this.phase !== "board" && this.discoveredThisVisit,
        earlyAbort: this.phase === "board",
      },
    };
    return this.finished;
  }
}
