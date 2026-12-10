import React from "react";
import { AbsoluteFill } from "remotion";
import { Background, BACKGROUND_NAMES } from "../components/Backgrounds";
import { PaperGrain } from "../components/FX";
import {
  FACE_LABELS,
  FACE_NAMES,
  FacePreview,
  HeadPreview,
  POSE_LABELS,
  POSE_NAMES,
  StickmanFigure,
  type FaceName,
  type PoseName,
} from "../components/Stickman";
import { COLORS, FONTS, TONES } from "../theme";

const POSE_FACE: Partial<Record<PoseName, FaceName>> = {
  think: "thinking",
  surprised: "surprised",
  celebrate: "happy",
  fail: "worried",
  run: "determined",
  build: "determined",
  pull: "worried",
  shrug: "thinking",
  point: "happy",
};

const BG_LABELS: Record<string, string> = {
  workshop: "Workshop",
  street: "Street",
  field: "Field",
  sea: "Sea",
  lab: "Lab",
  space: "Space",
  home: "Home",
  ancient: "Ancient",
  industrial: "Industrial",
  office: "Office",
  exhibitionHall: "Exhibition hall",
  hanCourt: "Han court",
};

const SectionTitle: React.FC<{ title: string; count: string; top: number }> = ({
  title,
  count,
  top,
}) => (
  <div
    style={{
      position: "absolute",
      left: 56,
      top,
      display: "flex",
      alignItems: "baseline",
      gap: 14,
    }}
  >
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: 800,
        fontSize: 30,
        letterSpacing: 1.2,
        color: COLORS.ink,
      }}
    >
      {title}
    </div>
    <div
      style={{
        fontFamily: FONTS.body,
        fontWeight: 700,
        fontSize: 18,
        color: TONES.inkSoft,
      }}
    >
      {count}
    </div>
  </div>
);

/**
 * Combined master contact sheet: all 14 Stickman poses, all 8 face states (plus Host),
 * and all 10 layered parallax background sets.
 */
export const ContactSheet: React.FC = () => {
  const bgW = 256;
  const bgH = 455;
  const bgScale = bgW / 1080;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: "hidden" }}>
      {/* Header */}
      <div style={{ position: "absolute", left: 56, top: 44 }}>
        <div
          style={{
            width: 72,
            height: 8,
            backgroundColor: COLORS.amber,
            borderRadius: 4,
            marginBottom: 12,
          }}
        />
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 54,
            lineHeight: 1,
            letterSpacing: -1.4,
            color: COLORS.ink,
          }}
        >
          CHANNEL DESIGN KIT · CONTACT SHEET
        </div>
        <div
          style={{
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 22,
            color: TONES.inkSoft,
            marginTop: 8,
          }}
        >
          14 curved-spine poses · 8 expressive faces + Host · 10 tonal parallax backgrounds
        </div>
      </div>

      {/* SECTION 1: 14 POSES (5 cols x 3 rows) */}
      <SectionTitle title="STICKMAN POSES" count="14 presets · curved spine + Foot-Lock IK" top={196} />
      {POSE_NAMES.map((pose, index) => {
        const col = index % 5;
        const row = Math.floor(index / 5);
        const w = 258;
        const h = 264;
        const left = 56 + col * (w + 16);
        const top = 248 + row * (h + 16);
        return (
          <div
            key={pose}
            style={{
              position: "absolute",
              left,
              top,
              width: w,
              height: h,
              borderRadius: 16,
              border: `3px solid ${COLORS.ink}`,
              backgroundColor: TONES.paperLight,
              boxShadow: "4px 4px 0px rgba(43,43,51,0.12)",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 12,
                fontFamily: FONTS.body,
                fontWeight: 700,
                fontSize: 13,
                color: TONES.inkMuted,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </div>
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: 36,
                transform: "translateX(-50%)",
              }}
            >
              <StickmanFigure
                pose={pose}
                face={POSE_FACE[pose] ?? "neutral"}
                accessories={pose === "point" || pose === "think" ? ["glasses"] : []}
                height={196}
              />
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 8,
                textAlign: "center",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 20,
                color: COLORS.ink,
              }}
            >
              {POSE_LABELS[pose]}
            </div>
          </div>
        );
      })}

      {/* Host highlight card in bottom-right cell of poses grid (col 4, row 2) */}
      <div
        style={{
          position: "absolute",
          left: 56 + 4 * (258 + 16),
          top: 248 + 2 * (264 + 16),
          width: 258,
          height: 264,
          borderRadius: 16,
          border: `3.5px solid ${COLORS.ink}`,
          backgroundColor: TONES.amberSoft,
          boxShadow: "5px 5px 0px rgba(43,43,51,0.85)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "12px 16px",
          boxSizing: "border-box",
          textAlign: "center",
          gap: 8,
        }}
      >
        <HeadPreview face="happy" accessories={["glasses"]} size={136} />
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 24,
            color: COLORS.ink,
            lineHeight: 1.05,
          }}
        >
          HOST
        </div>
        <div
          style={{
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 13.5,
            lineHeight: 1.3,
            color: COLORS.ink,
          }}
        >
          Amber glasses · lens glint
        </div>
      </div>

      {/* SECTION 2: 8 FACES (8 cols x 1 row) */}
      <SectionTitle title="FACE STATES" count="8 phone-readable expressions" top={1118} />
      {FACE_NAMES.map((face, index) => {
        const w = 158;
        const h = 192;
        const left = 56 + index * (w + 13);
        const top = 1168;
        return (
          <div
            key={face}
            style={{
              position: "absolute",
              left,
              top,
              width: w,
              height: h,
              borderRadius: 16,
              border: `3px solid ${COLORS.ink}`,
              backgroundColor: TONES.paperLight,
              boxShadow: "4px 4px 0px rgba(43,43,51,0.12)",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 16,
                transform: "translateX(-50%)",
              }}
            >
              <FacePreview face={face} size={116} />
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 12,
                textAlign: "center",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 19,
                color: COLORS.ink,
              }}
            >
              {FACE_LABELS[face]}
            </div>
          </div>
        );
      })}

      {/* SECTION 3: 10 BACKGROUNDS (5 cols x 2 rows) */}
      <SectionTitle
        title="BACKGROUND SETS"
        count="10 layered parallax sets · muted tonal ink so foreground pops"
        top={1404}
      />
      {BACKGROUND_NAMES.map((name, index) => {
        const col = index % 5;
        const row = Math.floor(index / 5);
        const left = 56 + col * (bgW + 19);
        const top = 1456 + row * (bgH + 54);
        return (
          <div key={name}>
            <div
              style={{
                position: "absolute",
                left,
                top,
                width: bgW,
                height: bgH,
                borderRadius: 14,
                border: `3.5px solid ${COLORS.ink}`,
                overflow: "hidden",
                backgroundColor: COLORS.paper,
                boxShadow: "4px 4px 0px rgba(43,43,51,0.16)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: 1080,
                  height: 1920,
                  transform: `scale(${bgScale})`,
                  transformOrigin: "top left",
                }}
              >
                <Background name={name} />
              </div>
            </div>
            <div
              style={{
                position: "absolute",
                left,
                top: top + bgH + 8,
                width: bgW,
                textAlign: "center",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 20,
                color: COLORS.ink,
              }}
            >
              {BG_LABELS[name]}
            </div>
          </div>
        );
      })}

      <PaperGrain />
    </AbsoluteFill>
  );
};
