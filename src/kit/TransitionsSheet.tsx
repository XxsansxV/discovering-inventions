import React from "react";
import { AbsoluteFill } from "remotion";
import {
  SceneTransition,
  type TransitionName,
} from "../components/SceneTransition/SceneTransition";
import { COLORS, FONTS } from "../theme";
import { Sheet } from "./Sheet";

const PANEL_W = 470;
const PANEL_H = 650;

const PANEL_LABELS: Record<Exclude<TransitionName, "cut">, string> = {
  slide: "Slide",
  whipWipe: "Whip wipe",
  paperTear: "Paper tear",
  iris: "Iris",
  inkSwipe: "Ink swipe",
};

const PREVIEWS: Array<{
  type: Exclude<TransitionName, "cut">;
  accent: string;
}> = [
  { type: "slide", accent: COLORS.teal },
  { type: "whipWipe", accent: COLORS.coral },
  { type: "paperTear", accent: COLORS.night },
  { type: "iris", accent: COLORS.ink },
];

const Outgoing: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: FONTS.display,
        fontWeight: 800,
        fontSize: 210,
        color: COLORS.ink,
      }}
    >
      A
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 54,
        textAlign: "center",
        fontFamily: FONTS.body,
        fontWeight: 600,
        fontSize: 18,
        color: COLORS.ink,
        opacity: 0.4,
      }}
    >
      outgoing
    </div>
  </AbsoluteFill>
);

const Incoming: React.FC<{ accent: string }> = ({ accent }) => (
  <AbsoluteFill style={{ backgroundColor: accent }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: FONTS.display,
        fontWeight: 800,
        fontSize: 210,
        color: COLORS.paper,
      }}
    >
      B
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 54,
        textAlign: "center",
        fontFamily: FONTS.body,
        fontWeight: 600,
        fontSize: 18,
        color: COLORS.paper,
        opacity: 0.65,
      }}
    >
      incoming
    </div>
  </AbsoluteFill>
);

export const TransitionsSheet: React.FC = () => {
  return (
    <Sheet
      title="SCENE TRANSITIONS"
      subtitle="4 topic-change transitions · 10 frames · shown at 55% progress"
    >
      {PREVIEWS.map((preview, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const x = 50 + col * 520;
        const y = 210 + row * 730;
        return (
          <div key={preview.type}>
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
              <Outgoing />
              <SceneTransition
                type={preview.type}
                progress={0.55}
                durationInFrames={10}
              >
                <Incoming accent={preview.accent} />
              </SceneTransition>
            </div>
            <div
              style={{
                position: "absolute",
                left: x,
                top: y + PANEL_H + 14,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 27,
                color: COLORS.ink,
              }}
            >
              {PANEL_LABELS[preview.type]}
            </div>
          </div>
        );
      })}
    </Sheet>
  );
};
