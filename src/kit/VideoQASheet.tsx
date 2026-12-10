import React from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Sequence,
} from "remotion";
import { useCaptions, VideoComposition } from "../VideoComposition";
import { msToFrames, validateScript, type Script, type VideoProps } from "../script";
import { COLORS, FONTS, LAYOUT, TONES } from "../theme";
import { captionSlot, HUD } from "../layout/stage";

export type VideoQASheetProps = VideoProps & {
  showSafeZones?: boolean;
};

type QATile = {
  key: string;
  label: string;
  meta: string;
  frame: number;
};

const COLS = 5;
const TILE_W = 290;
const TILE_H = Math.round((TILE_W * LAYOUT.height) / LAYOUT.width); // 516
const SCALE = TILE_W / LAYOUT.width;
const GAP_X = 24;
const GAP_Y = 74;
const PAD = 48;
const HEADER_H = 154;
const SHEET_W = PAD * 2 + COLS * TILE_W + (COLS - 1) * GAP_X; // 1642

const buildQATiles = (script: Script, fps: number): { tiles: QATile[]; totalFrames: number } => {
  const lastEndMs = script.scenes[script.scenes.length - 1]?.endMs ?? 1000;
  const totalFrames = Math.max(30, Math.ceil(((lastEndMs / 1000) + 0.5) * fps));
  const tiles: QATile[] = [];

  if (script.scenes.length > 0) {
    const firstEnd = msToFrames(script.scenes[0].endMs, fps);
    tiles.push({
      key: "hook-start",
      label: "HOOK · f12",
      meta: `${script.scenes[0].background}${script.scenes[0].shot ? ` · ${script.scenes[0].shot}` : ""}`,
      frame: Math.min(12, Math.max(1, firstEnd - 2)),
    });
  }

  for (const scene of script.scenes) {
    const startF = msToFrames(scene.startMs, fps);
    const endF = msToFrames(scene.endMs, fps);
    const midF = Math.round((startF + endF) / 2);
    const shotTag = scene.shot && scene.shot !== "wide" ? ` · ${scene.shot}` : "";
    tiles.push({
      key: `scene-${scene.id}`,
      label: `${scene.id} · ${(scene.startMs / 1000).toFixed(1)}s–${(scene.endMs / 1000).toFixed(1)}s`,
      meta: `${scene.background}${scene.composition ? ` · ${scene.composition}` : ""}${shotTag}${
        scene.gag ? ` · ${typeof scene.gag === "object" ? `gag ${scene.gag.type}` : "gag"}` : ""
      }`,
      frame: Math.max(0, Math.min(totalFrames - 1, midF)),
    });
  }

  tiles.push({
    key: "end-frame",
    label: `END · f${Math.max(0, totalFrames - 10)}`,
    meta: `${(totalFrames / fps).toFixed(1)}s total`,
    frame: Math.max(0, totalFrames - 10),
  });

  return { tiles, totalFrames };
};

export const calculateQASheetMetadata: CalculateMetadataFunction<VideoQASheetProps> = async ({
  props,
}) => {
  const { script } = props;
  const { tiles } = buildQATiles(script, LAYOUT.fps);
  const rows = Math.max(1, Math.ceil(tiles.length / COLS));
  const height = HEADER_H + rows * (TILE_H + GAP_Y) + 32;
  return {
    durationInFrames: 1,
    fps: LAYOUT.fps,
    width: SHEET_W,
    height,
  };
};

/**
 * Single-image QA storyboard contact sheet for any video script.
 * Renders Hook (f12), every scene midpoint, and End frame with optional safe-zone guides.
 */
export const VideoQASheet: React.FC<VideoQASheetProps> = ({
  script,
  showSafeZones = true,
}) => {
  const fps = LAYOUT.fps;
  const captions = useCaptions(script);
  const { tiles, totalFrames } = buildQATiles(script, fps);
  const issues = validateScript(script);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: "hidden" }}>
      {/* Header */}
      <div
        style={{
          position: "absolute",
          left: PAD,
          right: PAD,
          top: 30,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div>
          <div
            style={{
              width: 64,
              height: 7,
              borderRadius: 4,
              backgroundColor: COLORS.amber,
              marginBottom: 10,
            }}
          />
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: 42,
              lineHeight: 1.04,
              letterSpacing: -1,
              color: COLORS.ink,
            }}
          >
            QA STORYBOARD · {script.id}
          </div>
          <div
            style={{
              fontFamily: FONTS.body,
              fontWeight: 600,
              fontSize: 19,
              color: TONES.inkSoft,
              marginTop: 6,
            }}
          >
            {script.title} · {script.scenes.length} scenes · {(totalFrames / fps).toFixed(1)}s
            {showSafeZones ? " · dashed coral = UI safe zones (top 10%, right 15%, bottom 20%) · teal = caption slot / stage top" : ""}
          </div>
        </div>

        <div
          style={{
            backgroundColor: issues.length === 0 ? TONES.tealSoft : TONES.coralSoft,
            border: `3px solid ${COLORS.ink}`,
            borderRadius: 12,
            padding: "8px 16px",
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 18,
            color: COLORS.ink,
            boxShadow: "4px 4px 0px rgba(43,43,51,0.85)",
          }}
        >
          {issues.length === 0 ? "PASS · 0 SCRIPT ISSUES" : `${issues.length} SCRIPT WARNINGS`}
        </div>
      </div>

      {/* Storyboard Grid */}
      {tiles.map((tile, index) => {
        const col = index % COLS;
        const row = Math.floor(index / COLS);
        const left = PAD + col * (TILE_W + GAP_X);
        const top = HEADER_H + row * (TILE_H + GAP_Y);

        return (
          <div key={tile.key}>
            <div
              style={{
                position: "absolute",
                left,
                top,
                width: TILE_W,
                height: TILE_H,
                borderRadius: 14,
                border: `3.5px solid ${COLORS.ink}`,
                overflow: "hidden",
                backgroundColor: COLORS.paper,
                boxShadow: "4px 4px 0px rgba(43,43,51,0.18)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: LAYOUT.width,
                  height: LAYOUT.height,
                  transform: `scale(${SCALE})`,
                  transformOrigin: "top left",
                }}
              >
                <Sequence
                  from={-tile.frame}
                  width={LAYOUT.width}
                  height={LAYOUT.height}
                  durationInFrames={totalFrames}
                  layout="none"
                >
                  <VideoComposition
                    script={script}
                    mute
                    preloadedCaptions={captions}
                  />
                </Sequence>
              </div>

              {/* Subtle platform UI safe-zone guides */}
              {showSafeZones && (
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  {/* Top 10% */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: 0,
                      height: "10%",
                      borderBottom: "1.5px dashed rgba(231,111,81,0.65)",
                      backgroundColor: "rgba(231,111,81,0.06)",
                    }}
                  />
                  {/* Bottom 20% */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: "20%",
                      borderTop: "1.5px dashed rgba(231,111,81,0.65)",
                      backgroundColor: "rgba(231,111,81,0.06)",
                    }}
                  />
                  {/* Reserved caption slot + stage top (src/layout/stage.ts) */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${(captionSlot().x0 / LAYOUT.width) * 100}%`,
                      right: `${100 - (captionSlot().x1 / LAYOUT.width) * 100}%`,
                      top: `${(captionSlot().y0 / LAYOUT.height) * 100}%`,
                      height: `${((captionSlot().y1 - captionSlot().y0) / LAYOUT.height) * 100}%`,
                      border: "1.5px dashed rgba(42,157,143,0.7)",
                      backgroundColor: "rgba(42,157,143,0.05)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: `${HUD.stageTop * 100}%`,
                      borderTop: "1.5px dotted rgba(42,157,143,0.6)",
                    }}
                  />
                  {/* Right 15% */}
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      top: "10%",
                      bottom: "20%",
                      width: "15%",
                      borderLeft: "1.5px dashed rgba(231,111,81,0.65)",
                      backgroundColor: "rgba(231,111,81,0.05)",
                    }}
                  />
                </div>
              )}
            </div>

            {/* Tile Caption Label */}
            <div
              style={{
                position: "absolute",
                left,
                top: top + TILE_H + 8,
                width: TILE_W,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontWeight: 800,
                  fontSize: 16,
                  color: COLORS.ink,
                  lineHeight: 1.1,
                }}
              >
                {tile.label}
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontWeight: 600,
                  fontSize: 13.5,
                  color: TONES.inkSoft,
                  lineHeight: 1.15,
                }}
              >
                {tile.meta}
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
