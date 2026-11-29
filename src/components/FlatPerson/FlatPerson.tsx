import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  COLORS,
  LAYOUT,
  MOTION,
  SKIN_TONES,
  SPRINGS,
  STROKES,
  TONES,
  type ColorName,
} from "../../theme";
import { RIG_SCALE } from "../Stickman/Stickman";

export type FlatHeadShape = "oval" | "round" | "square";
export type FlatHairStyle = "none" | "short" | "parted" | "curly" | "long" | "bun";
export type FlatFacialHair = "none" | "mustache" | "beard" | "goatee";
export type FlatClothingStyle = "coat" | "tunic" | "dress" | "suit" | "robe";
export type FlatAccessory = "none" | "glasses" | "hat" | "scarf" | "apron";
export type FlatPoseName = "idle" | "point" | "think" | "present" | "celebrate";
export type FlatFaceName = "neutral" | "happy" | "surprised" | "thinking";

export const FLAT_HEAD_SHAPES: FlatHeadShape[] = ["oval", "round", "square"];
export const FLAT_HAIR_STYLES: FlatHairStyle[] = [
  "none",
  "short",
  "parted",
  "curly",
  "long",
  "bun",
];
export const FLAT_FACIAL_HAIR: FlatFacialHair[] = ["none", "mustache", "beard", "goatee"];
export const FLAT_CLOTHING_STYLES: FlatClothingStyle[] = [
  "coat",
  "tunic",
  "dress",
  "suit",
  "robe",
];
export const FLAT_ACCESSORIES: FlatAccessory[] = ["none", "glasses", "hat", "scarf", "apron"];

export type FlatPersonRigProps = {
  /** Index into theme.skinTones (0..4). */
  skinTone?: number;
  headShape?: FlatHeadShape;
  hair?: FlatHairStyle;
  hairColor?: "ink" | "paper" | "amber";
  facialHair?: FlatFacialHair;
  clothing?: FlatClothingStyle;
  clothingColor?: ColorName;
  accessory?: FlatAccessory;
  pose?: FlatPoseName;
  face?: FlatFaceName;
  /** Outline stroke color (ink on paper, paper on night). */
  outlineColor?: string;
  animate?: boolean;
  delay?: number;
  seed?: string;
  shadow?: boolean;
  opacity?: number;
};

type ArmConfig = {
  far: readonly [number, number];
  near: readonly [number, number];
  headTilt: number;
  torsoLean: number;
};

const FLAT_POSES: Record<FlatPoseName, ArmConfig> = {
  idle: { far: [-15, -6], near: [15, 6], headTilt: 0, torsoLean: 0 },
  point: { far: [-26, 18], near: [82, 94], headTilt: 3, torsoLean: 3 },
  think: { far: [-26, 18], near: [42, -144], headTilt: -6, torsoLean: -2 },
  present: { far: [-54, -104], near: [54, 104], headTilt: 2, torsoLean: 1 },
  celebrate: { far: [-126, -154], near: [132, 160], headTilt: -5, torsoLean: 2 },
};

const deg = (d: number) => (d * Math.PI) / 180;
const vec = (a: number) => ({ x: Math.sin(deg(a)), y: Math.cos(deg(a)) });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

/**
 * Modular flat vector person (v2 — relaxed stance, rounded shoulders, ground shadow).
 * Built in the same ~448 rig-unit coordinate system as Stickman (1:5 head-to-body,
 * origin at ground between feet, y down) with 4px ink outlines so both character
 * styles share a scene naturally.
 */
const FlatRig: React.FC<FlatPersonRigProps & { frame: number; fps: number }> = ({
  skinTone = 1,
  headShape = "oval",
  hair = "short",
  hairColor = "ink",
  facialHair = "none",
  clothing = "coat",
  clothingColor = "teal",
  accessory = "none",
  pose = "idle",
  face = "neutral",
  outlineColor = COLORS.ink,
  animate = true,
  delay = 0,
  seed = "flat-person",
  shadow = true,
  opacity = 1,
  frame,
  fps,
}) => {
  const seedNum = hashString(seed);
  const time = frame / fps;
  const localFrame = frame - delay;
  const skin = SKIN_TONES[Math.max(0, Math.min(SKIN_TONES.length - 1, skinTone))];
  const fillHair = COLORS[hairColor];
  const fillCloth = COLORS[clothingColor];
  const sw = STROKES.outline;

  const rawProgress = animate
    ? spring({
        frame: localFrame,
        fps,
        config: SPRINGS.bouncy,
        durationInFrames: MOTION.poseFrames,
      })
    : 1;
  const p = Math.min(1.12, Math.max(0, rawProgress));
  const target = FLAT_POSES[pose];
  const idle = FLAT_POSES.idle;

  // Subtle entrance squash & continuous breathing/gesturing cadence
  const entrySquash =
    animate && localFrame >= 0 && localFrame < 14
      ? Math.sin((localFrame / 14) * Math.PI) * 0.05 * Math.exp(-localFrame * 0.14)
      : 0;
  const squashY = 1 + entrySquash;
  const squashX = 1 / squashY;

  const phaseOffset = (seedNum % 11) * 0.43;
  const breath = animate ? Math.sin(time * 2.2 + phaseOffset) : 0;
  const gesture = animate ? Math.sin(time * 3.6 + phaseOffset) : 0;

  const torsoLean = lerp(idle.torsoLean, target.torsoLean, p) + breath * 0.9;
  const headTilt = lerp(idle.headTilt, target.headTilt, p) + breath * 1.4;
  const farAngles: [number, number] = [
    lerp(idle.far[0], target.far[0], p) + breath * 1.8,
    lerp(idle.far[1], target.far[1], p) + gesture * (pose === "present" ? 4.5 : 1.5),
  ];
  const nearAngles: [number, number] = [
    lerp(idle.near[0], target.near[0], p) - breath * 1.8,
    lerp(idle.near[1], target.near[1], p) + gesture * (pose === "point" || pose === "present" ? 5.5 : 1.5),
  ];

  // Deterministic subtle blink
  const blinkPeriod = 2.6 + (seedNum % 5) * 0.4;
  const blinkT = (time + (seedNum % 100) / 100) % blinkPeriod;
  const blink =
    animate && blinkT < 0.11 ? 1 - Math.sin((blinkT / 0.11) * Math.PI) * 0.92 : 1;

  const shoulderY = -318;
  const farShoulder = { x: -42, y: shoulderY };
  const nearShoulder = { x: 42, y: shoulderY };
  const upperArm = 72;
  const forearm = 66;

  const computeArm = (origin: { x: number; y: number }, angles: [number, number]) => {
    const a = vec(angles[0]);
    const b = vec(angles[1]);
    const elbow = { x: origin.x + a.x * upperArm, y: origin.y + a.y * upperArm };
    const hand = { x: elbow.x + b.x * forearm, y: elbow.y + b.y * forearm };
    return { origin, elbow, hand };
  };

  const farArm = computeArm(farShoulder, farAngles);
  const nearArm = computeArm(nearShoulder, nearAngles);

  const outline = {
    stroke: outlineColor,
    strokeWidth: sw,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  const renderHeadBase = () => {
    if (headShape === "round") {
      return <circle cx={0} cy={0} r={43} fill={skin} {...outline} />;
    }
    if (headShape === "square") {
      return <rect x={-39} y={-44} width={78} height={86} rx={22} fill={skin} {...outline} />;
    }
    return <ellipse cx={0} cy={0} rx={38} ry={44} fill={skin} {...outline} />;
  };

  const renderBackHair = () => {
    if (hair === "long") {
      return (
        <path
          d="M -43 -14 Q -52 28 -40 62 L 40 62 Q 52 28 43 -14 Q 43 -53 0 -53 Q -43 -53 -43 -14 Z"
          fill={fillHair}
          {...outline}
        />
      );
    }
    if (hair === "curly") {
      return (
        <g fill={fillHair} {...outline}>
          <circle cx={-34} cy={-24} r={20} />
          <circle cx={34} cy={-24} r={20} />
          <circle cx={-40} cy={2} r={16} />
          <circle cx={40} cy={2} r={16} />
          <circle cx={0} cy={-44} r={22} />
          <circle cx={-22} cy={-40} r={19} />
          <circle cx={22} cy={-40} r={19} />
        </g>
      );
    }
    if (hair === "bun") {
      return <circle cx={0} cy={-55} r={19} fill={fillHair} {...outline} />;
    }
    return null;
  };

  const renderFrontHair = () => {
    if (hair === "none") return null;
    if (hair === "short") {
      return (
        <path
          d="M -39 -12 Q -41 -47 0 -49 Q 41 -47 39 -12 Q 22 -24 0 -22 Q -22 -24 -39 -12 Z"
          fill={fillHair}
          {...outline}
        />
      );
    }
    if (hair === "parted") {
      return (
        <path
          d="M -40 -10 Q -41 -49 2 -49 Q 41 -47 40 -10 Q 27 -26 8 -20 Q -12 -28 -40 -10 Z"
          fill={fillHair}
          {...outline}
        />
      );
    }
    if (hair === "long" || hair === "bun") {
      return (
        <path
          d="M -39 -12 Q -37 -47 0 -47 Q 37 -47 39 -12 Q 18 -26 0 -22 Q -18 -26 -39 -12 Z"
          fill={fillHair}
          {...outline}
        />
      );
    }
    if (hair === "curly") {
      return (
        <path
          d="M -37 -16 Q -24 -30 -10 -20 Q 4 -32 18 -20 Q 30 -30 37 -16 Q 35 -45 0 -47 Q -35 -45 -37 -16 Z"
          fill={fillHair}
          {...outline}
        />
      );
    }
    return null;
  };

  const renderFacialHair = () => {
    if (facialHair === "none") return null;
    if (facialHair === "mustache") {
      return (
        <path
          d="M -18 14 Q -9 8 0 13 Q 9 8 18 14 Q 9 19 0 16 Q -9 19 -18 14 Z"
          fill={fillHair}
          stroke={outlineColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      );
    }
    if (facialHair === "beard") {
      return (
        <path
          d="M -35 4 Q -35 42 0 50 Q 35 42 35 4 Q 20 14 0 12 Q -20 14 -35 4 Z"
          fill={fillHair}
          {...outline}
        />
      );
    }
    if (facialHair === "goatee") {
      return (
        <path
          d="M -14 22 Q -12 46 0 49 Q 12 46 14 22 Q 0 28 -14 22 Z"
          fill={fillHair}
          stroke={outlineColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
    }
    return null;
  };

  const renderFace = () => {
    const mouthPath =
      face === "happy"
        ? "M -11 17 Q 0 26 11 17"
        : face === "surprised"
          ? ""
          : face === "thinking"
            ? "M -7 20 Q 2 17 10 19"
            : "M -9 19 Q 0 22 9 19";
    const eyeColor = COLORS.ink;
    const mouthColor = facialHair === "beard" && hairColor === "ink" ? COLORS.paper : COLORS.ink;

    return (
      <g>
        <ellipse cx={-13} cy={-3} rx={4.5} ry={4.5 * Math.max(0.08, blink)} fill={eyeColor} />
        <ellipse cx={13} cy={-3} rx={4.5} ry={4.5 * Math.max(0.08, blink)} fill={eyeColor} />
        {face === "surprised" ? (
          <ellipse cx={0} cy={19} rx={5.5} ry={7} fill={mouthColor} />
        ) : (
          <path
            d={mouthPath}
            fill="none"
            stroke={mouthColor}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  const renderClothing = () => {
    if (clothing === "dress") {
      return (
        <g>
          <path
            d="M -42 -334 Q 0 -342 42 -334 L 68 -86 Q 0 -78 -68 -86 Z"
            fill={fillCloth}
            {...outline}
          />
          <path d="M -46 -222 L 46 -222" stroke={COLORS.amber} strokeWidth={7} />
          <path d="M -46 -222 L 46 -222" stroke={outlineColor} strokeWidth={2.5} />
        </g>
      );
    }
    if (clothing === "robe") {
      return (
        <g>
          <path
            d="M -46 -334 Q 0 -342 46 -334 L 60 -56 Q 0 -48 -60 -56 Z"
            fill={fillCloth}
            {...outline}
          />
          <path d="M -18 -334 L 0 -286 L 18 -334" fill={COLORS.paper} {...outline} />
          <line x1={0} y1={-286} x2={0} y2={-54} {...outline} />
        </g>
      );
    }
    if (clothing === "suit") {
      return (
        <g>
          <path
            d="M -46 -334 Q 0 -342 46 -334 L 50 -166 Q 0 -160 -50 -166 Z"
            fill={fillCloth}
            {...outline}
          />
          <path d="M -16 -334 L 0 -272 L 16 -334 Z" fill={COLORS.paper} {...outline} />
          <path
            d="M -4 -304 L 4 -304 L 6 -272 L 0 -262 L -6 -272 Z"
            fill={COLORS.amber}
            stroke={outlineColor}
            strokeWidth={2.5}
          />
        </g>
      );
    }
    if (clothing === "tunic") {
      return (
        <g>
          <path
            d="M -44 -334 Q 0 -342 44 -334 L 54 -144 Q 0 -138 -54 -144 Z"
            fill={fillCloth}
            {...outline}
          />
          <path d="M -48 -196 L 48 -196" stroke={COLORS.amber} strokeWidth={8} />
          <path d="M -48 -196 L 48 -196" stroke={outlineColor} strokeWidth={2.5} />
        </g>
      );
    }
    return (
      <g>
        <path
          d="M -46 -334 Q 0 -342 46 -334 L 58 -130 Q 0 -124 -58 -130 Z"
          fill={fillCloth}
          {...outline}
        />
        <path d="M -16 -334 L 0 -296 L 16 -334" fill="none" {...outline} />
        <line x1={0} y1={-296} x2={0} y2={-128} {...outline} />
      </g>
    );
  };

  const renderHeadAccessory = () => {
    if (accessory === "glasses") {
      return (
        <g fill="none" stroke={COLORS.amber} strokeWidth={4} strokeLinecap="round">
          <circle cx={-14} cy={-3} r={11} />
          <circle cx={14} cy={-3} r={11} />
          <path d="M -3 -3 L 3 -3" />
        </g>
      );
    }
    if (accessory === "hat") {
      return (
        <g>
          <ellipse cx={0} cy={-38} rx={48} ry={9} fill={COLORS.ink} {...outline} />
          <path d="M -30 -38 L -26 -82 L 26 -82 L 30 -38 Z" fill={COLORS.ink} {...outline} />
          <rect x={-28} y={-50} width={56} height={9} fill={COLORS.amber} />
        </g>
      );
    }
    return null;
  };

  const renderBodyAccessory = () => {
    if (accessory === "scarf") {
      return (
        <g>
          <path
            d="M -38 -334 Q 0 -318 38 -334 L 38 -320 Q 0 -304 -38 -320 Z"
            fill={COLORS.coral}
            {...outline}
          />
          <path
            d="M 14 -322 L 28 -254 L 10 -252 L 2 -320 Z"
            fill={COLORS.coral}
            {...outline}
          />
        </g>
      );
    }
    if (accessory === "apron") {
      return (
        <g>
          <path
            d="M -30 -292 L 30 -292 L 42 -136 Q 0 -130 -42 -136 Z"
            fill={TONES.paperLight}
            {...outline}
          />
          <line x1={-40} y1={-210} x2={40} y2={-210} {...outline} />
        </g>
      );
    }
    return null;
  };

  const drawArm = (arm: ReturnType<typeof computeArm>, dim = false) => (
    <g opacity={dim ? 0.88 : 1}>
      <polyline
        points={`${arm.origin.x},${arm.origin.y} ${arm.elbow.x},${arm.elbow.y} ${arm.hand.x},${arm.hand.y}`}
        fill="none"
        stroke={outlineColor}
        strokeWidth={22}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={`${arm.origin.x},${arm.origin.y} ${arm.elbow.x},${arm.elbow.y} ${arm.hand.x},${arm.hand.y}`}
        fill="none"
        stroke={fillCloth}
        strokeWidth={14}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={arm.hand.x} cy={arm.hand.y} r={10} fill={skin} {...outline} />
    </g>
  );

  return (
    <g opacity={opacity}>
      {/* Ground contact shadow */}
      {shadow && (
        <ellipse
          cx={0}
          cy={6}
          rx={62}
          ry={11}
          fill={outlineColor === COLORS.paper ? COLORS.paper : COLORS.ink}
          opacity={0.11}
        />
      )}

      <g transform={`scale(${squashX} ${squashY})`}>
        {/* Natural relaxed stance legs */}
        <g>
          <path
            d="M -29 -170 L -36 -8 Q -24 -2 -14 -8 L -11 -170 Z"
            fill={COLORS.ink}
            {...outline}
          />
          <path
            d="M 11 -170 L 14 -8 Q 24 -2 36 -8 L 29 -170 Z"
            fill={COLORS.ink}
            {...outline}
          />
          <ellipse cx={-28} cy={-4} rx={19} ry={8.5} fill={COLORS.ink} {...outline} />
          <ellipse cx={28} cy={-4} rx={19} ry={8.5} fill={COLORS.ink} {...outline} />
        </g>

        <g transform={`rotate(${torsoLean} 0 -170)`}>
          {/* Far arm */}
          {drawArm(farArm, true)}

          {/* Neck */}
          <rect x={-11} y={-354} width={22} height={30} rx={8} fill={skin} {...outline} />

          {/* Torso / clothing */}
          {renderClothing()}
          {renderBodyAccessory()}

          {/* Near arm */}
          {drawArm(nearArm)}

          {/* Head */}
          <g transform={`translate(0 -395) rotate(${headTilt})`}>
            {renderBackHair()}
            {renderHeadBase()}
            {renderFacialHair()}
            {renderFace()}
            {renderFrontHair()}
            {renderHeadAccessory()}
          </g>
        </g>
      </g>
    </g>
  );
};

export type FlatPersonProps = FlatPersonRigProps & {
  x?: number;
  y?: number;
  scale?: number;
  flip?: boolean;
  style?: React.CSSProperties;
};

/** Scene character, positioned in frame fractions just like Stickman. */
export const FlatPerson: React.FC<FlatPersonProps> = ({
  x = 0.5,
  y = LAYOUT.groundY,
  scale = 1,
  flip = false,
  style,
  ...rig
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = RIG_SCALE * scale;
  const px = x * width;
  const py = y * height;

  return (
    <svg
      width={width}
      height={height}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "visible",
        pointerEvents: "none",
        ...style,
      }}
    >
      <g transform={`translate(${px} ${py}) scale(${flip ? -s : s} ${s})`}>
        <FlatRig {...rig} frame={frame} fps={fps} />
      </g>
    </svg>
  );
};

/** Standalone figure for contact sheets and previews. */
export const FlatPersonFigure: React.FC<
  FlatPersonRigProps & {
    height?: number;
    frame?: number;
    fps?: number;
    flip?: boolean;
  }
> = ({ height = 240, frame = 0, fps = LAYOUT.fps, flip = false, ...rig }) => {
  const scale = height / 450;
  const width = 420 * scale;
  const svgHeight = 480 * scale;
  return (
    <svg
      width={width}
      height={svgHeight}
      viewBox="-210 -470 420 490"
      style={{ overflow: "visible" }}
    >
      <g transform={flip ? "scale(-1 1)" : undefined}>
        <FlatRig {...rig} frame={frame} fps={fps} animate={rig.animate ?? false} />
      </g>
    </svg>
  );
};
