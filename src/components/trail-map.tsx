"use client";

import { useRef, useState } from "react";
import { MAP_H, MAP_W, TRAILHEAD, clamp, smoothLoop } from "@/lib/maplayout";

type MapStop = { id: string; title: string; x: number; y: number };

type Props = {
  stops: MapStop[];
  hereId?: string | null; // "You are here" marker (students)
  doneIds?: string[]; // stops a student already answered
  counts?: Record<string, number>; // students currently at each stop (teacher live view)
  labels?: boolean;
  labelSize?: number;
  editable?: boolean; // teacher can drag pins
  onMove?: (id: string, x: number, y: number) => void;
  title?: string;
};

const PINES: [number, number, number][] = [
  [40, 150, 1], [72, 176, 0.8], [130, 120, 0.9], [168, 205, 0.8], [578, 214, 0.9],
  [390, 344, 0.8], [430, 334, 1], [210, 344, 0.7], [36, 252, 0.8], [520, 330, 0.85], [300, 150, 0.7],
];
const OAKS: [number, number, number][] = [[330, 262, 0.9], [262, 266, 0.8], [362, 238, 0.7], [470, 300, 0.8]];

function Pine({ x, y, s, c = "#298E4E" }: { x: number; y: number; s: number; c?: string }) {
  return (
    <g>
      <polygon points={`${x},${y - 26 * s} ${x - 13 * s},${y} ${x + 13 * s},${y}`} fill={c} />
      <polygon points={`${x},${y - 38 * s} ${x - 10 * s},${y - 16 * s} ${x + 10 * s},${y - 16 * s}`} fill={c} />
      <rect x={x - 2 * s} y={y} width={4 * s} height={7 * s} fill="#2D3047" />
    </g>
  );
}
function Oak({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g>
      <rect x={x - 2.5 * s} y={y - 4 * s} width={5 * s} height={12 * s} fill="#2D3047" />
      <circle cx={x} cy={y - 14 * s} r={14 * s} fill="#A7FF85" stroke="#298E4E" strokeWidth={2} />
      <circle cx={x + 9 * s} cy={y - 8 * s} r={9 * s} fill="#A7FF85" stroke="#298E4E" strokeWidth={2} />
    </g>
  );
}

export function TrailMap({
  stops, hereId, doneIds = [], counts, labels = true, labelSize = 13, editable, onMove, title,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const near = (x: number, y: number) => stops.some((s) => Math.hypot(s.x - x, s.y - y) < 34) || Math.hypot(TRAILHEAD.x - x, TRAILHEAD.y - y) < 30;
  const path = smoothLoop([TRAILHEAD, ...stops]);

  const toMap = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      x: Math.round(clamp(((e.clientX - r.left) / r.width) * MAP_W, 20, MAP_W - 20)),
      y: Math.round(clamp(((e.clientY - r.top) / r.height) * MAP_H, 20, MAP_H - 20)),
    };
  };

  const placed = labels ? placeLabels(stops, labelSize) : [];
  const here = stops.find((s) => s.id === hereId);
  const aria =
    title ??
    `Trail map with ${stops.length} stops${here ? `. You are at stop ${stops.indexOf(here) + 1}, ${here.title}` : ""}`;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      className="block h-auto w-full touch-none select-none"
      role="img"
      aria-label={aria}
      onPointerMove={(e) => drag && onMove?.(drag, toMap(e).x, toMap(e).y)}
      onPointerUp={() => setDrag(null)}
      onPointerLeave={() => setDrag(null)}
    >
      <rect width={MAP_W} height={MAP_H} rx={18} fill="#FEF9D7" />
      <ellipse cx={540} cy={320} rx={150} ry={70} fill="#A7FF85" opacity={0.55} />
      <ellipse cx={110} cy={70} rx={160} ry={60} fill="#A7FF85" opacity={0.45} />
      <path d="M-10 78 C 120 40, 210 118, 330 104 S 520 30, 610 62" fill="none" stroke="#A4DEF9" strokeWidth={30} strokeLinecap="round" />
      <path d="M-10 78 C 120 40, 210 118, 330 104 S 520 30, 610 62" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeDasharray="14 18" opacity={0.8} />
      {PINES.filter(([x, y]) => !near(x, y - 14)).map(([x, y, s], i) => <Pine key={`p${i}`} x={x} y={y} s={s} />)}
      {OAKS.filter(([x, y]) => !near(x, y - 12)).map(([x, y, s], i) => <Oak key={`o${i}`} x={x} y={y} s={s} />)}

      <path d={path} fill="none" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
      <path d={path} fill="none" stroke="#2D3047" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />

      {/* trailhead */}
      <g>
        <rect x={TRAILHEAD.x - 14} y={TRAILHEAD.y - 14} width={28} height={28} rx={6} fill="#132702" />
        <text x={TRAILHEAD.x} y={TRAILHEAD.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#FFFFFF" fontFamily="Space Grotesk, sans-serif">P</text>
        {labels && (
          <text x={TRAILHEAD.x} y={TRAILHEAD.y - 22} textAnchor="middle" fontSize={labelSize - 1} fontWeight={600} fill="#2D3047" stroke="#FEF9D7" strokeWidth={4} paintOrder="stroke" fontFamily="Inter, sans-serif">Start</text>
        )}
      </g>

      {stops.map((s, i) => {
        const isHere = s.id === hereId;
        const done = doneIds.includes(s.id);
        const fill = isHere ? "#298E4E" : done ? "#132702" : "#2D3047";
        const lab = placed[i];
        const n = counts?.[s.id];
        return (
          <g
            key={s.id}
            style={{ cursor: editable ? (drag === s.id ? "grabbing" : "grab") : "default" }}
            onPointerDown={(e) => {
              if (!editable) return;
              (e.target as Element).setPointerCapture?.(e.pointerId);
              setDrag(s.id);
            }}
          >
            {isHere && (
              <>
                <circle cx={s.x} cy={s.y} r={30} fill="#A7FF85" opacity={0.6} />
                <circle cx={s.x} cy={s.y} r={24} fill="none" stroke="#298E4E" strokeWidth={4} />
              </>
            )}
            {editable && <circle cx={s.x} cy={s.y} r={24} fill="transparent" />}
            <circle cx={s.x} cy={s.y} r={16} fill={fill} stroke="#FFFFFF" strokeWidth={3} />
            <text x={s.x} y={s.y + 5.5} textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontWeight={700} fontSize={16} fill="#FFFFFF">
              {done && !isHere ? "✓" : i + 1}
            </text>
            {lab && (
              <text
                x={lab.x}
                y={lab.y}
                textAnchor={lab.anchor}
                fontFamily="Inter, sans-serif"
                fontWeight={600}
                fontSize={labelSize}
                fill="#2D3047"
                stroke="#FEF9D7"
                strokeWidth={4}
                paintOrder="stroke"
              >
                {s.title}
              </text>
            )}
            {!!n && (
              <g>
                <rect x={s.x + 8} y={s.y - 36} width={40} height={22} rx={11} fill="#FFFFFF" stroke="#298E4E" strokeWidth={2.5} />
                <text x={s.x + 28} y={s.y - 20} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={700} fontSize={13} fill="#2D3047">{n}</text>
              </g>
            )}
          </g>
        );
      })}

      {here && (
        <g pointerEvents="none">
          <rect x={here.x - 52} y={here.y + 26} width={104} height={26} rx={13} fill="#A7FF85" stroke="#132702" strokeWidth={1.5} />
          <text x={here.x} y={here.y + 44} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={700} fontSize={13} fill="#132702">You are here</text>
        </g>
      )}

      <g transform="translate(560 320)">
        <circle r={18} fill="#FFFFFF" opacity={0.9} />
        <path d="M0 -12 L6 6 L0 2 L-6 6 Z" fill="#2D3047" />
        <text y={-22} textAnchor="middle" fontFamily="Inter, sans-serif" fontSize={11} fontWeight={700} fill="#2D3047">N</text>
      </g>
    </svg>
  );
}

type Box = { x0: number; y0: number; x1: number; y1: number };
const hit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Put each stop's name where it doesn't cover other pins, other names or the map edge. */
function placeLabels(stops: MapStop[], size: number) {
  const pins: Box[] = stops.map((s) => ({ x0: s.x - 18, y0: s.y - 18, x1: s.x + 18, y1: s.y + 18 }));
  pins.push({ x0: TRAILHEAD.x - 16, y0: TRAILHEAD.y - 40, x1: TRAILHEAD.x + 16, y1: TRAILHEAD.y + 16 });
  const taken: Box[] = [];
  return stops.map((s, i) => {
    const w = s.title.length * size * 0.56;
    const h = size * 1.2;
    const options: { x: number; y: number; anchor: "start" | "end" | "middle"; box: Box }[] = [
      { x: s.x + 24, y: s.y + 5, anchor: "start", box: { x0: s.x + 22, y0: s.y - h / 2, x1: s.x + 24 + w, y1: s.y + h / 2 } },
      { x: s.x - 24, y: s.y + 5, anchor: "end", box: { x0: s.x - 24 - w, y0: s.y - h / 2, x1: s.x - 22, y1: s.y + h / 2 } },
      { x: s.x, y: s.y + 36, anchor: "middle", box: { x0: s.x - w / 2, y0: s.y + 22, x1: s.x + w / 2, y1: s.y + 22 + h } },
      { x: s.x, y: s.y - 26, anchor: "middle", box: { x0: s.x - w / 2, y0: s.y - 26 - h, x1: s.x + w / 2, y1: s.y - 22 } },
    ];
    const inside = (b: Box) => b.x0 >= 4 && b.x1 <= MAP_W - 4 && b.y0 >= 4 && b.y1 <= MAP_H - 4;
    const free = (b: Box) => inside(b) && !pins.some((p, j) => j !== i && hit(p, b)) && !taken.some((t) => hit(t, b));
    const pick = options.find((o) => free(o.box)) ?? options.find((o) => inside(o.box)) ?? options[0];
    taken.push(pick.box);
    return pick;
  });
}

/** Decorative hills, pines and a river for the student screens. */
export function Landscape({ dark = false, height = 90 }: { dark?: boolean; height?: number }) {
  const w = 390;
  const h = height;
  const ty = dark ? 0.8 : 0.62;
  const trees: [number, number, number][] = [[30, ty, 1.1], [62, ty + 0.04, 0.8], [300, ty - 0.02, 1.2], [336, ty + 0.04, 0.9], [360, ty, 0.7], [170, ty + 0.06, 0.8]];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block w-full" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 ${h * 0.55} C ${w * 0.2} ${h * 0.3}, ${w * 0.4} ${h * 0.35}, ${w * 0.55} ${h * 0.5} S ${w * 0.85} ${h * 0.25}, ${w} ${h * 0.42} V ${h} H0 Z`} fill="#298E4E" opacity={dark ? 1 : 0.3} />
      <path d={`M0 ${h * 0.75} C ${w * 0.25} ${h * 0.6}, ${w * 0.5} ${h * 0.8}, ${w * 0.75} ${h * 0.66} S ${w} ${h * 0.7}, ${w} ${h * 0.7} V ${h} H0 Z`} fill="#A7FF85" />
      {trees.map(([x, f, s], i) => (
        <Pine key={i} x={x} y={Math.round(h * f)} s={s} c={dark ? "#132702" : "#298E4E"} />
      ))}
      <path d={`M-10 ${h - 14} C 80 ${h - 30}, 160 ${h - 2}, 240 ${h - 16} S 360 ${h - 26}, ${w + 10} ${h - 12}`} fill="none" stroke="#A4DEF9" strokeWidth={16} strokeLinecap="round" />
      <path d={`M-10 ${h - 14} C 80 ${h - 30}, 160 ${h - 2}, 240 ${h - 16} S 360 ${h - 26}, ${w + 10} ${h - 12}`} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="10 14" opacity={0.8} />
    </svg>
  );
}
