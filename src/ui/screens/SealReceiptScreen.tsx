import type { GameController } from "../../app/GameController";

export function SealReceiptScreen({ game }: { game: GameController }) {
  const seal = game.configs.game.sealReceipt;
  return (
    <section className="stage">
      <h2>月鉴事务所 · 抽屉</h2>
      <p className="lede">{game.configs.sealDemoNote}</p>
      <p>地点：{seal.requiredScene}</p>
      <div className="seal-number">{seal.number}</div>
      <p>这张回执不占行动点，也不扣金。</p>
      <div className="choices">
        <button className="primary" type="button" onClick={() => game.acknowledgeSealReceipt()}>
          放回抽屉，出门
        </button>
      </div>
    </section>
  );
}
