import type { MiniGame } from "../../core/types";
import { formatGold } from "../../core/economy/money";
import { mulberry32 } from "../../core/rng";
import type { StocksFile } from "../../data/schemas";
import { clueBoardSubtitle } from "./discovery";
import { lanyuLogoSvg, ordinaryLogoSvg } from "./logo";
import { clueSigns, stockAccuracy } from "./priceEngine";
import { StockSession } from "./session";
import { mountStockChart, type StockChart } from "../../pixi/stockView";

export function createStockGame(file: StocksFile): MiniGame {
  return {
    id: "stock",
    start(config, host, onResult) {
      const seedText = host.dataset?.seed ?? "";
      const drawText = host.dataset?.draw ?? "0";
      const seed = (Number(seedText) || 1) ^ ((Number(drawText) || 0) * 131);
      const session = new StockSession(config, file, mulberry32(seed || 1));
      let stopped = false;
      let delivered = false;
      let chart: StockChart | null = null;

      host.innerHTML = "";
      const canvasHost = document.createElement("div");
      const controls = document.createElement("div");
      controls.className = "stub-game";
      host.append(canvasHost, controls);

      const title = document.createElement("h2");
      title.textContent = "交易所 · 艾薇";
      const message = document.createElement("p");
      const board = document.createElement("div");
      board.className = "actions";
      const tradeRow = document.createElement("div");
      tradeRow.className = "row-btns";
      const up = button("看涨");
      const down = button("看跌");
      const leave = button("带回结算");
      tradeRow.append(up, down, leave);
      controls.append(title, message, board, tradeRow);

      const redraw = () => {
        const snap = session.snapshot();
        message.textContent = snap.message;
        board.innerHTML = "";
        if (snap.phase === "board") {
          for (const stock of file.ordinaryStocks) {
            const row = document.createElement("button");
            row.type = "button";
            row.className = "action";
            row.innerHTML = `<b>${stock.name}</b><small>初价 ${stock.initialPrice} · ${stock.logo}</small>`;
            const mark = document.createElement("span");
            mark.innerHTML = ordinaryLogoSvg(stock.id);
            mark.style.display = "block";
            mark.style.width = "72px";
            row.append(mark);
            row.onclick = () => {
              session.select(stock.id);
              redraw();
            };
            board.append(row);
          }
          const clue = file.clueStock;
          const clueName = snap.found ? clue.revealedName : clue.hiddenName;
          const clueBtn = document.createElement("button");
          clueBtn.type = "button";
          clueBtn.className = "action";
          const signs = clueSigns(config.day, clue.scriptedReturns.values);
          clueBtn.innerHTML = `<b>${clueName}</b><small>${clueBoardSubtitle(snap.found, clue.business)}</small>`;
          const badge = document.createElement("span");
          badge.innerHTML = lanyuLogoSvg(signs);
          badge.style.display = "block";
          badge.style.width = "96px";
          clueBtn.append(badge);
          clueBtn.onclick = () => {
            session.select(clue.id);
            redraw();
          };
          const examine = button("端详");
          const inspect = button("验货");
          examine.onclick = () => {
            session.examine("examine");
            redraw();
          };
          inspect.onclick = () => {
            session.examine("inspect");
            redraw();
          };
          const note = document.createElement("p");
          note.className = "footnote";
          note.textContent = snap.found
            ? `已发现。各发挥档方向正确率按配置为 ${stockAccuracy(file, config.skillBand, config.difficulty, true, true).toFixed(2)}。这一趟仍由你自己选方向。端详不扣提问点。`
            : "端详或验货不扣提问点。第 1 天对不上名字，也不能按大波动交易。";
          board.append(clueBtn, examine, inspect, note);
        }
        up.disabled = snap.phase !== "trade";
        down.disabled = snap.phase !== "trade";
        canvasHost.hidden = snap.phase === "board";
        chart?.render(snap.ticks, snap.revealed, snap.logo);
        if (snap.phase === "trade") {
          const tick = snap.ticks[snap.cursor];
          message.textContent = `${snap.message} 暂计仓位 ${formatGold(snap.positionCents)} 金 · 第 ${snap.cursor + 1}/${snap.ticks.length} 跳${tick ? ` · 报价 ${tick.open.toFixed(2)}` : ""}`;
        }
        if (snap.phase === "done") {
          message.textContent = `${snap.message} 暂计 ${formatGold(snap.positionCents)} 金。`;
        }
      };

      up.onclick = () => {
        session.guess(true);
        redraw();
      };
      down.onclick = () => {
        session.guess(false);
        redraw();
      };
      leave.onclick = () => {
        if (delivered) return;
        delivered = true;
        onResult(session.result());
      };

      void mountStockChart(canvasHost)
        .then((view) => {
          if (stopped) {
            view.destroy();
            return;
          }
          chart = view;
          redraw();
        })
        .catch(() => {
          canvasHost.textContent = "K 线画面没有起来，方向按钮仍可操作。";
        });
      redraw();
      return {
        stop() {
          stopped = true;
          chart?.destroy();
          host.innerHTML = "";
        },
      };
    },
  };
}

function button(label: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  return el;
}
