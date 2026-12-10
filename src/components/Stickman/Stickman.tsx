import React from "react";
import { GAIT_SINK, gaitFoot, STRIDE_UNITS } from "./gait.ts";
import { Easing, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, LAYOUT, MOTION, SPRINGS, STROKES } from "../../theme";
import { BodyAccessories, BehindHeadAccessory, HeadAccessories, type AccessoryName } from "./accessories";
import { Face, HEAD_RADIUS, type FaceName } from "./faces";
import { BuildShape, FacialHairBack, FacialHairFront, HairBack, HairFront, OutfitShape } from "./silhouette";
import type { Build, FacialHair, HairStyle, Outfit } from "../../catalog";
import { lerpPose, POSES, type Pose, type PoseName } from "./poses";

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

/** Compute natural grounded ankle X for a pose's stance so Foot-Lock IK pins feet cleanly. */
const stanceFootX = (pose: Pose, side: -1 | 1): number => {
  const angles = side === -1 ? pose.legFar : pose.legNear;
  const hipX = pose.pelvis[0] + HIP_OFFSET * side;
  const a = vec(angles[0]);
  const b = vec(angles[1]);
  return hipX + a.x * THIGH + b.x * SHIN;
};

/**
 * Exact 2-bone analytical Inverse Kinematics (Law of Cosines).
 * Keeps grounded feet 100% locked to the floor while hips crouch, lean, or cushion landings.
 */
const solveLegIK = (
  hip: { x: number; y: number },
  target: { x: number; y: number },
  bendDir: -1 | 1,
) => {
  const dx = target.x - hip.x;
  const dy = target.y - hip.y;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = THIGH + SHIN - 0.6;
  const dist = Math.max(12, Math.min(maxReach, rawDist));

  const baseAngle = Math.atan2(dy, dx);
  const cosAlpha = Math.max(-1, Math.min(1, dist / (2 * THIGH)));
  const alpha = Math.acos(cosAlpha);
  const thighAngle = baseAngle + bendDir * alpha;

  const knee = {
    x: hip.x + Math.cos(thighAngle) * THIGH,
    y: hip.y + Math.sin(thighAngle) * THIGH,
  };

  const ankle =
    rawDist > maxReach && rawDist > 0.001
      ? { x: hip.x + (dx / rawDist) * maxReach, y: hip.y + (dy / rawDist) * maxReach }
      : { x: target.x, y: target.y };

  return { hip, knee, ankle };
};

/**
 * Exact 2-bone analytical Arm Inverse Kinematics (general Law of Cosines for unequal segments).
 * Allows crafting/building poses to touch actual grounded workstations (potter's wheel, clay lump)
 * without stretching limbs or snapping.
 */
const solveArmIK = (
  shoulder: { x: number; y: number },
  target: { x: number; y: number },
  /** Elbow forward/up instead of gravity-down (riders resting on a bar). */
  elbowForward = false,
) => {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = UPPER_ARM + FOREARM - 1.2;
  const minReach = Math.abs(UPPER_ARM - FOREARM) + 8;
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const baseAngle = Math.atan2(dy, dx);
  const cosAlpha = Math.max(
    -1,
    Math.min(
      1,
      (UPPER_ARM * UPPER_ARM + dist * dist - FOREARM * FOREARM) / (2 * UPPER_ARM * dist),
    ),
  );
  const alpha = Math.acos(cosAlpha);
  // Natural gravity-assisted downward elbow bend
  const bendDir: -1 | 1 = (dx >= 0) !== elbowForward ? 1 : -1;
  const upperAngle = baseAngle + bendDir * alpha;

  const elbow = {
    x: shoulder.x + Math.cos(upperAngle) * UPPER_ARM,
    y: shoulder.y + Math.sin(upperAngle) * UPPER_ARM,
  };

  const hand =
    rawDist > maxReach && rawDist > 0.001
      ? { x: shoulder.x + (dx / rawDist) * maxReach, y: shoulder.y + (dy / rawDist) * maxReach }
      : rawDist < minReach && rawDist > 0.001
        ? { x: shoulder.x + (dx / rawDist) * minReach, y: shoulder.y + (dy / rawDist) * minReach }
        : { x: target.x, y: target.y };

  return { elbow, hand, rawDist };
};

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

/** Smooth 0 -> 1 -> 0 bell pulse for deliberate single accent beats (zero sine vibration). */
const beatPulse = (frame: number, triggerFrame: number, duration = 14): number => {
  const local = frame - triggerFrame;
  if (local <= 0 || local >= duration) return 0;
  const u = local / duration;
  if (u < 0.35) {
    return Easing.out(Easing.cubic)(u / 0.35);
  }
  return 1 - Easing.inOut(Easing.quad)((u - 0.35) / 0.65);
};

/**
 * Shared comedic tug-hold-recover curve (used by Stickman pull/carry, tethered rope,
 * and gag crate) so character strain, rope tension, and crate scrape stay 100% locked in sync.
 */
export const comedicTugCurve = (time: number): number => {
  const period = 1.55;
  const u = (((time - 0.18) % period) + period) % period / period;
  if (time < 0.18) return 0;
  if (u < 0.32) return Easing.inOut(Easing.cubic)(u / 0.32);
  if (u < 0.56) return 1;
  if (u < 0.82) return 1 - Easing.out(Easing.quad)((u - 0.56) / 0.26);
  return 0;
};

export type LookTarget = {
  /** Target position in normalized frame fractions (0..1). */
  x: number;
  y: number;
  /** Optional scene-local frame when this target appears (triggers a crisp glance). */
  enterFrame?: number;
  /** Look straight out at the viewer (gags: slowTurnToCamera, doubleTake); x/y ignored. */
  camera?: boolean;
};

export type StickmanRigProps = {
  /** Silhouette modules (see silhouette.tsx / src/figures.ts presets). */
  hair?: HairStyle;
  facialHair?: FacialHair;
  build?: Build;
  outfit?: Outfit;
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
  /** Optional voice-active flag (fallback when wordPulse is not supplied). */
  speaking?: boolean;
  /** True word-onset mouth cadence (0..1) computed from captions.json timestamps. */
  wordPulse?: number;
  /** Scene-local frame for one deliberate mid-scene emphasis gesture. */
  accentFrame?: number;
  /** Optional scene target (prop/image) for smart auto-gaze & glance reaction. */
  lookTarget?: LookTarget;
  /** Optional screen-fraction target (0..1) for 2-bone analytical Arm IK during crafting/build poses. */
  reachTarget?: { x: number; y: number };
  /** Character's screen anchor in frame fractions (used for auto-gaze & Arm IK vectors). */
  screenX?: number;
  screenY?: number;
  rigScale?: number;
  stageWidth?: number;
  stageHeight?: number;
  flip?: boolean;
  /** Distance walked (world px): when set, the gait phase follows it so feet don't slide. */
  gaitPx?: number;
  /** World-px IK target for both hands (e.g. a handlebar). */
  handTargetPx?: { x: number; y: number };
  /** World-px IK targets for the feet (pedals, or the ground while kicking a draisine). */
  footTargetsPx?: { near: { x: number; y: number }; far: { x: number; y: number } };
};

type RigProps = StickmanRigProps & {
  frame: number;
  fps: number;
  /** V15: eyes and mouth grow on a small figure so its expression stays readable. */
  featureScale?: number;
};

const solveStickmanSkeleton = ({
  pose = "idle",
  fromPose = "idle",
  face = "neutral",
  animate = true,
  delay = 0,
  seed = "stickman",
  faceless = false,
  speaking = false,
  wordPulse,
  accentFrame,
  lookTarget,
  reachTarget,
  gaitPx,
  handTargetPx,
  footTargetsPx,
  screenX = 0.5,
  screenY = LAYOUT.groundY,
  rigScale = RIG_SCALE,
  stageWidth = LAYOUT.width,
  stageHeight = LAYOUT.height,
  flip = false,
  frame,
  fps,
}: RigProps) => {
  const seedNum = hashString(seed);
  const time = frame / fps;
  const localFrame = frame - delay;

  const isEnergetic =
    pose === "surprised" || pose === "celebrate" || pose === "fail" || face === "eureka";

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
  const progress = Math.min(1.12, Math.max(0, rawProgress));

  const lagProgress = animate
    ? spring({
        frame: frame - poseDelay - 3,
        fps,
        config: SPRINGS.soft,
        durationInFrames: MOTION.poseFrames + 6,
      })
    : 1;

  const fromDef = POSES[fromPose];
  const toDef = POSES[pose];
  const p = lerpPose(fromDef, toDef, progress);

  let squashY = 1;
  let reactionHop = 0;
  let landingCushion = 0;
  let browLift = 0;

  if (animate) {
    const entrySquash =
      localFrame >= 0 && localFrame < 12
        ? Math.sin((localFrame / 12) * Math.PI) *
          (isEnergetic ? 0.065 : 0.035) *
          Math.exp(-localFrame * 0.16)
        : 0;
    squashY = 1 + entrySquash - antDip * 0.08;

    if (pose === "surprised" || face === "eureka" || pose === "celebrate") {
      if (localFrame >= 2 && localFrame < 16) {
        const hopPhase = (localFrame - 2) / 14;
        reactionHop = Math.sin(hopPhase * Math.PI) * (pose === "celebrate" ? 24 : 15);
        squashY += Math.sin(hopPhase * Math.PI * 2) * 0.055;
        browLift = Math.sin(hopPhase * Math.PI) * 3.5;
      } else if (localFrame >= 16 && localFrame < 24) {
        const cushionPhase = (localFrame - 16) / 8;
        landingCushion = Math.sin(cushionPhase * Math.PI) * (pose === "celebrate" ? 12 : 8);
        squashY -= Math.sin(cushionPhase * Math.PI) * 0.045;
      }
    }
  }

  const squashX = 1 / squashY;

  const phaseOffset = (seedNum % 17) * 0.37;
  const breath = animate ? Math.sin(time * 2.1 + phaseOffset) : 0;

  const talkPulse =
    animate && wordPulse !== undefined
      ? wordPulse
      : animate && speaking
        ? Math.max(0, Math.sin(time * 9 + phaseOffset)) * 0.65
        : 0;

  const accent =
    animate && accentFrame !== undefined ? beatPulse(frame, accentFrame, 16) : 0;

  if (animate) {
    p.torso += breath * 0.4;
    p.spineBend += breath * 0.7;
    p.head += breath * 0.65;
    p.armFar = [p.armFar[0] + breath * 0.7, p.armFar[1] + breath * 0.6];
    p.armNear = [p.armNear[0] - breath * 0.7, p.armNear[1] - breath * 0.6];

    if (p.activity === "talk" || p.activity === "idle") {
      if (accent > 0) {
        p.armNear = [p.armNear[0] + accent * 6, p.armNear[1] + accent * 12];
        p.head += accent * 3.2;
        p.torso += accent * 1.4;
        p.pelvis = [p.pelvis[0], p.pelvis[1] + accent * 3.5];
        browLift = Math.max(browLift, accent * 2.2);
      }
    } else if (p.activity === "think") {
      if (accent > 0) {
        p.armNear = [p.armNear[0] + accent * 3, p.armNear[1] + accent * 6];
        p.head += accent * 3.5;
        browLift = Math.max(browLift, accent * 2.4);
      }
    } else if (p.activity === "build") {
      const period = 1.25;
      const u = (((time - 0.15) % period) + period) % period / period;
      const tap = time >= 0.15 && u < 0.42 ? Math.sin((u / 0.42) * Math.PI) : 0;
      p.armNear = [p.armNear[0] + tap * 10, p.armNear[1] + tap * 16];
      p.armFar = [p.armFar[0] - tap * 4, p.armFar[1] - tap * 7];
      p.pelvis = [p.pelvis[0], p.pelvis[1] + tap * 5];
      p.torso += tap * 2.2;
    } else if (p.activity === "strain") {
      const tug = comedicTugCurve(time);
      p.torso -= tug * 5.5;
      p.spineBend -= tug * 4.0;
      p.pelvis = [p.pelvis[0] - tug * 3, p.pelvis[1] + tug * 6];
      p.armNear = [p.armNear[0] - tug * 4, p.armNear[1] - tug * 5];
      p.armFar = [p.armFar[0] - tug * 4, p.armFar[1] - tug * 5];
    } else if (p.activity === "pull") {
      // Full-body lean-back pull synced to rope tension & crate scrape!
      const tug = comedicTugCurve(time);
      p.torso -= tug * 10.5;
      p.spineBend -= tug * 6.5;
      p.head += tug * 4.5;
      p.pelvis = [p.pelvis[0] - tug * 10, p.pelvis[1] + tug * 9];
      // Arms pull straighter under load as the body leans back
      p.armFar = [p.armFar[0] + tug * 5, p.armFar[1] + tug * 4];
      p.armNear = [p.armNear[0] + tug * 6, p.armNear[1] + tug * 5];
    } else if (p.activity === "celebrate") {
      if (accent > 0) {
        p.armFar = [p.armFar[0] - accent * 8, p.armFar[1] - accent * 10];
        p.armNear = [p.armNear[0] + accent * 8, p.armNear[1] + accent * 10];
        p.pelvis = [p.pelvis[0], p.pelvis[1] - accent * 6];
        browLift = Math.max(browLift, accent * 2.5);
      }
    }
  }

  if (animate && lookTarget && !faceless) {
    const enterF = lookTarget.enterFrame ?? 0;
    const glanceP = spring({
      frame: frame - enterF,
      fps,
      config: SPRINGS.snappy,
      durationInFrames: 10,
    });
    const gClamped = Math.max(0, Math.min(1, glanceP));
    const dirSign = flip ? -1 : 1;
    if (lookTarget.camera) {
      // Slow, deliberate turn to the lens: pupils centred, head square, brows up as it lands.
      const turn = Math.max(0, Math.min(1, (frame - enterF) / 9));
      const e = turn * turn * (3 - 2 * turn);
      p.gaze = [p.gaze[0] * (1 - e), p.gaze[1] * (1 - e) + 1.2 * e];
      p.head = p.head * (1 - e);
      p.torso = p.torso * (1 - 0.5 * e);
      browLift = Math.max(browLift, beatPulse(frame, enterF + 8, 12) * 2.5);
    }
    const dx = lookTarget.camera ? 0 : (lookTarget.x - screenX) * dirSign;
    const dy = lookTarget.y - (screenY - 0.24);
    const targetGazeX = Math.max(-5.5, Math.min(5.5, dx * 16));
    const targetGazeY = Math.max(-4.5, Math.min(4, dy * 14));

    const weight = lookTarget.camera ? 0 : pose === "shrug" || pose === "celebrate" ? 0.35 : 0.72;
    p.gaze = [
      p.gaze[0] * (1 - weight * gClamped) + targetGazeX * (weight * gClamped),
      p.gaze[1] * (1 - weight * gClamped) + targetGazeY * (weight * gClamped),
    ];
    p.head += Math.max(-4, Math.min(4, dx * 8)) * weight * gClamped;
    if (enterF > 2) {
      browLift = Math.max(browLift, beatPulse(frame, enterF + 1, 10) * 2.2);
    }
  }

  // A walk that travels plants its feet (V-motion: no sliding): each foot is locked to the floor
  // for half the cycle, moving back exactly as fast as the body moves forward, then IK swings it.
  const plantedWalk = animate && p.cycle === "walk" && gaitPx !== undefined;
  const gaitCycles = plantedWalk ? gaitPx / (STRIDE_UNITS * rigScale) : 0;
  if (plantedWalk) {
    const theta = gaitCycles * Math.PI * 2;
    const arm = Math.cos(theta) * 16;
    p.armFar = [p.armFar[0] - arm, p.armFar[1] - arm * 0.6];
    p.armNear = [p.armNear[0] + arm, p.armNear[1] + arm * 0.6];
    // Lower a little so the stride is reachable; rise over each planted foot.
    p.pelvis = [p.pelvis[0], p.pelvis[1] + GAIT_SINK - Math.abs(Math.sin(theta)) * 4];
  } else if (animate && p.cycle) {
    const isRun = p.cycle === "run";
    const amp = isRun ? 30 : 20;
    const freq = isRun ? 2.25 : 1.7;
    const theta =
      gaitPx !== undefined
        ? (gaitPx / (STRIDE_UNITS * rigScale)) * Math.PI * 2
        : time * Math.PI * 2 * freq + (seedNum % 10);
    const phase = Math.sin(theta);
    const bob = Math.abs(Math.cos(theta));

    p.legFar = [p.legFar[0] + phase * amp, p.legFar[1] + phase * (isRun ? 20 : 11)];
    p.legNear = [p.legNear[0] - phase * amp, p.legNear[1] - phase * (isRun ? 20 : 11)];
    p.armFar = [p.armFar[0] - phase * amp * 0.8, p.armFar[1] - phase * amp * 0.5];
    p.armNear = [p.armNear[0] + phase * amp * 0.8, p.armNear[1] + phase * amp * 0.5];
    p.pelvis = [p.pelvis[0], p.pelvis[1] - bob * (isRun ? 8 : 4)];
  }

  const torsoRad = deg(p.torso);
  const up = { x: Math.sin(torsoRad), y: -Math.cos(torsoRad) };
  const perp = { x: Math.cos(torsoRad), y: Math.sin(torsoRad) };
  const pelvis = {
    x: p.pelvis[0],
    y: PELVIS_Y + p.pelvis[1] - reactionHop + antDip * 11 + landingCushion,
  };
  const neck = {
    x: pelvis.x + up.x * TORSO,
    y: pelvis.y + up.y * TORSO,
  };
  const spineMid = {
    x: pelvis.x + up.x * (TORSO * 0.52) + perp.x * p.spineBend,
    y: pelvis.y + up.y * (TORSO * 0.52) + perp.y * p.spineBend,
  };
  const shoulder = evalQuad(pelvis, spineMid, neck, 0.9);
  const head = {
    x: neck.x + up.x * HEAD_OFFSET + perp.x * (p.spineBend * 0.14),
    y: neck.y + up.y * HEAD_OFFSET + perp.y * (p.spineBend * 0.14),
  };

  const armPoints = (angles: readonly [number, number]) => {
    const a = vec(angles[0]);
    const b = vec(angles[1]);
    const elbow = {
      x: shoulder.x + a.x * UPPER_ARM,
      y: shoulder.y + a.y * UPPER_ARM,
    };
    const hand = {
      x: elbow.x + b.x * FOREARM,
      y: elbow.y + b.y * FOREARM,
    };
    return { elbow, hand };
  };

  const legPointsFK = (angles: readonly [number, number], side: -1 | 1) => {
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

  const useFootLockIK =
    !p.cycle &&
    pose !== "fail" &&
    pose !== "sit" &&
    !(pose === "celebrate" && reactionHop > 4) &&
    !(fromPose === "fail" && progress < 0.7) &&
    !(fromPose === "sit" && progress < 0.7);

  const farHip = {
    x: pelvis.x - perp.x * HIP_OFFSET,
    y: pelvis.y - perp.y * HIP_OFFSET,
  };
  const nearHip = {
    x: pelvis.x + perp.x * HIP_OFFSET,
    y: pelvis.y + perp.y * HIP_OFFSET,
  };

  let farLeg: { hip: { x: number; y: number }; knee: { x: number; y: number }; ankle: { x: number; y: number } };
  let nearLeg: { hip: { x: number; y: number }; knee: { x: number; y: number }; ankle: { x: number; y: number } };

  if (plantedWalk) {
    farLeg = solveLegIK(farHip, gaitFoot(gaitCycles, pelvis.x - HIP_OFFSET), -1);
    nearLeg = solveLegIK(nearHip, gaitFoot(gaitCycles + 0.5, pelvis.x + HIP_OFFSET), -1);
  } else if (useFootLockIK) {
    const tAnchor = Math.min(1, Math.max(0, progress));
    const farFootX = stanceFootX(fromDef, -1) * (1 - tAnchor) + stanceFootX(toDef, -1) * tAnchor;
    const nearFootX = stanceFootX(fromDef, 1) * (1 - tAnchor) + stanceFootX(toDef, 1) * tAnchor;
    const footY = -reactionHop;

    const isSymmetric = pose === "shrug" || pose === "surprised" || pose === "idle";
    const farBendDir: -1 | 1 = isSymmetric ? 1 : -1;
    const nearBendDir: -1 | 1 = -1;

    farLeg = solveLegIK(farHip, { x: farFootX, y: footY }, farBendDir);
    nearLeg = solveLegIK(nearHip, { x: nearFootX, y: footY }, nearBendDir);
  } else {
    farLeg = legPointsFK(p.legFar, -1);
    nearLeg = legPointsFK(p.legNear, 1);
  }

  let farArm = armPoints(p.armFar);
  let nearArm = armPoints(p.armNear);

  // 2-bone analytical Arm IK: lets `build` characters physically touch/shape grounded workstations
  if (pose === "build" && reachTarget) {
    const sx = flip ? -rigScale : rigScale;
    const localTarget = {
      x: ((reachTarget.x - screenX) * stageWidth) / (sx * squashX),
      y: ((reachTarget.y - screenY) * stageHeight) / (rigScale * squashY),
    };
    const rawCheck = Math.hypot(localTarget.x - shoulder.x, localTarget.y - shoulder.y);
    if (rawCheck <= 245) {
      // Deliberate 2-tap crafting lift/press rhythm synced to build pose
      const period = 1.25;
      const u = (((time - 0.15) % period) + period) % period / period;
      const tap = animate && time >= 0.15 && u < 0.42 ? Math.sin((u / 0.42) * Math.PI) : 0;

      const nearTarget = {
        x: localTarget.x - tap * 8,
        y: localTarget.y - tap * 22,
      };
      const farTarget = {
        x: localTarget.x + 18,
        y: localTarget.y + 8 + tap * 5,
      };

      const ikNear = solveArmIK(shoulder, nearTarget);
      const ikFar = solveArmIK(shoulder, farTarget);
      const blend = Math.max(0, Math.min(1, progress));
      const lerpPt = (a: { x: number; y: number }, b: { x: number; y: number }, w: number) => ({
        x: a.x + (b.x - a.x) * w,
        y: a.y + (b.y - a.y) * w,
      });

      nearArm = {
        elbow: lerpPt(nearArm.elbow, ikNear.elbow, blend),
        hand: lerpPt(nearArm.hand, ikNear.hand, blend),
      };
      farArm = {
        elbow: lerpPt(farArm.elbow, ikFar.elbow, blend * 0.85),
        hand: lerpPt(farArm.hand, ikFar.hand, blend * 0.85),
      };
    }
  }

  // World-px IK targets (riding): hands to the bar, feet to pedals / ground.
  if (handTargetPx || footTargetsPx) {
    const sx = flip ? -rigScale : rigScale;
    const toLocal = (pt: { x: number; y: number }) => ({
      x: (pt.x - screenX * stageWidth) / (sx * squashX),
      y: (pt.y - screenY * stageHeight) / (rigScale * squashY),
    });
    const blend = Math.max(0, Math.min(1, progress));
    const lerpPt = (a: { x: number; y: number }, b: { x: number; y: number }, w: number) => ({
      x: a.x + (b.x - a.x) * w,
      y: a.y + (b.y - a.y) * w,
    });
    if (handTargetPx) {
      const target = toLocal(handTargetPx);
      const ikNear = solveArmIK(shoulder, target, true);
      const ikFar = solveArmIK(shoulder, { x: target.x - 10, y: target.y + 4 }, true);
      nearArm = { elbow: lerpPt(nearArm.elbow, ikNear.elbow, blend), hand: lerpPt(nearArm.hand, ikNear.hand, blend) };
      farArm = { elbow: lerpPt(farArm.elbow, ikFar.elbow, blend), hand: lerpPt(farArm.hand, ikFar.hand, blend) };
    }
    if (footTargetsPx) {
      const n = solveLegIK(nearLeg.hip, toLocal(footTargetsPx.near), -1);
      const f = solveLegIK(farLeg.hip, toLocal(footTargetsPx.far), -1);
      nearLeg = { hip: n.hip, knee: lerpPt(nearLeg.knee, n.knee, blend), ankle: lerpPt(nearLeg.ankle, n.ankle, blend) };
      farLeg = { hip: f.hip, knee: lerpPt(farLeg.knee, f.knee, blend), ankle: lerpPt(farLeg.ankle, f.ankle, blend) };
    }
  }

  const lagDelta = (progress - lagProgress) * 14;
  const sway = animate ? Math.sin(time * 1.6 + seedNum) * 1.6 - lagDelta : 0;

  const blinkPeriod = 2.4 + (seedNum % 5) * 0.4;
  const blinkT = (time + (seedNum % 100) / 100) % blinkPeriod;
  const blink =
    animate && blinkT < 0.11 ? 1 - Math.sin((blinkT / 0.11) * Math.PI) * 0.94 : 1;

  return {
    p,
    pelvis,
    neck,
    spineMid,
    shoulder,
    head,
    farArm,
    nearArm,
    farLeg,
    nearLeg,
    squashX,
    squashY,
    reactionHop,
    sway,
    blink,
    talkPulse,
    browLift,
  };
};

export type StickmanProps = StickmanRigProps & {
  /** Horizontal position as a fraction of frame width. */
  x?: number;
  /** Optional starting horizontal fraction when gliding smoothly from a previous same-background scene. */
  fromX?: number;
  /** Ground position as a fraction of frame height. */
  y?: number;
  /** Multiplier on the default ~510 px height. */
  scale?: number;
  flip?: boolean;
  style?: React.CSSProperties;
};

/**
 * Pure helper: computes exact screen-space pixel coordinates of a Stickman's animated hands
 * on the current frame so ropes and held props stay 100% physically locked to the rig!
 */
export const computeStickmanScreenHands = (
  props: StickmanProps,
  frame: number,
  fps: number,
  stageWidth: number,
  stageHeight: number,
) => {
  const x = props.x ?? 0.5;
  const y = props.y ?? LAYOUT.groundY;
  const scale = props.scale ?? 1;
  const flip = props.flip ?? false;
  const s = RIG_SCALE * scale;

  let curX = x;
  if (props.fromX !== undefined && Math.abs(props.fromX - x) > 0.01) {
    const glide = spring({
      frame,
      fps,
      config: SPRINGS.snappy,
      durationInFrames: 12,
    });
    const clamped = Math.max(0, Math.min(1, glide));
    curX = props.fromX + (x - props.fromX) * clamped;
  }

  const skel = solveStickmanSkeleton({
    ...props,
    screenX: curX,
    screenY: y,
    rigScale: s,
    stageWidth,
    stageHeight,
    flip,
    frame,
    fps,
  });

  const px = curX * stageWidth;
  const py = y * stageHeight;
  const sx = flip ? -s : s;

  const toScreen = (pt: { x: number; y: number }) => ({
    x: px + pt.x * skel.squashX * sx,
    y: py + pt.y * skel.squashY * s,
  });

  const nearHand = toScreen(skel.nearArm.hand);
  const farHand = toScreen(skel.farArm.hand);
  const grip = {
    x: (nearHand.x + farHand.x) * 0.5,
    y: (nearHand.y + farHand.y) * 0.5,
  };

  return { nearHand, farHand, grip };
};

const Rig: React.FC<RigProps> = (rigProps) => {
  const {
    face = "neutral",
    accessories = [],
    color = COLORS.ink,
    faceless = false,
    shadow = true,
    opacity = 1,
    hair = "none",
    facialHair = "none",
    build = "regular",
    outfit = "none",
    featureScale = 1,
  } = rigProps;

  const {
    p,
    pelvis,
    neck,
    spineMid,
    shoulder,
    head,
    farArm,
    nearArm,
    farLeg,
    nearLeg,
    squashX,
    squashY,
    reactionHop,
    sway,
    blink,
    talkPulse,
    browLift,
  } = solveStickmanSkeleton(rigProps);

  const footEnd = (ankle: { x: number; y: number }, angle: number | null) => {
    if (angle === null) return null;
    const v = vec(angle);
    return { x: ankle.x + v.x * FOOT_LENGTH, y: ankle.y + v.y * FOOT_LENGTH };
  };
  const farFoot = footEnd(farLeg.ankle, p.footFar);
  const nearFoot = footEnd(nearLeg.ankle, p.footNear);

  const faceColor = color === COLORS.paper ? COLORS.ink : COLORS.paper;
  const hasGlasses = accessories.includes("glasses");

  const strokeProps = {
    stroke: color,
    strokeWidth: STROKES.character,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  const liftFactor = Math.max(0.65, 1 - reactionHop * 0.01);
  const shadowColor = color === COLORS.paper ? COLORS.paper : COLORS.ink;
  const shadowCenterX = (farLeg.ankle.x + nearLeg.ankle.x) * 0.5;

  return (
    <g opacity={opacity}>
      {shadow && (
        <ellipse
          cx={shadowCenterX}
          cy={5}
          rx={56 * liftFactor}
          ry={10 * liftFactor}
          fill={shadowColor}
          opacity={color === COLORS.paper ? 0.14 : 0.11}
        />
      )}

      <g transform={`scale(${squashX} ${squashY})`}>
        {/* Far limbs sit behind the torso at 76% opacity for depth */}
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
          <BuildShape build={build} lineColor={color} sway={sway} spineBend={p.spineBend} />
          <OutfitShape outfit={outfit} lineColor={color} sway={sway} spineBend={p.spineBend} />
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
          <HairBack hair={hair} lineColor={color} faceColor={faceColor} sway={sway} />
          <FacialHairBack facialHair={facialHair} lineColor={color} faceColor={faceColor} sway={sway} />
          <circle cx={0} cy={0} r={HEAD_RADIUS} fill={color} />
          {!faceless && (
            <g transform={featureScale > 1 ? `scale(${featureScale.toFixed(3)})` : undefined}>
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
            </g>
          )}
          {!faceless && <HairFront hair={hair} lineColor={color} faceColor={faceColor} sway={sway} />}
          {!faceless && (
            <FacialHairFront facialHair={facialHair} lineColor={color} faceColor={faceColor} sway={sway} />
          )}
          {!faceless && (
            <HeadAccessories items={accessories} lineColor={color} sway={sway} />
          )}
        </g>
      </g>
    </g>
  );
};

/** Scene character, positioned in frame fractions. */
export const Stickman: React.FC<StickmanProps> = ({
  x = 0.5,
  fromX,
  y = LAYOUT.groundY,
  scale = 1,
  flip = false,
  style,
  ...rig
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = RIG_SCALE * scale;

  let curX = x;
  if (fromX !== undefined && Math.abs(fromX - x) > 0.01) {
    const glide = spring({
      frame,
      fps,
      config: SPRINGS.snappy,
      durationInFrames: 12,
    });
    const clamped = Math.max(0, Math.min(1, glide));
    curX = fromX + (x - fromX) * clamped;
  }

  const px = curX * width;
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
        <Rig
          {...rig}
          screenX={curX}
          screenY={y}
          rigScale={s}
          featureScale={Math.max(1, Math.min(1.25, 1 + (0.95 - scale) * 0.9))}
          stageWidth={width}
          stageHeight={height}
          flip={flip}
          frame={frame}
          fps={fps}
        />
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
