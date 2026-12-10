/**
 * FX tied to what actually happens (REFACTOR_NOTES V17), computed by the scene renderer from the
 * staging: motion trails behind whatever moves, impact strokes where a drawing makes contact,
 * and "click" marks when a mechanism changes state. World space (moves with the camera).
 */
import React from "react";
import { COLORS } from "../../theme";

export type Trail = { x: number; y: number; vx: number; vy: number; size: number; ink: string };
export type Burst = { x: number; y: number; age: number; size: number; kind: "impact" | "click"; color: string };

/** Three flat dashes behind a moving subject, longer and stronger with speed. */
const TrailMarks: React.FC<{ t: Trail }> = ({ t }) => {
  const speed = Math.hypot(t.vx, t.vy);
  const ux = t.vx / speed;
  const uy = t.vy / speed;
  const len = Math.min(110, 30 + speed * 1.6);
  const opacity = Math.min(0.75, (speed - 4) / 18);
  return (
    <g opacity={opacity}>
      {[-1, 0, 1].map((k) => {
        const ox = -uy * k * t.size * 0.18;
        const oy = ux * k * t.size * 0.18;
        const back = t.size * 0.42 + Math.abs(k) * 14;
        const x0 = t.x + ox - ux * back;
        const y0 = t.y + oy - uy * back;
        const l = len * (k === 0 ? 1 : 0.7);
        return <line key={k} x1={x0} y1={y0} x2={x0 - ux * l} y2={y0 - uy * l} stroke={t.ink} strokeWidth={5} strokeLinecap="round" />;
      })}
    </g>
  );
};

/** Impact: 6 strokes fly out and retract over 12 frames. Click: 3 short ticks above, 8 frames. */
const BurstMarks: React.FC<{ b: Burst }> = ({ b }) => {
  const life = b.kind === "impact" ? 12 : 8;
  if (b.age < 0 || b.age > life) return null;
  const u = b.age / life;
  const out = Math.sin(Math.PI * Math.min(1, u * 1.3));
  if (b.kind === "click") {
    return (
      <g opacity={1 - u * 0.6}>
        {[-1, 0, 1].map((k) => {
          const a = (-90 + k * 32) * (Math.PI / 180);
          const r0 = b.size * 0.5 + 6;
          const r1 = r0 + 26 * out;
          return (
            <line
              key={k}
              x1={b.x + Math.cos(a) * r0}
              y1={b.y + Math.sin(a) * r0}
              x2={b.x + Math.cos(a) * r1}
              y2={b.y + Math.sin(a) * r1}
              stroke={b.color}
              strokeWidth={6}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    );
  }
  return (
    <g>
      {Array.from({ length: 6 }, (_, k) => {
        const a = ((k * 60 + 30) * Math.PI) / 180;
        const r0 = b.size * 0.22 + 10 * u;
        const r1 = r0 + 40 * out;
        return (
          <line
            key={k}
            x1={b.x + Math.cos(a) * r0}
            y1={b.y + Math.sin(a) * r0}
            x2={b.x + Math.cos(a) * r1}
            y2={b.y + Math.sin(a) * r1}
            stroke={k % 2 === 0 ? b.color : COLORS.ink}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

export const ActionFx: React.FC<{ trails: Trail[]; bursts: Burst[]; width: number; height: number }> = ({ trails, bursts, width, height }) => {
  if (!trails.length && !bursts.length) return null;
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}>
      {trails.map((t, i) => (
        <TrailMarks key={`t${i}`} t={t} />
      ))}
      {bursts.map((b, i) => (
        <BurstMarks key={`b${i}`} b={b} />
      ))}
    </svg>
  );
};

/** Horizontal speed streaks across the frame during a whip pan (screen space). */
export const WhipStreaks: React.FC<{ speed: number; width: number; height: number; seed: number }> = ({ speed, width, height, seed }) => {
  if (speed < 0.05) return null;
  const rows = Array.from({ length: 9 }, (_, i) => {
    const r = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
    const f = r - Math.floor(r);
    return { y: height * (0.4 + 0.045 * i), x: width * (0.05 + 0.5 * f), len: width * (0.25 + 0.35 * f) };
  });
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {rows.map((r, i) => (
        <line key={i} x1={r.x} y1={r.y} x2={r.x + r.len} y2={r.y} stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" opacity={0.28 * speed} />
      ))}
    </svg>
  );
};
