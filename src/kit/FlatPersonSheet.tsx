import React from "react";
import { FlatPersonFigure, type FlatPersonRigProps } from "../components/FlatPerson";
import { HostFigure } from "../components/Stickman";
import { COLORS, FONTS, SKIN_TONES } from "../theme";
import { Sheet } from "./Sheet";

type Archetype = {
  label: string;
  caption: string;
  props: FlatPersonRigProps;
};

const ARCHETYPES: Archetype[] = [
  {
    label: "Ancient Potter",
    caption: "Tunic · curly · tone 2",
    props: {
      skinTone: 2,
      headShape: "oval",
      hair: "curly",
      facialHair: "beard",
      clothing: "tunic",
      clothingColor: "amber",
      accessory: "apron",
      pose: "present",
      face: "happy",
    },
  },
  {
    label: "19th-C. Inventor",
    caption: "Suit · mustache · hat",
    props: {
      skinTone: 0,
      headShape: "square",
      hair: "parted",
      facialHair: "mustache",
      clothing: "suit",
      clothingColor: "night",
      accessory: "hat",
      pose: "point",
      face: "neutral",
    },
  },
  {
    label: "Chemist",
    caption: "Coat · bun · glasses",
    props: {
      skinTone: 1,
      headShape: "round",
      hair: "bun",
      facialHair: "none",
      clothing: "coat",
      clothingColor: "teal",
      accessory: "glasses",
      pose: "think",
      face: "thinking",
    },
  },
  {
    label: "Scholar",
    caption: "Robe · long · tone 4",
    props: {
      skinTone: 4,
      headShape: "oval",
      hair: "long",
      facialHair: "none",
      clothing: "robe",
      clothingColor: "coral",
      accessory: "none",
      pose: "idle",
      face: "happy",
    },
  },
  {
    label: "Pioneer",
    caption: "Dress · scarf · tone 3",
    props: {
      skinTone: 3,
      headShape: "oval",
      hair: "long",
      facialHair: "none",
      clothing: "dress",
      clothingColor: "teal",
      accessory: "scarf",
      pose: "celebrate",
      face: "happy",
    },
  },
  {
    label: "Engineer",
    caption: "Coat · goatee · short",
    props: {
      skinTone: 2,
      headShape: "square",
      hair: "short",
      facialHair: "goatee",
      clothing: "coat",
      clothingColor: "amber",
      accessory: "none",
      pose: "point",
      face: "surprised",
    },
  },
];

export const FlatPersonSheet: React.FC = () => {
  return (
    <Sheet
      title="FLAT VECTOR PERSON"
      subtitle="Modular secondary character · 4px ink outline · 1:5 head-to-body · 5 skin tones"
    >
      {ARCHETYPES.map((item, index) => {
        const col = index % 3;
        const row = Math.floor(index / 3);
        const x = 44 + col * 336;
        const y = 210 + row * 470;
        return (
          <div
            key={item.label}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 316,
              height: 446,
              border: "2px solid rgba(43,43,51,0.1)",
              borderRadius: 16,
              backgroundColor: "rgba(246,239,227,0.65)",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: 72,
                transform: "translateX(-50%)",
              }}
            >
              <FlatPersonFigure {...item.props} height={320} shadow={false} />
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 34,
                textAlign: "center",
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 23,
                color: COLORS.ink,
              }}
            >
              {item.label}
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 11,
                textAlign: "center",
                fontFamily: FONTS.body,
                fontWeight: 600,
                fontSize: 15,
                color: COLORS.ink,
                opacity: 0.55,
              }}
            >
              {item.caption}
            </div>
          </div>
        );
      })}

      {/* Skin tone swatches + Stickman scale comparison */}
      <div
        style={{
          position: "absolute",
          left: 44,
          top: 1170,
          width: 992,
          height: 670,
          border: "2px solid rgba(43,43,51,0.12)",
          borderRadius: 18,
          backgroundColor: "rgba(246,239,227,0.75)",
          padding: 30,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 26,
            letterSpacing: 1.2,
            color: COLORS.ink,
          }}
        >
          SCALE MATCH WITH STICKMAN HOST &amp; SKIN PALETTE
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: FONTS.body,
            fontSize: 18,
            color: COLORS.ink,
            opacity: 0.65,
          }}
        >
          Use sparingly for named/historical figures. Host always remains the Stickman.
        </div>

        <div style={{ display: "flex", gap: 18, marginTop: 24 }}>
          {SKIN_TONES.map((hex, i) => (
            <div
              key={hex}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                backgroundColor: COLORS.paper,
                border: `3px solid ${COLORS.ink}`,
                borderRadius: 12,
                padding: "8px 14px",
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  backgroundColor: hex,
                  border: `3px solid ${COLORS.ink}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontWeight: 700,
                  fontSize: 16,
                  color: COLORS.ink,
                }}
              >
                {i}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            position: "absolute",
            left: 110,
            bottom: 42,
          }}
        >
          <HostFigure height={400} pose="point" face="happy" />
        </div>
        <div
          style={{
            position: "absolute",
            left: 530,
            bottom: 42,
          }}
        >
          <FlatPersonFigure
            height={400}
            skinTone={1}
            headShape="oval"
            hair="parted"
            facialHair="beard"
            clothing="coat"
            clothingColor="teal"
            pose="idle"
            face="happy"
          />
        </div>
        <div
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            bottom: 44,
            height: 4,
            backgroundColor: COLORS.ink,
            opacity: 0.25,
          }}
        />
      </div>
    </Sheet>
  );
};
