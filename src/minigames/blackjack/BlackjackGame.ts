import type { MiniGame, MiniGameResult } from "../../core/types";
import { formatGold } from "../../core/economy/money";
import { mulberry32 } from "../../core/rng";
import type { BlackjackFile } from "../../data/schemas";
import { mountBlackjackTable, type BlackjackTable } from "../../pixi/blackjackView";
import { buildShoe } from "./dealControl";
import { BlackjackSession } from "./session";

export function createBlackjackGame(file: BlackjackFile): MiniGame {
  return {
    id: "blackjack",
    start(config, host, onResult) {
      const seedText = host.dataset?.seed ?? "";
      const drawText = host.dataset?.draw ?? "0";
      const seed = (Number(seedText) || 1) ^ ((Number(drawText) || 0) * 997);
      const session = new BlackjackSession(config, mulberry32(seed || 1), file.payout.naturalAmongWins, {
        clip: file.clip,
        deal: (rolled, natural, rng) => buildShoe(rolled, natural, rng, file.generatorMaxRetries),
      });
      let stopped = false;
      let delivered = false;
      let table: BlackjackTable | null = null;
      const extra = () => config.extra as { tellActive: boolean; winRate: number; minBetCents: number; betCapCents: number };

      host.innerHTML = "";
      const canvasHost = document.createElement("div");
      canvasHost.className = "bj-table";
      const controls = document.createElement("div");
      controls.className = "stub-game";
      host.append(canvasHost, controls);

      const title = document.createElement("h2");
      title.textContent = "赌场 · 21 点";
      const message = document.createElement("p");
      const debug = document.createElement("p");
      debug.className = "footnote";
      const rules = document.createElement("p");
      rules.className = "lede";
      rules.textContent =
        "12 点以下要牌，17 点及以上停牌，12–16 看庄家明牌：7 及以上要，6 及以下停。跟牌则这一把等于掷出的输赢。没有加倍、分牌、保险。";
      const cards = document.createElement("div");
      cards.className = "card-row";
      const betRow = document.createElement("div");
      betRow.className = "card-row";
      const betInput = document.createElement("input");
      betInput.type = "number";
      betInput.min = "1";
      betInput.step = "1";
      const deal = button("下注");
      const minBtn = button("最小注");
      const recBtn = button("推荐");
      const maxBtn = button("上限");
      const hit = button("要牌");
      const stand = button("停牌");
      const next = button("下一把");
      const leave = button("离场");
      const tell = button("使用「这一眼」");
      const pending = document.createElement("p");
      pending.className = "pending";
      pending.textContent = file.dealerTellEffect.note;

      betRow.append(betInput, minBtn, recBtn, maxBtn, deal, hit, stand, next, leave, tell);
      controls.append(title, rules, cards, message, betRow, debug, pending);

      const redraw = () => {
        const snap = session.snapshot();
        table?.render(snap.playerCards, snap.dealerCards);
        cards.replaceChildren();
        const dealerLabel = document.createElement("span");
        dealerLabel.textContent = "庄";
        cards.append(dealerLabel);
        for (const card of snap.dealerCards) cards.append(domCard(card));
        const playerLabel = document.createElement("span");
        playerLabel.textContent = "你";
        cards.append(playerLabel);
        for (const card of snap.playerCards) cards.append(domCard(card));
        message.textContent = `${snap.message}  暂计 ${formatGold(snap.sessionGoldCents)} 金 · 已打 ${snap.handsDone}/${snap.maxHands} · 胜率 ${snap.winRate.toFixed(2)}${snap.tellActive ? "（含破绽）" : ""}`;
        debug.textContent = snap.debug ? `调试 ${snap.debug}` : "调试：这一把结算后显示 rolled / actual / 是否退本。";
        const betting = snap.phase === "bet";
        const playing = snap.phase === "play";
        const revealing = snap.phase === "reveal";
        betInput.disabled = !betting;
        deal.disabled = !betting;
        minBtn.disabled = !betting;
        recBtn.disabled = !betting;
        maxBtn.disabled = !betting;
        hit.disabled = !playing;
        stand.disabled = !playing;
        next.disabled = !revealing;
        tell.disabled = !betting || snap.tellActive;
        tell.textContent = snap.tellActive ? "本场已启用「这一眼」" : "使用「这一眼」";
        if (betting) {
          const gold = snap.recommendedCents / 100;
          if (!betInput.value) betInput.value = String(gold || 1);
        }
      };

      const setBetGold = (cents: number) => {
        betInput.value = String(Math.max(1, Math.round(cents / 100)));
      };

      minBtn.onclick = () => setBetGold(extra().minBetCents);
      recBtn.onclick = () => setBetGold(session.recommended());
      maxBtn.onclick = () => {
        const snap = session.snapshot();
        setBetGold(Math.min(snap.sessionGoldCents, snap.capCents));
      };
      deal.onclick = () => {
        const raw = Number(betInput.value);
        if (!Number.isFinite(raw)) {
          message.textContent = "请输入有效的整数注码。";
          return;
        }
        session.placeBet(Math.round(raw * 100));
        redraw();
      };
      hit.onclick = () => {
        session.hit();
        redraw();
      };
      stand.onclick = () => {
        session.stand();
        redraw();
      };
      next.onclick = () => {
        session.nextHand();
        const snap = session.snapshot();
        if (snap.phase === "over") deliver();
        else redraw();
      };
      leave.onclick = () => deliver();
      tell.onclick = () => {
        host.dispatchEvent(new CustomEvent("request-dealer-tell"));
        if (!extra().tellActive) {
          message.textContent = "这一眼还没入手，或这一局已经用过。";
          return;
        }
        redraw();
      };

      const deliver = () => {
        if (delivered) return;
        delivered = true;
        const result: MiniGameResult = session.result();
        onResult(result);
      };

      void mountBlackjackTable(canvasHost)
        .then((view) => {
          if (stopped) {
            view.destroy();
            return;
          }
          table = view;
          redraw();
        })
        .catch(() => {
          canvasHost.textContent = "牌桌画面没有起来，牌面文字仍可操作。";
        });
      redraw();

      return {
        stop() {
          stopped = true;
          table?.destroy();
          host.innerHTML = "";
        },
      };
    },
  };
}

function domCard(card: { rank: string; suit: string } | null): HTMLElement {
  const el = document.createElement("div");
  el.className = "bj-card";
  if (!card) {
    el.classList.add("back");
    el.textContent = "?";
    return el;
  }
  if (card.suit === "heart" || card.suit === "diamond") el.classList.add("red");
  el.textContent = card.rank;
  return el;
}

function button(label: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  return el;
}
