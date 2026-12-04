import type { ReactNode } from "react";

/** Host frame for Pixi views. The table and the K-line mount their own canvases in later milestones. */
export function PixiHost({ children }: { children?: ReactNode }) {
  return <div className="pixi-host">{children}</div>;
}
