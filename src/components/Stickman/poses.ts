/**
 * Stickman joint-angle pose library (v2 — curved spine & distinct silhouettes).
 *
 * Angles are absolute, in degrees, measured from "straight down":
 *   0 = limb points down, 90 = screen right, -90 = screen left, 180 / -180 = up.
 *
 * Rig local space: origin (0, 0) is the ground point between the feet; y is down.
 * Default pelvis sits at y = -188.
 */
export type LimbAngles = readonly [number, number];

export type PoseActivity =
  | "idle"
  | "walk"
  | "run"
  | "talk"
  | "think"
  | "build"
  | "strain"
  | "pull"
  | "celebrate"
  | "recoil"
  | "slump";

export type Pose = {
  /** Offset of the pelvis from its default position, in rig units. */
  pelvis: readonly [number, number];
  /** Torso lean in degrees. Positive leans right. */
  torso: number;
  /** Quadratic Bezier spine curve offset (rig px perpendicular to torso). */
  spineBend: number;
  /** Head tilt in degrees, positive is clockwise. */
  head: number;
  /** Far (character's left) arm: [upper arm, forearm]. */
  armFar: LimbAngles;
  /** Near (character's right) arm: [upper arm, forearm]. */
  armNear: LimbAngles;
  legFar: LimbAngles;
  legNear: LimbAngles;
  /** Foot line angle, or null for a plain rounded leg end. */
  footFar: number | null;
  footNear: number | null;
  /** Eye offset in head-local px, for looking up/down/aside. */
  gaze: readonly [number, number];
  /** Optional looping gait added on top of the pose. */
  cycle?: "walk" | "run";
  /** Continuous subtle activity loop so characters never look frozen. */
  activity: PoseActivity;
};

import { POSE_NAMES, type PoseName } from "../../catalog.ts";

export { POSE_NAMES };
export type { PoseName };

export const POSES: Record<PoseName, Pose> = {
  idle: {
    pelvis: [0, 3],
    torso: 2,
    spineBend: 4,
    head: 0,
    armFar: [-20, -8],
    armNear: [22, 10],
    legFar: [-11, -7],
    legNear: [12, 8],
    footFar: null,
    footNear: null,
    gaze: [0, 0],
    activity: "idle",
  },
  walk: {
    pelvis: [0, 12],
    torso: 6,
    spineBend: 8,
    head: -2,
    armFar: [28, 56],
    armNear: [-32, -8],
    legFar: [-24, -36],
    legNear: [28, 12],
    footFar: 75,
    footNear: 94,
    gaze: [3, 0],
    cycle: "walk",
    activity: "walk",
  },
  run: {
    pelvis: [0, 26],
    torso: 18,
    spineBend: 12,
    head: -8,
    armFar: [52, 118],
    armNear: [-62, -10],
    legFar: [-44, -78],
    legNear: [52, 8],
    footFar: 42,
    footNear: 96,
    gaze: [4, -1],
    cycle: "run",
    activity: "run",
  },
  point: {
    pelvis: [0, 4],
    torso: 5,
    spineBend: 8,
    head: 3,
    armFar: [-36, 26],
    armNear: [76, 94],
    legFar: [-14, -9],
    legNear: [16, 10],
    footFar: null,
    footNear: null,
    gaze: [5, -1],
    activity: "talk",
  },
  think: {
    pelvis: [0, 4],
    torso: -4,
    spineBend: -7,
    head: -8,
    armFar: [-38, 28],
    armNear: [44, -156],
    legFar: [-11, -8],
    legNear: [13, 8],
    footFar: null,
    footNear: null,
    gaze: [4, -6],
    activity: "think",
  },
  shrug: {
    pelvis: [0, 8],
    torso: -2,
    spineBend: -5,
    head: 9,
    armFar: [-28, -104],
    armNear: [28, 104],
    legFar: [-15, -9],
    legNear: [15, 9],
    footFar: null,
    footNear: null,
    gaze: [0, -1],
    activity: "talk",
  },
  surprised: {
    pelvis: [-6, 12],
    torso: -13,
    spineBend: -14,
    head: -6,
    armFar: [-54, -148],
    armNear: [54, 148],
    legFar: [-20, -8],
    legNear: [18, 6],
    footFar: null,
    footNear: null,
    gaze: [0, -3],
    activity: "recoil",
  },
  celebrate: {
    pelvis: [0, -4],
    torso: 4,
    spineBend: 12,
    head: -7,
    armFar: [-126, -144],
    armNear: [134, 152],
    legFar: [-14, -20],
    legNear: [24, -18],
    footFar: null,
    footNear: 68,
    gaze: [2, -5],
    activity: "celebrate",
  },
  fail: {
    pelvis: [4, 108],
    torso: -66,
    spineBend: -18,
    head: -26,
    armFar: [-115, -82],
    armNear: [-42, -74],
    legFar: [-48, -82],
    legNear: [56, 86],
    footFar: -40,
    footNear: 65,
    gaze: [-3, 3],
    activity: "slump",
  },
  carry: {
    pelvis: [-4, 18],
    torso: 15,
    spineBend: 14,
    head: -4,
    armFar: [58, 92],
    armNear: [44, 78],
    legFar: [-26, -12],
    legNear: [28, 8],
    footFar: 82,
    footNear: 92,
    gaze: [4, 2],
    activity: "strain",
  },
  pull: {
    pelvis: [-14, 26],
    torso: -22,
    spineBend: -14,
    head: 10,
    armFar: [88, 90],
    armNear: [78, 84],
    legFar: [-10, -2],
    legNear: [32, 16],
    footFar: 82,
    footNear: 88,
    gaze: [5, 1],
    activity: "pull",
  },
  build: {
    pelvis: [0, 10],
    torso: 10,
    spineBend: 10,
    head: -2,
    armFar: [34, 86],
    armNear: [62, 124],
    legFar: [-18, -10],
    legNear: [20, 8],
    footFar: null,
    footNear: null,
    gaze: [4, -1],
    activity: "build",
  },
  "look-up": {
    pelvis: [0, 3],
    torso: -8,
    spineBend: -10,
    head: -15,
    armFar: [-18, -10],
    armNear: [26, 48],
    legFar: [-11, -8],
    legNear: [12, 8],
    footFar: null,
    footNear: null,
    gaze: [2, -8],
    activity: "idle",
  },
  sit: {
    pelvis: [-22, 88],
    torso: -6,
    spineBend: -6,
    head: 3,
    armFar: [26, 78],
    armNear: [18, 66],
    legFar: [86, 4],
    legNear: [94, 8],
    footFar: 90,
    footNear: 90,
    gaze: [3, 0],
    activity: "idle",
  },
  /** One hand raised forward at shoulder height, gripping a handle (umbrella, magnifier, tool). */
  hold: {
    pelvis: [0, 4],
    torso: 1,
    spineBend: 3,
    head: -2,
    armFar: [-18, -6],
    armNear: [62, 150],
    legFar: [-11, -7],
    legNear: [12, 8],
    footFar: null,
    footNear: null,
    gaze: [2, -1],
    activity: "talk",
  },
  /** Seated astride a saddle, leaning to the bar; hands and feet are IK-pinned by the rig. */
  ride: {
    pelvis: [0, 0],
    torso: 22,
    spineBend: 10,
    head: -14,
    armFar: [70, 96],
    armNear: [64, 92],
    legFar: [62, 4],
    legNear: [70, 10],
    footFar: 90,
    footNear: 90,
    gaze: [5, 0],
    activity: "idle",
  },
};


export const POSE_LABELS: Record<PoseName, string> = {
  idle: "Idle",
  walk: "Walk",
  run: "Run",
  point: "Point",
  think: "Think",
  shrug: "Shrug",
  surprised: "Surprised",
  celebrate: "Celebrate",
  fail: "Fail",
  carry: "Carry",
  pull: "Pull",
  build: "Build",
  "look-up": "Look up",
  sit: "Sit",
  hold: "Hold",
  ride: "Ride",
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPair = (a: LimbAngles, b: LimbAngles, t: number): [number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const lerpFoot = (a: number | null, b: number | null, t: number): number | null => {
  if (a === null && b === null) return null;
  return lerp(a ?? 0, b ?? 0, t);
};

/** Component-wise pose interpolation. Metadata snaps at t >= 0.5. */
export const lerpPose = (from: Pose, to: Pose, t: number): Pose => ({
  pelvis: [lerp(from.pelvis[0], to.pelvis[0], t), lerp(from.pelvis[1], to.pelvis[1], t)],
  torso: lerp(from.torso, to.torso, t),
  spineBend: lerp(from.spineBend, to.spineBend, t),
  head: lerp(from.head, to.head, t),
  armFar: lerpPair(from.armFar, to.armFar, t),
  armNear: lerpPair(from.armNear, to.armNear, t),
  legFar: lerpPair(from.legFar, to.legFar, t),
  legNear: lerpPair(from.legNear, to.legNear, t),
  footFar: lerpFoot(from.footFar, to.footFar, t),
  footNear: lerpFoot(from.footNear, to.footNear, t),
  gaze: [lerp(from.gaze[0], to.gaze[0], t), lerp(from.gaze[1], to.gaze[1], t)],
  cycle: t >= 0.5 ? to.cycle : from.cycle,
  activity: t >= 0.5 ? to.activity : from.activity,
});
