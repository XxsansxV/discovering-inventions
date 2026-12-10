import React from "react";
import { Background, BACKGROUND_NAMES } from "../components/Backgrounds";
import { COLORS, FONTS } from "../theme";
import { Sheet } from "./Sheet";

const LABELS: Record<string, string> = {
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
};

const PANEL_W = 228;
const PANEL_H = 405;
const SCALE = PANEL_W / 1080;

export const BackgroundsSheet: React.FC = () => {
  return (
    <Sheet
      title="BACKGROUND SETS"
      subtitle="10 reusable 3-plane parallax SVG sets · 1080×1920 · muted tonal ink"
    >
      {BACKGROUND_NAMES.map((name, index) => {
        const col = index % 4;
        const row = Math.floor(index / 4);
        const x = 52 + col * 248;
        const y = 215 + row * 442;
        return (
          <div
            key={name}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: PANEL_W,
              height: PANEL_H,
              border: `4px solid ${COLORS.ink}`,
              borderRadius: 16,
              overflow: "hidden",
              backgroundColor: COLORS.paper,
              boxShadow: "0px 8px 12px rgba(43,43,51,0.15)",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: 1080,
                height: 1920,
                transform: `scale(${SCALE})`,
                transformOrigin: "top left",
              }}
            >
              <Background name={name} />
            </div>
            <div
              style={{
                position: "absolute",
                left: 10,
                top: 10,
                backgroundColor: COLORS.paper,
                border: `3px solid ${COLORS.ink}`,
                borderRadius: 10,
                padding: "4px 10px 5px",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 16,
                color: COLORS.ink,
              }}
            >
              {LABELS[name]}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 52 + 2 * 248,
          top: 215 + 2 * 442,
          width: PANEL_W,
          height: PANEL_H,
          border: `3px dashed rgba(43,43,51,0.25)`,
          borderRadius: 16,
          padding: 20,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 24,
            lineHeight: 1.15,
            color: COLORS.ink,
          }}
        >
          Add a set once.
        </div>
        <div
          style={{
            marginTop: 10,
            fontFamily: FONTS.body,
            fontSize: 15,
            lineHeight: 1.45,
            color: COLORS.ink,
            opacity: 0.65,
          }}
        >
          Every set is a reusable component in <code>components/Backgrounds</code>. New
          videos pick a set by name in <code>script.json</code>.
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 52 + 3 * 248,
          top: 215 + 2 * 442,
          width: PANEL_W,
          height: PANEL_H,
          border: `3px dashed rgba(43,43,51,0.25)`,
          borderRadius: 16,
          padding: 20,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 24,
            lineHeight: 1.15,
            color: COLORS.ink,
          }}
        >
          Space is the only night set.
        </div>
        <div
          style={{
            marginTop: 10,
            fontFamily: FONTS.body,
            fontSize: 15,
            lineHeight: 1.45,
            color: COLORS.ink,
            opacity: 0.65,
          }}
        >
          Characters and key text automatically switch to paper on a night background.
        </div>
      </div>
    </Sheet>
  );
};
