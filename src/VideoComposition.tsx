import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Easing,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { evolvePath } from "@remotion/paths";
import {
  Caption,
  normalizeCaptionTimings,
  type CaptionToken,
} from "./components/Caption/Caption";
import { Background } from "./components/Backgrounds";
import { Callout } from "./components/Callout/Callout";
import { FlatPerson, type FlatFaceName, type FlatPoseName } from "./components/FlatPerson";
import { FXLayer, PaperGrain } from "./components/FX";
import { ImageFrame } from "./components/ImageFrame/ImageFrame";
import {
  SceneTransition,
  transitionDuration,
  type TransitionName,
} from "./components/SceneTransition/SceneTransition";
import {
  Stickman,
  computeStickmanScreenHands,
  type LookTarget,
  type PoseName,
} from "./components/Stickman";
import { YearStamp } from "./components/YearStamp/YearStamp";
import {
  PROP_META,
  Prop,
  TetheredRope,
  computePropScreenBox,
  getPropDisplaySize,
  type PropName,
} from "./props";
import {
  msToFrames,
  resolveAssetPath,
  resolveYearStamp,
  validateScript,
  type Script,
  type ScriptScene,
  type VideoProps,
} from "./script";
import { CARD_SHADOW, COLORS, FONTS, LAYOUT, SPRINGS, TONES, type ColorName } from "./theme";

export const useCaptions = (script: Script, skip = false): CaptionToken[] | null => {
  const [captions, setCaptions] = useState<CaptionToken[] | null>(null);
  const [handle] = useState(() => (skip ? null : delayRender(`captions:${script.id}`)));

  useEffect(() => {
    if (skip || handle === null) return;
    let cancelled = false;
    const load = async () => {
      if (!script.captionsFile) return [];
      try {
        const response = await fetch(
          staticFile(resolveAssetPath(script.id, script.captionsFile)),
        );
        if (!response.ok) return [];
        const data = await response.json();
        if (Array.isArray(data)) return normalizeCaptionTimings(data as CaptionToken[]);
        if (Array.isArray(data?.tokens)) return normalizeCaptionTimings(data.tokens as CaptionToken[]);
        return [];
      } catch {
        return [];
      }
    };

    load()
      .then((tokens) => {
        if (!cancelled) setCaptions(tokens);
      })
      .finally(() => continueRender(handle));

    return () => {
      cancelled = true;
    };
  }, [handle, script.captionsFile, script.id, skip]);

  return captions;
};

/** Hand-drawn SVG marker underline drawn via evolvePath (channel signature). */
const HandUnderline: React.FC<{ progress: number; color: string }> = ({ progress, color }) => {
  const path = "M 6 10 Q 110 4 210 9 T 394 8";
  const drawn = evolvePath(Math.max(0, Math.min(1, progress)), path);
  return (
    <svg
      viewBox="0 0 400 16"
      width="100%"
      height={12}
      preserveAspectRatio="none"
      style={{ display: "block", marginTop: 6, overflow: "visible" }}
    >
      <path
        d={path}
        {...drawn}
        fill="none"
        stroke={color}
        strokeWidth={7}
        strokeLinecap="round"
      />
    </svg>
  );
};

const KeyLine: React.FC<{
  line: string;
  index: number;
  onNight: boolean;
  isHook: boolean;
  accent: ColorName;
  steady: boolean;
}> = ({ line, index, onNight, isHook, accent, steady }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const p = steady
    ? 1
    : spring({
        frame: frame - 1 - index * 4,
        fps,
        config: SPRINGS.bouncy,
        durationInFrames: 11,
      });
  const clamped = Math.min(1.08, Math.max(0, p));

  const underlineProg = steady
    ? 1
    : spring({
        frame: frame - 5 - index * 4,
        fps,
        config: SPRINGS.snappy,
        durationInFrames: 14,
      });

  const maxFont = isHook ? 66 : 62;
  const minFont = line.length > 30 ? 36 : 40;
  const fontSize = Math.min(maxFont, Math.max(minFont, (isHook ? 1280 : 1220) / Math.max(9, line.length)));
  const words = line.trim().split(/\s+/);
  const accentHex = COLORS[accent] ?? COLORS.amber;

  return (
    <div
      style={{
        transform: `scale(${0.86 + 0.14 * clamped}) rotate(${isHook ? -1.1 : index % 2 === 0 ? -0.5 : 0.5}deg)`,
        opacity: steady ? 1 : Math.min(1, clamped * 3),
        textAlign: "center",
        maxWidth: "100%",
        backgroundColor: onNight ? COLORS.night : TONES.paperLight,
        borderRadius: 20,
        padding: isHook ? "14px 26px 12px" : "10px 24px 10px",
        boxShadow: onNight ? `5px 5px 0px ${COLORS.amber}` : CARD_SHADOW,
        border: `4px solid ${onNight ? COLORS.paper : COLORS.ink}`,
      }}
    >
      <div
        style={{
          fontFamily: FONTS.display,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.12,
          letterSpacing: -1.0,
          color: onNight ? COLORS.paper : COLORS.ink,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 12,
          rowGap: 4,
          textWrap: "balance",
          overflowWrap: "break-word",
        }}
      >
        {isHook && !steady
          ? words.map((word, wi) => {
              const wp = spring({
                frame: frame - 1 - wi * 2,
                fps,
                config: SPRINGS.bouncy,
                durationInFrames: 9,
              });
              const wc = Math.min(1.06, Math.max(0, wp));
              const isLast = wi === words.length - 1;
              return (
                <span
                  key={`${word}-${wi}`}
                  style={{
                    display: "inline-block",
                    transform: `translateY(${(1 - Math.min(1, wc)) * 14}px) scale(${0.88 + 0.12 * wc})`,
                    opacity: Math.min(1, wc * 2.5),
                    color: isLast ? COLORS.coral : onNight ? COLORS.paper : COLORS.ink,
                  }}
                >
                  {word}
                </span>
              );
            })
          : line}
      </div>
      <HandUnderline progress={underlineProg} color={isHook ? COLORS.amber : accentHex} />
    </div>
  );
};

const KeyText: React.FC<{
  lines: string[];
  onNight: boolean;
  hasYearStamp: boolean;
  isHook: boolean;
  accent: ColorName;
  steady: boolean;
}> = ({ lines, onNight, hasYearStamp, isHook, accent, steady }) => {
  const { width, height } = useVideoConfig();
  const padLeft = Math.round(width * LAYOUT.safe.left) + 18;
  const padRight = Math.round(width * LAYOUT.safe.right) + 16;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: height * (hasYearStamp ? 0.215 : 0.118),
          left: 0,
          width: "100%",
          boxSizing: "border-box",
          paddingLeft: padLeft,
          paddingRight: padRight,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}
      >
        {lines.map((line, index) => (
          <KeyLine
            key={`${line}-${index}`}
            line={line}
            index={index}
            onNight={onNight}
            isHook={isHook}
            accent={accent}
            steady={steady}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

const mapFlatPose = (pose?: string): FlatPoseName => {
  if (pose === "point" || pose === "think" || pose === "present" || pose === "celebrate") {
    return pose;
  }
  return "idle";
};

const mapFlatFace = (face?: string): FlatFaceName => {
  if (face === "happy" || face === "surprised" || face === "thinking") {
    return face;
  }
  return "neutral";
};

/** True word-onset mouth cadence (0..1) directly from captions.json timestamps. */
const computeWordPulse = (captions: CaptionToken[] | null, globalTimeMs: number): number => {
  if (!captions || captions.length === 0) return 0;
  const token = captions.find(
    (t) => globalTimeMs >= t.startMs - 15 && globalTimeMs <= t.endMs + 15,
  );
  if (!token) return 0;
  const dur = Math.max(80, token.endMs - token.startMs);
  const u = Math.max(0, Math.min(1, (globalTimeMs - token.startMs) / dur));
  const envelope = Math.sin(u * Math.PI);
  if (dur > 340) {
    return envelope * (0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * 2)));
  }
  return envelope;
};

/** Pick one strong mid-scene spoken word to drive a crisp Pose -> Hold -> Accent Beat gesture. */
const pickAccentFrame = (
  captions: CaptionToken[] | null,
  sceneStartMs: number,
  sceneEndMs: number,
  fps: number,
): number | undefined => {
  const durMs = sceneEndMs - sceneStartMs;
  if (durMs < 1500) return undefined;
  const minMs = sceneStartMs + 700;
  const maxMs = sceneEndMs - 450;
  if (captions && captions.length > 0) {
    const candidates = captions.filter((t) => t.startMs >= minMs && t.startMs <= maxMs);
    if (candidates.length > 0) {
      let best = candidates[Math.floor(candidates.length / 2)];
      for (const c of candidates) {
        if (c.text.trim().length > best.text.trim().length) {
          best = c;
        }
      }
      return Math.round(((best.startMs - sceneStartMs) / 1000) * fps);
    }
  }
  return Math.round(((durMs * 0.52) / 1000) * fps);
};

const SceneRenderer: React.FC<{
  scene: ScriptScene;
  script: Script;
  sceneIndex: number;
  enterTransition: TransitionName;
  outgoingTransition: TransitionName;
  sceneFrames: number;
  previousYear?: number;
  sameHeadlineAsPrev: boolean;
  prevCharXMap: Record<string, number>;
  captions: CaptionToken[] | null;
  sceneStartMs: number;
}> = ({
  scene,
  script,
  sceneIndex,
  enterTransition,
  outgoingTransition,
  sceneFrames,
  previousYear,
  sameHeadlineAsPrev,
  prevCharXMap,
  captions,
  sceneStartMs,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const onNight = scene.background === "space";
  const camera = scene.camera ?? "pushIn";
  const yearStamp = resolveYearStamp(scene.yearStamp);
  const hasYearStamp = yearStamp !== null;
  const isHook = sceneIndex === 0;
  const accent: ColorName = scene.accent ?? "amber";

  const cameraProgress = interpolate(frame, [0, Math.max(1, sceneFrames)], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle 8-frame micro-settle punch on hook & big reveal cuts (impactBurst / eureka)
  const hasRevealPunch =
    isHook || (scene.fx?.includes("impactBurst") ?? false) || (scene.fx?.includes("eureka") ?? false);
  const punchSpring = hasRevealPunch
    ? spring({
        frame,
        fps,
        config: SPRINGS.snappy,
        durationInFrames: 9,
      })
    : 1;
  const punchScale = hasRevealPunch ? 1 + (1 - Math.min(1, Math.max(0, punchSpring))) * 0.025 : 1;

  // Outgoing scene parallax push-back during slide / whipWipe / paperTear / inkSwipe
  const outHold = transitionDuration(outgoingTransition);
  const outP =
    outHold > 0 && outgoingTransition !== "iris"
      ? interpolate(frame, [sceneFrames, sceneFrames + outHold], [0, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;
  const outTransform =
    outP > 0.001
      ? `translateX(${(-6 * outP).toFixed(3)}%) scale(${(1 - 0.03 * outP).toFixed(4)})`
      : undefined;

  const sceneTime = frame / fps;

  // Smart focal anchors & physical coupling between characters and props
  const leadChar =
    scene.characters?.find((c) => c.id === "host") ??
    scene.characters?.find((c) => !c.faceless) ??
    scene.characters?.[0];
  const sceneProps = scene.props ?? [];
  const hasRope = sceneProps.some((p) => p.name === "rope");
  const ropeTargetProp = hasRope
    ? sceneProps.find((p) => p.name === "crate" || p.name === "sack")
    : undefined;

  // Resolve lead character's effective pose (auto-upgrades carry + rope -> braced pull stance!)
  const resolveCharPose = (charPose?: PoseName): PoseName => {
    if (hasRope && charPose === "carry") return "pull";
    return charPose ?? "idle";
  };

  // Compute smart vertical stack offsets when multiple grounded props share a tight horizontal column
  const stackOffsets: number[] = sceneProps.map((prop, idx) => {
    const meta = PROP_META[prop.name as PropName];
    if (!meta) return 0;
    const placement = prop.placement ?? meta.defaultPlacement;
    if (placement !== "grounded") return 0;
    let offset = 0;
    for (let j = 0; j < sceneProps.length; j++) {
      if (j === idx) continue;
      const other = sceneProps[j];
      const otherMeta = PROP_META[other.name as PropName];
      if (!otherMeta) continue;
      const otherPlacement = other.placement ?? otherMeta.defaultPlacement;
      if (otherPlacement !== "grounded") continue;
      if (Math.abs(other.x - prop.x) < 0.11 && other.y > prop.y + 0.04) {
        const otherSize = getPropDisplaySize(other.name, other.size ?? 220);
        offset = Math.max(offset, Math.round(otherSize * otherMeta.bodyHeightFrac * 0.58));
      }
    }
    return offset;
  });

  // Pre-compute grounded/screen positions of every prop for auto-gaze, Arm IK, FX targeting, and rope tethering
  const propBoxes = sceneProps.map((prop, idx) =>
    computePropScreenBox(
      {
        name: prop.name,
        x: prop.x,
        y: prop.y,
        size: prop.size,
        placement: prop.placement,
        shudder:
          Boolean(scene.gag) &&
          (prop.name === "crate" || prop.name === "sack" || prop.name === "claspLocker"),
        stackOffsetPx: stackOffsets[idx],
      },
      LAYOUT.width,
      LAYOUT.height,
      sceneTime,
    ),
  );

  // Editorial shot framing ("wide" | "medium" | "closeup") in world space (HUD stays locked in safe zones!)
  const shot = scene.shot ?? "wide";
  const shotScale = shot === "closeup" ? 1.28 : shot === "medium" ? 1.15 : 1.0;
  const panAmp = shot === "wide" ? 1.5 : 1.1;
  const shotOriginX =
    shot === "wide"
      ? 50
      : Math.max(
          34,
          Math.min(
            66,
            (leadChar && propBoxes[0]
              ? (leadChar.x * 0.62 + (propBoxes[0].centerX / LAYOUT.width) * 0.38)
              : (leadChar?.x ?? 0.5)) * 100,
          ),
        );
  const shotOriginY = shot === "closeup" ? 50 : shot === "medium" ? 54 : 56;

  // Smooth world-space camera move composed with editorial shot scale
  const cameraTransform =
    camera === "pushIn"
      ? `scale(${(shotScale * (1 + 0.06 * cameraProgress) * punchScale).toFixed(4)})`
      : camera === "pullOut"
        ? `scale(${(shotScale * (1.06 - 0.06 * cameraProgress) * punchScale).toFixed(4)})`
        : camera === "pan"
          ? `translateX(${(-panAmp + panAmp * 2 * cameraProgress).toFixed(3)}%) scale(${(shotScale * 1.04 * punchScale).toFixed(4)})`
          : `scale(${(shotScale * punchScale).toFixed(4)})`;

  // Parallax driver (-1..1) fed to 3-plane backgrounds
  const parallax =
    camera === "pan"
      ? -1 + 2 * cameraProgress
      : camera === "pushIn"
        ? -0.35 + 0.7 * cameraProgress
        : camera === "pullOut"
          ? 0.35 - 0.7 * cameraProgress
          : 0;

  // True word-onset speaking pulse & mid-scene accent frame from captions.json
  const globalTimeMs = sceneStartMs + (frame / fps) * 1000;
  const wordPulse = computeWordPulse(captions, globalTimeMs);
  const accentFrame = pickAccentFrame(captions, scene.startMs, scene.endMs, fps);

  // Auto-compute Arm IK reach target when a crafting (`build`) stickman stands beside a workstation prop
  let leadReachTarget: { x: number; y: number } | undefined;
  if (leadChar?.type === "stickman" && resolveCharPose(leadChar.pose) === "build") {
    const workIdx = sceneProps.findIndex(
      (p) => p.name === "pottersWheel" || p.name === "clayLump",
    );
    if (workIdx >= 0) {
      const box = propBoxes[workIdx];
      const propName = sceneProps[workIdx].name;
      // Aim directly at the clay vessel/mound working surface on the turntable or stool
      const offsetX = leadChar.x < sceneProps[workIdx].x ? -box.displaySize * 0.1 : box.displaySize * 0.1;
      const offsetY = propName === "pottersWheel" ? -box.displaySize * 0.16 : -box.displaySize * 0.18;
      leadReachTarget = {
        x: (box.centerX + offsetX) / LAYOUT.width,
        y: (box.centerY + offsetY) / LAYOUT.height,
      };
    }
  }

  const bulbIdx = sceneProps.findIndex((p) => p.name === "lightbulb");
  const primaryPropIdx =
    bulbIdx >= 0
      ? bulbIdx
      : sceneProps.findIndex((p) => p.name !== "rope");
  const primaryProp = primaryPropIdx >= 0 ? sceneProps[primaryPropIdx] : undefined;
  const primaryBox = primaryPropIdx >= 0 ? propBoxes[primaryPropIdx] : undefined;

  // Auto-gaze aims at the prop's actual grounded/rendered screen coordinates
  const delayedIdx = sceneProps.findIndex((p) => (p.delay ?? 0) > 2 && p.name !== "rope");
  const firstImage = scene.images?.[0];
  let lookTarget: LookTarget | undefined;
  if (delayedIdx >= 0 && frame >= (sceneProps[delayedIdx].delay ?? 0) - 1) {
    lookTarget = {
      x: propBoxes[delayedIdx].centerX / LAYOUT.width,
      y: propBoxes[delayedIdx].centerY / LAYOUT.height,
      enterFrame: sceneProps[delayedIdx].delay,
    };
  } else if (primaryProp && primaryBox) {
    lookTarget = {
      x: primaryBox.centerX / LAYOUT.width,
      y: primaryBox.centerY / LAYOUT.height,
      enterFrame: primaryProp.delay ?? 2,
    };
  } else if (firstImage) {
    lookTarget = { x: firstImage.x, y: firstImage.y, enterFrame: 2 };
  }

  // Compute exact live screen-space hand coordinates for the lead Stickman (for rope & held props)
  const leadHands =
    leadChar && leadChar.type === "stickman"
      ? computeStickmanScreenHands(
          {
            pose: resolveCharPose(leadChar.pose),
            fromPose: leadChar.fromPose ?? "idle",
            face: leadChar.face ?? "neutral",
            x: leadChar.x,
            fromX: leadChar.id ? prevCharXMap[leadChar.id] : undefined,
            y: leadChar.y ?? LAYOUT.groundY,
            scale: leadChar.scale ?? 1,
            flip: leadChar.flip,
            delay: leadChar.delay ?? 1,
            seed: leadChar.id ?? "character-0",
            faceless: leadChar.faceless,
            wordPulse,
            accentFrame,
            lookTarget,
            reachTarget: leadReachTarget,
          },
          frame,
          fps,
          LAYOUT.width,
          LAYOUT.height,
        )
      : undefined;

  // Identify a held prop when a carry character (without a rope) directly grips a wheel/object
  const isDirectCarry =
    !hasRope &&
    leadChar?.type === "stickman" &&
    leadChar.pose === "carry" &&
    Boolean(leadHands);
  const heldPropIdx = isDirectCarry
    ? sceneProps.findIndex(
        (p) =>
          p.placement === "held" ||
          p.name === "solidWheel" ||
          p.name === "wheel",
      )
    : -1;

  const ropeTargetIdx = ropeTargetProp ? sceneProps.indexOf(ropeTargetProp) : -1;

  const focalX =
    primaryBox
      ? primaryBox.centerX / LAYOUT.width
      : leadChar
        ? leadChar.x
        : 0.5;
  const focalY =
    primaryBox
      ? primaryBox.centerY / LAYOUT.height
      : leadChar
        ? Math.max(0.32, (leadChar.y ?? LAYOUT.groundY) - 0.26)
        : 0.44;
  const characterX = leadChar?.x ?? 0.5;
  const characterY = leadChar?.y ?? LAYOUT.groundY;

  const hasEureka = scene.fx?.includes("eureka") ?? false;
  const eurekaMaskP = hasEureka
    ? interpolate(frame, [0, 5, 26], [0, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: "hidden" }}>
      <SceneTransition
        type={enterTransition}
        durationInFrames={transitionDuration(enterTransition)}
      >
        <AbsoluteFill style={{ transform: outTransform, transformOrigin: "50% 50%" }}>
          {/* WORLD SPACE: parallax backgrounds, archival photos, props, characters, world FX */}
          <AbsoluteFill
            style={{
              transform: cameraTransform,
              transformOrigin: `${shotOriginX.toFixed(1)}% ${shotOriginY}%`,
              overflow: "hidden",
            }}
          >
          <Background name={scene.background} accent={accent} parallax={parallax} />

          {/* Pure flat-vector Night spotlight cutout behind characters/props on Eureka beats */}
          {hasEureka && !onNight && eurekaMaskP > 0.01 && (
            <svg
              width={LAYOUT.width}
              height={LAYOUT.height}
              style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
            >
              <defs>
                <mask id={`eureka-scene-mask-${scene.id}`}>
                  <rect width={LAYOUT.width} height={LAYOUT.height} fill="white" />
                  <circle
                    cx={focalX * LAYOUT.width}
                    cy={focalY * LAYOUT.height}
                    r={240 + (1 - eurekaMaskP) * 200}
                    fill="black"
                  />
                </mask>
              </defs>
              <rect
                width={LAYOUT.width}
                height={LAYOUT.height}
                fill={COLORS.night}
                opacity={0.76 * eurekaMaskP}
                mask={`url(#eureka-scene-mask-${scene.id})`}
              />
              <circle
                cx={focalX * LAYOUT.width}
                cy={focalY * LAYOUT.height}
                r={240 + (1 - eurekaMaskP) * 200}
                fill={COLORS.amber}
                opacity={0.14 * eurekaMaskP}
              />
            </svg>
          )}

          {scene.images?.map((image, index) => (
            <ImageFrame
              key={`${image.file}-${index}`}
              src={staticFile(resolveAssetPath(script.id, image.file))}
              x={image.x}
              y={image.y}
              width={image.width}
              rotation={image.rotation}
              durationInFrames={sceneFrames}
              caption={image.caption}
              delay={2 + index * 3}
            />
          ))}

          {sceneProps.map((prop, index) => {
            // Physically tether rope directly from the stickman's live hands to the heavy prop's iron ring
            if (prop.name === "rope" && leadHands && ropeTargetIdx >= 0) {
              return (
                <TetheredRope
                  key={`tethered-rope-${index}`}
                  from={leadHands.grip}
                  to={propBoxes[ropeTargetIdx].ringScreen}
                  enter={prop.enter}
                  delay={prop.delay}
                  color={prop.color}
                />
              );
            }

            // Physically seat directly carried prop into the character's animated hands
            let screenCenterOverride: { x: number; y: number } | undefined;
            if (index === heldPropIdx && leadHands) {
              const dir = leadChar?.flip ? -1 : 1;
              const dSize = propBoxes[index].displaySize;
              screenCenterOverride = {
                x: leadHands.grip.x + dir * dSize * 0.24,
                y: leadHands.grip.y - dSize * 0.08,
              };
            }

            return (
              <Prop
                key={`${prop.name}-${index}`}
                name={prop.name}
                x={prop.x}
                y={prop.y}
                size={prop.size}
                rotation={prop.rotation}
                enter={prop.enter}
                delay={prop.delay}
                color={prop.color}
                placement={prop.placement}
                screenCenterOverride={screenCenterOverride}
                stackOffsetPx={stackOffsets[index]}
                shudder={
                  Boolean(scene.gag) &&
                  (prop.name === "crate" || prop.name === "sack" || prop.name === "claspLocker")
                }
              />
            );
          })}

          {scene.characters?.map((character, index) => {
            const isLead = character.id === leadChar?.id && !character.faceless;
            return character.type === "flatPerson" ? (
              <FlatPerson
                key={character.id ?? index}
                x={character.x}
                y={character.y ?? LAYOUT.groundY}
                scale={character.scale ?? 1}
                flip={character.flip}
                skinTone={character.skinTone}
                headShape={character.headShape}
                hair={character.hair}
                hairColor={character.hairColor}
                facialHair={character.facialHair}
                clothing={character.clothing}
                clothingColor={character.clothingColor}
                accessory={character.flatAccessory}
                pose={character.flatPose ?? mapFlatPose(character.pose)}
                face={character.flatFace ?? mapFlatFace(character.face)}
                outlineColor={
                  character.color
                    ? COLORS[character.color]
                    : onNight
                      ? COLORS.paper
                      : COLORS.ink
                }
                delay={character.delay ?? 1}
                seed={character.id ?? `character-${index}`}
              />
            ) : (
              <Stickman
                key={character.id ?? index}
                pose={isLead ? resolveCharPose(character.pose) : character.pose ?? "idle"}
                fromPose={character.fromPose ?? "idle"}
                face={character.face ?? "neutral"}
                x={character.x}
                fromX={character.id ? prevCharXMap[character.id] : undefined}
                y={character.y ?? LAYOUT.groundY}
                scale={character.scale ?? 1}
                flip={character.flip}
                accessories={character.accessories ?? []}
                color={
                  character.color
                    ? COLORS[character.color]
                    : onNight
                      ? COLORS.paper
                      : COLORS.ink
                }
                delay={character.delay ?? 1}
                seed={character.id ?? `character-${index}`}
                faceless={character.faceless}
                wordPulse={isLead ? wordPulse : 0}
                accentFrame={isLead ? accentFrame : undefined}
                lookTarget={isLead ? lookTarget : undefined}
                reachTarget={isLead ? leadReachTarget : undefined}
              />
            );
          })}

          {scene.callouts?.map((callout, index) => (
            <Callout
              key={`${callout.text}-${index}`}
              text={callout.text}
              targetX={callout.targetX}
              targetY={callout.targetY}
              labelX={callout.labelX}
              labelY={callout.labelY}
              color={callout.color}
            />
          ))}

          <FXLayer
            items={scene.fx ?? []}
            eurekaBackdrop={false}
            focalX={focalX}
            focalY={focalY}
            characterX={characterX}
            characterY={characterY}
          />
          </AbsoluteFill>

          {/* HUD SPACE: locked safely inside top/left/right UI margins (immune to camera zoom) */}
          {yearStamp && (
            <YearStamp year={yearStamp.year} kind={yearStamp.kind} from={previousYear} lang={script.lang} />
          )}

          {scene.text && scene.text.length > 0 && (
            <KeyText
              lines={scene.text}
              onNight={onNight}
              hasYearStamp={hasYearStamp}
              isHook={isHook}
              accent={accent}
              steady={sameHeadlineAsPrev}
            />
          )}
        </AbsoluteFill>
      </SceneTransition>
    </AbsoluteFill>
  );
};

const MusicTrack: React.FC<{ script: Script; captions: CaptionToken[] | null }> = ({
  script,
  captions,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!script.music?.file) return null;

  const volume = (frame: number) => {
    const timeMs = (frame / fps) * 1000;
    const speaking =
      captions?.some(
        (token) => timeMs >= token.startMs - 100 && timeMs <= token.endMs + 100,
      ) ?? false;
    const fadeIn = interpolate(frame, [0, 15], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const fadeOut = interpolate(frame, [durationInFrames - 30, durationInFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (speaking ? 0.032 : 0.063) * fadeIn * fadeOut;
  };

  return (
    <Audio
      src={staticFile(resolveAssetPath(script.id, script.music.file))}
      loop
      volume={volume}
    />
  );
};

const SfxLayer: React.FC<{ script: Script }> = ({ script }) => {
  const { fps } = useVideoConfig();
  if (!script.music?.file) return null;

  return (
    <>
      {script.scenes.map((scene, index) => {
        const startFrame = msToFrames(scene.startMs, fps);
        const endFrame = msToFrames(scene.endMs, fps);
        const sceneFrames = Math.max(1, endFrame - startFrame);
        const enterTransition =
          index === 0 ? "cut" : script.scenes[index - 1].transitionOut ?? "cut";
        const fx = scene.fx ?? [];
        const hasYearStamp = scene.yearStamp !== null && scene.yearStamp !== undefined;
        const hasCallout = Boolean(scene.callouts && scene.callouts.length > 0);
        const delayedProps = (scene.props ?? [])
          .filter((p) => (p.delay ?? 0) >= 3 && p.name !== "rope" && p.enter !== "none")
          .slice(0, 2);
        const hasDragGag =
          Boolean(scene.gag) &&
          (scene.props?.some((p) => p.name === "rope") ?? false) &&
          (scene.props?.some((p) => p.name === "crate" || p.name === "sack") ?? false);

        return (
          <React.Fragment key={`sfx-${scene.id}`}>
            {enterTransition !== "cut" && (
              <Sequence from={startFrame} durationInFrames={12}>
                <Audio src={staticFile("music/sfx-whoosh.wav")} volume={0.18} />
              </Sequence>
            )}
            {fx.includes("eureka") && (
              <Sequence from={startFrame + 2} durationInFrames={18}>
                <Audio src={staticFile("music/sfx-ding.wav")} volume={0.2} />
              </Sequence>
            )}
            {fx.includes("impactBurst") && (
              <Sequence from={startFrame + 2} durationInFrames={8}>
                <Audio src={staticFile("music/sfx-pop.wav")} volume={0.16} />
              </Sequence>
            )}
            {fx.includes("dust") && (
              <Sequence from={startFrame + 6} durationInFrames={10}>
                <Audio src={staticFile("music/sfx-thud.wav")} volume={0.18} />
              </Sequence>
            )}
            {hasYearStamp && (
              <Sequence from={startFrame + 2} durationInFrames={10}>
                <Audio src={staticFile("music/sfx-tick.wav")} volume={0.13} />
              </Sequence>
            )}
            {(hasCallout || (index === 0 && (scene.text?.length ?? 0) > 0)) && (
              <Sequence from={startFrame + (hasCallout ? 3 : 5)} durationInFrames={14}>
                <Audio src={staticFile("music/sfx-scribble.wav")} volume={0.12} />
              </Sequence>
            )}
            {delayedProps.map((prop, pIdx) => (
              <Sequence
                key={`prop-pop-${pIdx}`}
                from={startFrame + Math.max(3, prop.delay ?? 4)}
                durationInFrames={8}
              >
                <Audio src={staticFile("music/sfx-pop-soft.wav")} volume={0.11} />
              </Sequence>
            ))}
            {hasDragGag && sceneFrames > 24 && (
              <Sequence from={startFrame + 18} durationInFrames={14}>
                <Audio src={staticFile("music/sfx-scrape.wav")} volume={0.14} />
              </Sequence>
            )}
            {hasDragGag && sceneFrames >= 74 && (
              <Sequence from={startFrame + 64} durationInFrames={14}>
                <Audio src={staticFile("music/sfx-scrape.wav")} volume={0.14} />
              </Sequence>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};

export type VideoCompositionProps = VideoProps & {
  mute?: boolean;
  preloadedCaptions?: CaptionToken[] | null;
};

export const VideoComposition: React.FC<VideoCompositionProps> = ({
  script,
  mute = false,
  preloadedCaptions,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const loadedCaptions = useCaptions(script, preloadedCaptions !== undefined);
  const captions = preloadedCaptions !== undefined ? preloadedCaptions : loadedCaptions;

  const previousYears: Array<number | undefined> = [];
  let lastYear: number | undefined = undefined;
  for (const scene of script.scenes) {
    previousYears.push(lastYear);
    const stamp = resolveYearStamp(scene.yearStamp);
    if (stamp) {
      lastYear = stamp.year;
    }
  }

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      {script.scenes.map((scene, index) => {
        const startFrame = msToFrames(scene.startMs, fps);
        const endFrame = msToFrames(scene.endMs, fps);
        const sceneFrames = Math.max(1, endFrame - startFrame);
        const outgoing = scene.transitionOut ?? "cut";
        const hold = transitionDuration(outgoing);
        const isLast = index === script.scenes.length - 1;
        const seqDuration = isLast
          ? Math.max(sceneFrames + hold, durationInFrames - startFrame)
          : sceneFrames + hold;
        const enterTransition: TransitionName =
          index === 0 ? "cut" : script.scenes[index - 1].transitionOut ?? "cut";

        const prevTextKey =
          index > 0 ? (script.scenes[index - 1].text ?? []).join("|") : "";
        const currTextKey = (scene.text ?? []).join("|");
        const prevHasYear =
          index > 0 &&
          script.scenes[index - 1].yearStamp !== null &&
          script.scenes[index - 1].yearStamp !== undefined;
        const currHasYear = scene.yearStamp !== null && scene.yearStamp !== undefined;
        const sameHeadlineAsPrev =
          index > 0 &&
          currTextKey.length > 0 &&
          currTextKey === prevTextKey &&
          prevHasYear === currHasYear &&
          enterTransition === "cut";

        const prevScene = index > 0 ? script.scenes[index - 1] : undefined;
        const prevCharXMap: Record<string, number> = {};
        if (prevScene && enterTransition === "cut" && prevScene.background === scene.background) {
          for (const pc of prevScene.characters ?? []) {
            if (pc.id) prevCharXMap[pc.id] = pc.x;
          }
        }

        return (
          <Sequence
            key={scene.id}
            from={startFrame}
            durationInFrames={seqDuration}
            name={`${scene.id} — ${scene.background}`}
          >
            <SceneRenderer
              scene={scene}
              script={script}
              sceneIndex={index}
              enterTransition={enterTransition}
              outgoingTransition={outgoing}
              sceneFrames={isLast ? seqDuration : sceneFrames}
              previousYear={previousYears[index]}
              sameHeadlineAsPrev={sameHeadlineAsPrev}
              prevCharXMap={prevCharXMap}
              captions={captions}
              sceneStartMs={scene.startMs}
            />
          </Sequence>
        );
      })}

      {captions && (
        <Caption captions={captions} offsetMs={script.captionsOffsetMs ?? 0} />
      )}

      {!mute && script.voiceFile && (
        <Audio src={staticFile(resolveAssetPath(script.id, script.voiceFile))} />
      )}
      {!mute && <MusicTrack script={script} captions={captions} />}
      {!mute && <SfxLayer script={script} />}

      <PaperGrain />
    </AbsoluteFill>
  );
};

export const calculateVideoMetadata: CalculateMetadataFunction<VideoProps> = async ({
  props,
}) => {
  const { script } = props;
  const fps = LAYOUT.fps;

  if (!script) {
    throw new Error("VideoComposition requires a `script` prop");
  }

  const issues = validateScript(script);
  if (issues.length > 0) {
    console.warn(`[script ${script.id}] ${issues.join(" | ")}`);
  }

  const lastSceneEndMs = script.scenes[script.scenes.length - 1]?.endMs ?? 0;
  let seconds = lastSceneEndMs / 1000;

  try {
    seconds = await getAudioDurationInSeconds(
      staticFile(resolveAssetPath(script.id, script.voiceFile)),
    );
    if (Math.abs(seconds * 1000 - lastSceneEndMs) > 300) {
      console.warn(
        `[script ${script.id}] voice is ${seconds.toFixed(2)} s but scenes end at ${(
          lastSceneEndMs / 1000
        ).toFixed(2)} s`,
      );
    }
  } catch {
    console.warn(
      `[script ${script.id}] could not read ${script.voiceFile}; using the last scene end (${seconds.toFixed(
        2,
      )} s)`,
    );
  }

  const tailSec = typeof script.tailSec === "number" && script.tailSec >= 0 ? script.tailSec : 0.5;

  return {
    durationInFrames: Math.max(1, Math.ceil((seconds + tailSec) * fps)),
    fps,
    width: LAYOUT.width,
    height: LAYOUT.height,
  };
};
