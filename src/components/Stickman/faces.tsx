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
  /** Filled open mouth shape (surprised O, eureka D-grin, happy wide smile). */
  mouthFill?: string;
  mouthOpen?: { rx: number; ry: number; cy: number };
  eyeStyle?: "dot" | "wide" | "halfLid" | "star" | "happyArc";
  eyeR?: number;
  eyeY?: number;
  /** Extra expressive accent (e.g. tiny sweat drop on worried). */
  sweat?: boolean;
};

/**
 * Face geometry in head-local coordinates (head center = 0,0, radius 46).
 * Drawn in paper on the ink head so every emotion reads at phone size.
 */
export const FACES: Record<FaceName, FaceDef> = {
  neutral: {
    browFar: "M -26 -24 Q -17 -26 -8 -24",
    browNear: "M 8 -24 Q 17 -26 26 -24",
    mouth: "M -11 15 Q 0 19 11 15",
    eyeR: 6,
    eyeY: -6,
  },
  happy: {
    browFar: "M -27 -24 Q -17 -32 -8 -24",
    browNear: "M 8 -24 Q 17 -32 27 -24",
    mouth: "",
    mouthFill: "M -18 10 Q 0 14 18 10 Q 14 29 0 29 Q -14 29 -18 10 Z",
    eyeStyle: "dot",
    eyeR: 6.2,
    eyeY: -7,
  },
  surprised: {
    browFar: "M -28 -29 Q -18 -38 -8 -29",
    browNear: "M 8 -29 Q 18 -38 28 -29",
    mouth: "",
    mouthOpen: { rx: 9.5, ry: 13, cy: 17 },
    eyeStyle: "wide",
    eyeR: 7.4,
    eyeY: -7,
  },
  worried: {
    browFar: "M -28 -18 Q -19 -22 -9 -31",
    browNear: "M 9 -31 Q 19 -22 28 -18",
    mouth: "M -14 19 Q -7 12 0 18 Q 7 24 14 16",
    eyeR: 5.8,
    eyeY: -5,
    sweat: true,
  },
  thinking: {
    browFar: "M -26 -22 L -8 -21",
    browNear: "M 8 -29 Q 17 -35 27 -27",
    mouth: "M -7 17 Q 2 14 11 18",
    eyeR: 5.8,
    eyeY: -6,
  },
  smug: {
    browFar: "M -26 -25 L -8 -19",
    browNear: "M 8 -28 Q 18 -34 27 -25",
    mouth: "M -10 17 Q 4 24 17 11",
    eyeStyle: "halfLid",
    eyeR: 6.2,
    eyeY: -6,
  },
  determined: {
    browFar: "M -28 -28 L -7 -17",
    browNear: "M 7 -17 L 28 -28",
    mouth: "M -14 17 Q 0 14 14 17",
    eyeR: 5.8,
    eyeY: -6,
  },
  eureka: {
    browFar: "M -28 -30 Q -18 -39 -8 -30",
    browNear: "M 8 -30 Q 18 -39 28 -30",
    mouth: "",
    mouthFill: "M -19 9 Q 0 13 19 9 Q 16 32 0 32 Q -16 32 -19 9 Z",
    eyeStyle: "star",
    eyeR: 7.5,
    eyeY: -8,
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
  /** Head fill color (used to cut lids/pupils). */
  headColor?: string;
  /** Lifts brows cleanly above glasses rims so expressions never crowd. */
  hasGlasses?: boolean;
  /** 0..1 speaking mouth energy for subtle lip-cadence life. */
  talkPulse?: number;
  /** Reaction lift (px) applied to eyebrows on big surprise/eureka beats. */
  browLift?: number;
};

const sparkleEye = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} Q ${cx + r * 0.22} ${cy - r * 0.22} ${cx + r} ${cy} Q ${cx + r * 0.22} ${cy + r * 0.22} ${cx} ${cy + r} Q ${cx - r * 0.22} ${cy + r * 0.22} ${cx - r} ${cy} Q ${cx - r * 0.22} ${cy - r * 0.22} ${cx} ${cy - r} Z`;

/** Draws a face at head-local coordinates. Wrap in a translate/rotate group. */
export const Face: React.FC<FaceProps> = ({
  face,
  blink = 1,
  gaze = [0, 0],
  color = COLORS.paper,
  headColor = COLORS.ink,
  hasGlasses = false,
  talkPulse = 0,
  browLift = 0,
}) => {
  const def = FACES[face];
  const eyeR = def.eyeR ?? 6;
  const eyeY = (def.eyeY ?? -6) + gaze[1] * 0.7;
  const eyeLift = Math.max(0.06, blink);
  const strokeWidth = 4.2;
  const browYOffset = (hasGlasses ? -3.5 : 0) - browLift;

  const leftEyeX = -15 + gaze[0] * 0.85;
  const rightEyeX = 15 + gaze[0] * 0.85;

  const renderEye = (cx: number) => {
    if (def.eyeStyle === "star" && eyeLift > 0.4) {
      return (
        <g transform={`translate(${cx} ${eyeY}) scale(1 ${eyeLift}) translate(${-cx} ${-eyeY})`}>
          <path d={sparkleEye(cx, eyeY, eyeR * 1.25)} fill={COLORS.amber} />
          <circle cx={cx} cy={eyeY} r={eyeR * 0.38} fill={color} />
        </g>
      );
    }

    return (
      <g>
        <ellipse cx={cx} cy={eyeY} rx={eyeR} ry={eyeR * eyeLift} fill={color} />
        {def.eyeStyle === "wide" && eyeLift > 0.5 && (
          <circle cx={cx + gaze[0] * 0.25} cy={eyeY + gaze[1] * 0.2} r={2.3} fill={headColor} />
        )}
        {def.eyeStyle === "halfLid" && eyeLift > 0.3 && (
          <rect
            x={cx - eyeR - 1}
            y={eyeY - eyeR - 1}
            width={(eyeR + 1) * 2}
            height={eyeR * 0.82}
            fill={headColor}
          />
        )}
      </g>
    );
  };

  // Subtle animated talking cadence: only opens neutral mouth slightly; preserves
  // expressive curve silhouette for thinking/worried/smug/determined so stills never look "O-mouthed".
  const showTalkMouth = face === "neutral" && talkPulse > 0.42;
  const mouthFlex =
    !showTalkMouth && !def.mouthOpen && !def.mouthFill && talkPulse > 0.08
      ? `translate(0 16) scale(1 ${1 + talkPulse * 0.22}) translate(0 -16)`
      : undefined;

  return (
    <g>
      {renderEye(leftEyeX)}
      {renderEye(rightEyeX)}

      <g transform={`translate(0 ${browYOffset})`}>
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
      </g>

      {def.mouthOpen ? (
        <ellipse
          cx={0}
          cy={def.mouthOpen.cy}
          rx={def.mouthOpen.rx * (1 + talkPulse * 0.08)}
          ry={def.mouthOpen.ry * (1 + talkPulse * 0.12)}
          fill={color}
        />
      ) : def.mouthFill ? (
        <path
          d={def.mouthFill}
          fill={color}
          transform={
            talkPulse > 0.1
              ? `translate(0 14) scale(1 ${0.92 + talkPulse * 0.18}) translate(0 -14)`
              : undefined
          }
        />
      ) : showTalkMouth ? (
        <ellipse
          cx={0}
          cy={17}
          rx={8.5}
          ry={3.2 + talkPulse * 3.8}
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
          transform={mouthFlex}
        />
      )}

      {def.sweat && (
        <path
          d="M 33 -18 Q 39 -10 39 -6 A 6 6 0 1 1 27 -6 Q 27 -10 33 -18 Z"
          fill={COLORS.teal}
          stroke={headColor}
          strokeWidth={2}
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
      <Face {...faceProps} headColor={headColor} />
    </svg>
  );
};
