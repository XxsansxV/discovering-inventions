import React from "react";
import { COLORS, TONES } from "../theme";
import { DiagramHalo, mkStroke, stateMix, type DrawingProps } from "./shared";

/** Toothed guide rail helper (vertical ratchet rail). */
const GuideRail: React.FC<{ x: number; top: number; bottom: number; sw: number; side: 1 | -1 }> = ({
  x,
  top,
  bottom,
  sw,
  side,
}) => {
  const s = mkStroke(sw);
  const teeth: string[] = [];
  for (let y = top + 8; y < bottom - 6; y += 11) {
    teeth.push(`M ${x + side * 5} ${y} L ${x + side * 11} ${y + 5} L ${x + side * 5} ${y + 9}`);
  }
  return (
    <g>
      <rect x={x - 5} y={top} width={10} height={bottom - top} rx={2} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.9} />
      <path d={teeth.join(" ")} fill={TONES.paperWarm} stroke={COLORS.ink} strokeWidth={sw * 0.5} strokeLinejoin="round" />
    </g>
  );
};

/**
 * 1850s open hoist platform in a timber shaft: two toothed guide rails, a top
 * crossbeam with a pulley sheave, the hoisting rope, and a railed wooden platform
 * that rides gently between the rails (flat 2D editorial craft, 200x200 viewBox, grounded).
 */
export const ElevatorPlatform: React.FC<DrawingProps> = ({ accent, sw, time, state, stateAge }) => {
  const s = mkStroke(sw);
  // "cut": the hoisting rope snaps, the platform drops, and the safety pawls bite the rails (Otis, 1854).
  const cut = state === "cut";
  const age = cut ? stateAge ?? 999 : 0;
  const FALL = 9;
  const fall = cut ? Math.min(1, age / FALL) ** 2 * 30 : 0;
  const bounce = cut && age > FALL && age < FALL + 10 ? -Math.sin(((age - FALL) / 10) * Math.PI) * 5 * Math.exp(-(age - FALL) * 0.15) : 0;
  const caught = cut && age >= FALL;
  // Platform rides calmly up and down a few px (~0.35 Hz) — never a jitter — until the rope is cut.
  const ride = cut ? 0 : Math.sin(time * 2.2) * 3;
  const deckY = 128 + ride + fall + bounce;
  const pawlReach = caught ? 10 : 0;

  return (
    <g>
      {/* Shaft frame: guide rails on uprights */}
      <GuideRail x={34} top={22} bottom={182} sw={sw} side={1} />
      <GuideRail x={166} top={22} bottom={182} sw={sw} side={-1} />

      {/* Top crossbeam */}
      <rect x={22} y={14} width={156} height={14} rx={3} fill={TONES.paperDeep} {...s} />
      <path d="M 40 21 L 160 21" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.35} opacity={0.4} />
      {/* Pulley sheave */}
      <circle cx={100} cy={36} r={13} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.85} />
      <circle cx={100} cy={36} r={4} fill={COLORS.ink} />
      <path d="M 100 28 L 100 23" fill="none" {...s} strokeWidth={sw * 0.8} />

      {/* Hoisting rope down to the wagon spring (snapped and recoiling when cut) */}
      {cut ? (
        <g fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.2} strokeLinecap="round">
          <path d={`M 100 49 Q ${104 + Math.min(age, 8)} 58 100 ${66 - Math.min(age, 8)}`} />
          <path d={`M 100 ${deckY - 52} Q ${96 - Math.min(age, 6)} ${deckY - 62} 100 ${deckY - 70}`} />
        </g>
      ) : (
        <>
          <path d={`M 100 49 L 100 ${deckY - 52}`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.2} strokeLinecap="round" />
          <path d={`M 100 49 L 100 ${deckY - 52}`} fill="none" stroke={TONES.paperDeep} strokeWidth={sw * 0.45} strokeDasharray="4 4" />
        </>
      )}

      {/* Safety pawls at the spring ends: tucked in, then biting the rail teeth when caught */}
      <path d={`M 46 ${deckY - 40} L ${40 - pawlReach * 0.6} ${deckY - 34}`} fill="none" {...s} strokeWidth={sw * 1.3} />
      <path d={`M 154 ${deckY - 40} L ${160 + pawlReach * 0.6} ${deckY - 34}`} fill="none" {...s} strokeWidth={sw * 1.3} />
      {caught && age < FALL + 14 && (
        <g stroke={accent} strokeWidth={sw * 0.8} strokeLinecap="round">
          <path d={`M 30 ${deckY - 48} L 22 ${deckY - 56} M 30 ${deckY - 36} L 20 ${deckY - 36}`} />
          <path d={`M 170 ${deckY - 48} L 178 ${deckY - 56} M 170 ${deckY - 36} L 180 ${deckY - 36}`} />
        </g>
      )}

      {/* Wagon-spring crosshead (accent) */}
      <path
        d={`M 44 ${deckY - 40} Q 100 ${deckY - 60} 156 ${deckY - 40}`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 2}
        strokeLinecap="round"
      />
      <path
        d={`M 44 ${deckY - 40} Q 100 ${deckY - 60} 156 ${deckY - 40}`}
        fill="none"
        stroke={accent}
        strokeWidth={sw * 0.9}
        strokeLinecap="round"
      />

      {/* Platform side hangers + railing */}
      <path d={`M 48 ${deckY - 40} L 48 ${deckY} M 152 ${deckY - 40} L 152 ${deckY}`} fill="none" {...s} strokeWidth={sw * 0.85} />
      <path d={`M 48 ${deckY - 22} L 152 ${deckY - 22}`} fill="none" {...s} strokeWidth={sw * 0.75} />
      <path
        d={`M 74 ${deckY - 22} L 74 ${deckY} M 100 ${deckY - 22} L 100 ${deckY} M 126 ${deckY - 22} L 126 ${deckY}`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.45}
        opacity={0.55}
      />

      {/* Wooden deck */}
      <rect x={42} y={deckY} width={116} height={14} rx={3} fill={TONES.paperWarm} {...s} />
      <path d={`M 72 ${deckY} L 72 ${deckY + 14} M 100 ${deckY} L 100 ${deckY + 14} M 128 ${deckY} L 128 ${deckY + 14}`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.4} opacity={0.5} />
      <path d={`M 48 ${deckY + 4} L 152 ${deckY + 4}`} fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.5} strokeLinecap="round" opacity={0.9} />

      {/* Pit floor */}
      <rect x={22} y={176} width={156} height={8} rx={2} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.7} />
    </g>
  );
};

/**
 * Safety-brake diagram: a bowed wagon spring held flat by rope tension; its pawl
 * ends snap outward into the toothed guide rails (flat 2D editorial diagram, 200x200).
 * Animates once: spring snaps from "taut rope" to "rope cut" catching the teeth.
 */
export const SafetyBrake: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo, state, fromState, stateAge }) => {
  const s = mkStroke(sw);
  // 0 = rope taut (pawls retracted), 1 = pawls engaged. Default: one snap beat after entry;
  // with an explicit state ("idle" / "engaged") the snap happens on the state change.
  const snap = Math.max(0, Math.min(1, (stateAge ?? 99) / 6));
  const t =
    state === undefined
      ? Math.max(0, Math.min(1, (localFrame - 16) / 6))
      : stateMix("engaged", state, fromState, snap, 0);
  const bow = 16 * (1 - t);
  const reach = 10 + 10 * t; // pawl tip x-reach outward

  const springY = 104;
  const leftTip = 64 - reach;
  const rightTip = 136 + reach;

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Guide rails */}
      <GuideRail x={38} top={30} bottom={172} sw={sw} side={1} />
      <GuideRail x={162} top={30} bottom={172} sw={sw} side={-1} />

      {/* Rope (taut then slack, drawn as a cut end) */}
      {t < 1 ? (
        <path d={`M 100 30 L 100 ${springY - bow - 4}`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.2} strokeLinecap="round" />
      ) : (
        <g>
          <path d="M 100 30 L 100 58" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.2} strokeLinecap="round" />
          <path d="M 94 64 L 106 56" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
          <path d="M 94 56 L 106 64" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
        </g>
      )}

      {/* Wagon spring */}
      <path
        d={`M 64 ${springY} Q 100 ${springY - bow * 2} 136 ${springY}`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 2.2}
        strokeLinecap="round"
      />
      <path
        d={`M 64 ${springY} Q 100 ${springY - bow * 2} 136 ${springY}`}
        fill="none"
        stroke={accent}
        strokeWidth={sw * 1}
        strokeLinecap="round"
      />
      <circle cx={100} cy={springY - bow} r={5} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.6} />

      {/* Pawls (L-shaped dogs) */}
      <path d={`M 66 ${springY} L ${leftTip} ${springY + 4} L ${leftTip + 4} ${springY + 12}`} fill="none" {...s} strokeWidth={sw * 1.3} />
      <path d={`M 134 ${springY} L ${rightTip} ${springY + 4} L ${rightTip - 4} ${springY + 12}`} fill="none" {...s} strokeWidth={sw * 1.3} />

      {/* Cabin frame under the spring */}
      <rect x={66} y={springY + 10} width={68} height={50} rx={4} fill={TONES.paperLight} {...s} />
      <path d={`M 66 ${springY + 26} L 134 ${springY + 26}`} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.45} opacity={0.5} />
      <path d={`M 72 ${springY + 54} L 128 ${springY + 54}`} fill="none" stroke={TONES.paperDeep} strokeWidth={sw * 0.9} strokeLinecap="round" />

      {/* Catch flashes when engaged */}
      {t >= 1 && (
        <g stroke={accent} strokeWidth={sw * 0.7} strokeLinecap="round">
          <path d={`M ${leftTip - 4} ${springY - 8} L ${leftTip - 10} ${springY - 14}`} />
          <path d={`M ${rightTip + 4} ${springY - 8} L ${rightTip + 10} ${springY - 14}`} />
        </g>
      )}
    </g>
  );
};
