/**
 * Stickman joint-angle pose library.
 *
 * Angles are absolute, in degrees, measured from "straight down".
 *   0 = limb points down, 90 = right, -90 = left, 180 = up.
 * This makes poses readable and lets two poses be interpolated component-wise.
 *
 * Rig local space: origin is the ground point between the feet, y is down.
 * The pelvis sits at y = -190.
 */
export type LimbAngles = readonly [number, number];

export type Pose = {
  /** Offset of the pelvis from its default position, in rig units. */
  pelvis: readonly [number, number];
  /** Torso lean. Positive leans to the character's right (screen right). */
  torso: number;
  /** Head tilt, positive is clockwise. */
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
};

export type PoseName =
  | "idle"
  | "walk"
  | "run"
  | "point"
  | "think"
  | "shrug"
  | "surprised"
  | "celebrate"
  | "fail"
  | "carry"
  | "build"
  | "look-up"
  | "sit";

export const POSES: Record<PoseName, Pose> = {
  idle: {
    pelvis: [0, 0],
    torso: 0,
    head: 0,
    armFar: [-11, -7],
    armNear: [11, 7],
    legFar: [-5, -3],
    legNear: [5, 3],
    footFar: null,
    footNear: null,
    gaze: [0, 0],
  },
  walk: {
    pelvis: [0, 10],
    torso: 3,
    head: 0,
    armFar: [28, 45],
    armNear: [-30, -48],
    legFar: [-26, -8],
    legNear: [28, 14],
    footFar: 78,
    footNear: 96,
    gaze: [2, 0],
    cycle: "walk",
  },
  run: {
    pelvis: [0, 34],
    torso: 14,
    head: -5,
    armFar: [55, 95],
    armNear: [-60, -100],
    legFar: [-55, -25],
    legNear: [50, 20],
    footFar: 82,
    footNear: 100,
    gaze: [3, -1],
    cycle: "run",
  },
  point: {
    pelvis: [0, 0],
    torso: -2,
    head: 2,
    armFar: [-15, -10],
    armNear: [95, 92],
    legFar: [-6, -4],
    legNear: [6, 4],
    footFar: null,
    footNear: null,
    gaze: [3, 0],
  },
  think: {
    pelvis: [0, 0],
    torso: -4,
    head: -6,
    armFar: [-15, -10],
    armNear: [56, -145],
    legFar: [-6, -4],
    legNear: [6, 4],
    footFar: null,
    footNear: null,
    gaze: [-3, -5],
  },
  shrug: {
    pelvis: [0, 0],
    torso: 0,
    head: 3,
    armFar: [-108, -142],
    armNear: [108, 142],
    legFar: [-8, -5],
    legNear: [8, 5],
    footFar: null,
    footNear: null,
    gaze: [0, 0],
  },
  surprised: {
    pelvis: [0, 2],
    torso: -6,
    head: -2,
    armFar: [-115, -150],
    armNear: [115, 150],
    legFar: [-12, -6],
    legNear: [12, 6],
    footFar: null,
    footNear: null,
    gaze: [0, -3],
  },
  celebrate: {
    pelvis: [0, 0],
    torso: 0,
    head: -4,
    armFar: [-125, -148],
    armNear: [125, 148],
    legFar: [-8, -4],
    legNear: [18, 40],
    footFar: null,
    footNear: -20,
    gaze: [0, -4],
  },
  fail: {
    pelvis: [0, 90],
    torso: -50,
    head: -20,
    armFar: [-150, -120],
    armNear: [-80, -50],
    legFar: [-50, -80],
    legNear: [50, 80],
    footFar: -60,
    footNear: 60,
    gaze: [-4, 2],
  },
  carry: {
    pelvis: [0, 4],
    torso: 6,
    head: 0,
    armFar: [70, 100],
    armNear: [80, 110],
    legFar: [-10, -6],
    legNear: [10, 6],
    footFar: null,
    footNear: null,
    gaze: [0, 2],
  },
  build: {
    pelvis: [0, 5],
    torso: 5,
    head: -3,
    armFar: [38, 68],
    armNear: [78, 126],
    legFar: [-12, -6],
    legNear: [12, 6],
    footFar: null,
    footNear: null,
    gaze: [0, -5],
  },
  "look-up": {
    pelvis: [0, 0],
    torso: -4,
    head: -8,
    armFar: [-12, -8],
    armNear: [12, 8],
    legFar: [-5, -3],
    legNear: [5, 3],
    footFar: null,
    footNear: null,
    gaze: [0, -7],
  },
  sit: {
    pelvis: [-24, 92],
    torso: -4,
    head: 2,
    armFar: [28, 72],
    armNear: [18, 62],
    legFar: [86, 2],
    legNear: [92, 6],
    footFar: 90,
    footNear: 90,
    gaze: [2, 0],
  },
};

export const POSE_NAMES = Object.keys(POSES) as PoseName[];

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
  build: "Build",
  "look-up": "Look up",
  sit: "Sit",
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

/** Component-wise pose interpolation. Cycle metadata snaps at t >= 0.5. */
export const lerpPose = (from: Pose, to: Pose, t: number): Pose => ({
  pelvis: [lerp(from.pelvis[0], to.pelvis[0], t), lerp(from.pelvis[1], to.pelvis[1], t)],
  torso: lerp(from.torso, to.torso, t),
  head: lerp(from.head, to.head, t),
  armFar: lerpPair(from.armFar, to.armFar, t),
  armNear: lerpPair(from.armNear, to.armNear, t),
  legFar: lerpPair(from.legFar, to.legFar, t),
  legNear: lerpPair(from.legNear, to.legNear, t),
  footFar: lerpFoot(from.footFar, to.footFar, t),
  footNear: lerpFoot(from.footNear, to.footNear, t),
  gaze: [lerp(from.gaze[0], to.gaze[0], t), lerp(from.gaze[1], to.gaze[1], t)],
  cycle: t >= 0.5 ? to.cycle : from.cycle,
});
