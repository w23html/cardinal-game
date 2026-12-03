import type { GameState } from "../../core/types";
import { formatGold } from "../../core/economy/money";

const SLOT = { day: "白", night: "夜" } as const;

export function PortraitBag({ state, hero }: { state: GameState; hero: string }) {
  const day = state.days[state.day];
  const playing = state.phase !== "title";
  return (
    <aside className="portrait-card">
      <div className="bag" aria-hidden>
        <div className="bag-tie" />
        <div className="bag-body">币</div>
      </div>
      <div className="portrait-name">{hero}</div>
      <div className="portrait-note">币袋立绘 · 占位 · 无差分</div>
      {playing && (
        <ul className="stat-list">
          <li>
            <span>日期</span>
            <b>
              第 {state.day} 天 · {SLOT[state.slot]}
            </b>
          </li>
          <li>
            <span>行动点</span>
            <span className="pips" aria-label={`剩余 ${day.apRemaining}`}>
              <i className={day.apRemaining > 1 ? "pip" : "pip off"} />
              <i className={day.apRemaining > 0 ? "pip" : "pip off"} />
            </span>
          </li>
          <li>
            <span>赌场把数</span>
            <b>{day.casinoHandsLeft}</b>
          </li>
          <li>
            <span>疲惫</span>
            <b>{state.fatigue.tier === 0 ? "无" : state.fatigue.tier === 1 ? "I" : "II"}</b>
          </li>
          <li>
            <span>余额</span>
            <b>{formatGold(state.economy.goldCents)}</b>
          </li>
        </ul>
      )}
    </aside>
  );
}
