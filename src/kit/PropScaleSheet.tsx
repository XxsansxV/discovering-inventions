/**
 * Kit-PropScale (REFACTOR_NOTES W18): every prop at the size the layout engine seeds it, next to
 * the host at scale 1, inside a real 1080×1920 frame. Shows at a glance which props read too small
 * or too big against a person, and how the display cap and heroBoost treat each drawing.
 */
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence } from "remotion";
import { Background } from "../components/Backgrounds";
import { Stickman } from "../components/Stickman/Stickman";
import { PROP_META, PROP_NAMES, Prop, getPropDisplaySize } from "../props";
import { COLORS, FONTS, LAYOUT, TONES } from "../theme";

const COLS = 8;
const S = 0.24;
const TILE_W = Math.round(LAYOUT.width * S);
const TILE_H = Math.round(LAYOUT.height * S * 0.62); // crop to the stage band
const CROP_TOP = LAYOUT.height * 0.36;
const GAP = 18;
const PAD = 40;
const HEADER = 110;
const LABEL = 44;

/** The engine's default seed size (scripts/lib/layout.ts) for a lone prop beside the host. */
const seedSize = (name: (typeof PROP_NAMES)[number]) => {
  const m = PROP_META[name];
  if (m.defaultPlacement === "grounded") return 240;
  if (["wrightFlyer", "airplane", "bicycle", "draisine"].includes(name)) return 290;
  return ["questionMark", "lightbulb", "gear", "book", "speechBubble"].includes(name) ? 130 : 185;
};

const rows = Math.ceil(PROP_NAMES.length / COLS);
export const calculatePropScaleMetadata: CalculateMetadataFunction<Record<string, unknown>> = async () => ({
  durationInFrames: 1,
  fps: LAYOUT.fps,
  width: PAD * 2 + COLS * TILE_W + (COLS - 1) * GAP,
  height: HEADER + rows * (TILE_H + LABEL + GAP) + PAD,
});

export const PropScaleSheet: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
    <div style={{ position: "absolute", left: PAD, top: 30, fontFamily: FONTS.display, fontWeight: 800, fontSize: 40, color: COLORS.ink }}>
      KIT · PROPS AT LAYOUT SCALE
    </div>
    <div style={{ position: "absolute", left: PAD, top: 78, fontFamily: FONTS.body, fontWeight: 600, fontSize: 18, color: TONES.inkSoft }}>
      Each prop at its default seed size beside the host (scale 1) · label: seed size → on-screen px (cap 480) · placement
    </div>
    {PROP_NAMES.map((name, i) => {
      const size = seedSize(name);
      const meta = PROP_META[name];
      const left = PAD + (i % COLS) * (TILE_W + GAP);
      const top = HEADER + Math.floor(i / COLS) * (TILE_H + LABEL + GAP);
      return (
        <div key={name}>
          <div style={{ position: "absolute", left, top, width: TILE_W, height: TILE_H, overflow: "hidden", borderRadius: 10, border: `2.5px solid ${COLORS.ink}` }}>
            <div style={{ position: "absolute", left: 0, top: -CROP_TOP * S, width: LAYOUT.width, height: LAYOUT.height, transform: `scale(${S})`, transformOrigin: "top left" }}>
              {/* Props and rigs read the frame size from the video config: give them a real 1080×1920. */}
              <Sequence width={LAYOUT.width} height={LAYOUT.height} layout="none">
                <Background name="workshop" accent="amber" parallax={0} />
                <Stickman pose="idle" face="neutral" x={0.26} scale={1} accessories={["glasses"]} seed="host" delay={0} />
                <Prop name={name} x={0.64} y={0.56} size={size} enter="none" delay={0} placement={meta.defaultPlacement} />
              </Sequence>
            </div>
          </div>
          <div style={{ position: "absolute", left, top: top + TILE_H + 4, width: TILE_W, fontFamily: FONTS.body, fontSize: 15, lineHeight: 1.2, color: COLORS.ink }}>
            <b>{name}</b>
            <br />
            <span style={{ color: TONES.inkSoft }}>
              {size} → {getPropDisplaySize(name, size)} px · {meta.defaultPlacement}
            </span>
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
);
