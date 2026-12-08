/** Map geometry shared by the teacher editor and student map. Coordinates are in a 600x360 box. */
export const MAP_W = 600;
export const MAP_H = 360;
export const TRAILHEAD = { x: 70, y: 318 };

/** Default pin positions: spread stops around a loop that starts and ends at the trailhead. */
export function defaultPositions(n: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 1); // 0..1 along the loop, excluding the trailhead
    const a = Math.PI * 0.95 + t * Math.PI * 1.9; // sweep around an ellipse
    const x = 320 + 215 * Math.cos(a) + (i % 2 === 0 ? 12 : -12);
    const y = 205 + 105 * Math.sin(a);
    out.push({ x: Math.round(clamp(x, 40, 560)), y: Math.round(clamp(y, 140, 330)) });
  }
  return out;
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Smooth path (Catmull-Rom to Bezier) through points, closed back to the first point. */
export function smoothLoop(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return "";
  const p = [...pts, pts[0]];
  let d = `M${p[0].x} ${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[p.length - 2];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p[1];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}
