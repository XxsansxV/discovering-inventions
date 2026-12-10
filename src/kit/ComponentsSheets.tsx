import React from "react";
import { AbsoluteFill } from "remotion";
import { Background } from "../components/Backgrounds";
import { Callout } from "../components/Callout/Callout";
import { Caption, type CaptionToken } from "../components/Caption/Caption";
import { Stickman } from "../components/Stickman";
import { YearStamp } from "../components/YearStamp/YearStamp";
import { Prop } from "../props";
import { SceneSheet } from "./Sheet";

const CAPTIONS: CaptionToken[] = [
  { text: "the", startMs: 0, endMs: 400 },
  { text: "spoken", startMs: 400, endMs: 900 },
  { text: "word", startMs: 900, endMs: 1400 },
  { text: "turns", startMs: 1400, endMs: 1900 },
  { text: "amber", startMs: 1900, endMs: 2400 },
];

export const CaptionSheet: React.FC = () => (
  <SceneSheet label="CAPTION · WORD BY WORD">
    <AbsoluteFill>
      <Background name="workshop" />
      <Prop name="lightbulb" x={0.78} y={0.47} size={180} enter="none" />
      <Stickman
        x={0.5}
        pose="point"
        face="happy"
        accessories={["glasses"]}
        delay={-60}
        seed="caption-demo"
      />
      <Caption captions={CAPTIONS} />
    </AbsoluteFill>
  </SceneSheet>
);

export const YearStampSheet: React.FC = () => (
  <SceneSheet label="YEAR STAMP · FLIP COUNTER">
    <AbsoluteFill>
      <Background name="field" />
      <Stickman
        x={0.5}
        pose="look-up"
        face="surprised"
        accessories={["glasses"]}
        delay={-60}
        seed="year-demo"
      />
      <YearStamp year={1968} y={0.155} />
      <YearStamp year={-3500} y={0.29} fontSize={64} />
    </AbsoluteFill>
  </SceneSheet>
);

export const CalloutSheet: React.FC = () => (
  <SceneSheet label="CALLOUT · LABEL + DRAW-ON ARROW">
    <AbsoluteFill>
      <Background name="lab" />
      <Prop name="stickyNote" x={0.76} y={0.52} size={200} enter="none" />
      <Stickman
        x={0.36}
        pose="point"
        face="surprised"
        accessories={["glasses", "labCoat"]}
        delay={-60}
        seed="callout-demo"
      />
      <Callout
        text="WEAK GLUE"
        target={{ x: 0.76 * 1080, y: 0.52 * 1920 }}
        labelX={0.33}
        labelY={0.45}
        color="coral"
        delay={0}
      />
    </AbsoluteFill>
  </SceneSheet>
);
