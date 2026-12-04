import { formatGold } from "../../core/economy/money";

export function GoldHud({
  cents,
  office,
  hero,
  showGold,
}: {
  cents: number;
  office: string;
  hero: string;
  showGold: boolean;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-kicker">PLAYABLE DEMO</div>
        <h1>{office}</h1>
        <small>
          {hero} · 三日筹金 · 余额线 100
        </small>
      </div>
      {showGold && (
        <div className="hud-gold">
          <span>余额</span>
          {formatGold(cents)} 金
        </div>
      )}
    </header>
  );
}
