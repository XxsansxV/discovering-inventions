import React from "react";
import { FIGURE_PRESETS } from "../catalog";
import { StickmanFigure } from "../components/Stickman";
import { FIGURES, HEIGHT_FACTOR, resolveFigure } from "../figures";
import { COLORS, FONTS } from "../theme";
import { Sheet } from "./Sheet";

const COLS = 5;
const CELL_W = 200;
const CELL_H = 330;

/** Figure presets (REFACTOR_NOTES V15): silhouette modules on the stickman rig. */
export const FiguresSheet: React.FC = () => (
  <Sheet
    title="FIGURES"
    subtitle={`${FIGURE_PRESETS.length} presets · hair, facial hair, build, height and outfit on the stickman rig`}
  >
    {FIGURE_PRESETS.map((name, index) => {
      const look = resolveFigure({ figure: name });
      const col = index % COLS;
      const row = Math.floor(index / COLS);
      return (
        <div
          key={name}
          style={{
            position: "absolute",
            left: 40 + col * CELL_W,
            top: 190 + row * CELL_H,
            width: CELL_W - 8,
            height: CELL_H - 10,
            border: `2px solid rgba(43,43,51,0.09)`,
            borderRadius: 14,
            backgroundColor: "rgba(246,239,227,0.6)",
          }}
        >
          <div style={{ position: "absolute", left: "50%", bottom: 46, transform: "translateX(-50%)" }}>
            <StickmanFigure
              pose={index % 3 === 1 ? "point" : "idle"}
              face={index % 4 === 2 ? "happy" : "neutral"}
              accessories={look.accessories}
              hair={look.hair}
              facialHair={look.facialHair}
              build={look.build}
              outfit={look.outfit}
              height={Math.round(230 * HEIGHT_FACTOR[look.height])}
              shadow={false}
            />
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 22,
              textAlign: "center",
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: 17,
              color: COLORS.ink,
            }}
          >
            {FIGURES[name].label}
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 5,
              textAlign: "center",
              fontFamily: FONTS.body,
              fontWeight: 600,
              fontSize: 12,
              color: COLORS.ink,
              opacity: 0.45,
            }}
          >
            figure: "{name}"
          </div>
        </div>
      );
    })}
  </Sheet>
);
