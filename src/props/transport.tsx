import React from "react";
import { Easing, interpolate } from "remotion";
import { COLORS, TONES } from "../theme";
import { mkStroke, type DrawingProps } from "./shared";

/** Spoked bicycle-style wheel helper (rim, tyre, hub, spokes). */
const SpokeWheel: React.FC<{
  cx: number;
  cy: number;
  r: number;
  sw: number;
  spin: number;
  spokes?: number;
  tyre?: string;
  rim?: string;
}> = ({ cx, cy, r, sw, spin, spokes = 12, tyre = COLORS.ink, rim = TONES.paperLight }) => {
  const s = mkStroke(sw);
  return (
    <g transform={`rotate(${spin.toFixed(2)} ${cx} ${cy})`}>
      <circle cx={cx} cy={cy} r={r} fill={rim} stroke={tyre} strokeWidth={sw * 1.7} />
      <circle cx={cx} cy={cy} r={r - sw * 1.4} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.5} opacity={0.6} />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i * 2 * Math.PI) / spokes;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * 4}
            y1={cy + Math.sin(a) * 4}
            x2={cx + Math.cos(a) * (r - sw * 1.2)}
            y2={cy + Math.sin(a) * (r - sw * 1.2)}
            stroke={COLORS.ink}
            strokeWidth={sw * 0.32}
            strokeLinecap="round"
            opacity={0.7}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={5.5} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.6} />
    </g>
  );
};

/** Wheel rotation locked to a short roll-in, then braked (no treadmill spin). */
const useRollIn = (localFrame: number) =>
  interpolate(localFrame, [0, 18], [-140, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/**
 * 1880s-style "safety" bicycle: two similar-size spoked wheels, diamond frame,
 * chain drive from a front chainring to the rear hub, pedals, saddle and handlebar
 * (flat 2D editorial craft, 200x200 viewBox, grounded).
 */
export const Bicycle: React.FC<DrawingProps> = ({ accent, sw, localFrame, travel = 0 }) => {
  const s = mkStroke(sw);
  // Wheels roll with distance travelled; the crank turns at half the wheel rate (matches staging.ts pedals).
  const wheelRad = travel / 35;
  const spin = useRollIn(localFrame) + (wheelRad * 180) / Math.PI;
  const crankA = wheelRad * 0.5;
  const pedalR = 17;
  const rear = { x: 50, y: 146 };
  const front = { x: 150, y: 146 };
  const crank = { x: 96, y: 146 };
  const seatTop = { x: 84, y: 92 };
  const head = { x: 136, y: 96 };

  return (
    <g>
      <SpokeWheel cx={rear.x} cy={rear.y} r={35} sw={sw} spin={spin} />
      <SpokeWheel cx={front.x} cy={front.y} r={35} sw={sw} spin={spin} />

      {/* Chain loop (rear sprocket to chainring) */}
      <path
        d={`M ${rear.x} ${rear.y - 6} L ${crank.x} ${crank.y - 11} M ${rear.x} ${rear.y + 6} L ${crank.x} ${crank.y + 11}`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.55}
        strokeDasharray="3 3"
        strokeLinecap="round"
      />

      {/* Diamond frame */}
      <path
        d={`M ${rear.x} ${rear.y} L ${crank.x} ${crank.y} L ${seatTop.x} ${seatTop.y + 6} Z`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 1.9}
        strokeLinejoin="round"
      />
      <path
        d={`M ${rear.x} ${rear.y} L ${crank.x} ${crank.y} L ${seatTop.x} ${seatTop.y + 6} Z`}
        fill="none"
        stroke={accent}
        strokeWidth={sw * 0.9}
        strokeLinejoin="round"
      />
      <path
        d={`M ${seatTop.x} ${seatTop.y + 6} L ${head.x - 2} ${head.y + 4} L ${crank.x} ${crank.y}`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 1.9}
        strokeLinejoin="round"
      />
      <path
        d={`M ${seatTop.x} ${seatTop.y + 6} L ${head.x - 2} ${head.y + 4} L ${crank.x} ${crank.y}`}
        fill="none"
        stroke={accent}
        strokeWidth={sw * 0.9}
        strokeLinejoin="round"
      />
      {/* Fork + head tube */}
      <path d={`M ${head.x} ${head.y - 6} L ${front.x} ${front.y}`} fill="none" {...s} strokeWidth={sw * 1.3} />

      {/* Handlebar */}
      <path d={`M ${head.x} ${head.y - 6} L ${head.x - 2} ${head.y - 16} Q ${head.x + 6} ${head.y - 22} ${head.x + 18} ${head.y - 16}`} fill="none" {...s} />
      <path d={`M ${head.x + 12} ${head.y - 18} L ${head.x + 20} ${head.y - 15}`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.4} strokeLinecap="round" />

      {/* Seat post + saddle */}
      <path d={`M ${seatTop.x} ${seatTop.y + 6} L ${seatTop.x - 2} ${seatTop.y - 4}`} fill="none" {...s} />
      <path
        d={`M ${seatTop.x - 16} ${seatTop.y - 6} Q ${seatTop.x - 2} ${seatTop.y - 14} ${seatTop.x + 12} ${seatTop.y - 8} Q ${seatTop.x - 2} ${seatTop.y - 2} ${seatTop.x - 16} ${seatTop.y - 6} Z`}
        fill={TONES.paperDeep}
        {...s}
        strokeWidth={sw * 0.8}
      />

      {/* Chainring + crank + pedals */}
      <circle cx={crank.x} cy={crank.y} r={11} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
      <circle cx={crank.x} cy={crank.y} r={4} fill={COLORS.ink} />
      {(() => {
        const nx = crank.x + Math.cos(crankA) * pedalR;
        const ny = crank.y + Math.sin(crankA) * pedalR;
        const fx = crank.x - Math.cos(crankA) * pedalR;
        const fy = crank.y - Math.sin(crankA) * pedalR;
        return (
          <g>
            <path d={`M ${fx} ${fy} L ${nx} ${ny}`} fill="none" {...s} strokeWidth={sw * 0.8} />
            <rect x={nx - 7} y={ny - 3} width={14} height={6} rx={2} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.55} />
            <rect x={fx - 7} y={fy - 3} width={14} height={6} rx={2} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.55} />
          </g>
        );
      })()}
    </g>
  );
};

/**
 * 1817 Laufmaschine / draisine: wooden beam frame, two wooden spoked wheels with
 * iron tyres, a padded saddle, steering post with a tiller bar and NO pedals
 * (flat 2D editorial craft, 200x200 viewBox, grounded).
 */
export const Draisine: React.FC<DrawingProps> = ({ accent, sw, localFrame, travel = 0 }) => {
  const s = mkStroke(sw);
  const spin = useRollIn(localFrame) + (travel / 33) * (180 / Math.PI);
  const rear = { x: 48, y: 148 };
  const front = { x: 152, y: 148 };

  return (
    <g>
      <SpokeWheel cx={rear.x} cy={rear.y} r={33} sw={sw} spin={spin} spokes={10} rim={TONES.paperWarm} />
      <SpokeWheel cx={front.x} cy={front.y} r={33} sw={sw} spin={spin} spokes={10} rim={TONES.paperWarm} />

      {/* Rear fork stays */}
      <path d={`M ${rear.x} ${rear.y} L 60 112`} fill="none" {...s} strokeWidth={sw * 1.1} />
      {/* Front fork */}
      <path d={`M ${front.x} ${front.y} L 142 104`} fill="none" {...s} strokeWidth={sw * 1.1} />

      {/* Wooden beam */}
      <path
        d="M 40 104 L 150 100 L 152 114 L 42 118 Z"
        fill={TONES.paperDeep}
        {...s}
      />
      {/* Wood grain */}
      <path d="M 56 110 Q 90 106 120 107 M 126 104 Q 136 104 144 106" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.4} opacity={0.4} strokeLinecap="round" />
      {/* Iron bolts */}
      {[50, 98, 142].map((bx) => (
        <circle key={bx} cx={bx} cy={109} r={2.6} fill={COLORS.ink} />
      ))}

      {/* Saddle cushion */}
      <path
        d="M 72 102 Q 74 88 94 88 Q 112 88 114 100 Z"
        fill={accent}
        {...s}
      />
      <path d="M 80 94 Q 92 90 104 92" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.5} strokeLinecap="round" opacity={0.85} />

      {/* Armrest pad */}
      <rect x={120} y={86} width={20} height={10} rx={4} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.7} />
      <path d="M 130 96 L 130 100" fill="none" {...s} strokeWidth={sw * 0.7} />

      {/* Steering post + tiller bar */}
      <path d="M 146 100 L 150 70" fill="none" {...s} strokeWidth={sw * 1.1} />
      <path d="M 136 70 L 166 70" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.5} strokeLinecap="round" />
      <path d="M 138 70 L 164 70" fill="none" stroke={TONES.paperDeep} strokeWidth={sw * 0.6} strokeLinecap="round" />
    </g>
  );
};

/**
 * Modern passenger airliner in side profile: long fuselage with a window row,
 * cockpit glazing, swept wing, under-wing engine and tail fin
 * (flat 2D editorial craft, 200x200 viewBox, floating).
 */
export const Airplane: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Smooth glide (~0.35 Hz): gentle bank + lift, never a jitter.
  const bank = Math.sin(time * 2.2) * 2;
  const lift = Math.sin(time * 2.2 + 0.8) * 2.2;

  return (
    <g transform={`translate(0 ${lift.toFixed(2)}) rotate(${(-6 + bank).toFixed(2)} 100 100)`}>
      {/* Far wing (behind fuselage) */}
      <path d="M 98 92 L 128 62 L 140 62 L 122 94 Z" fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.8} />

      {/* Tail fin */}
      <path d="M 150 94 L 166 46 L 182 46 L 178 98 Z" fill={accent} {...s} />
      <path d="M 166 46 L 182 46 L 181 58 L 162 58 Z" fill={COLORS.ink} opacity={0.14} stroke="none" />
      {/* Tailplane */}
      <path d="M 156 100 L 186 92 L 190 98 L 170 106 Z" fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.8} />

      {/* Fuselage */}
      <path
        d="M 20 108 C 20 96 34 88 54 88 L 160 88 C 176 88 190 94 192 100 C 190 108 176 114 158 116 L 50 118 C 32 118 20 116 20 108 Z"
        fill={TONES.paperLight}
        {...s}
      />
      {/* Belly shading */}
      <path d="M 26 112 C 34 116 42 117 50 117 L 158 115 C 170 114 180 111 186 106 C 170 110 160 110 140 110 L 36 111 Z" fill={TONES.paperDeep} stroke="none" opacity={0.9} />
      {/* Cheat line in accent */}
      <path d="M 36 104 L 178 100" fill="none" stroke={accent} strokeWidth={sw * 1.1} strokeLinecap="round" />

      {/* Cockpit window */}
      <path d="M 26 100 Q 30 93 40 92 L 42 99 Z" fill={COLORS.ink} />
      {/* Passenger windows */}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={54 + i * 10.5} y={93} width={5} height={6} rx={2.5} fill={COLORS.ink} opacity={0.85} />
      ))}
      {/* Door outline */}
      <rect x={46} y={92} width={7} height={18} rx={2} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.45} opacity={0.6} />

      {/* Near wing */}
      <path d="M 86 110 L 128 146 L 142 146 L 118 108 Z" fill={TONES.paperWarm} {...s} />
      {/* Engine */}
      <path d="M 92 124 L 120 124 C 124 124 126 128 126 131 C 126 134 124 138 120 138 L 92 138 Z" fill={TONES.paperLight} {...s} strokeWidth={sw * 0.85} />
      <rect x={88} y={123} width={7} height={16} rx={3} fill={COLORS.ink} />

      {/* Highlight along the crown */}
      <path d="M 50 91 L 150 91" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.55} strokeLinecap="round" opacity={0.9} />
    </g>
  );
};

/**
 * 1903 Wright Flyer in side profile: fabric biplane wings with struts and bracing
 * wires, forward canard elevator on outriggers, twin rear rudders, a pusher
 * propeller, prone pilot cradle and landing skids
 * (flat 2D editorial craft, 200x200 viewBox; floating by default, can be grounded).
 */
export const WrightFlyer: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const lift = Math.sin(time * 2.2) * 1.6;
  // Propeller blur: slow deterministic blade angle sweep (reads as turning, not jitter).
  const prop = (time * 140) % 180;

  return (
    <g transform={`translate(0 ${lift.toFixed(2)})`}>
      {/* Forward canard elevator + outriggers */}
      <path d="M 44 92 L 76 82 M 44 112 L 76 122" fill="none" {...s} strokeWidth={sw * 0.7} />
      <rect x={14} y={88} width={42} height={7} rx={3} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
      <rect x={14} y={108} width={42} height={7} rx={3} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
      <path d="M 28 95 L 28 108 M 44 95 L 44 108" fill="none" {...s} strokeWidth={sw * 0.6} />

      {/* Rear rudders + booms */}
      <path d="M 150 82 L 172 92 M 150 122 L 172 112" fill="none" {...s} strokeWidth={sw * 0.7} />
      <rect x={168} y={84} width={10} height={36} rx={2} fill={accent} {...s} strokeWidth={sw * 0.8} />
      <rect x={180} y={84} width={10} height={36} rx={2} fill={accent} {...s} strokeWidth={sw * 0.8} />

      {/* Upper + lower wings */}
      <rect x={70} y={74} width={86} height={10} rx={3} fill={TONES.paperLight} {...s} />
      <rect x={70} y={120} width={86} height={10} rx={3} fill={TONES.paperLight} {...s} />
      {/* Wing rib lines */}
      {[84, 98, 112, 126, 140].map((rx) => (
        <React.Fragment key={rx}>
          <path d={`M ${rx} 76 L ${rx} 82`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.35} opacity={0.5} />
          <path d={`M ${rx} 122 L ${rx} 128`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.35} opacity={0.5} />
        </React.Fragment>
      ))}
      {/* Struts */}
      {[76, 100, 126, 150].map((x) => (
        <path key={x} d={`M ${x} 84 L ${x} 120`} fill="none" {...s} strokeWidth={sw * 0.75} />
      ))}
      {/* Bracing wires */}
      <path d="M 76 84 L 100 120 M 100 84 L 76 120 M 126 84 L 150 120 M 150 84 L 126 120" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.3} opacity={0.55} />

      {/* Engine block + prone pilot cradle */}
      <rect x={104} y={106} width={18} height={12} rx={2} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.7} />
      <path d="M 82 114 Q 90 106 100 112" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.4} strokeLinecap="round" />
      <circle cx={80} cy={112} r={4.5} fill={COLORS.ink} />

      {/* Pusher propeller (behind wings) */}
      <g transform={`translate(160 102) scale(1 ${Math.cos((prop * Math.PI) / 180).toFixed(3)})`}>
        <path d="M -3 -18 L 3 -18 L 2 18 L -2 18 Z" fill={TONES.paperDeep} stroke={COLORS.ink} strokeWidth={sw * 0.6} />
      </g>
      <circle cx={160} cy={102} r={3} fill={COLORS.ink} />

      {/* Landing skids */}
      <path d="M 66 130 L 62 146 L 150 146 M 90 130 L 86 146 M 140 130 L 140 146" fill="none" {...s} strokeWidth={sw * 0.8} />
      <path d="M 54 140 Q 56 146 62 146" fill="none" {...s} strokeWidth={sw * 0.8} />

      {/* Fabric highlights */}
      <path d="M 74 77 L 150 77" fill="none" stroke={TONES.paperWarm} strokeWidth={sw * 0.45} strokeLinecap="round" />
    </g>
  );
};
