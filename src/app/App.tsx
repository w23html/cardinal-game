import { useEffect, useRef, useState } from "react";
import type { GameController } from "./GameController";
import { GameController as Controller } from "./GameController";
import { loadConfigs } from "../data/loadConfig";
import { createRegistry } from "../minigames/registry";
import { GoldHud } from "../ui/components/GoldHud";
import { PortraitBag } from "../ui/components/PortraitBag";
import { LedgerList } from "../ui/components/LedgerList";
import { TitleScreen } from "../ui/screens/TitleScreen";
import { SealReceiptScreen } from "../ui/screens/SealReceiptScreen";
import { ScheduleScreen } from "../ui/screens/ScheduleScreen";
import { DifficultyScreen } from "../ui/screens/DifficultyScreen";
import { SettlementScreen } from "../ui/screens/SettlementScreen";
import { EndingScreen } from "../ui/screens/EndingScreen";

export function App() {
  const [game, setGame] = useState<GameController | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    let alive = true;
    let unsubscribe = () => {};
    loadConfigs()
      .then((configs) => {
        if (!alive) return;
        const controller = new Controller(configs, createRegistry(configs));
        unsubscribe = controller.subscribe(() => setRev((n) => n + 1));
        setGame(controller);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setError(err instanceof Error ? err.message : "配置没有载入");
      });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  if (error) {
    return (
      <div className="app">
        <p>{error}</p>
      </div>
    );
  }
  if (!game) {
    return (
      <div className="app">
        <p>月鉴事务所 · 载入中</p>
      </div>
    );
  }

  return <Shell game={game} rev={rev} />;
}

function Shell({ game, rev }: { game: GameController; rev: number }) {
  const state = game.snapshot;
  const phase = state.phase;
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (phase !== "minigame" || !el) return;
    game.attachHost(el);
    return () => game.detachHost();
  }, [game, phase]);

  const showGold = phase !== "title";
  return (
    <div className="app" data-rev={rev}>
      <GoldHud
        cents={state.economy.goldCents}
        office={game.configs.game.officeName}
        hero={game.configs.game.heroName}
        showGold={showGold}
      />
      <div className="layout">
        <PortraitBag state={state} hero={game.configs.game.heroName} />
        <main>
          {phase === "title" && <TitleScreen game={game} />}
          {phase === "seal_receipt" && <SealReceiptScreen game={game} />}
          {phase === "schedule" && <ScheduleScreen game={game} />}
          {phase === "difficulty" && <DifficultyScreen game={game} />}
          {phase === "minigame" && <div className="minigame-host stage" ref={hostRef} />}
          {(phase === "action_settle" || phase === "day_settle") && <SettlementScreen game={game} />}
          {phase === "ending" && <EndingScreen game={game} />}
        </main>
        <LedgerList entries={state.economy.ledger} />
      </div>
    </div>
  );
}
