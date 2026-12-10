import React from "react";
import { AbsoluteFill, CalculateMetadataFunction } from "remotion";
import { PaperGrain } from "../components/FX";
import { PROP_META, PROP_NAMES, PropPreview, type PropName } from "../props";
import { COLORS, FONTS, LAYOUT, TONES, type ColorName } from "../theme";

const PROP_ACCENT: Partial<Record<PropName, ColorName>> = {
  spokedCart: "teal",
  axle: "teal",
  gear: "teal",
  magnifyingGlass: "teal",
  zipper: "teal",
  jacket: "teal",
  clayLump: "coral",
  crate: "coral",
  questionMark: "coral",
  claspLocker: "coral",
  buttonBoot: "coral",
  scissors: "teal",
  springScissors: "coral",
};

/** Short capability tags shown under each tile (W6). */
const capabilityTags = (meta: (typeof PROP_META)[PropName]): string => {
  const tags: string[] = [];
  if (meta.holdable) tags.push(meta.holdable.hands === 2 ? "hold ×2" : "hold");
  if (meta.rideable) tags.push("ride");
  if (meta.workstation) tags.push("work");
  if (meta.pullable) tags.push("pull");
  if (meta.tether) tags.push("tether");
  if (meta.states) tags.push(meta.states.join("/"));
  return tags.length ? ` · ${tags.join(" · ")}` : "";
};

const COLS = 5;
const TILE_W = 256;
const TILE_H = 266;
const GAP_X = 20;
const GAP_Y = 20;
const PAD = 52;
const HEADER_H = 180;
const SHEET_W = PAD * 2 + COLS * TILE_W + (COLS - 1) * GAP_X; // 1464

export const calculatePropsSheetMetadata: CalculateMetadataFunction<Record<string, unknown>> = async () => {
  const rows = Math.max(1, Math.ceil(PROP_NAMES.length / COLS));
  return {
    durationInFrames: 1,
    fps: LAYOUT.fps,
    width: SHEET_W,
    height: HEADER_H + rows * (TILE_H + GAP_Y) + 48,
  };
};

/** Master visual QA sheet for all reusable 200x200 props in src/props/. */
export const PropsSheet: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: PAD, top: 40 }}>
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
            fontSize: 50,
            lineHeight: 1,
            letterSpacing: -1.2,
            color: COLORS.ink,
          }}
        >
          REUSABLE PROPS · CONTACT SHEET
        </div>
        <div
          style={{
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 21,
            color: TONES.inkSoft,
            marginTop: 8,
          }}
        >
          {PROP_NAMES.length} flat-2D props (200×200 viewBox) · grounded vs. floating diagram metadata
        </div>
      </div>

      {PROP_NAMES.map((name, index) => {
        const col = index % COLS;
        const row = Math.floor(index / COLS);
        const left = PAD + col * (TILE_W + GAP_X);
        const top = HEADER_H + row * (TILE_H + GAP_Y);
        const meta = PROP_META[name];
        const isGrounded = meta.defaultPlacement === "grounded";

        return (
          <div
            key={name}
            style={{
              position: "absolute",
              left,
              top,
              width: TILE_W,
              height: TILE_H,
              borderRadius: 16,
              border: `3px solid ${COLORS.ink}`,
              backgroundColor: TONES.paperLight,
              boxShadow: "4px 4px 0px rgba(43,43,51,0.14)",
              overflow: "hidden",
            }}
          >
            {/* Placement pill */}
            <div
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                backgroundColor: isGrounded ? TONES.amberSoft : TONES.tealSoft,
                border: `2px solid ${COLORS.ink}`,
                borderRadius: 8,
                padding: "2px 8px",
                fontFamily: FONTS.body,
                fontWeight: 700,
                fontSize: 12,
                color: COLORS.ink,
              }}
            >
              {isGrounded ? "grounded" : meta.diagramHalo ? "diagram" : "floating"}
            </div>

            {/* Index */}
            <div
              style={{
                position: "absolute",
                top: 10,
                left: 12,
                fontFamily: FONTS.body,
                fontWeight: 700,
                fontSize: 13,
                color: TONES.inkMuted,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </div>

            {/* Prop preview */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 38,
                transform: "translateX(-50%)",
              }}
            >
              <PropPreview name={name} size={156} color={PROP_ACCENT[name] ?? "amber"} />
            </div>

            {/* Name + boost */}
            <div
              style={{
                position: "absolute",
                left: 10,
                right: 10,
                bottom: 10,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontWeight: 800,
                  fontSize: 19,
                  color: COLORS.ink,
                  lineHeight: 1.1,
                }}
              >
                {name}
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontWeight: 600,
                  fontSize: 12.5,
                  color: TONES.inkSoft,
                  marginTop: 2,
                }}
              >
                boost {meta.heroBoost.toFixed(2)}×{capabilityTags(meta)}
              </div>
            </div>
          </div>
        );
      })}

      <PaperGrain />
    </AbsoluteFill>
  );
};
