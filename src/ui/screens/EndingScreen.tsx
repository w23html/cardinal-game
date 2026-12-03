import type { GameController } from "../../app/GameController";
import { formatGold } from "../../core/economy/money";

export function EndingScreen({ game }: { game: GameController }) {
  const ending = game.snapshot.ending;
  const restart = game.configs.game.chapterRestart;
  if (!ending) {
    return (
      <section className="stage">
        <h2>结局还没判定</h2>
      </section>
    );
  }
  return (
    <section className="stage">
      <h2 className={ending.passed ? "ok-title" : "fail-title"}>{ending.title}</h2>
      <p>{ending.body}</p>
      <p>结算余额 {formatGold(ending.finalGoldCents)} 金。余额线 {formatGold(game.configs.game.thresholdGoldCents)} 金。</p>
      {!ending.passed && (
        <p className="footnote">失败场面到此为止。没有印面，也不出示印号。</p>
      )}
      <p className="pending">
        重开规则{restart.status}。{game.configs.chapterRestartNote}
        {restart.rule}
      </p>
      <div className="choices">
        <button className="primary" type="button" onClick={() => game.retryFromDay1()}>
          从第 1 天清晨整章重开
        </button>
      </div>
    </section>
  );
}
