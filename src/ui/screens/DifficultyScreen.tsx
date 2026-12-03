import { useState } from "react";
import type { GameController } from "../../app/GameController";
import type { Difficulty } from "../../core/types";
import { tellItem } from "../../core/state/GameStore";

const LEVELS: Array<{ id: Difficulty; label: string; blurb: string }> = [
  { id: "easy", label: "简单", blurb: "更好上手，上限更低" },
  { id: "standard", label: "标准", blurb: "默认" },
  { id: "hard", label: "困难", blurb: "上限更高，更不稳" },
];

export function DifficultyScreen({ game }: { game: GameController }) {
  const [picked, setPicked] = useState<Difficulty>("standard");
  const action = game.snapshot.lastAction;
  const tell = tellItem(game.snapshot);
  const effect = game.configs.blackjack.dealerTellEffect;
  const canTell = action?.type === "blackjack" && tell.granted && tell.usesLeft > 0 && tell.pendingChargeCents === 0;
  const armed = action?.type === "blackjack" && tell.pendingChargeCents > 0;
  return (
    <section className="stage">
      <h2>选择难度</h2>
      <p className="lede">本次行动：{action?.type === "blackjack" ? "赌场 21 点" : action?.type === "stock" ? "交易所炒股" : "账房查错账"}</p>
      <div className="choices">
        {LEVELS.map((level) => (
          <button
            key={level.id}
            type="button"
            className={picked === level.id ? "primary" : ""}
            onClick={() => setPicked(level.id)}
          >
            {level.label}
            <small style={{ display: "block", color: "inherit" }}>{level.blurb}</small>
          </button>
        ))}
      </div>
      {action?.type === "blackjack" && (
        <div className="banner">
          <p>
            破绽「这一眼」{effect.note}
          </p>
          {canTell && (
            <button type="button" onClick={() => game.useDealerTell()}>
              本场使用「这一眼」（先用后扣 {tell.priceCents / 100} 金）
            </button>
          )}
          {armed && <p>本场已启用。胜率加成与首输退本都按配置读取，未写死。</p>}
          {!tell.granted && <p>第 1 夜之前，赌场门口还不会把「这一眼」交给你。</p>}
        </div>
      )}
      <div className="row-btns">
        <button className="primary" type="button" onClick={() => game.selectDifficulty(picked)}>
          进入
        </button>
        <button type="button" onClick={() => game.cancelSelection()}>
          返回日程
        </button>
      </div>
    </section>
  );
}
