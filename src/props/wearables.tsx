import React from "react";
import { Easing, interpolate } from "remotion";
import { COLORS, TONES } from "../theme";
import { DiagramHalo, mkStroke, type DrawingProps, stateMix } from "./shared";

/** Interlocking-teeth modern zipper with animated slider zipping smoothly closed. */
export const Zipper: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
  const s = mkStroke(sw);
  const zipP = interpolate(localFrame, [8, 42], [0.22, 0.76], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sliderY = 166 - zipP * 112;
  const closedRows = [166, 152, 138, 124, 110, 96, 82, 68, 54];

  return (
    <g>
      {showHalo && <DiagramHalo r={92} />}
      <path
        d={`M 62 178 L 62 ${sliderY.toFixed(1)} L 34 26 L 60 22 L 86 ${sliderY.toFixed(1)} L 86 178 Z`}
        fill={TONES.tealSoft}
        {...s}
      />
      <path
        d={`M 138 178 L 138 ${sliderY.toFixed(1)} L 166 26 L 140 22 L 114 ${sliderY.toFixed(1)} L 114 178 Z`}
        fill={TONES.tealSoft}
        {...s}
      />
      <path
        d={`M 71 172 L 71 ${sliderY.toFixed(1)} L 46 28`}
        fill="none"
        stroke={TONES.inkSoft}
        strokeWidth={sw * 0.52}
        strokeDasharray="6 6"
        strokeLinecap="round"
      />
      <path
        d={`M 129 172 L 129 ${sliderY.toFixed(1)} L 154 28`}
        fill="none"
        stroke={TONES.inkSoft}
        strokeWidth={sw * 0.52}
        strokeDasharray="6 6"
        strokeLinecap="round"
      />

      {closedRows.map((ry, i) => {
        if (ry >= sliderY + 6) {
          const isLeft = i % 2 === 0;
          return (
            <rect
              key={ry}
              x={isLeft ? 83 : 99}
              y={ry - 4}
              width={18}
              height={9}
              rx={3}
              fill={accent}
              {...s}
              strokeWidth={sw * 0.72}
            />
          );
        }
        if (ry <= sliderY - 12) {
          const spread = ((sliderY - ry) / Math.max(20, sliderY - 22)) * 28;
          return (
            <g key={ry}>
              <rect
                x={82 - spread}
                y={ry - 4}
                width={15}
                height={8}
                rx={2.5}
                fill={accent}
                {...s}
                strokeWidth={sw * 0.68}
              />
              <rect
                x={103 + spread}
                y={ry - 4}
                width={15}
                height={8}
                rx={2.5}
                fill={accent}
                {...s}
                strokeWidth={sw * 0.68}
              />
            </g>
          );
        }
        return null;
      })}

      <rect x={78} y={170} width={44} height={11} rx={4} fill={COLORS.ink} {...s} strokeWidth={sw * 0.7} />

      <g transform={`translate(0 ${sliderY.toFixed(1)})`}>
        <path
          d="M 80 -14 L 120 -14 L 114 14 L 86 14 Z"
          fill={TONES.paperLight}
          {...s}
        />
        <rect x={92} y={-8} width={16} height={14} rx={4} fill={accent} {...s} strokeWidth={sw * 0.7} />
        <path
          d="M 91 4 L 109 4 L 112 36 Q 100 42 88 36 Z"
          fill={accent}
          {...s}
          strokeWidth={sw * 0.85}
        />
        <circle cx={100} cy={25} r={4.5} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.6} />
      </g>
    </g>
  );
};

/** Early 1893 Whitcomb Judson hook-and-eye clasp-locker prototype (bulky hooks & eyes). */
export const ClaspLocker: React.FC<DrawingProps> = ({ accent, sw, time, shudder, showHalo }) => {
  const s = mkStroke(sw);
  const popApart = shudder ? 7 + Math.max(0, Math.sin(time * 5.2)) * 9 : 2;
  const rows = [52, 82, 112, 142];

  return (
    <g>
      {showHalo && <DiagramHalo r={92} />}
      <rect
        x={44 - popApart * 0.5}
        y={28}
        width={34}
        height={146}
        rx={8}
        fill={TONES.paperDeep}
        {...s}
      />
      <rect
        x={122 + popApart * 0.5}
        y={28}
        width={34}
        height={146}
        rx={8}
        fill={TONES.paperDeep}
        {...s}
      />
      {rows.map((ry) => (
        <g key={ry}>
          <circle cx={58 - popApart * 0.5} cy={ry} r={4.5} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.55} />
          <circle cx={142 + popApart * 0.5} cy={ry} r={4.5} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.55} />
          <path
            d={`M ${(78 - popApart * 0.5).toFixed(1)} ${ry} L ${(98 - popApart * 0.4).toFixed(1)} ${ry} Q ${(104 - popApart * 0.4).toFixed(1)} ${ry} ${(103 - popApart * 0.4).toFixed(1)} ${ry + 9}`}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={sw * 1.15}
            strokeLinecap="round"
          />
          <ellipse
            cx={112 + popApart * 0.6}
            cy={ry + 2}
            rx={9}
            ry={7}
            fill="none"
            stroke={accent}
            strokeWidth={sw * 1.15}
          />
          <ellipse
            cx={112 + popApart * 0.6}
            cy={ry + 2}
            rx={9}
            ry={7}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={sw * 0.45}
          />
        </g>
      ))}
      <rect
        x={80}
        y={shudder ? 104 : 66}
        width={40}
        height={24}
        rx={6}
        fill={TONES.paperLight}
        {...s}
      />
      <circle cx={100} cy={shudder ? 116 : 78} r={6} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.65} />
    </g>
  );
};

/** Grounded Victorian high-button leather boot with tiny buttons down the side. */
export const ButtonBoot: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  const buttons = [50, 68, 86, 104, 122];
  return (
    <g>
      <ellipse cx={104} cy={182} rx={72} ry={11} fill={COLORS.ink} opacity={0.14} />
      <path
        d="M 54 32 L 106 32 L 114 114 Q 144 122 164 138 Q 178 152 174 166 L 44 166 L 48 112 Z"
        fill={TONES.paperDeep}
        {...s}
      />
      <path
        d="M 76 36 L 106 36 L 112 126 Q 94 134 78 130 Z"
        fill={accent}
        opacity={0.82}
        {...s}
        strokeWidth={sw * 0.78}
      />
      <path
        d="M 136 126 Q 168 138 174 164 L 128 164 Q 130 140 136 126 Z"
        fill={TONES.inkSoft}
        opacity={0.45}
      />
      <path
        d="M 42 164 L 176 164 L 176 176 L 112 176 L 94 170 L 82 180 L 42 180 Z"
        fill={COLORS.ink}
        {...s}
        strokeWidth={sw * 0.8}
      />
      {buttons.map((by) => (
        <g key={by}>
          <circle cx={94} cy={by} r={5.5} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.65} />
          <circle cx={94} cy={by} r={1.8} fill={COLORS.ink} />
        </g>
      ))}
      <path d="M 52 32 L 108 32" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.15} strokeLinecap="round" />
    </g>
  );
};

/**
 * Flat-2D everyday jacket. "zipped" (default): front zipper track & pull tab. "open" / "buttoned":
 * a button-front coat whose fronts close and whose three buttons land in their holes.
 */
export const Jacket: React.FC<DrawingProps> = ({ accent, sw, time, state, fromState, stateT }) => {
  const s = mkStroke(sw);
  const bob = Math.sin(time * 2.0) * 3.5;
  const buttonFront = state === "open" || state === "buttoned";
  const closed = buttonFront ? stateMix("buttoned", state, fromState, stateT ?? 1, 0) : 1;
  const gap = 26 * (1 - Math.min(1, closed));
  const buttonYs = [80, 108, 136];
  return (
    <g transform={`translate(0 ${bob})`}>
      <ellipse cx={100} cy={184} rx={56} ry={9} fill={COLORS.ink} opacity={0.12} />
      <path d="M 54 48 L 22 106 L 44 120 L 62 84 Z" fill={accent} {...s} />
      <path d="M 146 48 L 178 106 L 156 120 L 138 84 Z" fill={accent} {...s} />
      {buttonFront ? (
        <>
          {/* Shirt showing between the open fronts */}
          <rect x={86} y={44} width={28} height={118} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.6} />
          {/* Right front (buttonholes along its edge), then the left front with the buttons on top */}
          <path d={`M 100 34 L 120 34 L 146 48 L 142 164 L ${96 + gap / 2} 164 L ${96 + gap / 2} 58 Z`} fill={accent} {...s} />
          {buttonYs.map((y) => (
            <rect key={`h${y}`} x={98 + gap / 2} y={y - 3} width={12} height={6} rx={3} fill={COLORS.ink} opacity={0.75} />
          ))}
          <path d={`M 54 48 L 80 34 L 100 34 L ${104 - gap / 2} 58 L ${104 - gap / 2} 164 L 58 164 Z`} fill={accent} {...s} />
          {buttonYs.map((y) => (
            <g key={`b${y}`} transform={`translate(${104 - gap / 2} ${y})`}>
              <circle r={7.5} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.6} />
              <path d="M -2.5 -2.5 L 2.5 2.5 M 2.5 -2.5 L -2.5 2.5" stroke={COLORS.ink} strokeWidth={sw * 0.35} strokeLinecap="round" />
            </g>
          ))}
          <path d="M 80 34 L 100 58 L 72 56 Z" fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
          <path d="M 120 34 L 100 58 L 128 56 Z" fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
          <rect x={58} y={154} width={84} height={14} rx={4} fill={COLORS.ink} />
        </>
      ) : (
        <>
          <path d="M 54 48 L 80 34 L 120 34 L 146 48 L 142 164 L 58 164 Z" fill={accent} {...s} />
          <rect x={64} y={54} width={72} height={102} rx={6} fill={TONES.paperLight} opacity={0.22} />
          <path d="M 80 34 L 100 58 L 72 56 Z" fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
          <path d="M 120 34 L 100 58 L 128 56 Z" fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
          <rect x={58} y={154} width={84} height={14} rx={4} fill={COLORS.ink} />
          <line x1={100} y1={56} x2={100} y2={164} stroke={COLORS.ink} strokeWidth={sw * 1.3} />
          <line x1={100} y1={58} x2={100} y2={156} stroke={TONES.paperLight} strokeWidth={sw * 0.7} strokeDasharray="6 6" />
          <rect x={95} y={64} width={10} height={15} rx={3} fill={COLORS.amber} stroke={COLORS.ink} strokeWidth={sw * 0.65} />
        </>
      )}
      <path d="M 68 122 L 84 128 M 132 122 L 116 128" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
    </g>
  );
};

/**
 * Magnified woven fabric band with arched fiber loops along the upper surface
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const FabricLoop: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  const sway = Math.sin(time * 2.2) * 1.5;
  const loopXs = [45, 67, 89, 111, 133, 155];

  return (
    <g>
      {showHalo && <DiagramHalo r={88} />}

      {/* Subtle flat offset shadow */}
      <rect x={39} y={125} width={132} height={36} rx={8} fill={COLORS.ink} opacity={0.13} />

      {/* 6 soft arched fiber loops rising from the woven band */}
      {loopXs.map((lx, idx) => {
        const tipShift = sway * (idx % 2 === 0 ? 1 : -0.7);
        return (
          <g key={lx}>
            <path
              d={`M ${lx - 9} 120 C ${lx - 13} 74, ${lx + 13 + tipShift} 74, ${lx + 9} 120`}
              fill="none"
              stroke={COLORS.ink}
              strokeWidth={sw * 1.45}
              strokeLinecap="round"
            />
            <path
              d={`M ${lx - 9} 120 C ${lx - 13} 74, ${lx + 13 + tipShift} 74, ${lx + 9} 120`}
              fill="none"
              stroke={TONES.paperLight}
              strokeWidth={sw * 0.68}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Magnified woven fabric backing band */}
      <rect x={34} y={118} width={132} height={36} rx={8} fill={accent} {...s} />
      {/* Subtle lower depth band */}
      <path d="M 38 144 L 162 144 L 162 150 Q 162 152 156 152 L 44 152 Q 38 152 38 150 Z" fill={COLORS.ink} opacity={0.12} />

      {/* Cross-weave stitch texture lines */}
      <line x1={46} y1={131} x2={154} y2={131} stroke={TONES.paperWarm} strokeWidth={sw * 0.55} strokeDasharray="8 7" strokeLinecap="round" />
      <line x1={52} y1={141} x2={148} y2={141} stroke={TONES.paperWarm} strokeWidth={sw * 0.5} strokeDasharray="6 8" strokeLinecap="round" />
      {[56, 80, 104, 128, 148].map((wx) => (
        <line key={wx} x1={wx} y1={123} x2={wx} y2={149} stroke={COLORS.ink} strokeWidth={sw * 0.45} opacity={0.35} strokeLinecap="round" />
      ))}
    </g>
  );
};

/**
 * Side-profile hook-and-loop (Velcro) fastener cross-section showing upper velours
 * fabric loops engaging lower crochet J-hooks (flat 2D editorial craft, 200x200 viewBox).
 */
export const HookLoopFastener: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  const gap = Math.sin(time * 2.1) * 2.0;
  const cols = [52, 76, 100, 124, 148];

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Subtle flat offset shadows */}
      <g opacity={0.13} transform="translate(5 7)">
        <rect x={32} y={44 - gap} width={136} height={26} rx={7} fill={COLORS.ink} />
        <rect x={32} y={128 + gap} width={136} height={28} rx={7} fill={COLORS.ink} />
      </g>

      {/* Top strip: Velours / Loop side */}
      <g transform={`translate(0 ${-gap})`}>
        {/* Soft downward-hanging fabric loops */}
        {cols.map((cx) => (
          <g key={cx}>
            <path
              d={`M ${cx - 8} 68 C ${cx - 12} 106, ${cx + 12} 106, ${cx + 8} 68`}
              fill="none"
              stroke={COLORS.ink}
              strokeWidth={sw * 1.35}
              strokeLinecap="round"
            />
            <path
              d={`M ${cx - 8} 68 C ${cx - 12} 106, ${cx + 12} 106, ${cx + 8} 68`}
              fill="none"
              stroke={TONES.paperLight}
              strokeWidth={sw * 0.6}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Top woven velours backing strip */}
        <rect x={32} y={44} width={136} height={26} rx={7} fill={COLORS.coral} {...s} />
        <line x1={42} y1={57} x2={158} y2={57} stroke={TONES.paperLight} strokeWidth={sw * 0.5} strokeDasharray="7 6" strokeLinecap="round" opacity={0.8} />
      </g>

      {/* Bottom strip: Crochet / Hook side */}
      <g transform={`translate(0 ${gap})`}>
        {/* Sturdy upward-reaching J-hook stems engaging upper loops */}
        {cols.map((cx) => (
          <g key={cx}>
            <path
              d={`M ${cx - 1} 130 L ${cx - 1} 98 Q ${cx - 1} 88 ${cx + 8} 90 Q ${cx + 13} 93 ${cx + 9} 98`}
              fill="none"
              stroke={COLORS.ink}
              strokeWidth={sw * 1.15}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={cx + 8} cy={95} r={2.5} fill={COLORS.amber} stroke={COLORS.ink} strokeWidth={sw * 0.42} />
          </g>
        ))}

        {/* Bottom molded crochet backing strip */}
        <rect x={32} y={128} width={136} height={28} rx={7} fill={accent} {...s} />
        <path d="M 36 147 L 164 147 L 164 152 Q 164 154 158 154 L 42 154 Q 36 154 36 152 Z" fill={COLORS.ink} opacity={0.12} />
        <line x1={44} y1={140} x2={156} y2={140} stroke={TONES.paperLight} strokeWidth={sw * 0.5} strokeLinecap="round" opacity={0.6} />
      </g>
    </g>
  );
};
