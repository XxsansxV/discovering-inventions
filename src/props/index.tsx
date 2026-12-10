import React from "react";
import { evolvePath } from "@remotion/paths";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { comedicTugCurve } from "../components/Stickman";
import { COLORS, LAYOUT, SPRINGS, type ColorName } from "../theme";
import {
  Book,
  Hammer,
  Lightbulb,
  MagnifyingGlass,
  PatentDoc,
  QuestionMark,
  SpeechBubble,
  StickyNote,
} from "./editorial";
import { Knife, Potato, PotatoChip } from "./food";
import { Button, Fork, Umbrella } from "./household";
import { ElevatorPlatform, SafetyBrake } from "./machines";
import { Bacteria, BurdockBurr, Fungus, PetriDish, PillBottle } from "./science";
import type { DrawingProps, PropLayoutMeta, PropPlacement } from "./shared";
import { Magnetron, Microwave, PaperClip, SafetyPin, Scissors, SpringScissors, Toothbrush } from "./tools";
import { Airplane, Bicycle, Draisine, WrightFlyer } from "./transport";
import { Axle, Gear, SolidWheel, SpokedCart, Wheel, WoodenCart } from "./vehicles";
import { ButtonBoot, ClaspLocker, FabricLoop, HookLoopFastener, Jacket, Zipper } from "./wearables";
import {
  Boulder,
  ClayLump,
  ClayPot,
  Crate,
  PottersWheel,
  Sack,
  StandaloneRope,
} from "./workstations";

export type { DrawingProps, PropLayoutMeta, PropPlacement } from "./shared";

export type PropName =
  | "wheel"
  | "solidWheel"
  | "pottersWheel"
  | "clayLump"
  | "sack"
  | "rope"
  | "woodenCart"
  | "spokedCart"
  | "axle"
  | "lightbulb"
  | "gear"
  | "crate"
  | "clayPot"
  | "stickyNote"
  | "questionMark"
  | "hammer"
  | "book"
  | "speechBubble"
  | "boulder"
  | "magnifyingGlass"
  | "zipper"
  | "claspLocker"
  | "buttonBoot"
  | "jacket"
  | "patentDoc"
  | "scissors"
  | "springScissors"
  | "paperClip"
  | "toothbrush"
  | "safetyPin"
  | "microwave"
  | "magnetron"
  | "petriDish"
  | "fungus"
  | "bacteria"
  | "pillBottle"
  | "burdockBurr"
  | "fabricLoop"
  | "hookLoopFastener"
  | "potato"
  | "potatoChip"
  | "knife"
  | "button"
  | "umbrella"
  | "fork"
  | "bicycle"
  | "draisine"
  | "airplane"
  | "wrightFlyer"
  | "elevatorPlatform"
  | "safetyBrake";

export const PROP_NAMES: PropName[] = [
  "wheel",
  "solidWheel",
  "pottersWheel",
  "clayLump",
  "sack",
  "rope",
  "woodenCart",
  "spokedCart",
  "axle",
  "lightbulb",
  "gear",
  "crate",
  "clayPot",
  "stickyNote",
  "questionMark",
  "hammer",
  "book",
  "speechBubble",
  "boulder",
  "magnifyingGlass",
  "zipper",
  "claspLocker",
  "buttonBoot",
  "jacket",
  "patentDoc",
  "scissors",
  "springScissors",
  "paperClip",
  "toothbrush",
  "safetyPin",
  "microwave",
  "magnetron",
  "petriDish",
  "fungus",
  "bacteria",
  "pillBottle",
  "burdockBurr",
  "fabricLoop",
  "hookLoopFastener",
  "potato",
  "potatoChip",
  "knife",
  "button",
  "umbrella",
  "fork",
  "bicycle",
  "draisine",
  "airplane",
  "wrightFlyer",
  "elevatorPlatform",
  "safetyBrake",
];

export const PROP_META: Record<PropName, PropLayoutMeta> = {
  wheel: { defaultPlacement: "floating", heroBoost: 1.32, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  solidWheel: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  pottersWheel: { defaultPlacement: "grounded", heroBoost: 1.48, groundBottomFrac: 0.92, bodyHeightFrac: 0.78 },
  clayLump: { defaultPlacement: "grounded", heroBoost: 1.36, groundBottomFrac: 0.92, bodyHeightFrac: 0.68 },
  sack: { defaultPlacement: "grounded", heroBoost: 1.22, groundBottomFrac: 0.91, bodyHeightFrac: 0.66, ringOffset: { x: 0.2, y: 0.62 } },
  rope: { defaultPlacement: "floating", heroBoost: 1.0, groundBottomFrac: 0.55, bodyHeightFrac: 0.2 },
  woodenCart: { defaultPlacement: "grounded", heroBoost: 1.54, groundBottomFrac: 0.9, bodyHeightFrac: 0.68 },
  spokedCart: { defaultPlacement: "grounded", heroBoost: 1.56, groundBottomFrac: 0.9, bodyHeightFrac: 0.72 },
  axle: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.85, bodyHeightFrac: 0.68, diagramHalo: true },
  lightbulb: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.92, bodyHeightFrac: 0.82 },
  gear: { defaultPlacement: "floating", heroBoost: 1.24, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  crate: { defaultPlacement: "grounded", heroBoost: 1.22, groundBottomFrac: 0.91, bodyHeightFrac: 0.68, ringOffset: { x: 0.14, y: 0.63 } },
  clayPot: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.88, bodyHeightFrac: 0.7 },
  stickyNote: { defaultPlacement: "floating", heroBoost: 1.08, groundBottomFrac: 0.82, bodyHeightFrac: 0.66 },
  questionMark: { defaultPlacement: "floating", heroBoost: 1.08, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  hammer: { defaultPlacement: "floating", heroBoost: 1.1, groundBottomFrac: 0.88, bodyHeightFrac: 0.72 },
  book: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.84, bodyHeightFrac: 0.6 },
  speechBubble: { defaultPlacement: "floating", heroBoost: 1.1, groundBottomFrac: 0.84, bodyHeightFrac: 0.7 },
  boulder: { defaultPlacement: "grounded", heroBoost: 1.38, groundBottomFrac: 0.91, bodyHeightFrac: 0.68, ringOffset: { x: 0.16, y: 0.66 } },
  magnifyingGlass: { defaultPlacement: "floating", heroBoost: 1.16, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  zipper: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.92, bodyHeightFrac: 0.84, diagramHalo: true },
  claspLocker: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.82, diagramHalo: true },
  buttonBoot: { defaultPlacement: "grounded", heroBoost: 1.36, groundBottomFrac: 0.91, bodyHeightFrac: 0.78 },
  jacket: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  patentDoc: { defaultPlacement: "floating", heroBoost: 1.24, groundBottomFrac: 0.88, bodyHeightFrac: 0.76 },
  scissors: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.9, bodyHeightFrac: 0.78, diagramHalo: true },
  springScissors: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.9, bodyHeightFrac: 0.76, diagramHalo: true },
  paperClip: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.88, bodyHeightFrac: 0.78, diagramHalo: true },
  toothbrush: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  safetyPin: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  microwave: { defaultPlacement: "grounded", heroBoost: 1.46, groundBottomFrac: 0.91, bodyHeightFrac: 0.72 },
  magnetron: { defaultPlacement: "floating", heroBoost: 1.4, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  petriDish: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  fungus: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  bacteria: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  pillBottle: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.78 },
  burdockBurr: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  fabricLoop: { defaultPlacement: "floating", heroBoost: 1.32, groundBottomFrac: 0.88, bodyHeightFrac: 0.72, diagramHalo: true },
  hookLoopFastener: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.9, bodyHeightFrac: 0.82, diagramHalo: true },
  potato: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.84, bodyHeightFrac: 0.6 },
  potatoChip: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.82, bodyHeightFrac: 0.62 },
  knife: { defaultPlacement: "floating", heroBoost: 1.3, groundBottomFrac: 0.84, bodyHeightFrac: 0.44 },
  button: { defaultPlacement: "floating", heroBoost: 1.3, groundBottomFrac: 0.84, bodyHeightFrac: 0.66, diagramHalo: true },
  umbrella: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.93, bodyHeightFrac: 0.88 },
  fork: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  bicycle: { defaultPlacement: "grounded", heroBoost: 1.54, groundBottomFrac: 0.91, bodyHeightFrac: 0.6 },
  draisine: { defaultPlacement: "grounded", heroBoost: 1.52, groundBottomFrac: 0.905, bodyHeightFrac: 0.58 },
  airplane: { defaultPlacement: "floating", heroBoost: 1.56, groundBottomFrac: 0.74, bodyHeightFrac: 0.5 },
  wrightFlyer: { defaultPlacement: "floating", heroBoost: 1.56, groundBottomFrac: 0.74, bodyHeightFrac: 0.4 },
  elevatorPlatform: { defaultPlacement: "grounded", heroBoost: 1.56, groundBottomFrac: 0.92, bodyHeightFrac: 0.85 },
  safetyBrake: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.86, bodyHeightFrac: 0.74, diagramHalo: true },
};

const DRAWINGS: Record<PropName, React.FC<DrawingProps>> = {
  wheel: Wheel,
  solidWheel: SolidWheel,
  pottersWheel: PottersWheel,
  clayLump: ClayLump,
  sack: Sack,
  rope: StandaloneRope,
  woodenCart: WoodenCart,
  spokedCart: SpokedCart,
  axle: Axle,
  lightbulb: Lightbulb,
  gear: Gear,
  crate: Crate,
  clayPot: ClayPot,
  stickyNote: StickyNote,
  questionMark: QuestionMark,
  hammer: Hammer,
  book: Book,
  speechBubble: SpeechBubble,
  boulder: Boulder,
  magnifyingGlass: MagnifyingGlass,
  zipper: Zipper,
  claspLocker: ClaspLocker,
  buttonBoot: ButtonBoot,
  jacket: Jacket,
  patentDoc: PatentDoc,
  scissors: Scissors,
  springScissors: SpringScissors,
  paperClip: PaperClip,
  toothbrush: Toothbrush,
  safetyPin: SafetyPin,
  microwave: Microwave,
  magnetron: Magnetron,
  petriDish: PetriDish,
  fungus: Fungus,
  bacteria: Bacteria,
  pillBottle: PillBottle,
  burdockBurr: BurdockBurr,
  fabricLoop: FabricLoop,
  hookLoopFastener: HookLoopFastener,
  potato: Potato,
  potatoChip: PotatoChip,
  knife: Knife,
  button: Button,
  umbrella: Umbrella,
  fork: Fork,
  bicycle: Bicycle,
  draisine: Draisine,
  airplane: Airplane,
  wrightFlyer: WrightFlyer,
  elevatorPlatform: ElevatorPlatform,
  safetyBrake: SafetyBrake,
};

/** Helper to compute the effective rendered pixel size of a prop (clamped nicely for phone framing). */
export const getPropDisplaySize = (name: string, rawSize = 220): number => {
  const meta = PROP_META[name as PropName];
  if (!meta) return rawSize;
  return Math.round(Math.min(370, rawSize * meta.heroBoost));
};

/** Compute the exact screen-space center & iron-ring anchor of a prop (for tethered ropes). */
export const computePropScreenBox = (
  prop: {
    name: string;
    x: number;
    y: number;
    size?: number;
    placement?: PropPlacement;
    shudder?: boolean;
    stackOffsetPx?: number;
  },
  stageWidth: number,
  stageHeight: number,
  time: number,
) => {
  const meta = PROP_META[prop.name as PropName] ?? PROP_META.crate;
  const displaySize = getPropDisplaySize(prop.name, prop.size ?? 220);
  const placement = prop.placement ?? meta.defaultPlacement;
  const groundPx = LAYOUT.groundY * stageHeight;

  const rawCenterX = prop.x * stageWidth;
  const maxRightX = stageWidth * (1 - LAYOUT.safe.right) + 34;
  const centerX =
    placement === "grounded"
      ? Math.min(rawCenterX, maxRightX - displaySize * 0.44)
      : rawCenterX;

  const centerY =
    placement === "grounded"
      ? groundPx - (prop.stackOffsetPx ?? 0) - (meta.groundBottomFrac - 0.5) * displaySize
      : prop.y * stageHeight;

  const tug = prop.shudder ? comedicTugCurve(time) : 0;
  const scrapeX = prop.shudder ? -Math.max(0, (tug - 0.4) / 0.6) * 7 : 0;

  const ring = meta.ringOffset ?? { x: 0.14, y: 0.62 };
  const ringScreen = {
    x: centerX + scrapeX + (ring.x - 0.5) * displaySize,
    y: centerY + (ring.y - 0.5) * displaySize,
  };

  return { centerX: centerX + scrapeX, centerY, displaySize, ringScreen, placement };
};

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
};

/**
 * Live physically-tethered rope drawn directly between a character's animated hands
 * and a heavy prop's iron pull-ring! Pulls dead-taut on tug peaks and sags naturally on rest.
 */
export const TetheredRope: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  enter?: "popIn" | "slideUp" | "drawIn" | "none";
  delay?: number;
  color?: ColorName;
}> = ({ from, to, enter = "drawIn", delay = 0, color = "amber" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const time = frame / fps;
  const localFrame = enter === "none" ? frame : frame - delay;
  if (enter !== "none" && localFrame < 0) return null;

  const enterP =
    enter === "none"
      ? 1
      : Math.max(
          0,
          Math.min(1, spring({ frame: localFrame, fps, config: SPRINGS.snappy, durationInFrames: 12 })),
        );

  const tug = comedicTugCurve(time);
  const sag = 28 * (1 - tug) + 3;
  const midX = (from.x + to.x) * 0.5;
  const midY = (from.y + to.y) * 0.5 + sag;

  const mainPath = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  const drawn = enter === "drawIn" ? evolvePath(enterP, mainPath) : undefined;

  const dx = to.x - from.x;
  const tailDir = dx >= 0 ? -1 : 1;
  const tailPath = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${(from.x + tailDir * 24).toFixed(1)} ${(from.y + 8).toFixed(1)} ${(from.x + tailDir * 36).toFixed(1)} ${(from.y + 34).toFixed(1)}`;

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}
    >
      <path
        d={tailPath}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={11}
        strokeLinecap="round"
        opacity={enterP}
      />
      <path
        d={tailPath}
        fill="none"
        stroke={COLORS[color]}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray="9 9"
        opacity={enterP}
      />
      <path
        d={mainPath}
        {...drawn}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d={mainPath}
        {...drawn}
        fill="none"
        stroke={COLORS[color]}
        strokeWidth={5.5}
        strokeLinecap="round"
        strokeDasharray="10 10"
      />
      {enterP > 0.75 && (
        <circle
          cx={to.x}
          cy={to.y}
          r={7.5}
          fill={COLORS[color]}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
      )}
    </svg>
  );
};

export type PropProps = {
  name: string;
  /** Center position as frame fractions. */
  x: number;
  y: number;
  size?: number;
  rotation?: number;
  enter?: "popIn" | "slideUp" | "drawIn" | "none";
  delay?: number;
  color?: ColorName;
  /** Physical placement override (defaults automatically per prop category). */
  placement?: PropPlacement;
  /** Exact screen-pixel center override (e.g. when held in a character's animated hands). */
  screenCenterOverride?: { x: number; y: number };
  /** Vertical pixel offset when stacking multiple grounded props. */
  stackOffsetPx?: number;
  /** Comedic heavy-tug scrape synced with Stickman pull/carry. */
  shudder?: boolean;
};

export const Prop: React.FC<PropProps> = ({
  name,
  x,
  y,
  size = 220,
  rotation,
  enter = "popIn",
  delay = 2,
  color = "amber",
  placement: placementProp,
  screenCenterOverride,
  stackOffsetPx = 0,
  shudder = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const Drawing = DRAWINGS[name as PropName];

  if (!Drawing) return null;

  const meta = PROP_META[name as PropName];
  const localFrame = enter === "none" ? frame : frame - delay;
  const time = frame / fps;

  if (enter !== "none" && localFrame < 0) {
    return null;
  }

  const p =
    enter === "none"
      ? 1
      : spring({
          frame: localFrame,
          fps,
          config: SPRINGS.bouncy,
          durationInFrames: enter === "drawIn" ? 14 : 11,
        });

  const clamped = Math.min(1.1, Math.max(0, p));
  const opacity = enter === "none" ? 1 : Math.min(1, clamped * 3.5);

  const landingSquash =
    enter !== "none" && enter !== "drawIn" && localFrame >= 6 && localFrame < 12
      ? Math.sin(((localFrame - 6) / 6) * Math.PI) * 0.055
      : 0;

  const baseScale =
    enter === "popIn" ? clamped : enter === "slideUp" ? 0.9 + 0.1 * clamped : 1;
  const scaleX = baseScale * (1 + landingSquash);
  const scaleY = baseScale * (1 - landingSquash);

  const lift = enter === "slideUp" ? (1 - Math.min(1, clamped)) * 60 : 0;
  const clip =
    enter === "drawIn"
      ? `inset(0 ${Math.max(0, 100 - 100 * Math.min(1, clamped))}% 0 0)`
      : undefined;

  const box = computePropScreenBox(
    {
      name,
      x,
      y,
      size,
      placement: placementProp,
      shudder,
      stackOffsetPx,
    },
    width,
    height,
    time,
  );

  const finalX = screenCenterOverride ? screenCenterOverride.x : box.centerX;
  const finalY = screenCenterOverride ? screenCenterOverride.y : box.centerY;
  const displaySize = box.displaySize;

  const isGrounded = box.placement === "grounded" && !screenCenterOverride;
  const baseRot = rotation ?? (isGrounded ? 0 : (hashString(name) % 7) - 3);
  const tug = shudder ? comedicTugCurve(time) : 0;
  const gagTilt = shudder ? -Math.max(0, (tug - 0.45) / 0.55) * 1.4 : 0;

  const normalizedSw = Math.max(3.4, Math.min(6.2, (5.2 / displaySize) * 200));

  return (
    <div
      style={{
        position: "absolute",
        left: finalX,
        top: finalY,
        width: displaySize,
        height: displaySize,
        opacity,
        transform: `translate(-50%, -50%) translateY(${lift}px) rotate(${baseRot + gagTilt}deg) scale(${scaleX}, ${scaleY})`,
        clipPath: clip,
        pointerEvents: "none",
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
        <Drawing
          accent={COLORS[color]}
          sw={normalizedSw}
          time={time}
          localFrame={Math.max(0, localFrame)}
          shudder={shudder}
          showHalo={!isGrounded && !screenCenterOverride && Boolean(meta.diagramHalo)}
        />
      </svg>
    </div>
  );
};

/** Standalone preview helper used by Kit-Props contact sheet. */
export const PropPreview: React.FC<{
  name: PropName;
  size?: number;
  color?: ColorName;
  localFrame?: number;
}> = ({ name, size = 148, color = "amber", localFrame = 28 }) => {
  const Drawing = DRAWINGS[name];
  const meta = PROP_META[name];
  if (!Drawing) return null;
  const normalizedSw = Math.max(3.6, Math.min(6.0, (4.8 / size) * 200));
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
      <Drawing
        accent={COLORS[color]}
        sw={normalizedSw}
        time={localFrame / LAYOUT.fps}
        localFrame={localFrame}
        shudder={false}
        showHalo={Boolean(meta.diagramHalo)}
      />
    </svg>
  );
};
