import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, LAYOUT, MOTION, SPRINGS } from "../../theme";
import { BodyAccessories, BehindHeadAccessory, HeadAccessories, type AccessoryName } from "./accessories";
import { Face, HEAD_RADIUS, type FaceName } from "./faces";
import { lerpPose, POSES, type PoseName } from "./poses";

/** Rig units -> screen px at scale 1. The default character is ~515 px tall. */
export const RIG_SCALE = 1.15;
export const STICKMAN_HEIGHT = 450 * RIG_SCALE;

const PELVIS_Y = -190;
const TORSO = 150;
const SHOULDER_DROP = 10;
const UPPER_ARM = 80;
const FOREARM = 75;
const THIGH = 95;
const SHIN = 95;
const HEAD_OFFSET = 62;
const HIP_OFFSET = 8;
const FOOT_LENGTH = 22;

const deg = (d: number) => (d * Math.PI) / 180;
const vec = (angle: number) => ({ x: Math.sin(deg(angle)), y: Math.cos(deg(angle)) });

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
  frame,
  fps,
}) => {
  const seedNum = hashString(seed);
  const time = frame / fps;

  const rawProgress = animate
    ? spring({
        frame: frame - delay,
        fps,
        config: SPRINGS.bouncy,
        durationInFrames: MOTION.poseFrames,
      })
    : 1;
  const progress = Math.min(1.15, Math.max(0, rawProgress));

  const p = lerpPose(POSES[fromPose], POSES[pose], progress);

  // Breathing / idle life. Kept tiny so poses stay readable.
  const breath = animate ? Math.sin(time * ((Math.PI * 2) / 3.4)) : 0;
  p.torso += breath * 0.45;
  p.head += breath * 0.7;
  p.armFar = [p.armFar[0] + breath * 1.1, p.armFar[1] + breath * 0.8];
  p.armNear = [p.armNear[0] - breath * 1.1, p.armNear[1] - breath * 0.8];

  // Looping gait on top of the walk/run base pose.
  if (animate && p.cycle) {
    const speed = p.cycle === "walk" ? 19 : 27;
    const freq = p.cycle === "walk" ? 1.7 : 2.25;
    const phase = Math.sin(time * Math.PI * 2 * freq + (seedNum % 10));
    const bob = Math.abs(Math.cos(time * Math.PI * 2 * freq + (seedNum % 10)));
    p.legFar = [p.legFar[0] + phase * speed, p.legFar[1] + phase * 7];
    p.legNear = [p.legNear[0] - phase * speed, p.legNear[1] - phase * 7];
    p.armFar = [p.armFar[0] - phase * speed * 0.75, p.armFar[1] - phase * 5];
    p.armNear = [p.armNear[0] + phase * speed * 0.75, p.armNear[1] + phase * 5];
    p.pelvis = [p.pelvis[0], p.pelvis[1] - bob * 3];
  }

  const torsoRad = deg(p.torso);
  const up = { x: Math.sin(torsoRad), y: -Math.cos(torsoRad) };
  const perp = { x: Math.cos(torsoRad), y: Math.sin(torsoRad) };
  const pelvis = { x: p.pelvis[0], y: PELVIS_Y + p.pelvis[1] };
  const neck = { x: pelvis.x + up.x * TORSO, y: pelvis.y + up.y * TORSO };
  const shoulder = {
    x: pelvis.x + up.x * (TORSO - SHOULDER_DROP),
    y: pelvis.y + up.y * (TORSO - SHOULDER_DROP),
  };
  const head = {
    x: neck.x + up.x * HEAD_OFFSET,
    y: neck.y + up.y * HEAD_OFFSET,
  };

  const armPoints = (angles: readonly [number, number]) => {
    const a = vec(angles[0]);
    const b = vec(angles[1]);
    const elbow = {
      x: shoulder.x + a.x * UPPER_ARM,
      y: shoulder.y + a.y * UPPER_ARM,
    };
    const hand = { x: elbow.x + b.x * FOREARM, y: elbow.y + b.y * FOREARM };
    return { elbow, hand };
  };

  const legPoints = (angles: readonly [number, number], side: -1 | 1) => {
    const hip = {
      x: pelvis.x + perp.x * HIP_OFFSET * side,
      y: pelvis.y + perp.y * HIP_OFFSET * side,
    };
    const a = vec(angles[0]);
    const b = vec(angles[1]);
    const knee = { x: hip.x + a.x * THIGH, y: hip.y + a.y * THIGH };
    const ankle = { x: knee.x + b.x * SHIN, y: knee.y + b.y * SHIN };
    return { hip, knee, ankle };
  };

  const farArm = armPoints(p.armFar);
  const nearArm = armPoints(p.armNear);
  const farLeg = legPoints(p.legFar, -1);
  const nearLeg = legPoints(p.legNear, 1);

  const footEnd = (ankle: { x: number; y: number }, angle: number | null) => {
    if (angle === null) return null;
    const v = vec(angle);
    return { x: ankle.x + v.x * FOOT_LENGTH, y: ankle.y + v.y * FOOT_LENGTH };
  };
  const farFoot = footEnd(farLeg.ankle, p.footFar);
  const nearFoot = footEnd(nearLeg.ankle, p.footNear);

  const faceColor = color === COLORS.paper ? COLORS.ink : COLORS.paper;
  const sway = animate ? Math.sin(time * 1.8 + seedNum) * 2.4 : 0;

  // Deterministic blink every 2.4-4.0 s, seeded per character.
  const blinkPeriod = 2.4 + (seedNum % 5) * 0.4;
  const blinkT = (time + (seedNum % 100) / 100) % blinkPeriod;
  const blink =
    animate && blinkT < 0.1 ? 1 - Math.sin((blinkT / 0.1) * Math.PI) * 0.94 : 1;

  const strokeProps = {
    stroke: color,
    strokeWidth: 8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  return (
    <g
      opacity={opacity}
      style={
        shadow
          ? { filter: "drop-shadow(0px 8px 12px rgba(43,43,51,0.15))" }
          : undefined
      }
    >
      {/* Far limbs sit behind the torso and are slightly lighter for depth. */}
      <g opacity={0.78}>
        <polyline
          points={`${farLeg.hip.x},${farLeg.hip.y} ${farLeg.knee.x},${farLeg.knee.y} ${farLeg.ankle.x},${farLeg.ankle.y}`}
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
        <polyline
          points={`${shoulder.x},${shoulder.y} ${farArm.elbow.x},${farArm.elbow.y} ${farArm.hand.x},${farArm.hand.y}`}
          {...strokeProps}
        />
      </g>

      {/* Torso + body accessories, rotated as one rigid unit. */}
      <g transform={`translate(${pelvis.x} ${pelvis.y}) rotate(${p.torso})`}>
        <line x1={0} y1={0} x2={0} y2={-TORSO} {...strokeProps} />
        <BodyAccessories items={accessories} lineColor={color} sway={sway} />
      </g>

      {/* Near limbs. */}
      <polyline
        points={`${nearLeg.hip.x},${nearLeg.hip.y} ${nearLeg.knee.x},${nearLeg.knee.y} ${nearLeg.ankle.x},${nearLeg.ankle.y}`}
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
      <polyline
        points={`${shoulder.x},${shoulder.y} ${nearArm.elbow.x},${nearArm.elbow.y} ${nearArm.hand.x},${nearArm.hand.y}`}
        {...strokeProps}
      />

      {/* Head. */}
      <g transform={`translate(${head.x} ${head.y}) rotate(${p.head})`}>
        <BehindHeadAccessory items={accessories} lineColor={color} />
        <circle cx={0} cy={0} r={HEAD_RADIUS} fill={color} />
        {!faceless && <Face face={face} blink={blink} gaze={p.gaze} color={faceColor} />}
        {!faceless && (
          <HeadAccessories items={accessories} lineColor={color} sway={sway} />
        )}
      </g>
    </g>
  );
};

export type StickmanProps = StickmanRigProps & {
  /** Horizontal position as a fraction of frame width. */
  x?: number;
  /** Ground position as a fraction of frame height. */
  y?: number;
  /** Multiplier on the default 515 px height. */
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
      <Face face={face} color={faceColor} />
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
