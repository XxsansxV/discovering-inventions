import React from "react";
import { Background, BACKGROUND_NAMES } from "../components/Backgrounds";
import type { TimeOfDay, Weather } from "../catalog";
import { HUD } from "../layout/stage";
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
  hanCourt: "Han court",
};

const PANEL_W = 228;
const PANEL_H = 405;
const SCALE = PANEL_W / 1080;

type Look = { variant?: number; time?: TimeOfDay; weather?: Weather };

/** One set at panel size, with the text band (year stamp to stage top) dashed in. */
const Panel: React.FC<{ name: string; label: string; x: number; y: number; look?: Look }> = ({ name, label, x, y, look }) => (
  <div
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
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${SCALE})`, transformOrigin: "top left" }}>
      <Background name={name} {...look} />
    </div>
    <div
      style={{
        position: "absolute",
        left: 4,
        right: 4,
        top: PANEL_H * 0.1,
        height: PANEL_H * (HUD.stageTop - 0.1),
        border: `2px dashed ${COLORS.coral}`,
        borderRadius: 6,
        opacity: 0.7,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 10,
        bottom: 10,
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
      {label}
    </div>
  </div>
);

const cell = (index: number) => ({ x: 52 + (index % 4) * 248, y: 215 + Math.floor(index / 4) * 442 });

export const BackgroundsSheet: React.FC = () => (
  <Sheet title="BACKGROUND SETS" subtitle={`${BACKGROUND_NAMES.length} sets · dashed: the text band (year stamp, headline, captions) keeps quiet`}>
    {BACKGROUND_NAMES.map((name, index) => (
      <Panel key={name} name={name} label={LABELS[name]} {...cell(index)} />
    ))}
  </Sheet>
);

/** V7 looks: the mirrored revisit, dusk and rain on three sets. */
export const BackgroundLooksSheet: React.FC = () => {
  const looks: Array<[string, Look]> = [
    ["day", {}],
    ["mirrored", { variant: 1 }],
    ["dusk", { time: "dusk" }],
    ["rain", { weather: "rain" }],
  ];
  return (
    <Sheet title="BACKGROUND LOOKS" subtitle="variant (mirrored on a revisit) · time: dusk · weather: rain">
      {["street", "field", "industrial"].flatMap((name, row) =>
        looks.map(([label, look], col) => (
          <Panel key={`${name}-${label}`} name={name} label={`${LABELS[name]} · ${label}`} {...cell(row * 4 + col)} look={look} />
        )),
      )}
    </Sheet>
  );
};
