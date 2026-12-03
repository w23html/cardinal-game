import { Application, Container, Graphics, Text } from "pixi.js";
import type { QuoteTick } from "../minigames/stock/priceEngine";
import { sealMarks, type LogoPoint } from "../minigames/stock/logo";

export interface StockChart {
  render(ticks: QuoteTick[], revealed: number, logo: LogoPoint[] | null): void;
  destroy(): void;
}

export async function mountStockChart(host: HTMLElement): Promise<StockChart> {
  const app = new Application();
  await app.init({ width: 720, height: 260, background: 0x141820, antialias: true });
  app.canvas.style.width = "100%";
  app.canvas.style.height = "auto";
  host.append(app.canvas);
  const layer = new Container();
  app.stage.addChild(layer);

  return {
    render(ticks, revealed, logo) {
      layer.removeChildren();
      const visible = ticks.slice(0, revealed);
      const prices = visible.flatMap((tick) => [tick.open, tick.close]);
      const min = prices.length ? Math.min(...prices) : 0;
      const max = prices.length ? Math.max(...prices) : 1;
      const span = Math.max(0.01, max - min);
      const chartW = logo ? 460 : 680;
      visible.forEach((tick, index) => {
        const x = 28 + index * (chartW / 6);
        const yOf = (price: number) => 200 - ((price - min) / span) * 160;
        const top = Math.min(yOf(tick.open), yOf(tick.close));
        const height = Math.max(4, Math.abs(yOf(tick.close) - yOf(tick.open)));
        const up = tick.close >= tick.open;
        const body = new Graphics();
        body.rect(x, top, 22, height).fill({ color: up ? 0x8dcead : 0xe07a7a });
        layer.addChild(body);
      });
      if (!logo) return;
      const scale = 150 / 128;
      const ox = 530;
      const oy = 40;
      const edge = new Graphics();
      logo.forEach((point, index) => {
        const x = ox + point.x * scale;
        const y = oy + point.y * scale;
        if (index === 0) edge.moveTo(x, y);
        else edge.lineTo(x, y);
      });
      edge.stroke({ width: 3, color: 0xe4c56a });
      layer.addChild(edge);
      for (const seal of sealMarks(128)) {
        const wax = new Graphics();
        wax.circle(ox + seal.x * scale, oy + seal.y * scale, seal.r * scale).fill({ color: Number.parseInt(seal.color.slice(1), 16) });
        layer.addChild(wax);
      }
      const caption = new Text({
        text: "羽缘 = 当日 5 跳",
        style: { fill: 0xc9bba6, fontSize: 12, fontFamily: "sans-serif" },
      });
      caption.x = 540;
      caption.y = 12;
      layer.addChild(caption);
    },
    destroy() {
      const canvas = app.canvas;
      app.destroy(true);
      canvas?.remove();
    },
  };
}
