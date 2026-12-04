import { Application, Container, Graphics, Text } from "pixi.js";
import type { PlayingCard } from "../minigames/blackjack/dealControl";

export interface BlackjackTable {
  render(player: PlayingCard[], dealer: Array<PlayingCard | null>): void;
  destroy(): void;
}

const CARD_W = 58;
const CARD_H = 80;

export async function mountBlackjackTable(host: HTMLElement): Promise<BlackjackTable> {
  const app = new Application();
  await app.init({
    width: 720,
    height: 230,
    background: 0x1a2430,
    antialias: true,
  });
  app.canvas.style.width = "100%";
  app.canvas.style.height = "auto";
  host.append(app.canvas);
  const layer = new Container();
  app.stage.addChild(layer);

  const paint = (cards: Array<PlayingCard | null>, y: number, caption: string) => {
    const label = new Text({
      text: caption,
      style: { fill: 0xe4c56a, fontSize: 14, fontFamily: "sans-serif" },
    });
    label.x = 12;
    label.y = y;
    layer.addChild(label);
    cards.forEach((card, index) => {
      const g = new Graphics();
      const x = 16 + index * (CARD_W + 10);
      const top = y + 24;
      const faceDown = card == null;
      const red = card?.suit === "heart" || card?.suit === "diamond";
      g.roundRect(x, top, CARD_W, CARD_H, 6).fill({ color: faceDown ? 0x243044 : red ? 0xe7c1b8 : 0xd9c7a2 });
      g.roundRect(x, top, CARD_W, CARD_H, 6).stroke({ color: 0x1b140c, width: 2 });
      layer.addChild(g);
      const text = new Text({
        text: faceDown ? "?" : card.rank,
        style: {
          fill: faceDown ? 0xe4c56a : 0x1b140c,
          fontSize: 22,
          fontWeight: "700",
          fontFamily: "sans-serif",
        },
      });
      text.x = x + 14;
      text.y = top + 26;
      layer.addChild(text);
    });
  };

  return {
    render(player, dealer) {
      layer.removeChildren();
      paint(dealer, 8, "庄家");
      paint(player, 118, "你");
    },
    destroy() {
      const canvas = app.canvas;
      app.destroy(true);
      canvas?.remove();
    },
  };
}
