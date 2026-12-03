export interface LogoPoint {
  x: number;
  y: number;
}

export interface SealMark {
  x: number;
  y: number;
  r: number;
  color: string;
}

/** Jagged feather edge. Five barbs, one per tick of the supplied signs. */
export function featherEdge(signs: number[], size = 128): LogoPoint[] {
  const points: LogoPoint[] = [];
  const count = Math.max(signs.length, 1);
  for (let i = 0; i < signs.length; i++) {
    const t = (i + 0.5) / count;
    const x = size * (0.16 + t * 0.58);
    const y = size * (0.84 - t * 0.62);
    const sign = signs[i] ?? 1;
    const jag = (sign >= 0 ? -1 : 1) * (size * (0.1 + i * 0.012));
    points.push({ x, y });
    points.push({ x: x + size * 0.16, y: y + jag });
  }
  return points;
}

export function sealMarks(size = 128): SealMark[] {
  return [
    { x: size * 0.32, y: size * 0.62, r: size * 0.125, color: "#8c2f2f" },
    { x: size * 0.44, y: size * 0.54, r: size * 0.11, color: "#a33b3b" },
    { x: size * 0.38, y: size * 0.7, r: size * 0.095, color: "#6e2424" },
  ];
}

/** Three wax seals on a feather whose saw edge is the day's five ticks. */
export function lanyuLogoSvg(signs: number[], size = 128): string {
  const edge = featherEdge(signs, size);
  const path = edge
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
  const seals = sealMarks(size)
    .map((seal) => `<circle cx="${seal.x.toFixed(1)}" cy="${seal.y.toFixed(1)}" r="${seal.r.toFixed(1)}" fill="${seal.color}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="澜羽徽标">${seals}<path d="${path}" fill="none" stroke="#e4c56a" stroke-width="3"/></svg>`;
}

export function ordinaryLogoSvg(id: "goldport_appraisal" | "northreef_shipping"): string {
  if (id === "goldport_appraisal") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="金港公估">
      <rect x="58" y="28" width="12" height="48" fill="#c4a35a"/>
      <rect x="36" y="70" width="56" height="8" fill="#c4a35a"/>
      <circle cx="36" cy="92" r="14" fill="#e4c56a"/>
      <rect x="78" y="78" width="22" height="22" fill="#8c2f2f"/>
    </svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="北矶航业">
    <rect x="78" y="24" width="10" height="70" fill="#d9c7a2"/>
    <polygon points="88,24 110,40 88,56" fill="#e4c56a"/>
    <polygon points="20,96 108,96 96,112 32,112" fill="#2a4b7c"/>
  </svg>`;
}
