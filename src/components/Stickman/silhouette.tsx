/**
 * Silhouette modules for the stickman rig (REFACTOR_NOTES V15): hair, facial hair, body build
 * and period outfits. Ink shapes that extend the head/torso outline are what make figures
 * recognisable at phone size; small paper-coloured details sit on the ink head like the face.
 *
 * Coordinates: head-local (head centre 0,0, radius 46, y down) or torso-local
 * (pelvis 0,0, neck at y = -150, rotated with the torso), matching accessories.tsx.
 */
import React from "react";
import type { Build, FacialHair, HairStyle, Outfit } from "../../catalog";
import { COLORS, TONES } from "../../theme";

type HeadPart = { lineColor: string; faceColor: string; sway: number };

/* ------------------------------ hair ------------------------------ */

/** Drawn before the head circle: only the parts beyond the skull outline show. */
export const HairBack: React.FC<HeadPart & { hair: HairStyle }> = ({ hair, lineColor, sway }) => {
  const fill = { fill: lineColor, stroke: lineColor, strokeWidth: 3, strokeLinejoin: "round" as const };
  switch (hair) {
    case "short":
      return <path d="M -50 -6 Q -54 -44 -30 -54 L -24 -62 L -12 -56 L 0 -64 L 12 -56 L 24 -62 L 30 -54 Q 54 -44 50 -6 Z" {...fill} />;
    case "parted":
      return <path d="M -50 -4 Q -56 -50 -10 -58 Q 30 -66 50 -40 Q 58 -26 52 -4 Q 40 -40 6 -46 Z" {...fill} />;
    case "curly":
      return (
        <g {...fill}>
          {[-150, -125, -100, -75, -50, -25].map((deg) => {
            const r = (deg * Math.PI) / 180;
            return <circle key={deg} cx={Math.cos(r) * 46} cy={Math.sin(r) * 46} r={15} />;
          })}
        </g>
      );
    case "long":
      return (
        <path
          d={`M -50 -10 Q -54 -56 0 -58 Q 54 -56 50 -10 L ${54 + sway} 58 Q 40 66 30 40 L -30 40 Q -40 66 ${-54 + sway} 58 Z`}
          {...fill}
        />
      );
    case "bun":
      return (
        <g {...fill}>
          <path d="M -49 -4 Q -52 -52 0 -55 Q 52 -52 49 -4 Z" />
          <circle cx={sway * 0.4} cy={-64} r={19} />
        </g>
      );
    case "periwig":
      return (
        <g fill={TONES.paperLight} stroke={lineColor} strokeWidth={3.5} strokeLinejoin="round">
          <path d="M -38 -28 Q -56 -28 -54 -6 Q -56 16 -38 22 Q -26 24 -24 6 L 24 6 Q 26 24 38 22 Q 56 16 54 -6 Q 56 -28 38 -28 Q 34 -60 0 -62 Q -34 -60 -38 -28 Z" />
          <path d="M -48 -6 Q -38 -8 -36 2" fill="none" strokeWidth={2.5} opacity={0.55} />
          <path d="M 48 -6 Q 38 -8 36 2" fill="none" strokeWidth={2.5} opacity={0.55} />
        </g>
      );
    default:
      return null;
  }
};

/** Drawn on top of the head (after the face). */
export const HairFront: React.FC<HeadPart & { hair: HairStyle }> = ({ hair, faceColor }) => {
  if (hair === "bald") {
    return <path d="M -26 -32 Q -16 -40 -4 -41" fill="none" stroke={faceColor} strokeWidth={4} strokeLinecap="round" opacity={0.5} />;
  }
  if (hair === "parted") {
    return <path d="M -6 -45 Q -2 -34 -14 -28" fill="none" stroke={faceColor} strokeWidth={3} strokeLinecap="round" opacity={0.45} />;
  }
  return null;
};

/* ------------------------------ facial hair ------------------------------ */

/** Beards hang below the chin behind the head circle, so the mouth stays readable. */
export const FacialHairBack: React.FC<HeadPart & { facialHair: FacialHair }> = ({ facialHair, lineColor, sway }) => {
  if (facialHair === "beard") {
    return <path d={`M -42 12 Q -38 60 ${sway * 0.5} 80 Q 38 60 42 12 Z`} fill={lineColor} stroke={lineColor} strokeWidth={3} strokeLinejoin="round" />;
  }
  if (facialHair === "goatee") {
    return <path d={`M -14 38 Q -8 64 ${sway * 0.4} 68 Q 8 64 14 38 Z`} fill={lineColor} stroke={lineColor} strokeWidth={3} strokeLinejoin="round" />;
  }
  return null;
};

export const FacialHairFront: React.FC<HeadPart & { facialHair: FacialHair }> = ({ facialHair, faceColor }) => {
  if (facialHair === "moustache") {
    return (
      <path
        d="M -22 12 Q -12 4 0 9 Q 12 4 22 12 Q 12 10 0 13 Q -12 10 -22 12 Z"
        fill={faceColor}
        stroke={faceColor}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  if (facialHair === "sideburns") {
    return (
      <g stroke={faceColor} strokeWidth={5} strokeLinecap="round" opacity={0.85}>
        <path d="M -40 -12 L -38 16" />
        <path d="M 40 -12 L 38 16" />
      </g>
    );
  }
  return null;
};

/* ------------------------------ body ------------------------------ */

type BodyPart = { lineColor: string; sway: number; spineBend: number };

/** Body mass drawn along the torso (torso-local). */
export const BuildShape: React.FC<BodyPart & { build: Build }> = ({ build, lineColor, spineBend }) => {
  const b = spineBend * 0.5;
  if (build === "broad") {
    return <path d={`M -36 -146 L 36 -146 Q ${30 + b} -110 ${16 + b} -84 L ${-16 + b} -84 Q ${-30 + b} -110 -36 -146 Z`} fill={lineColor} stroke={lineColor} strokeWidth={6} strokeLinejoin="round" />;
  }
  if (build === "round") {
    return <ellipse cx={10 + b} cy={-62} rx={38} ry={46} fill={lineColor} />;
  }
  return null;
};

export const OutfitShape: React.FC<BodyPart & { outfit: Outfit }> = ({ outfit, lineColor, sway, spineBend }) => {
  const b = spineBend * 0.5;
  const hem = sway * 1.1;
  const stroke = { stroke: lineColor, strokeWidth: 4, strokeLinejoin: "round" as const };
  switch (outfit) {
    case "frockCoat":
      return (
        <g>
          <path
            d={`M -40 -146 L 40 -146 Q ${46 + b} -70 ${50 + hem} 40 L ${12 + hem} 46 L ${b * 0.4} -30 L ${-12 + hem} 46 L ${-50 + hem} 40 Q ${-46 + b} -70 -40 -146 Z`}
            fill={lineColor}
            {...stroke}
          />
          <path d={`M -16 -146 L ${b * 0.4} -100 L 16 -146`} fill={TONES.paperLight} {...stroke} strokeWidth={3} />
          <circle cx={b * 0.4 + 2} cy={-80} r={4} fill={COLORS.amber} />
          <circle cx={b * 0.4 + 2} cy={-58} r={4} fill={COLORS.amber} />
        </g>
      );
    case "vest":
      return (
        <g>
          <path d={`M -32 -140 L 32 -140 Q ${36 + b} -80 ${32 + b} -24 L ${-32 + b} -24 Q ${-36 + b} -80 -32 -140 Z`} fill={TONES.paperWarm} {...stroke} />
          <path d={`M -14 -140 L ${b * 0.4} -110 L 14 -140`} fill={TONES.paperLight} {...stroke} strokeWidth={3} />
          {[-94, -72, -50].map((y) => (
            <circle key={y} cx={b * 0.5} cy={y} r={3.5} fill={lineColor} />
          ))}
        </g>
      );
    case "dress":
      return (
        <g>
          <path d={`M -26 -140 L 26 -140 Q ${30 + b} -90 ${24 + b} -40 L ${-24 + b} -40 Q ${-30 + b} -90 -26 -140 Z`} fill={COLORS.teal} {...stroke} />
          <path d={`M ${-24 + b} -40 L ${24 + b} -40 L ${62 + hem} 118 Q 0 130 ${-62 + hem} 118 Z`} fill={COLORS.teal} {...stroke} />
          <path d={`M ${-26 + b} -40 Q ${b} -34 ${26 + b} -40`} fill="none" stroke={COLORS.paper} strokeWidth={5} strokeLinecap="round" />
        </g>
      );
    case "robe":
      return (
        <g>
          <path
            d={`M -34 -146 L 34 -146 Q ${44 + b} -40 ${48 + hem} 160 Q 0 170 ${-48 + hem} 160 Q ${-44 + b} -40 -34 -146 Z`}
            fill={TONES.paperWarm}
            {...stroke}
          />
          <path d={`M 30 -144 L ${-30 + b} -40`} fill="none" stroke={COLORS.amber} strokeWidth={9} strokeLinecap="round" />
          <path d={`M ${-40 + b} -30 Q ${b} -22 ${40 + b} -30`} fill="none" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case "overalls":
      return (
        <g>
          <path d="M -24 -132 L -18 -104 M 24 -132 L 18 -104" stroke={COLORS.teal} strokeWidth={7} strokeLinecap="round" />
          <path d={`M -26 -104 L 26 -104 L ${30 + b} -20 Q ${34 + hem} 30 ${36 + hem} 60 L ${-36 + hem} 60 Q ${-34 + hem} 30 ${-30 + b} -20 Z`} fill={COLORS.teal} {...stroke} />
          <rect x={-14 + b * 0.4} y={-96} width={28} height={22} rx={4} fill={TONES.tealSoft} stroke={lineColor} strokeWidth={3} />
        </g>
      );
    case "flightJacket":
      return (
        <g>
          <path d={`M -42 -146 L 42 -146 Q ${48 + b} -80 ${44 + b} -14 Q 0 -6 ${-44 + b} -14 Q ${-48 + b} -80 -42 -146 Z`} fill={COLORS.amber} {...stroke} />
          <path d="M -30 -148 Q 0 -126 30 -148 L 22 -132 Q 0 -120 -22 -132 Z" fill={TONES.paperLight} {...stroke} strokeWidth={3} />
          <path d={`M ${b * 0.4} -128 L ${b * 0.5} -16`} stroke={lineColor} strokeWidth={3} />
          <path d={`M ${-44 + b} -22 Q ${b} -12 ${44 + b} -22`} fill="none" stroke={lineColor} strokeWidth={7} strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
};
