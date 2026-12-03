import type { GameController } from "../../app/GameController";
import { shouldShowDebugSkillBand, type SkillBand } from "../../core/types";
import { casinoOpen } from "../../core/schedule/ScheduleService";
import { tellItem } from "../../core/state/GameStore";

const BANDS: SkillBand[] = ["novice", "normal", "expert"];
const BAND_LABEL: Record<SkillBand, string> = { novice: "新手", normal: "正常", expert: "高手" };

export function ScheduleScreen({ game }: { game: GameController }) {
  const state = game.snapshot;
  const tell = tellItem(state);
  const names = game.configs.evidenceDisplayNames;
  const open = casinoOpen(state);
  const showDebug = shouldShowDebugSkillBand({
    viteDev: import.meta.env.DEV,
    urlSearch: typeof window === "undefined" ? "" : window.location.search,
  });
  return (
    <section className="stage">
      <h2>{state.slot === "day" ? "白天" : "夜里"}可以做一件事</h2>
      <p className="lede">三个入口各占 1 点行动。难度进门再选，默认标准。</p>
      {game.banner && <div className="banner">{game.banner}</div>}
      <p>
        「这一眼」：
        {tell.granted ? (tell.usesLeft > 0 ? "已入手，尚未使用" : "本局已经用过") : "还没到手"}
        {tell.pendingChargeCents > 0 ? " · 场后待扣" : ""}
      </p>
      <div className="actions">
        {game.configs.actions.map((action) => {
          const disabled = action.id === "blackjack" && !open;
          return (
            <button
              key={action.id}
              className="action"
              type="button"
              disabled={disabled}
              onClick={() => game.selectAction(action.id)}
            >
              <b>{action.label}</b>
              <small>
                {action.place}
                {disabled ? " · 今天的把数已经用完" : ""}
              </small>
            </button>
          );
        })}
      </div>
      {showDebug && (
        <div className="debug">
          <label>
            调试发挥档（正式游玩固定「正常」，待制作人拍板的推荐）{" "}
            <select
              value={game.playSkill}
              onChange={(event) => game.setSkillBand(event.target.value as SkillBand)}
            >
              {BANDS.map((band) => (
                <option key={band} value={band}>
                  {BAND_LABEL[band]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <p className="footnote">
        证据显示名（只列名字，Demo 不发放、不设商店）：F1 {names.F1}；F3 {names.F3}；E4_half {names.E4_half}。
      </p>
    </section>
  );
}
