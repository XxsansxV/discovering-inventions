import React from "react";
import { propStrokeWidth } from "./sizing";
import { evolvePath } from "@remotion/paths";
import { getRemotionEnvironment, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { comedicTugCurve } from "../components/Stickman";
import { PROP_NAMES, type PropName } from "../catalog";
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
import { BambooSlips, ClayTablet, PaperSheet, PapyrusScroll } from "./writing";
import { Knife, Potato, PotatoChip } from "./food";
import { Button, Fork, Umbrella } from "./household";
import { ElevatorPlatform, SafetyBrake } from "./machines";
import { Bacteria, BurdockBurr, Fungus, PetriDish, PillBottle } from "./science";
import { PROP_META, propDisplaySize } from "./meta";
import type { DrawingProps, PropPlacement } from "./shared";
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
export { PROP_META };

export { PROP_NAMES };
export type { PropName };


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
  clayTablet: ClayTablet,
  papyrusScroll: PapyrusScroll,
  bambooSlips: BambooSlips,
  paperSheet: PaperSheet,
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
export const getPropDisplaySize = (name: string, rawSize = 220, hero = false): number =>
  propDisplaySize(name, rawSize, hero);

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
    hero?: boolean;
  },
  stageWidth: number,
  stageHeight: number,
  time: number,
) => {
  const meta = PROP_META[prop.name as PropName] ?? PROP_META.crate;
  const displaySize = getPropDisplaySize(prop.name, prop.size ?? 220, prop.hero);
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

  const ring = meta.pullable?.ring ?? { x: 0.14, y: 0.62 };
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
  /** Explicit state (PROP_META.states) and when it started (scene-local frame). */
  state?: string;
  fromState?: string;
  stateFrame?: number;
  /** Signed distance travelled in px (wheel spin, pedals). */
  travelPx?: number;
  /** Mirror horizontally (faces left). */
  flip?: boolean;
  /** Multiplier on the display size (held props shrink to hand scale). */
  sizeFactor?: number;
  /** Composition hero: may exceed the normal display cap. */
  hero?: boolean;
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
  state,
  fromState,
  stateFrame,
  travelPx = 0,
  flip = false,
  sizeFactor = 1,
  hero = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const Drawing = DRAWINGS[name as PropName];

  if (!Drawing) {
    // Never fail silently: unknown props abort real renders and show a loud placeholder in Studio.
    if (getRemotionEnvironment().isRendering) {
      throw new Error(`Unknown prop "${name}". Add it to src/catalog.ts PROP_NAMES and src/props/, or fix script.json.`);
    }
    return (
      <div
        style={{
          position: "absolute",
          left: x * width,
          top: y * height,
          transform: "translate(-50%, -50%)",
          padding: "12px 18px",
          border: `5px dashed ${COLORS.coral}`,
          backgroundColor: COLORS.paper,
          color: COLORS.coral,
          fontFamily: "sans-serif",
          fontWeight: 800,
          fontSize: 34,
        }}
      >
        UNKNOWN PROP: {name}
      </div>
    );
  }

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
      hero,
    },
    width,
    height,
    time,
  );

  const finalX = screenCenterOverride ? screenCenterOverride.x : box.centerX;
  const finalY = screenCenterOverride ? screenCenterOverride.y : box.centerY;
  const displaySize = box.displaySize * sizeFactor;
  const stateAge = stateFrame === undefined ? undefined : Math.max(0, frame - stateFrame);
  const stateT =
    stateFrame === undefined
      ? 1
      : spring({ frame: frame - stateFrame, fps, config: SPRINGS.snappy, durationInFrames: 12 });

  const isGrounded = box.placement === "grounded" && !screenCenterOverride;
  const baseRot = rotation ?? (isGrounded ? 0 : (hashString(name) % 7) - 3);
  const tug = shudder ? comedicTugCurve(time) : 0;
  const gagTilt = shudder ? -Math.max(0, (tug - 0.45) / 0.55) * 1.4 : 0;

  const normalizedSw = propStrokeWidth(displaySize);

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
        <g transform={flip ? "translate(200 0) scale(-1 1)" : undefined}>
          <Drawing
            accent={COLORS[color]}
            sw={normalizedSw}
            time={time}
            localFrame={Math.max(0, localFrame)}
            shudder={shudder}
            showHalo={!isGrounded && !screenCenterOverride && Boolean(meta.diagramHalo)}
            state={state}
            fromState={fromState}
            stateT={stateT}
            stateAge={stateAge}
            travel={(travelPx * 200) / Math.max(1, displaySize) * (flip ? -1 : 1)}
          />
        </g>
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
  /** Measurement mode: no diagram halo. */
  noHalo?: boolean;
}> = ({ name, size = 148, color = "amber", localFrame = 28, noHalo = false }) => {
  const Drawing = DRAWINGS[name];
  const meta = PROP_META[name];
  if (!Drawing) return null;
  const normalizedSw = propStrokeWidth(size);
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
      <Drawing
        accent={COLORS[color]}
        sw={normalizedSw}
        time={localFrame / LAYOUT.fps}
        localFrame={localFrame}
        shudder={false}
        showHalo={!noHalo && Boolean(meta.diagramHalo)}
      />
    </svg>
  );
};
