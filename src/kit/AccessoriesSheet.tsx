import React from "react";
import {
  ACCESSORY_LABELS,
  ACCESSORY_NAMES,
  HostFigure,
  StickmanFigure,
} from "../components/Stickman";
import { COLORS, FONTS } from "../theme";
import { Sheet } from "./Sheet";

const CELL_W = 200;
const CELL_H = 290;

export const AccessoriesSheet: React.FC = () => {
  return (
    <Sheet
      title="ACCESSORIES"
      subtitle={`${ACCESSORY_NAMES.length} small SVG pieces attached to the head, torso or waist · host uses amber glasses`}
    >
      {ACCESSORY_NAMES.map((accessory, index) => {
        const col = index % 5;
        const row = Math.floor(index / 5);
        return (
          <div
            key={accessory}
            style={{
              position: "absolute",
              left: 40 + col * CELL_W,
              top: 200 + row * CELL_H,
              width: CELL_W,
              height: CELL_H,
              border: `2px solid rgba(43,43,51,0.09)`,
              borderRadius: 14,
              backgroundColor: "rgba(246,239,227,0.6)",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 10,
                fontFamily: FONTS.body,
                fontWeight: 600,
                fontSize: 13,
                color: COLORS.ink,
                opacity: 0.35,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </div>
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: 32,
                transform: "translateX(-50%)",
              }}
            >
              <StickmanFigure
                pose={accessory === "toolbelt" ? "build" : accessory === "scarf" ? "walk" : "idle"}
                face={accessory === "crown" ? "smug" : "neutral"}
                accessories={[accessory]}
                height={200}
                shadow={false}
              />
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 5,
                textAlign: "center",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 20,
                color: COLORS.ink,
              }}
            >
              {ACCESSORY_LABELS[accessory]}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 42,
          top: 1110,
          fontFamily: FONTS.display,
          fontWeight: 800,
          fontSize: 26,
          letterSpacing: 1.5,
          color: COLORS.ink,
        }}
      >
        HOST · AMBER GLASSES
      </div>

      <div
        style={{
          position: "absolute",
          left: 40,
          top: 1160,
          width: 1000,
          height: 560,
          border: `2px solid rgba(43,43,51,0.12)`,
          borderRadius: 18,
          backgroundColor: "rgba(246,239,227,0.7)",
        }}
      >
        <div style={{ position: "absolute", left: 44, bottom: 24 }}>
          <HostFigure height={420} pose="point" face="happy" />
        </div>
        <div style={{ position: "absolute", left: 512, top: 60, width: 450 }}>
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: 34,
              lineHeight: 1.1,
              color: COLORS.ink,
            }}
          >
            The recurring host.
          </div>
          <div
            style={{
              marginTop: 16,
              fontFamily: FONTS.body,
              fontSize: 19,
              lineHeight: 1.45,
              color: COLORS.ink,
              opacity: 0.68,
            }}
          >
            Small round glasses in amber, no other accessories by default. He reacts to the
            story and carries the one visual gag. Accessories attach to the head group, the
            torso group, or the pelvis, so they follow the rig without extra keyframes.
          </div>
          <div
            style={{
              marginTop: 22,
              padding: "12px 16px",
              borderLeft: `10px solid ${COLORS.amber}`,
              backgroundColor: COLORS.paper,
              fontFamily: FONTS.body,
              fontSize: 16,
              lineHeight: 1.4,
              color: COLORS.ink,
              opacity: 0.75,
            }}
          >
            Poses shown at left are static rig frames. In a scene, every pose springs from
            idle over 18 frames with the bouncy preset.
          </div>
        </div>
      </div>
    </Sheet>
  );
};
