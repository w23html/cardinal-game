import type { GameController } from "../../app/GameController";

export function TitleScreen({ game }: { game: GameController }) {
  const { officeName, heroName } = game.configs.game;
  return (
    <section className="stage">
      <h2>{officeName}</h2>
      <p className="lede">
        {heroName}要在三天里把 3 金做到 100 金余额线。没有正片剧情，只有赌场、交易所和账房。
      </p>
      <div className="choices">
        <button className="primary" type="button" onClick={() => game.newGame()}>
          新游戏
        </button>
        <button type="button" disabled={!game.hasContinue()} onClick={() => game.continueGame()}>
          继续未结束的一局
        </button>
      </div>
      <p className="footnote">
        继续只恢复还没进结局的会话。失败之后不能读档改写，只能整章重开。
      </p>
    </section>
  );
}
