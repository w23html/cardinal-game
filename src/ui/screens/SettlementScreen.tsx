import type { GameController } from "../../app/GameController";
import type { BlackjackResultDetail, StockResultDetail, WorkResultDetail } from "../../core/types";
import { formatGold } from "../../core/economy/money";

export function SettlementScreen({ game }: { game: GameController }) {
  const state = game.snapshot;
  const result = state.lastResult;
  const daySettle = state.phase === "day_settle";
  return (
    <section className="stage">
      <h2>{daySettle ? `第 ${state.day} 天夜里结算` : "这一段做完了"}</h2>
      {!daySettle && result && <ResultBlurb resultGame={result.gameId} detail={result.detail} delta={result.deltaCents} />}
      {daySettle && (
        <>
          <p>
            {state.days[state.day].sleptInHall
              ? `食宿不够，扣到 0，今晚睡在${game.configs.game.sleepPlace}。疲惫 ${state.fatigue.tier === 0 ? "已清" : state.fatigue.tier === 1 ? "I" : "II"}。`
              : "食宿已付，欠宿清零。"}
          </p>
          {state.day === 3 && (
            <p className="pending">
              {game.configs.evidenceBundle.note}已扣「{game.configs.evidenceBundle.label}」
              {formatGold(game.configs.game.demoEvidenceBundleCents)} 金（不够就扣到 0），再看余额线。
            </p>
          )}
          {state.day === 3 && state.ending && (
            <p className={state.ending.passed ? "ok-title" : "fail-title"}>
              {state.ending.passed ? "过线。" : "没有过线。"}当前 {formatGold(state.ending.finalGoldCents)} 金。
            </p>
          )}
        </>
      )}
      <div className="choices">
        <button className="primary" type="button" onClick={() => game.acknowledgeSettlement()}>
          {daySettle ? (state.day < 3 ? "进入下一天清晨" : "看结局") : state.days[state.day].apRemaining > 0 ? "回到日程" : "夜里结算"}
        </button>
      </div>
    </section>
  );
}

function ResultBlurb({
  resultGame,
  detail,
  delta,
}: {
  resultGame: string;
  detail: BlackjackResultDetail | StockResultDetail | WorkResultDetail;
  delta: number;
}) {
  if (resultGame === "blackjack" && "handsPlayed" in detail) {
    return (
      <p>
        21 点打了 {detail.handsPlayed} 把，胜 {detail.handsWon}、负 {detail.handsLost}
        {detail.naturalBlackjacks > 0 ? `，黑杰克 ${detail.naturalBlackjacks}` : ""}。
        本场净 {formatGold(delta)} 金
        {detail.refundTotalCents > 0 ? `（含退本 ${formatGold(detail.refundTotalCents)}）` : ""}。
      </p>
    );
  }
  if (resultGame === "work" && "found" in detail) {
    return (
      <p>
        错处 {detail.spots}，找对 {detail.found}，误标 {detail.falsePositives}。入账 {formatGold(delta)} 金。
        {detail.hints.length > 0 && (
          <>
            {" "}
            {detail.hints.join(" ")}
          </>
        )}
      </p>
    );
  }
  if (resultGame === "stock" && "ticks" in detail) {
    return (
      <p>
        这一趟 {detail.ticks} 跳，仓位 {formatGold(detail.startPositionCents)} → {formatGold(detail.endPositionCents)}。
        净 {formatGold(delta)} 金。
        {detail.discoveredThisVisit ? " 羽纹对上了行情。" : ""}
      </p>
    );
  }
  return <p>这段没有进出。净 {formatGold(delta)} 金。</p>;
}
