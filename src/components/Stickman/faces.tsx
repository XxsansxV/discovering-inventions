import React from "react";
import { COLORS } from "../../theme";

export const HEAD_RADIUS = 46;

export type FaceName =
  | "neutral"
  | "happy"
  | "surprised"
  | "worried"
  | "thinking"
  | "smug"
  | "determined"
  | "eureka";

type FaceDef = {
  browFar: string;
  browNear: string;
  mouth: string;
  /** When set, an open paper-filled mouth is drawn instead of the mouth path. */
  mouthOpen?: { rx: number; ry: number; cy: number };
  eyeR?: number;
  eyeY?: number;
};

/**
 * Face geometry in head-local coordinates (head center = 0,0, radius 46).
 * Features are drawn in paper on the ink head so they read at phone size.
 */
export const FACES: Record<FaceName, FaceDef> = {
  neutral: {
    browFar: "M -27 -24 L -9 -24",
    browNear: "M 9 -24 L 27 -24",
    mouth: "M -11 14 Q 0 18 11 14",
  },
  happy: {
    browFar: "M -27 -23 Q -18 -30 -9 -23",
    browNear: "M 9 -23 Q 18 -30 27 -23",
    mouth: "M -17 9 Q 0 27 17 9",
  },
  surprised: {
    browFar: "M -27 -30 Q -18 -37 -9 -30",
    browNear: "M 9 -30 Q 18 -37 27 -30",
    mouth: "",
    mouthOpen: { rx: 9, ry: 12, cy: 15 },
    eyeR: 6.5,
    eyeY: -9,
  },
  worried: {
    browFar: "M -27 -20 Q -19 -24 -10 -31",
    browNear: "M 10 -31 Q 19 -24 27 -20",
    mouth: "M -12 16 Q -6 12 0 16 Q 6 20 12 16",
  },
  thinking: {
    browFar: "M -27 -24 L -9 -24",
    browNear: "M 9 -29 Q 18 -33 27 -27",
    mouth: "M -7 16 Q 1 13 9 16",
  },
  smug: {
    browFar: "M -27 -26 L -9 -21",
    browNear: "M 9 -29 Q 18 -34 27 -26",
    mouth: "M -8 15 Q 4 22 15 11",
  },
  determined: {
    browFar: "M -27 -31 L -9 -22",
    browNear: "M 9 -22 L 27 -31",
    mouth: "M -13 16 L 13 16",
  },
  eureka: {
    browFar: "M -27 -31 Q -18 -38 -9 -31",
    browNear: "M 9 -31 Q 18 -38 27 -31",
    mouth: "M -15 8 Q 0 31 15 8",
    eyeR: 7,
    eyeY: -10,
  },
};

export const FACE_NAMES = Object.keys(FACES) as FaceName[];

export const FACE_LABELS: Record<FaceName, string> = {
  neutral: "Neutral",
  happy: "Happy",
  surprised: "Surprised",
  worried: "Worried",
  thinking: "Thinking",
  smug: "Smug",
  determined: "Determined",
  eureka: "Eureka",
};

export type FaceProps = {
  face: FaceName;
  /** 1 = fully open, 0 = fully closed. */
  blink?: number;
  gaze?: readonly [number, number];
  /** Feature color. Defaults to paper (for an ink head). */
  color?: string;
};

/** Draws a face at head-local coordinates. Wrap in a translate/rotate group. */
export const Face: React.FC<FaceProps> = ({
  face,
  blink = 1,
  gaze = [0, 0],
  color = COLORS.paper,
}) => {
  const def = FACES[face];
  const eyeR = def.eyeR ?? 6;
  const eyeY = (def.eyeY ?? -8) + gaze[1];
  const eyeLift = Math.max(0.04, blink);
  const strokeWidth = 4;

  return (
    <g>
      <ellipse
        cx={-15 + gaze[0]}
        cy={eyeY}
        rx={eyeR}
        ry={eyeR * eyeLift}
        fill={color}
      />
      <ellipse
        cx={15 + gaze[0]}
        cy={eyeY}
        rx={eyeR}
        ry={eyeR * eyeLift}
        fill={color}
      />
      <path
        d={def.browFar}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d={def.browNear}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {def.mouthOpen ? (
        <ellipse
          cx={0}
          cy={def.mouthOpen.cy}
          rx={def.mouthOpen.rx}
          ry={def.mouthOpen.ry}
          fill={color}
        />
      ) : (
        <path
          d={def.mouth}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
};

/** A standalone head swatch, used by contact sheets and previews. */
export const FacePreview: React.FC<
  FaceProps & { size?: number; headColor?: string }
> = ({ size = 140, headColor = COLORS.ink, ...faceProps }) => {
  return (
    <svg width={size} height={size} viewBox="-60 -60 120 120">
      <circle cx={0} cy={0} r={HEAD_RADIUS} fill={headColor} />
      <Face {...faceProps} />
    </svg>
  );
};
