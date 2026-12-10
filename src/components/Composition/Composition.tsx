/**
 * Composition furniture (src/layout/compositions.ts): what a named composition draws besides the
 * scene's own cast and props. World pieces sit behind props; HUD pieces sit with the captions.
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CompositionName } from "../../catalog";
import {
  crowdFigures,
  diagramBoardRect,
  splitCaptionBoxes,
  splitPanels,
  timelineStripBox,
} from "../../layout/compositions";
import { COLORS, FONTS, SPRINGS, TONES } from "../../theme";
import { Stickman } from "../Stickman/Stickman";

const usePop = (delay: number, dur = 12) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return Math.max(0, Math.min(1, spring({ frame: frame - delay, fps, config: SPRINGS.snappy, durationInFrames: dur })));
};

/** Blueprint board behind a diagram: grid paper, pinned corners. */
const DiagramBoard: React.FC = () => {
  const r = diagramBoardRect();
  const pop = usePop(0, 10);
  const w = r.x1 - r.x0;
  const h = r.y1 - r.y0;
  const step = 36;
  const lines: React.ReactNode[] = [];
  for (let x = step; x < w; x += step) lines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={h} />);
  for (let y = step; y < h; y += step) lines.push(<line key={`h${y}`} x1={0} y1={y} x2={w} y2={y} />);
  return (
    <svg
      width={w + 20}
      height={h + 20}
      style={{
        position: "absolute",
        left: r.x0 - 10,
        top: r.y0 - 10,
        transform: `scale(${0.94 + 0.06 * pop}) rotate(-0.6deg)`,
        opacity: pop,
        pointerEvents: "none",
      }}
    >
      <g transform="translate(10 10)">
        <rect x={6} y={8} width={w} height={h} rx={14} fill={COLORS.ink} opacity={0.18} />
        <rect width={w} height={h} rx={14} fill={COLORS.night} stroke={COLORS.ink} strokeWidth={5} />
        <g stroke={COLORS.paper} strokeWidth={1.4} opacity={0.13}>
          {lines}
        </g>
        <rect x={14} y={14} width={w - 28} height={h - 28} rx={8} fill="none" stroke={COLORS.paper} strokeWidth={2.5} strokeDasharray="14 10" opacity={0.35} />
        {[
          [18, 18],
          [w - 18, 18],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={9} fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={3} />
        ))}
      </g>
    </svg>
  );
};

/** Two framed panels and a torn divider for before / after comparisons. */
const SplitPanels: React.FC = () => {
  const [a, b] = splitPanels();
  const pop = usePop(0, 10);
  const panel = (r: typeof a, fill: string, key: string) => (
    <rect key={key} x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} rx={18} fill={fill} stroke={COLORS.ink} strokeWidth={5} opacity={0.92} />
  );
  return (
    <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: pop, pointerEvents: "none" }}>
      {panel(a, TONES.paperWarm, "a")}
      {panel(b, TONES.tealSoft, "b")}
    </svg>
  );
};

/** Faceless, small background crowd (behind everyone, never linted). */
const Crowd: React.FC<{ seed: number; night: boolean }> = ({ seed, night }) => (
  <>
    {crowdFigures(seed).map((f, i) => (
      <div key={i} style={{ position: "absolute", inset: 0, opacity: 0.45, pointerEvents: "none" }}>
        <Stickman
          pose={i % 3 === 0 ? "point" : i % 3 === 1 ? "look-up" : "idle"}
          x={f.x}
          y={f.y}
          scale={f.scale}
          flip={f.flip}
          faceless
          seed={`crowd-${seed}-${i}`}
          delay={2 + i}
          shadow={false}
          color={night ? COLORS.paper : TONES.inkSoft}
        />
      </div>
    ))}
  </>
);

export const CompositionWorld: React.FC<{ composition?: CompositionName; seed: number; night: boolean }> = ({
  composition,
  seed,
  night,
}) => {
  if (composition === "diagramBoard") return <DiagramBoard />;
  if (composition === "splitCompare") return <SplitPanels />;
  if (composition === "crowd") return <Crowd seed={seed} night={night} />;
  return null;
};

const chip = (text: string, accent: string): React.CSSProperties => ({
  position: "absolute",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: TONES.paperLight,
  border: `4px solid ${COLORS.ink}`,
  borderBottom: `9px solid ${accent}`,
  borderRadius: 14,
  fontFamily: FONTS.display,
  fontWeight: 800,
  fontSize: text.length > 12 ? 30 : 36,
  color: COLORS.ink,
  whiteSpace: "nowrap",
  overflow: "hidden",
});

/** Panel captions for splitCompare (screen space). */
const PanelCaptions: React.FC<{ panels: readonly [string, string] }> = ({ panels }) => {
  const boxes = splitCaptionBoxes();
  const pops = [usePop(4), usePop(9)];
  return (
    <>
      {boxes.map((r, i) => (
        <div
          key={i}
          style={{
            ...chip(panels[i], i === 0 ? COLORS.coral : COLORS.teal),
            left: r.x0,
            top: r.y0,
            width: r.x1 - r.x0,
            height: r.y1 - r.y0,
            transform: `scale(${0.7 + 0.3 * pops[i]}) rotate(${i === 0 ? -1.5 : 1.5}deg)`,
            opacity: pops[i],
          }}
        >
          {panels[i]}
        </div>
      ))}
    </>
  );
};

/** Year ticks across the top of the stage, the current one highlighted (screen space). */
const TimelineStrip: React.FC<{ years: number[]; current?: number }> = ({ years, current }) => {
  const r = timelineStripBox();
  const frame = useCurrentFrame();
  const pop = usePop(2, 10);
  if (years.length === 0) return null;
  const lo = Math.min(...years);
  const hi = Math.max(...years);
  const span = Math.max(1, hi - lo);
  const pad = 46;
  const xOf = (y: number) => r.x0 + pad + ((y - lo) / span) * (r.x1 - r.x0 - 2 * pad);
  const midY = (r.y0 + r.y1) / 2;
  const cx = current !== undefined ? xOf(current) : undefined;
  const marker = interpolate(frame, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: pop, pointerEvents: "none" }}>
      <rect x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} rx={20} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={4} />
      <line x1={r.x0 + pad - 18} y1={midY + 10} x2={r.x1 - pad + 18} y2={midY + 10} stroke={COLORS.ink} strokeWidth={5} strokeLinecap="round" />
      {years.map((y) => {
        const on = y === current;
        return (
          <g key={y}>
            <circle cx={xOf(y)} cy={midY + 10} r={on ? 12 : 8} fill={on ? COLORS.amber : COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
            <text
              x={xOf(y)}
              y={midY - 12}
              textAnchor="middle"
              fontFamily={FONTS.display}
              fontWeight={800}
              fontSize={on ? 30 : 24}
              fill={on ? COLORS.ink : TONES.inkMuted}
            >
              {y}
            </text>
          </g>
        );
      })}
      {cx !== undefined && (
        <circle cx={cx} cy={midY + 10} r={12 + 16 * marker} fill="none" stroke={COLORS.amber} strokeWidth={5 * (1 - marker) + 1} opacity={1 - marker * 0.7} />
      )}
    </svg>
  );
};

export const CompositionHud: React.FC<{
  composition?: CompositionName;
  panels?: readonly [string, string];
  years: number[];
  currentYear?: number;
}> = ({ composition, panels, years, currentYear }) => {
  if (composition === "splitCompare" && panels) return <PanelCaptions panels={panels} />;
  if (composition === "timelineStrip") return <TimelineStrip years={years} current={currentYear} />;
  return null;
};
