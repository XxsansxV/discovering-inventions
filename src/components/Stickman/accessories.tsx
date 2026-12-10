import React from "react";
import { COLORS, TONES } from "../../theme";

import { ACCESSORY_NAMES, type AccessoryName } from "../../catalog";

export { ACCESSORY_NAMES };
export type { AccessoryName };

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
  flatCap: "Flat cap",
  aviatorCap: "Aviator cap",
  bonnet: "Bonnet",
};

type HeadProps = { lineColor: string; sway: number };

const TopHat: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <rect x={-46} y={-44} width={92} height={11} rx={5.5} fill={lineColor} />
    <path
      d="M -29 -42 L -26 -88 Q 0 -92 26 -88 L 29 -42 Z"
      fill={lineColor}
      stroke={lineColor}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <rect x={-28} y={-53} width={56} height={9} rx={2} fill={COLORS.amber} />
  </g>
);

const Bowler: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <ellipse cx={0} cy={-40} rx={48} ry={8.5} fill={lineColor} />
    <path
      d="M -32 -40 Q -32 -78 0 -81 Q 32 -78 32 -40 Z"
      fill={lineColor}
      stroke={lineColor}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <rect x={-32} y={-52} width={64} height={7} rx={2} fill={COLORS.amber} />
  </g>
);

/** See-through rimmed goggles so eyes & expressions stay readable. */
const Goggles: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path d="M -46 -6 L -31 -6 M 31 -6 L 46 -6" stroke={COLORS.amber} strokeWidth={7} strokeLinecap="round" />
    <circle
      cx={-16}
      cy={-6}
      r={13.5}
      fill={COLORS.amber}
      fillOpacity={0.22}
      stroke={COLORS.amber}
      strokeWidth={4.5}
    />
    <circle
      cx={16}
      cy={-6}
      r={13.5}
      fill={COLORS.amber}
      fillOpacity={0.22}
      stroke={COLORS.amber}
      strokeWidth={4.5}
    />
    <circle cx={-16} cy={-6} r={15.2} fill="none" stroke={lineColor} strokeWidth={2} opacity={0.45} />
    <circle cx={16} cy={-6} r={15.2} fill="none" stroke={lineColor} strokeWidth={2} opacity={0.45} />
    <path d="M -3 -6 L 3 -6" stroke={COLORS.amber} strokeWidth={4.5} strokeLinecap="round" />
  </g>
);

const Cap: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -41 -24 Q -40 -62 0 -64 Q 40 -62 41 -24 Z"
      fill={COLORS.teal}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path
      d="M 6 -26 Q 52 -28 63 -14 Q 36 -11 6 -19 Z"
      fill={COLORS.teal}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <circle cx={0} cy={-63} r={5} fill={COLORS.amber} stroke={lineColor} strokeWidth={2.5} />
  </g>
);

const Crown: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -35 -33 L -41 -70 L -21 -54 L -11 -78 L 0 -56 L 11 -78 L 21 -54 L 41 -70 L 35 -33 Z"
      fill={COLORS.amber}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <circle cx={-21} cy={-46} r={4} fill={COLORS.coral} />
    <circle cx={0} cy={-44} r={4.5} fill={COLORS.teal} />
    <circle cx={21} cy={-46} r={4} fill={COLORS.coral} />
  </g>
);

/** Low newsboy cap with a short brim: workers, early aviators. */
const FlatCap: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -46 -22 Q -50 -58 -4 -62 Q 42 -62 48 -34 Q 50 -24 44 -22 Z"
      fill={TONES.inkSoft}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M 18 -24 Q 50 -26 66 -16 Q 44 -10 16 -16 Z" fill={TONES.inkSoft} stroke={lineColor} strokeWidth={4} strokeLinejoin="round" />
    <path d="M -36 -40 Q 0 -50 36 -40" fill="none" stroke={TONES.inkMuted} strokeWidth={3} strokeLinecap="round" />
  </g>
);

/** Leather flying helmet with ear flaps (pair with goggles). */
const AviatorCap: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -48 6 Q -54 -56 0 -60 Q 54 -56 48 6 L 40 26 Q 34 10 36 -14 Q 0 -30 -36 -14 Q -34 10 -40 26 Z"
      fill={COLORS.amber}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M 0 -60 L 0 -30" stroke={lineColor} strokeWidth={3} strokeLinecap="round" />
  </g>
);

/** Wide-brimmed bonnet tied under the chin. */
const Bonnet: React.FC<HeadProps> = ({ lineColor }) => (
  <g>
    <path
      d="M -56 4 Q -60 -66 0 -68 Q 60 -66 56 4 Q 46 -40 0 -44 Q -46 -40 -56 4 Z"
      fill={COLORS.coral}
      stroke={lineColor}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M -40 20 Q 0 52 40 20" fill="none" stroke={COLORS.coral} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Iconic host signature: crisp round amber glasses with subtle lens glint. */
const Glasses: React.FC<HeadProps> = () => (
  <g fill="none" stroke={COLORS.amber} strokeWidth={4.6} strokeLinecap="round">
    <circle cx={-16} cy={-6} r={12.5} fill={COLORS.amber} fillOpacity={0.08} />
    <circle cx={16} cy={-6} r={12.5} fill={COLORS.amber} fillOpacity={0.08} />
    <path d="M -3.5 -6 Q 0 -9 3.5 -6" strokeWidth={4} />
    <path d="M -28.5 -6 L -43 -2" strokeWidth={3.8} />
    <path d="M 28.5 -6 L 43 -2" strokeWidth={3.8} />
    {/* Tiny crisp lens glints */}
    <path d="M -22 -12 L -19 -14" stroke={COLORS.paper} strokeWidth={2.4} opacity={0.55} />
    <path d="M 10 -12 L 13 -14" stroke={COLORS.paper} strokeWidth={2.4} opacity={0.55} />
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
  flatCap: FlatCap,
  aviatorCap: AviatorCap,
  bonnet: Bonnet,
};

/** Sculpted baroque powdered wig drawn behind the head circle. */
export const BehindHeadAccessory: React.FC<{ items: AccessoryName[]; lineColor: string }> = ({
  items,
  lineColor,
}) => {
  if (!items.includes("wig")) return null;
  return (
    <g fill={TONES.paperLight} stroke={lineColor} strokeWidth={3.5} strokeLinejoin="round">
      <path d="M -38 -28 Q -56 -28 -54 -6 Q -56 16 -38 22 Q -26 24 -24 6 L 24 6 Q 26 24 38 22 Q 56 16 54 -6 Q 56 -28 38 -28 Q 34 -60 0 -62 Q -34 -60 -38 -28 Z" />
      <path d="M -48 -6 Q -38 -8 -36 2" fill="none" strokeWidth={2.5} opacity={0.55} />
      <path d="M 48 -6 Q 38 -8 36 2" fill="none" strokeWidth={2.5} opacity={0.55} />
    </g>
  );
};

/** Headwear (sways with the head's secondary motion). */
export const HAT_NAMES = new Set<AccessoryName>(["topHat", "bowler", "cap", "crown", "flatCap", "aviatorCap", "bonnet"]);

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
        const isHat = HAT_NAMES.has(name);
        return (
          <g key={name} transform={isHat ? `rotate(${sway * 0.65} 0 -38)` : undefined}>
            <Component lineColor={lineColor} sway={sway} />
          </g>
        );
      })}
    </g>
  );
};

type BodyProps = { lineColor: string; sway: number; spineBend?: number };

const LabCoat: React.FC<BodyProps> = ({ lineColor, sway, spineBend = 0 }) => {
  const b = spineBend * 0.5;
  const hem = sway * 1.1;
  return (
    <g>
      <path
        d={`M -44 -144 L 44 -144 Q ${54 + b} -66 ${62 + hem} 26 Q 0 32 ${-62 + hem} 26 Q ${-54 + b} -66 -44 -144 Z`}
        fill={TONES.paperLight}
        stroke={lineColor}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        d={`M -18 -144 L ${b * 0.4} -106 L 18 -144`}
        fill={TONES.paperWarm}
        stroke={lineColor}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path d={`M ${b * 0.4} -106 Q ${b * 0.6} -40 ${hem * 0.5} 28`} fill="none" stroke={lineColor} strokeWidth={3} />
      <rect x={-44 + b * 0.3} y={-44} width={26} height={22} rx={4} fill={TONES.paperWarm} stroke={lineColor} strokeWidth={2.8} />
      <rect x={18 + b * 0.3} y={-44} width={26} height={22} rx={4} fill={TONES.paperWarm} stroke={lineColor} strokeWidth={2.8} />
    </g>
  );
};

const Apron: React.FC<BodyProps> = ({ lineColor, sway, spineBend = 0 }) => {
  const b = spineBend * 0.45;
  const hem = sway * 1.1;
  return (
    <g>
      <path d="M -22 -114 Q -18 -138 -8 -148" fill="none" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
      <path d="M 22 -114 Q 18 -138 8 -148" fill="none" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
      <path
        d={`M -34 -114 L 34 -114 Q ${40 + b} -56 ${44 + hem} 10 Q 0 16 ${-44 + hem} 10 Q ${-40 + b} -56 -34 -114 Z`}
        fill={TONES.paperWarm}
        stroke={lineColor}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path d={`M ${-37 + b * 0.5} -58 Q ${b} -54 ${37 + b * 0.5} -58`} fill="none" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
      <rect
        x={-18 + b * 0.4}
        y={-44}
        width={36}
        height={24}
        rx={5}
        fill={COLORS.paper}
        stroke={lineColor}
        strokeWidth={3}
      />
    </g>
  );
};

const Scarf: React.FC<BodyProps> = ({ lineColor, sway }) => (
  <g>
    <path
      d={`M 22 -136 Q ${36 + sway * 1.2} -98 ${32 + sway * 2.2} -60 L ${16 + sway * 2.0} -58 Q ${20 + sway * 0.8} -98 10 -134 Z`}
      fill={COLORS.coral}
      stroke={lineColor}
      strokeWidth={3.2}
      strokeLinejoin="round"
    />
    <path
      d="M -38 -146 Q 0 -130 38 -146 L 38 -132 Q 0 -116 -38 -132 Z"
      fill={COLORS.coral}
      stroke={lineColor}
      strokeWidth={3.2}
      strokeLinejoin="round"
    />
    <path
      d={`M -22 -136 Q ${-32 - sway * 0.8} -106 ${-26 - sway * 1.6} -82`}
      fill="none"
      stroke={COLORS.coral}
      strokeWidth={11}
      strokeLinecap="round"
    />
    <path
      d={`M -22 -136 Q ${-32 - sway * 0.8} -106 ${-26 - sway * 1.6} -82`}
      fill="none"
      stroke={lineColor}
      strokeWidth={3}
      strokeLinecap="round"
      opacity={0.45}
    />
  </g>
);

const Toolbelt: React.FC<BodyProps> = ({ lineColor, sway }) => (
  <g>
    <rect
      x={-48}
      y={-12}
      width={96}
      height={18}
      rx={6}
      fill={COLORS.amber}
      stroke={lineColor}
      strokeWidth={4}
    />
    <rect
      x={-10}
      y={-10}
      width={20}
      height={14}
      rx={3}
      fill={COLORS.paper}
      stroke={lineColor}
      strokeWidth={3}
    />
    <g transform={`rotate(${sway * 0.8} 34 6)`}>
      <rect
        x={22}
        y={6}
        width={26}
        height={26}
        rx={5}
        fill={TONES.paperWarm}
        stroke={lineColor}
        strokeWidth={3.5}
      />
      <path d="M 28 11 L 42 20" stroke={lineColor} strokeWidth={4} strokeLinecap="round" />
    </g>
  </g>
);

/** Rendered inside the torso group (pelvis = 0,0, neck = 0,-150). */
export const BodyAccessories: React.FC<{
  items: AccessoryName[];
  lineColor: string;
  sway: number;
  spineBend?: number;
}> = ({ items, lineColor, sway, spineBend = 0 }) => {
  return (
    <g>
      {items.includes("labCoat") && <LabCoat lineColor={lineColor} sway={sway} spineBend={spineBend} />}
      {items.includes("apron") && <Apron lineColor={lineColor} sway={sway} spineBend={spineBend} />}
      {items.includes("scarf") && <Scarf lineColor={lineColor} sway={sway} spineBend={spineBend} />}
      {items.includes("toolbelt") && <Toolbelt lineColor={lineColor} sway={sway} spineBend={spineBend} />}
    </g>
  );
};
