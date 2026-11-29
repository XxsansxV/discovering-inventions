import React from "react";
import { AbsoluteFill } from "remotion";
import { PaperGrain } from "../components/FX";
import { COLORS, FONTS } from "../theme";

export const Sheet: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 60, top: 50 }}>
      <div
        style={{
          width: 64,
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
          fontSize: 52,
          lineHeight: 1,
          letterSpacing: -1.2,
          color: COLORS.ink,
        }}
      >
        {title}
      </div>
      {subtitle && (
        <div
          style={{
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 21,
            color: COLORS.ink,
            opacity: 0.55,
            marginTop: 8,
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
    {children}
    <PaperGrain />
  </AbsoluteFill>
);

export const KitLabel: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: "absolute",
      top: 34,
      left: 42,
      backgroundColor: COLORS.paper,
      border: `3px solid ${COLORS.ink}`,
      borderRadius: 12,
      padding: "6px 14px 7px",
      fontFamily: FONTS.display,
      fontWeight: 800,
      fontSize: 19,
      letterSpacing: 0.4,
      color: COLORS.ink,
      boxShadow: "0px 8px 12px rgba(43,43,51,0.15)",
    }}
  >
    {text}
  </div>
);

export const SceneSheet: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    {children}
    <PaperGrain />
    <KitLabel text={label} />
  </AbsoluteFill>
);
