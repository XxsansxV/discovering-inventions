import React from "react";
import { AbsoluteFill } from "remotion";
import { Background } from "../components/Backgrounds";
import {
  DustPuff,
  EurekaFlash,
  ImpactBurst,
  PaperGrain,
  Sparkle,
  SpeedLines,
} from "../components/FX";
import { Stickman } from "../components/Stickman";
import { COLORS, FONTS } from "../theme";
import { Sheet } from "./Sheet";

const PANEL_W = 300;
const PANEL_H = 533;
const SCALE = PANEL_W / 1080;

const MiniScene: React.FC<{ children: React.ReactNode }> = ({ children }) => (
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
    <AbsoluteFill>{children}</AbsoluteFill>
  </div>
);

const Panel: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: PANEL_W,
      height: PANEL_H,
      border: `4px solid ${COLORS.ink}`,
      borderRadius: 16,
      overflow: "hidden",
      backgroundColor: COLORS.paper,
      boxShadow: "0px 8px 12px rgba(43,43,51,0.15)",
    }}
  >
    {children}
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
        fontSize: 17,
        color: COLORS.ink,
      }}
    >
      {label}
    </div>
  </div>
);

const positions = [
  { x: 50, y: 200 },
  { x: 375, y: 200 },
  { x: 700, y: 200 },
  { x: 50, y: 763 },
  { x: 375, y: 763 },
  { x: 700, y: 763 },
];

export const FXSheet: React.FC = () => {
  return (
    <Sheet
      title="FX LAYER"
      subtitle="Small, tasteful effects · impact, sparkle, dust, speed lines, eureka flash"
    >
      <div style={{ position: "absolute", left: positions[0].x, top: positions[0].y }}>
        <Panel label="IMPACT BURST">
          <MiniScene>
            <Background name="workshop" />
            <Stickman
              x={0.5}
              pose="surprised"
              face="surprised"
              accessories={["glasses"]}
              delay={-60}
              seed="fx-impact"
            />
            <ImpactBurst progress={0.55} x={0.5} y={0.45} size={150} />
          </MiniScene>
        </Panel>
      </div>

      <div style={{ position: "absolute", left: positions[1].x, top: positions[1].y }}>
        <Panel label="SPARKLE">
          <MiniScene>
            <Background name="field" />
            <Stickman
              x={0.5}
              pose="celebrate"
              face="eureka"
              accessories={["glasses"]}
              delay={-60}
              seed="fx-sparkle"
            />
            <Sparkle progress={0.55} x={0.5} y={0.42} size={54} />
          </MiniScene>
        </Panel>
      </div>

      <div style={{ position: "absolute", left: positions[2].x, top: positions[2].y }}>
        <Panel label="DUST PUFF">
          <MiniScene>
            <Background name="street" />
            <Stickman
              x={0.5}
              pose="idle"
              face="neutral"
              accessories={["glasses"]}
              delay={-60}
              seed="fx-dust"
            />
            <DustPuff progress={0.45} x={0.5} y={0.735} size={100} />
          </MiniScene>
        </Panel>
      </div>

      <div style={{ position: "absolute", left: positions[3].x, top: positions[3].y }}>
        <Panel label="SPEED LINES">
          <MiniScene>
            <Background name="field" />
            <Stickman
              x={0.52}
              pose="run"
              face="determined"
              accessories={["glasses"]}
              delay={-60}
              seed="fx-speed"
            />
            <SpeedLines progress={0.5} x={0.5} y={0.58} size={300} />
          </MiniScene>
        </Panel>
      </div>

      <div style={{ position: "absolute", left: positions[4].x, top: positions[4].y }}>
        <Panel label="EUREKA FLASH">
          <MiniScene>
            <Background name="space" />
            <Stickman
              x={0.5}
              pose="celebrate"
              face="eureka"
              accessories={["glasses"]}
              color={COLORS.paper}
              delay={-60}
              seed="fx-eureka"
            />
            <EurekaFlash progress={0.85} />
          </MiniScene>
        </Panel>
      </div>

      <div style={{ position: "absolute", left: positions[5].x, top: positions[5].y }}>
        <Panel label="PAPER GRAIN">
          <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: PANEL_W / 2,
                height: PANEL_H,
                backgroundColor: COLORS.ink,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 20,
                bottom: 52,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 36,
                lineHeight: 1.05,
                color: COLORS.paper,
              }}
            >
              GRAIN
              <br />
              6%
            </div>
            <div
              style={{
                position: "absolute",
                right: 20,
                bottom: 52,
                textAlign: "right",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 36,
                lineHeight: 1.05,
                color: COLORS.ink,
              }}
            >
              PAPER
              <br />
              6%
            </div>
          </AbsoluteFill>
          <PaperGrain />
        </Panel>
      </div>
    </Sheet>
  );
};
