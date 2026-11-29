import React from "react";
import {
  FACE_LABELS,
  FACE_NAMES,
  FacePreview,
  HeadPreview,
  HostFigure,
  POSE_LABELS,
  POSE_NAMES,
  StickmanFigure,
  type FaceName,
  type PoseName,
} from "../components/Stickman";
import { COLORS, FONTS } from "../theme";
import { Sheet } from "./Sheet";

const CELL = 250;

const POSE_FACE: Partial<Record<PoseName, FaceName>> = {
  think: "thinking",
  surprised: "surprised",
  celebrate: "happy",
  fail: "worried",
  run: "determined",
  build: "determined",
};

const cellStyle: React.CSSProperties = {
  position: "absolute",
  width: CELL,
  height: CELL,
  border: `2px solid rgba(43,43,51,0.09)`,
  borderRadius: 14,
  backgroundColor: "rgba(246,239,227,0.6)",
};

const indexStyle: React.CSSProperties = {
  position: "absolute",
  top: 8,
  left: 10,
  fontFamily: FONTS.body,
  fontWeight: 600,
  fontSize: 13,
  color: COLORS.ink,
  opacity: 0.35,
};

const labelStyle: React.CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  bottom: 5,
  textAlign: "center",
  fontFamily: FONTS.display,
  fontWeight: 800,
  fontSize: 20,
  color: COLORS.ink,
};

export const StickmanSheet: React.FC = () => {
  const poseStartX = 40;
  const poseStartY = 208;
  const faceStartY = 1278;

  return (
    <Sheet
      title="STICKMAN RIG"
      subtitle="13 poses · 8 face states · joint-based SVG rig · ~515 px tall at scale 1"
    >
      {POSE_NAMES.map((pose, index) => {
        const col = index % 4;
        const row = Math.floor(index / 4);
        return (
          <div
            key={pose}
            style={{
              ...cellStyle,
              left: poseStartX + col * CELL,
              top: poseStartY + row * CELL,
            }}
          >
            <div style={indexStyle}>{String(index + 1).padStart(2, "0")}</div>
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: 30,
                transform: "translateX(-50%)",
              }}
            >
              <StickmanFigure
                pose={pose}
                face={POSE_FACE[pose] ?? "neutral"}
                height={190}
                shadow={false}
              />
            </div>
            <div style={labelStyle}>{POSE_LABELS[pose]}</div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 42,
          top: 1232,
          fontFamily: FONTS.display,
          fontWeight: 800,
          fontSize: 26,
          color: COLORS.ink,
          letterSpacing: 1.5,
        }}
      >
        FACES · 8 STATES
      </div>

      {FACE_NAMES.map((face, index) => {
        const col = index % 4;
        const row = Math.floor(index / 4);
        return (
          <div
            key={face}
            style={{
              ...cellStyle,
              height: 165,
              left: 40 + col * CELL,
              top: faceStartY + row * 170,
            }}
          >
            <div style={indexStyle}>{String(index + 1).padStart(2, "0")}</div>
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 6,
                transform: "translateX(-50%)",
              }}
            >
              <FacePreview face={face} size={112} />
            </div>
            <div style={labelStyle}>{FACE_LABELS[face]}</div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 40,
          top: 1640,
          width: 1000,
          height: 220,
          border: `2px solid rgba(43,43,51,0.12)`,
          borderRadius: 16,
          backgroundColor: "rgba(246,239,227,0.75)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 22,
            top: 16,
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: 2,
            color: COLORS.ink,
          }}
        >
          HOST
        </div>
        <div style={{ position: "absolute", left: 80, top: 34 }}>
          <HeadPreview face="happy" accessories={["glasses"]} size={140} />
        </div>
        <div style={{ position: "absolute", left: 245, bottom: 10 }}>
          <HostFigure height={170} pose="point" face="happy" />
        </div>
        <div
          style={{
            position: "absolute",
            left: 430,
            top: 52,
            width: 545,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: 30,
              color: COLORS.ink,
              lineHeight: 1.15,
            }}
          >
            Small round glasses, amber.
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: FONTS.body,
              fontWeight: 400,
              fontSize: 19,
              lineHeight: 1.45,
              color: COLORS.ink,
              opacity: 0.65,
            }}
          >
            The audience stand-in. Appears in at least one scene of every video. Poses spring
            from idle; eyes blink every 2.4–4 s; far limbs sit at 78% opacity for depth.
          </div>
        </div>
      </div>
    </Sheet>
  );
};
