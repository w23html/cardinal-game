import type { LedgerEntry } from "../../core/types";
import { formatGold } from "../../core/economy/money";
import { slotLabel } from "../../core/economy/EconomyService";

const SOURCE: Record<LedgerEntry["source"], string> = {
  boot: "开局",
  blackjack: "21 点",
  stock: "炒股",
  work: "查错账",
  lodge: "食宿",
  item: "这一眼",
  blackjack_refund: "退本金",
  demo_evidence_bundle: "情报筹备",
  debug: "调试",
};

export function LedgerList({ entries }: { entries: LedgerEntry[] }) {
  const rows = [...entries].reverse().slice(0, 24);
  return (
    <aside className="side">
      <h3>账本</h3>
      {rows.length === 0 ? (
        <p className="lede">还没有进出。</p>
      ) : (
        <ul className="ledger">
          {rows.map((entry) => (
            <li key={entry.id}>
              <span>
                {SOURCE[entry.source]} · {entry.note}
              </span>
              <span className={entry.amountCents >= 0 ? "amt pos" : "amt neg"}>
                {entry.amountCents >= 0 ? "+" : ""}
                {formatGold(entry.amountCents)}
              </span>
              <span className="meta">
                第 {entry.day} 天 {slotLabel(entry.slot)} · 余 {formatGold(entry.balanceAfterCents)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
