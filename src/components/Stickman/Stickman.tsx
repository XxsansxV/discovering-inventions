import React from "react";
import { noise2D } from "@remotion/noise";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, LAYOUT, MOTION, SPRINGS, STROKES } from "../../theme";
import { BodyAccessories, BehindHeadAccessory, HeadAccessories, type AccessoryName } from "./accessories";
import { Face, HEAD_RADIUS, type FaceName } from "./faces";
import { lerpPose, POSES, type PoseName } from "./poses";

/** Rig units -> screen px at scale 1. The default character is ~510 px tall. */
export const RIG_SCALE = 1.14;
export const STICKMAN_HEIGHT = 448 * RIG_SCALE;

const PELVIS_Y = -188;
const TORSO = 150;
const UPPER_ARM = 80;
const FOREARM = 75;
const THIGH = 95;
const SHIN = 95;
const HEAD_OFFSET = 53;
const HIP_OFFSET = 9;
const FOOT_LENGTH = 22;

const deg = (d: number) => (d * Math.PI) / 180;
const vec = (angle: number) => ({ x: Math.sin(deg(angle)), y: Math.cos(deg(angle)) });

const evalQuad = (
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number,
) => {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
};

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

export type StickmanRigProps = {
  pose?: PoseName;
  fromPose?: PoseName;
  face?: FaceName;
  accessories?: AccessoryName[];
  /** Body stroke color. Use paper for night backgrounds. */
  color?: string;
  animate?: boolean;
  delay?: number;
  seed?: string;
  faceless?: boolean;
  shadow?: boolean;
  opacity?: number;
  /** Optional voice-active flag for subtle speaking cadence & gestures. */
  speaking?: boolean;
};

type RigProps = StickmanRigProps & { frame: number; fps: number };

const Rig: React.FC<RigProps> = ({
  pose = "idle",
  fromPose = "idle",
  face = "neutral",
  accessories = [],
  color = COLORS.ink,
  animate = true,
  delay = 0,
  seed = "stickman",
  faceless = false,
  shadow = true,
  opacity = 1,
  speaking = false,
  frame,
  fps,
}) => {
  const seedNum = hashString(seed);
  const time = frame / fps;
  const localFrame = frame - delay;

  const isEnergetic =
    pose === "surprised" || pose === "celebrate" || pose === "fail" || face === "eureka";

  // 3-frame anticipation dip before big pose reveals
  const antDip =
    animate && isEnergetic && localFrame >= 0 && localFrame < 4
      ? Math.sin((localFrame / 4) * Math.PI)
      : 0;

  const poseDelay = isEnergetic ? delay + 2 : delay;
  const rawProgress = animate
    ? spring({
        frame: frame - poseDelay,
        fps,
        config: SPRINGS.bouncy,
        durationInFrames: MOTION.poseFrames,
      })
    : 1;
  const progress = Math.min(1.16, Math.max(0, rawProgress));

  // Delayed spring for true secondary follow-through on hats, scarves, coats
  const lagProgress = animate
    ? spring({
        frame: frame - poseDelay - 3,
        fps,
        config: SPRINGS.soft,
        durationInFrames: MOTION.poseFrames + 6,
      })
    : 1;

  const p = lerpPose(POSES[fromPose], POSES[pose], progress);

  // Squash & stretch on entrance + reaction beats (volume-preserving, max ~11%)
  let squashY = 1;
  let reactionHop = 0;
  let browLift = 0;

  if (animate) {
    // Gentle landing settle at scene start
    const entrySquash =
      localFrame >= 0 && localFrame < 14
        ? Math.sin((localFrame / 14) * Math.PI) * (isEnergetic ? 0.08 : 0.045) * Math.exp(-localFrame * 0.14)
        : 0;
    squashY = 1 + entrySquash - antDip * 0.09;

    // Snappy reaction hop for surprised / eureka beats
    if ((pose === "surprised" || face === "eureka" || pose === "celebrate") && localFrame >= 2 && localFrame < 16) {
      const hopPhase = (localFrame - 2) / 14;
      reactionHop = Math.sin(hopPhase * Math.PI) * (pose === "celebrate" ? 26 : 16);
      squashY += Math.sin(hopPhase * Math.PI * 2) * 0.07;
      browLift = Math.sin(hopPhase * Math.PI) * 3.5;
    }
  }

  const squashX = 1 / squashY;

  // Expressive continuous life so the character is NEVER a statue after frame 18
  const phaseOffset = (seedNum % 17) * 0.37;
  const breath = animate ? Math.sin(time * 2.4 + phaseOffset) : 0;
  const talkWave = animate && speaking ? Math.sin(time * 13.5 + phaseOffset) : 0;
  const talkPulse = animate && speaking ? Math.max(0, Math.sin(time * 15 + phaseOffset)) * 0.85 : 0;

  if (animate) {
    // Base organic breathing + subtle speaking head nod
    p.torso += breath * 1.1 + (speaking ? talkWave * 0.7 : 0);
    p.spineBend += breath * 1.8;
    p.head += breath * 1.5 + (speaking ? Math.sin(time * 7.2 + phaseOffset) * 2.2 : 0);
    p.armFar = [p.armFar[0] + breath * 1.6, p.armFar[1] + breath * 1.4];
    p.armNear = [p.armNear[0] - breath * 1.6, p.armNear[1] - breath * 1.4];

    // Pose-specific continuous secondary action
    if (p.activity === "talk") {
      const g = Math.sin(time * (speaking ? 5.6 : 2.8) + phaseOffset);
      p.armNear = [p.armNear[0] + g * 4.5, p.armNear[1] + g * 8.5];
      p.head += g * 2.0;
    } else if (p.activity === "think") {
      const rub = Math.sin(time * 3.2 + phaseOffset);
      p.armNear = [p.armNear[0] + rub * 2.5, p.armNear[1] + rub * 4.5];
      // Subtle curious gaze shift
      const dart = interpolate(Math.sin(time * 1.7 + phaseOffset), [-1, 1], [-2.2, 2.2]);
      p.gaze = [p.gaze[0] + dart, p.gaze[1] + Math.cos(time * 1.3) * 1.2];
    } else if (p.activity === "build") {
      const hammer = Math.sin(time * 6.4 + phaseOffset);
      const dip = Math.max(0, hammer);
      p.armNear = [p.armNear[0] + hammer * 11, p.armNear[1] + hammer * 18];
      p.armFar = [p.armFar[0] - hammer * 5, p.armFar[1] - hammer * 9];
      p.pelvis = [p.pelvis[0], p.pelvis[1] + dip * 5];
      p.torso += hammer * 2.2;
    } else if (p.activity === "strain") {
      // Comedic heavy tug / effort tremor
      const tug = Math.sin(time * 4.2 + phaseOffset);
      const tremor = Math.sin(time * 26 + phaseOffset) * 1.8;
      p.torso += tug * 4.5 + tremor * 0.4;
      p.spineBend += tug * 3.5;
      p.pelvis = [p.pelvis[0] + tug * 4, p.pelvis[1] + Math.abs(tug) * 3];
      p.armNear = [p.armNear[0] + tremor, p.armNear[1] + tug * 5];
      p.armFar = [p.armFar[0] - tremor, p.armFar[1] + tug * 5];
    } else if (p.activity === "celebrate") {
      const cheer = Math.abs(Math.sin(time * 4.6 + phaseOffset));
      p.pelvis = [p.pelvis[0], p.pelvis[1] - cheer * 10];
      p.armFar = [p.armFar[0] - cheer * 6, p.armFar[1] - cheer * 10];
      p.armNear = [p.armNear[0] + cheer * 6, p.armNear[1] + cheer * 10];
    } else if (p.activity === "recoil") {
      const settle = Math.sin(time * 5.2 + phaseOffset) * Math.exp(-Math.max(0, time) * 0.6);
      p.armFar = [p.armFar[0] + settle * 6, p.armFar[1] + settle * 8];
      p.armNear = [p.armNear[0] - settle * 6, p.armNear[1] - settle * 8];
    }
  }

  // Crisp looping gait for walk & run (anatomically natural elbow & knee swing)
  if (animate && p.cycle) {
    const isRun = p.cycle === "run";
    const amp = isRun ? 32 : 21;
    const freq = isRun ? 2.35 : 1.75;
    const theta = time * Math.PI * 2 * freq + (seedNum % 10);
    const phase = Math.sin(theta);
    const bob = Math.abs(Math.cos(theta));

    p.legFar = [p.legFar[0] + phase * amp, p.legFar[1] + phase * (isRun ? 22 : 12)];
    p.legNear = [p.legNear[0] - phase * amp, p.legNear[1] - phase * (isRun ? 22 : 12)];
    p.armFar = [p.armFar[0] - phase * amp * 0.85, p.armFar[1] - phase * amp * 0.55];
    p.armNear = [p.armNear[0] + phase * amp * 0.85, p.armNear[1] + phase * amp * 0.55];
    p.pelvis = [p.pelvis[0], p.pelvis[1] - bob * (isRun ? 9 : 4.5)];
  }

  // Hand-drawn ink micro-wobble stepped at 6 fps ("animated on fives")
  const boilStep = animate ? Math.floor(frame / 5) : 0;
  const jitter = (key: number) =>
    animate ? noise2D(`sm-${seedNum}-${key}`, boilStep * 0.71, key * 0.37) * 1.4 : 0;

  const torsoRad = deg(p.torso);
  const up = { x: Math.sin(torsoRad), y: -Math.cos(torsoRad) };
  const perp = { x: Math.cos(torsoRad), y: Math.sin(torsoRad) };
  const pelvis = {
    x: p.pelvis[0] + jitter(1) * 0.5,
    y: PELVIS_Y + p.pelvis[1] - reactionHop + antDip * 10,
  };
  const neck = {
    x: pelvis.x + up.x * TORSO + jitter(2) * 0.6,
    y: pelvis.y + up.y * TORSO + jitter(3) * 0.6,
  };
  const spineMid = {
    x: pelvis.x + up.x * (TORSO * 0.52) + perp.x * p.spineBend + jitter(4),
    y: pelvis.y + up.y * (TORSO * 0.52) + perp.y * p.spineBend + jitter(5),
  };
  const shoulder = evalQuad(pelvis, spineMid, neck, 0.9);
  const head = {
    x: neck.x + up.x * HEAD_OFFSET + perp.x * (p.spineBend * 0.14),
    y: neck.y + up.y * HEAD_OFFSET + perp.y * (p.spineBend * 0.14),
  };

  const armPoints = (angles: readonly [number, number], keyBase: number) => {
    const a = vec(angles[0]);
    const b = vec(angles[1]);
    const elbow = {
      x: shoulder.x + a.x * UPPER_ARM + jitter(keyBase),
      y: shoulder.y + a.y * UPPER_ARM + jitter(keyBase + 1),
    };
    const hand = {
      x: elbow.x + b.x * FOREARM + jitter(keyBase + 2),
      y: elbow.y + b.y * FOREARM + jitter(keyBase + 3),
    };
    return { elbow, hand };
  };

  const legPoints = (angles: readonly [number, number], side: -1 | 1, keyBase: number) => {
    const hip = {
      x: pelvis.x + perp.x * HIP_OFFSET * side,
      y: pelvis.y + perp.y * HIP_OFFSET * side,
    };
    const a = vec(angles[0]);
    const b = vec(angles[1]);
    const knee = {
      x: hip.x + a.x * THIGH + jitter(keyBase),
      y: hip.y + a.y * THIGH + jitter(keyBase + 1),
    };
    const ankle = {
      x: knee.x + b.x * SHIN + jitter(keyBase + 2) * 0.5,
      y: knee.y + b.y * SHIN,
    };
    return { hip, knee, ankle };
  };

  const farArm = armPoints(p.armFar, 10);
  const nearArm = armPoints(p.armNear, 20);
  const farLeg = legPoints(p.legFar, -1, 30);
  const nearLeg = legPoints(p.legNear, 1, 40);

  const footEnd = (ankle: { x: number; y: number }, angle: number | null) => {
    if (angle === null) return null;
    const v = vec(angle);
    return { x: ankle.x + v.x * FOOT_LENGTH, y: ankle.y + v.y * FOOT_LENGTH };
  };
  const farFoot = footEnd(farLeg.ankle, p.footFar);
  const nearFoot = footEnd(nearLeg.ankle, p.footNear);

  const faceColor = color === COLORS.paper ? COLORS.ink : COLORS.paper;
  const hasGlasses = accessories.includes("glasses");

  // True secondary follow-through sway (velocity lag + ambient motion)
  const lagDelta = (progress - lagProgress) * 18;
  const sway = animate ? Math.sin(time * 2.1 + seedNum) * 2.8 - lagDelta : 0;

  // Deterministic blink every 2.4-4.0 s, seeded per character
  const blinkPeriod = 2.4 + (seedNum % 5) * 0.4;
  const blinkT = (time + (seedNum % 100) / 100) % blinkPeriod;
  const blink =
    animate && blinkT < 0.11 ? 1 - Math.sin((blinkT / 0.11) * Math.PI) * 0.94 : 1;

  const strokeProps = {
    stroke: color,
    strokeWidth: STROKES.character,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  // Contact shadow shrinks subtly when the character hops
  const liftFactor = Math.max(0.62, 1 - reactionHop * 0.01);
  const shadowColor = color === COLORS.paper ? COLORS.paper : COLORS.ink;

  return (
    <g opacity={opacity}>
      {/* Crisp vector ground contact shadow (fast, zero blur filter) */}
      {shadow && (
        <ellipse
          cx={pelvis.x * 0.4}
          cy={6}
          rx={56 * liftFactor}
          ry={10 * liftFactor}
          fill={shadowColor}
          opacity={color === COLORS.paper ? 0.14 : 0.11}
        />
      )}

      <g transform={`scale(${squashX} ${squashY})`}>
        {/* Far limbs sit behind the torso and slightly softened for instant depth */}
        <g opacity={0.76}>
          <path
            d={`M ${farLeg.hip.x} ${farLeg.hip.y} L ${farLeg.knee.x} ${farLeg.knee.y} L ${farLeg.ankle.x} ${farLeg.ankle.y}`}
            {...strokeProps}
          />
          {farFoot && (
            <line
              x1={farLeg.ankle.x}
              y1={farLeg.ankle.y}
              x2={farFoot.x}
              y2={farFoot.y}
              {...strokeProps}
            />
          )}
          <path
            d={`M ${shoulder.x} ${shoulder.y} L ${farArm.elbow.x} ${farArm.elbow.y} L ${farArm.hand.x} ${farArm.hand.y}`}
            {...strokeProps}
          />
        </g>

        {/* Curved Bezier torso + body accessories */}
        <path
          d={`M ${pelvis.x} ${pelvis.y} Q ${spineMid.x} ${spineMid.y} ${neck.x} ${neck.y}`}
          {...strokeProps}
        />
        <g transform={`translate(${pelvis.x} ${pelvis.y}) rotate(${p.torso})`}>
          <BodyAccessories
            items={accessories}
            lineColor={color}
            sway={sway}
            spineBend={p.spineBend}
          />
        </g>

        {/* Near limbs */}
        <path
          d={`M ${nearLeg.hip.x} ${nearLeg.hip.y} L ${nearLeg.knee.x} ${nearLeg.knee.y} L ${nearLeg.ankle.x} ${nearLeg.ankle.y}`}
          {...strokeProps}
        />
        {nearFoot && (
          <line
            x1={nearLeg.ankle.x}
            y1={nearLeg.ankle.y}
            x2={nearFoot.x}
            y2={nearFoot.y}
            {...strokeProps}
          />
        )}
        <path
          d={`M ${shoulder.x} ${shoulder.y} L ${nearArm.elbow.x} ${nearArm.elbow.y} L ${nearArm.hand.x} ${nearArm.hand.y}`}
          {...strokeProps}
        />

        {/* Head */}
        <g transform={`translate(${head.x} ${head.y}) rotate(${p.head})`}>
          <BehindHeadAccessory items={accessories} lineColor={color} />
          <circle cx={0} cy={0} r={HEAD_RADIUS} fill={color} />
          {!faceless && (
            <Face
              face={face}
              blink={blink}
              gaze={p.gaze}
              color={faceColor}
              headColor={color}
              hasGlasses={hasGlasses}
              talkPulse={talkPulse}
              browLift={browLift}
            />
          )}
          {!faceless && (
            <HeadAccessories items={accessories} lineColor={color} sway={sway} />
          )}
        </g>
      </g>
    </g>
  );
};

export type StickmanProps = StickmanRigProps & {
  /** Horizontal position as a fraction of frame width. */
  x?: number;
  /** Ground position as a fraction of frame height. */
  y?: number;
  /** Multiplier on the default ~510 px height. */
  scale?: number;
  flip?: boolean;
  style?: React.CSSProperties;
};

/** Scene character, positioned in frame fractions. */
export const Stickman: React.FC<StickmanProps> = ({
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
        <Rig {...rig} frame={frame} fps={fps} />
      </g>
    </svg>
  );
};

/** Standalone figure for contact sheets and inline layouts. */
export const StickmanFigure: React.FC<
  StickmanRigProps & {
    /** Rendered character height in px. */
    height?: number;
    frame?: number;
    fps?: number;
    flip?: boolean;
  }
> = ({ height = 240, frame = 0, fps = LAYOUT.fps, flip = false, ...rig }) => {
  const scale = height / 450;
  const width = 540 * scale;
  const svgHeight = 480 * scale;
  return (
    <svg
      width={width}
      height={svgHeight}
      viewBox="-270 -460 540 480"
      style={{ overflow: "visible" }}
    >
      <g transform={flip ? "scale(-1 1)" : undefined}>
        <Rig {...rig} frame={frame} fps={fps} animate={rig.animate ?? false} />
      </g>
    </svg>
  );
};

/** A head-only close-up, used to review faces and head accessories. */
export const HeadPreview: React.FC<{
  face?: FaceName;
  accessories?: AccessoryName[];
  size?: number;
  color?: string;
}> = ({ face = "neutral", accessories = [], size = 140, color = COLORS.ink }) => {
  const faceColor = color === COLORS.paper ? COLORS.ink : COLORS.paper;
  return (
    <svg width={size} height={size} viewBox="-60 -60 120 120" style={{ overflow: "visible" }}>
      <BehindHeadAccessory items={accessories} lineColor={color} />
      <circle cx={0} cy={0} r={HEAD_RADIUS} fill={color} />
      <Face
        face={face}
        color={faceColor}
        headColor={color}
        hasGlasses={accessories.includes("glasses")}
      />
      <HeadAccessories items={accessories} lineColor={color} sway={0} />
    </svg>
  );
};

/** The recurring host: a stickman in small round amber glasses. */
export const Host: React.FC<Omit<StickmanProps, "accessories">> = (props) => (
  <Stickman {...props} accessories={["glasses"]} />
);

export const HostFigure: React.FC<
  Omit<React.ComponentProps<typeof StickmanFigure>, "accessories">
> = (props) => <StickmanFigure {...props} accessories={["glasses"]} />;
