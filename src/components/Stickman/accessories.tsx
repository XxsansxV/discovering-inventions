import React from "react";
import { COLORS } from "../../theme";

export type AccessoryName =
  | "topHat"
  | "bowler"
  | "goggles"
  | "labCoat"
  | "cap"
  | "crown"
  | "toolbelt"
  | "scarf"
  | "glasses"
  | "wig"
  | "apron";

export const ACCESSORY_NAMES: AccessoryName[] = [
  "topHat",
  "bowler",
  "goggles",
  "labCoat",
  "cap",
  "crown",
  "toolbelt",
  "scarf",
  "glasses",
  "wig",
  "apron",
];

export const ACCESSORY_LABELS: Record<AccessoryName, string> = {
  topHat: "Top hat",
  bowler: "Bowler",
  goggles: "Goggles",
  labCoat: "Lab coat",
  cap: "Cap",
  crown: "Crown",
  toolbelt: "Toolbelt",
  scarf: "Scarf",
  glasses: "Glasses",
  wig: "Wig",
  apron: "Apron",
};

type HeadProps = { lineColor: string; sway: number };

const TopHat: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <rect x={-44} y={-42} width={88} height={11} rx={5.5} fill={lineColor} />
    <rect x={-27} y={-88} width={54} height={50} rx={6} fill={lineColor} />
    <rect x={-27} y={-50} width={54} height={9} fill={COLORS.amber} />
  </g>
);

const Bowler: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <ellipse cx={0} cy={-38} rx={46} ry={8} fill={lineColor} />
    <path
      d="M -31 -38 Q -31 -76 0 -79 Q 31 -76 31 -38 Z"
      fill={lineColor}
      stroke={lineColor}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <rect x={-31} y={-51} width={62} height={7} fill={COLORS.amber} />
  </g>
);

const Goggles: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <rect x={-46} y={-14} width={92} height={9} rx={4} fill={lineColor} opacity={0.9} />
    <circle cx={-17} cy={-9} r={14} fill={COLORS.amber} stroke={lineColor} strokeWidth={4} />
    <circle cx={17} cy={-9} r={14} fill={COLORS.amber} stroke={lineColor} strokeWidth={4} />
    <path d="M -3 -9 L 3 -9" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
  </g>
);

const Cap: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -40 -22 Q -40 -60 0 -63 Q 40 -60 40 -22 Z"
      fill={COLORS.teal}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path
      d="M 8 -25 Q 54 -27 62 -14 Q 36 -11 8 -18 Z"
      fill={COLORS.teal}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <circle cx={0} cy={-60} r={4.5} fill={COLORS.amber} />
  </g>
);

const Crown: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -36 -30 L -41 -68 L -22 -53 L -12 -76 L 0 -55 L 12 -76 L 22 -53 L 41 -68 L 36 -30 Z"
      fill={COLORS.amber}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <circle cx={-22} cy={-46} r={4} fill={lineColor} />
    <circle cx={0} cy={-42} r={4} fill={lineColor} />
    <circle cx={22} cy={-46} r={4} fill={lineColor} />
  </g>
);

const Glasses: React.FC<HeadProps> = () => (
  <g fill="none" stroke={COLORS.amber} strokeWidth={5} strokeLinecap="round">
    <circle cx={-17} cy={-8} r={13} fill="none" />
    <circle cx={17} cy={-8} r={13} fill="none" />
    <path d="M -4 -8 L 4 -8" strokeWidth={4} />
    <path d="M -30 -8 L -42 -3" strokeWidth={4} />
    <path d="M 30 -8 L 42 -3" strokeWidth={4} />
  </g>
);

const HEAD_ACCESSORIES: Record<
  Exclude<AccessoryName, "wig" | "labCoat" | "toolbelt" | "scarf" | "apron">,
  React.FC<HeadProps>
> = {
  topHat: TopHat,
  bowler: Bowler,
  goggles: Goggles,
  cap: Cap,
  crown: Crown,
  glasses: Glasses,
};

/** Hair is drawn behind the head circle so only the edges show. */
export const BehindHeadAccessory: React.FC<{ items: AccessoryName[]; lineColor: string }> = ({
  items,
  lineColor,
}) => {
  if (!items.includes("wig")) return null;
  return (
    <g fill={COLORS.paper} stroke={lineColor} strokeWidth={3}>
      <circle cx={-38} cy={-18} r={18} />
      <circle cx={38} cy={-18} r={18} />
      <circle cx={0} cy={-50} r={18} />
      <circle cx={-44} cy={2} r={12} />
      <circle cx={44} cy={2} r={12} />
    </g>
  );
};

/** Rendered inside the head group, after the face. */
export const HeadAccessories: React.FC<{ items: AccessoryName[]; lineColor: string; sway: number }> = ({
  items,
  lineColor,
  sway,
}) => {
  return (
    <g>
      {items.map((name) => {
        if (name === "wig" || name === "labCoat" || name === "toolbelt" || name === "scarf" || name === "apron") {
          return null;
        }
        const Component = HEAD_ACCESSORIES[name];
        const isHat = name === "topHat" || name === "bowler" || name === "cap" || name === "crown";
        return (
          <g key={name} transform={isHat ? `rotate(${sway * 0.35} 0 -38)` : undefined}>
            <Component lineColor={lineColor} sway={sway} />
          </g>
        );
      })}
    </g>
  );
};

type BodyProps = { lineColor: string; sway: number };

const LabCoat: React.FC<BodyProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -56 -150 L 56 -150 L 76 34 L -76 34 Z"
      fill={COLORS.paper}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path
      d="M -21 -150 L 0 -118 L 21 -150"
      fill="none"
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M 0 -118 L 0 34" stroke={lineColor} strokeWidth={3} />
    <path d="M -54 -2 L -24 -2" stroke={lineColor} strokeWidth={3} strokeLinecap="round" />
    <path d="M 24 -2 L 54 -2" stroke={lineColor} strokeWidth={3} strokeLinecap="round" />
  </g>
);

const Apron: React.FC<BodyProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -40 -112 L 40 -112 L 52 34 L -52 34 Z"
      fill={COLORS.paper}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M -24 -112 L -10 -150" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
    <path d="M 24 -112 L 10 -150" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
    <rect
      x={-22}
      y={-22}
      width={44}
      height={30}
      rx={4}
      fill="none"
      stroke={lineColor}
      strokeWidth={3}
    />
    <path d="M -52 2 L 52 2" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
  </g>
);

const Scarf: React.FC<BodyProps> = ({ lineColor, sway }) => (
  <g>
    <path
      d="M -42 -148 Q 0 -132 42 -148 L 42 -136 Q 0 -120 -42 -136 Z"
      fill={COLORS.coral}
      stroke={lineColor}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <path
      d={`M 26 -138 Q ${40 + sway * 0.4} -100 ${35 + sway} -64 L ${19 + sway} -62 Q 24 -100 12 -136 Z`}
      fill={COLORS.coral}
      stroke={lineColor}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <path
      d={`M -26 -138 Q ${-36 - sway * 0.3} -110 ${-30 - sway * 0.7} -86`}
      fill="none"
      stroke={COLORS.coral}
      strokeWidth={10}
      strokeLinecap="round"
    />
  </g>
);

const Toolbelt: React.FC<BodyProps> = ({ lineColor }) => (
  <g>
    <rect
      x={-52}
      y={-8}
      width={104}
      height={18}
      rx={5}
      fill={COLORS.amber}
      stroke={lineColor}
      strokeWidth={4}
    />
    <rect
      x={-9}
      y={-6}
      width={18}
      height={14}
      rx={3}
      fill={COLORS.paper}
      stroke={lineColor}
      strokeWidth={3}
    />
    <rect
      x={28}
      y={8}
      width={26}
      height={26}
      rx={5}
      fill={COLORS.paper}
      stroke={lineColor}
      strokeWidth={3}
    />
    <path d="M 34 12 L 48 20" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
  </g>
);

/** Rendered inside the torso group (pelvis = 0,0, neck = 0,-150). */
export const BodyAccessories: React.FC<{ items: AccessoryName[]; lineColor: string; sway: number }> = ({
  items,
  lineColor,
  sway,
}) => {
  return (
    <g>
      {items.includes("labCoat") && <LabCoat lineColor={lineColor} sway={sway} />}
      {items.includes("apron") && <Apron lineColor={lineColor} sway={sway} />}
      {items.includes("scarf") && <Scarf lineColor={lineColor} sway={sway} />}
      {items.includes("toolbelt") && <Toolbelt lineColor={lineColor} sway={sway} />}
    </g>
  );
};
