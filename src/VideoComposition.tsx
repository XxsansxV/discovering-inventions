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
import { CompositionHud, CompositionWorld } from "./components/Composition/Composition";
import { SEQUENTIAL_IMAGES } from "./layout/compositions";
import { expandGag } from "./scene/gags";
import { Callout } from "./components/Callout/Callout";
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
  STICKMAN_HEIGHT,
  type FaceName,
  type LookTarget,
  type StickmanProps,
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
import type { PropLayoutMeta } from "./props/meta";
import { stageScene } from "./scene/staging";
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
import { cameraCss, HUD, keyTextTopFrac, pickLead, projectPoint } from "./layout/stage";
import { cameraParallax, sceneCamera, whipSpeed } from "./layout/camera";
import { ChapterCard } from "./components/ChapterCard/ChapterCard";
import { MoodGrade, moodFilter } from "./components/Mood/Mood";
import { ActionFx, WhipStreaks, type Burst, type Trail } from "./components/FX/ActionFx";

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
          top: height * keyTextTopFrac(hasYearStamp),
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

/**
 * A listener's reaction beat: a different spoken word per listener (never the speaker's accent word),
 * so secondary characters nod/react on the narration instead of standing frozen (W7, V4).
 */
const pickReactionFrame = (
  captions: CaptionToken[] | null,
  sceneStartMs: number,
  sceneEndMs: number,
  fps: number,
  k: number,
  avoidFrame: number | undefined,
): number | undefined => {
  const durMs = sceneEndMs - sceneStartMs;
  if (durMs < 1500 || k < 0) return undefined;
  const words = (captions ?? []).filter((t) => t.startMs >= sceneStartMs + 500 && t.startMs <= sceneEndMs - 400);
  const frames = words
    .map((w) => Math.round(((w.startMs - sceneStartMs) / 1000) * fps))
    .filter((f) => avoidFrame === undefined || Math.abs(f - avoidFrame) > 8);
  if (frames.length > 0) return frames[Math.floor(frames.length * (0.3 + 0.27 * k)) % frames.length];
  return Math.round(((durMs * (0.3 + 0.2 * (k % 3))) / 1000) * fps);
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
  const yearStamp = resolveYearStamp(scene.yearStamp);
  const hasYearStamp = yearStamp !== null;
  const isHook = sceneIndex === 0;
  const timelineYears = React.useMemo(
    () => [...new Set(script.scenes.flatMap((s) => resolveYearStamp(s.yearStamp)?.year ?? []))].sort((a, b) => a - b),
    [script],
  );
  const accent: ColorName = scene.accent ?? "amber";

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

  // Staging (src/scene/staging.ts): poses, positions, holding/riding and prop states right now.
  // Behaviour comes from prop capabilities (PROP_META), never from prop names.
  const staging = React.useMemo(() => stageScene(scene), [scene]);
  const sceneMs = (frame / fps) * 1000;
  const sceneChars = scene.characters ?? [];
  const sceneProps = scene.props ?? [];
  const charStages = sceneChars.map((_, i) => staging.characterAt(i, sceneMs));
  const propStages = sceneProps.map((_, i) => staging.propAt(i, sceneMs));
  const metaOf = (i: number): PropLayoutMeta | undefined => PROP_META[sceneProps[i]?.name as PropName];
  const leadChar = pickLead(sceneChars);
  const speakerId = staging.speaker;
  const speakerIdx = sceneChars.findIndex((c) => c.id === speakerId);
  const toSceneFrame = (ms: number) => Math.round((ms / 1000) * fps);

  // Compute smart vertical stack offsets when multiple grounded props share a tight horizontal column
  const stackOffsets: number[] = sceneProps.map((prop, idx) => {
    const meta = metaOf(idx);
    if (!meta) return 0;
    const placement = propStages[idx].placement ?? meta.defaultPlacement;
    if (placement !== "grounded" || propStages[idx].holder) return 0;
    let offset = 0;
    for (let j = 0; j < sceneProps.length; j++) {
      if (j === idx) continue;
      const other = sceneProps[j];
      const otherMeta = metaOf(j);
      if (!otherMeta || propStages[j].holder) continue;
      const otherPlacement = propStages[j].placement ?? otherMeta.defaultPlacement;
      if (otherPlacement !== "grounded") continue;
      if (Math.abs(propStages[j].x - propStages[idx].x) < 0.11 && other.y > prop.y + 0.04) {
        const otherSize = getPropDisplaySize(other.name, other.size ?? 220);
        offset = Math.max(offset, Math.round(otherSize * otherMeta.bodyHeightFrac * 0.58));
      }
    }
    return offset;
  });

  // Screen boxes of every prop (gaze, Arm IK, FX focus, tethers).
  const propBoxes = sceneProps.map((prop, idx) =>
    computePropScreenBox(
      {
        name: prop.name,
        x: propStages[idx].x + (propStages[idx].shake?.x ?? 0) / LAYOUT.width,
        y: propStages[idx].y + (propStages[idx].shake?.y ?? 0) / LAYOUT.height,
        size: prop.size,
        placement: propStages[idx].placement,
        shudder: Boolean(scene.gag) && Boolean(metaOf(idx)?.shudderOnGag),
        stackOffsetPx: stackOffsets[idx],
        hero: prop.hero,
      },
      LAYOUT.width,
      LAYOUT.height,
      sceneTime,
    ),
  );

  // Camera (src/layout/camera.ts, shared with the layout lint): shot framing, the move, the punch.
  const cam = sceneCamera(scene, sceneMs, staging, isHook);
  const cameraStyle = cameraCss(cam);
  const parallax = cameraParallax(scene, cam, sceneMs);

  // Speaking pulse goes to the speaker; everyone else gets gaze and a reaction beat (W7).
  const globalTimeMs = sceneStartMs + (frame / fps) * 1000;
  const wordPulse = computeWordPulse(captions, globalTimeMs);
  const speakerAccent = pickAccentFrame(captions, scene.startMs, scene.endMs, fps);
  const listeners = sceneChars.map((_, i) => i).filter((i) => i !== speakerIdx);
  const accentFor = (i: number): number | undefined =>
    i === speakerIdx || speakerIdx < 0
      ? speakerAccent
      : pickReactionFrame(captions, scene.startMs, scene.endMs, fps, listeners.indexOf(i), speakerAccent);

  // Workstations: a character in the build pose reaches for the nearest one beside them.
  const reachFor = (i: number): { x: number; y: number } | undefined => {
    const st = charStages[i];
    if (st.pose !== "build") return undefined;
    let best = -1;
    sceneProps.forEach((_, j) => {
      if (!metaOf(j)?.workstation) return;
      const d = Math.abs(propStages[j].x - st.x);
      if (d < 0.35 && (best < 0 || d < Math.abs(propStages[best].x - st.x))) best = j;
    });
    if (best < 0) return undefined;
    const box = propBoxes[best];
    const reach = metaOf(best)!.workstation!.reach;
    const side = st.x < propStages[best].x ? -1 : 1;
    return {
      x: (box.centerX + (reach.x - 0.5) * box.displaySize + side * box.displaySize * 0.1) / LAYOUT.width,
      y: (box.centerY + (reach.y - 0.5) * box.displaySize) / LAYOUT.height,
    };
  };

  const focusIdx = sceneProps.findIndex((_, i) => metaOf(i)?.focus);
  const primaryPropIdx = focusIdx >= 0 ? focusIdx : sceneProps.findIndex((_, i) => !metaOf(i)?.tether);
  const primaryBox = primaryPropIdx >= 0 ? propBoxes[primaryPropIdx] : undefined;

  // Gaze: a prop popping in grabs everyone; otherwise listeners watch the speaker, the speaker the subject.
  const delayedIdx = sceneProps.findIndex((p, i) => (p.delay ?? 0) > 2 && !metaOf(i)?.tether);
  const firstImage = scene.images?.[0];
  const propLook = (i: number, enterFrame?: number): LookTarget => ({
    x: propBoxes[i].centerX / LAYOUT.width,
    y: propBoxes[i].centerY / LAYOUT.height,
    enterFrame: enterFrame ?? sceneProps[i].delay ?? 2,
  });
  const lookFor = (i: number): LookTarget | undefined => {
    const forced = charStages[i].lookAt;
    if (forced) {
      const enterFrame = toSceneFrame(charStages[i].lookStartMs ?? 0);
      return forced === "camera"
        ? { x: 0, y: 0, camera: true, enterFrame }
        : { x: forced.x / LAYOUT.width, y: forced.y / LAYOUT.height, enterFrame };
    }
    if (delayedIdx >= 0 && frame >= (sceneProps[delayedIdx].delay ?? 0) - 1) return propLook(delayedIdx, sceneProps[delayedIdx].delay);
    if (i !== speakerIdx && speakerIdx >= 0 && !sceneChars[speakerIdx].faceless) {
      const sp = charStages[speakerIdx];
      return { x: sp.x, y: sp.y - 0.24 * sp.scale, enterFrame: 4 + listeners.indexOf(i) * 3 };
    }
    if (primaryPropIdx >= 0) return propLook(primaryPropIdx);
    if (firstImage) return { x: firstImage.x, y: firstImage.y, enterFrame: 2 };
    return undefined;
  };

  const rigs = sceneChars.map((c, i): StickmanProps => {
    const st = charStages[i];
    const look = st.look;
    const moves =
      c.rides !== undefined || (scene.actions ?? []).some((a) => (a.do === "walkTo" || a.do === "ride") && a.who === c.id);
    return {
      pose: st.pose,
      fromPose: st.fromPose,
      face: (st.face ?? "neutral") as FaceName,
      x: st.x + (st.shake?.x ?? 0) / LAYOUT.width,
      fromX: moves ? undefined : prevCharXMap[c.id],
      y: st.y + (st.shake?.y ?? 0) / LAYOUT.height,
      scale: st.scale,
      flip: st.flip,
      accessories: look.accessories,
      hair: look.hair,
      facialHair: look.facialHair,
      build: look.build,
      outfit: look.outfit,
      delay: st.poseStartMs > 0 ? toSceneFrame(st.poseStartMs) : c.delay ?? 1,
      seed: c.id ?? `character-${i}`,
      faceless: c.faceless,
      wordPulse: c.id === speakerId && !c.faceless ? wordPulse : 0,
      accentFrame: c.faceless ? undefined : accentFor(i),
      lookTarget: c.faceless ? undefined : lookFor(i),
      reachTarget: reachFor(i),
      gaitPx: st.gaitPx,
      handTargetPx: st.handTarget,
      footTargetsPx: st.footTargets,
      shadow: st.riding === undefined,
    };
  });

  // Live screen-space hands (ropes and held props lock to the animated rig).
  const handsCache = new Map<string, ReturnType<typeof computeStickmanScreenHands> | undefined>();
  const handsOf = (id: string) => {
    if (!handsCache.has(id)) {
      const i = sceneChars.findIndex((c) => c.id === id);
      handsCache.set(id, i >= 0 ? computeStickmanScreenHands(rigs[i], frame, fps, LAYOUT.width, LAYOUT.height) : undefined);
    }
    return handsCache.get(id);
  };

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

  const useChapterCard = scene.beat !== undefined && !isHook;

  // V17: trails behind what moves, impacts where drawings make contact, clicks on state changes.
  const trails: Trail[] = [];
  const bursts: Burst[] = [];
  const pastMs = Math.max(0, sceneMs - 100);
  sceneChars.forEach((c, i) => {
    if (c.faceless) return;
    const now = charStages[i];
    const before = staging.characterAt(i, pastMs);
    const vx = (now.x - before.x) * LAYOUT.width;
    const vy = (now.y - before.y) * LAYOUT.height;
    if (Math.hypot(vx, vy) < 4) return;
    const h = STICKMAN_HEIGHT * now.scale;
    trails.push({ x: now.x * LAYOUT.width, y: now.y * LAYOUT.height - h * 0.45, vx, vy, size: h * 0.5, ink: onNight ? COLORS.paper : COLORS.ink });
  });
  sceneProps.forEach((p, i) => {
    const m = metaOf(i);
    if (!m || m.tether) return;
    const now = propStages[i];
    const before = staging.propAt(i, pastMs);
    const box = propBoxes[i];
    const vx = (now.x - before.x) * LAYOUT.width;
    const vy = (now.y - before.y) * LAYOUT.height;
    if (!now.holder && !now.rider && Math.hypot(vx, vy) >= 4) {
      trails.push({ x: box.centerX, y: box.centerY, vx, vy, size: box.displaySize, ink: onNight ? COLORS.paper : COLORS.ink });
    }
    if (now.stateStartMs === undefined || now.state === undefined) return;
    const age = frame - toSceneFrame(now.stateStartMs);
    bursts.push({ x: box.centerX, y: box.centerY - box.displaySize * 0.42, age, size: box.displaySize * 0.3, kind: "click", color: COLORS[accent] });
    const contact = m.contacts?.[now.state as keyof typeof m.contacts];
    if (contact) {
      bursts.push({
        x: box.centerX + (contact.at.x - 0.5) * box.displaySize,
        y: box.centerY + (contact.at.y - 0.5) * box.displaySize,
        age: age - contact.frame,
        size: box.displaySize,
        kind: "impact",
        color: COLORS[accent],
      });
    }
  });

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
              transform: cameraStyle.transform,
              transformOrigin: cameraStyle.transformOrigin,
              overflow: "hidden",
            }}
          >
          <AbsoluteFill style={{ filter: moodFilter(scene.mood) }}>
            <Background
              name={scene.background}
              accent={accent}
              parallax={parallax}
              variant={scene.variant}
              time={scene.time}
              weather={scene.weather}
            />
          </AbsoluteFill>
          <MoodGrade mood={scene.mood} focalX={focalX} focalY={focalY} id={scene.id} />
          <CompositionWorld composition={scene.composition} seed={sceneIndex * 13 + 5} night={onNight} />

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

          {scene.images?.map((image, index) => {
            const frame_ = (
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
            );
            if (!(scene.composition && SEQUENTIAL_IMAGES.has(scene.composition))) return frame_;
            // archivalReveal (V12): photos one after another in the same spot, slow Ken Burns drift.
            const n = scene.images!.length;
            const seg = Math.max(1, Math.floor(sceneFrames / n));
            const from = index * seg;
            const to = index === n - 1 ? sceneFrames + 30 : from + seg + 6;
            if (frame < from || frame >= to) return null;
            const u = Math.min(1, (frame - from) / Math.max(1, to - from));
            const drift = index % 2 === 0 ? 1 : -1;
            return (
              <Sequence key={`${image.file}-${index}`} from={from} layout="none">
                <AbsoluteFill
                  style={{
                    transform: `translate(${(drift * 14 * u).toFixed(2)}px, ${(-8 * u).toFixed(2)}px) scale(${(1 + 0.07 * u).toFixed(4)})`,
                    transformOrigin: `${(image.x * 100).toFixed(1)}% ${(image.y * 100).toFixed(1)}%`,
                  }}
                >
                  {React.cloneElement(frame_, { delay: 1 })}
                </AbsoluteFill>
              </Sequence>
            );
          })}

          {sceneProps.map((prop, index) => {
            const ps = propStages[index];
            const m = metaOf(index);
            // Tethered rope: from the puller's live hands to the pullable prop's ring.
            if (m?.tether && staging.tether?.rope === index) {
              const hands = handsOf(staging.tether.puller);
              if (hands) {
                return (
                  <TetheredRope
                    key={`tethered-rope-${index}`}
                    from={hands.grip}
                    to={propBoxes[staging.tether.target].ringScreen}
                    enter={prop.enter}
                    delay={prop.delay}
                    color={prop.color}
                  />
                );
              }
            }

            // Held props align their grip point with the holder's hand(s); hand-overs arc between hands.
            let screenCenterOverride: { x: number; y: number } | undefined;
            let sizeFactor = 1;
            let rotation = prop.rotation;
            let flip = ps.flip;
            const holdable = m?.holdable;
            if (ps.holder && holdable) {
              const anchor = (id: string) => {
                const hands = handsOf(id);
                const st = charStages[sceneChars.findIndex((c) => c.id === id)];
                if (!hands || !st) return undefined;
                return { hand: holdable.hands === 2 ? hands.grip : hands.nearHand, dir: st.flip ? -1 : 1 };
              };
              const to = anchor(ps.holder);
              if (to) {
                sizeFactor = holdable.scale ?? 1;
                const dSize = propBoxes[index].displaySize * sizeFactor;
                const place = (a: { hand: { x: number; y: number }; dir: number }) => {
                  const ang = ((holdable.angle ?? 0) * a.dir * Math.PI) / 180;
                  const ox = -(holdable.grip.x - 0.5) * dSize * a.dir;
                  const oy = -(holdable.grip.y - 0.5) * dSize;
                  return {
                    x: a.hand.x + ox * Math.cos(ang) - oy * Math.sin(ang),
                    y: a.hand.y + ox * Math.sin(ang) + oy * Math.cos(ang),
                  };
                };
                let centre = place(to);
                const from = ps.handoff ? anchor(ps.handoff.from) : undefined;
                if (ps.handoff && from) {
                  const a = place(from);
                  const u = ps.handoff.t;
                  centre = { x: a.x + (centre.x - a.x) * u, y: a.y + (centre.y - a.y) * u - Math.sin(Math.PI * u) * 60 };
                }
                screenCenterOverride = centre;
                rotation = (holdable.angle ?? 0) * to.dir;
                flip = to.dir < 0;
              }
            }

            return (
              <Prop
                key={`${prop.name}-${index}`}
                name={prop.name}
                x={ps.x + (ps.shake?.x ?? 0) / LAYOUT.width}
                y={ps.y + (ps.shake?.y ?? 0) / LAYOUT.height}
                hero={prop.hero}
                size={prop.size}
                rotation={rotation}
                enter={prop.enter}
                delay={prop.delay}
                color={prop.color}
                placement={ps.placement}
                screenCenterOverride={screenCenterOverride}
                stackOffsetPx={stackOffsets[index]}
                shudder={Boolean(scene.gag) && Boolean(m?.shudderOnGag)}
                state={ps.state}
                fromState={ps.fromState}
                stateFrame={ps.stateStartMs !== undefined ? toSceneFrame(ps.stateStartMs) : undefined}
                travelPx={ps.travelPx}
                flip={flip}
                sizeFactor={sizeFactor}
              />
            );
          })}

          {sceneChars.map((character, index) => (
            <Stickman
              key={character.id ?? index}
              {...rigs[index]}
              color={character.color ? COLORS[character.color] : onNight ? COLORS.paper : COLORS.ink}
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
          <ActionFx trails={trails} bursts={bursts} width={LAYOUT.width} height={LAYOUT.height} />
          </AbsoluteFill>
          <WhipStreaks speed={whipSpeed(scene, sceneMs)} width={LAYOUT.width} height={LAYOUT.height} seed={sceneIndex} />

          {/* HUD SPACE: locked safely inside top/left/right UI margins (immune to camera zoom) */}
          {/* Callouts: the arrow tip follows the world-space target through the camera; the label stays in screen space. */}
          {scene.callouts?.map((callout, index) => (
            <Callout
              key={`${callout.text}-${index}`}
              text={callout.text}
              target={projectPoint(cam, { x: callout.targetX * LAYOUT.width, y: callout.targetY * LAYOUT.height })}
              labelX={callout.labelX}
              labelY={callout.labelY}
              color={callout.color}
              delay={callout.atMs !== undefined ? toSceneFrame(callout.atMs) : 3}
              step={scene.composition === "diagramBoard" && (scene.callouts?.length ?? 0) > 1 ? index + 1 : undefined}
            />
          ))}
          <CompositionHud
            composition={scene.composition}
            panels={scene.panels}
            years={timelineYears}
            currentYear={yearStamp?.year ?? previousYear ?? undefined}
          />
          {/* Chapter card (V8): converted scenes carry a beat; headline + year as one transient card. */}
          {useChapterCard && (scene.text?.length || yearStamp) ? (
            <ChapterCard
              lines={scene.text ?? []}
              accent={accent}
              year={yearStamp ? { year: yearStamp.year, kind: yearStamp.kind, from: previousYear } : undefined}
              lang={script.lang}
              onNight={onNight}
              sceneFrames={sceneFrames}
            />
          ) : null}
          {!useChapterCard && yearStamp && (
            <YearStamp year={yearStamp.year} kind={yearStamp.kind} from={previousYear} lang={script.lang} />
          )}

          {!useChapterCard && scene.text && scene.text.length > 0 && (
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
          .filter((p) => (p.delay ?? 0) >= 3 && !PROP_META[p.name as PropName]?.tether && p.enter !== "none")
          .slice(0, 2);
        const hasDragGag =
          Boolean(scene.gag) &&
          (scene.props?.some((p) => PROP_META[p.name as PropName]?.tether) ?? false) &&
          (scene.props?.some((p) => PROP_META[p.name as PropName]?.pullable) ?? false);

        const gagSfx = expandGag(scene).sfx;

        return (
          <React.Fragment key={`sfx-${scene.id}`}>
            {gagSfx.map((s, k) => (
              <Sequence key={`gag-${k}`} from={startFrame + msToFrames(s.atMs, fps)} durationInFrames={16}>
                <Audio src={staticFile(s.file)} volume={s.volume} />
              </Sequence>
            ))}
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
            {/* V17 / V13: mechanism clicks and contacts, whip pans, snap zooms. */}
            {(scene.actions ?? []).flatMap((a, k) => {
              if (a.do !== "state" || a.prop === undefined || !a.state) return [];
              const prop = typeof a.prop === "number" ? scene.props?.[a.prop] : scene.props?.find((p) => p.name === String(a.prop).split("#")[0]);
              const meta = prop ? PROP_META[prop.name as PropName] : undefined;
              const contact = meta?.contacts?.[a.state as keyof NonNullable<typeof meta.contacts>];
              const at = startFrame + msToFrames(a.atMs, fps);
              return [
                <Sequence key={`click-${k}`} from={at} durationInFrames={10}>
                  <Audio src={staticFile("music/sfx-tick.wav")} volume={0.16} />
                </Sequence>,
                ...(contact
                  ? [
                      <Sequence key={`contact-${k}`} from={at + contact.frame} durationInFrames={10}>
                        <Audio src={staticFile("music/sfx-thud.wav")} volume={0.2} />
                      </Sequence>,
                    ]
                  : []),
              ];
            })}
            {scene.camera === "whipTo" && (
              <Sequence from={startFrame + msToFrames(scene.cameraAtMs ?? 0, fps)} durationInFrames={12}>
                <Audio src={staticFile("music/sfx-whoosh.wav")} volume={0.16} />
              </Sequence>
            )}
            {scene.camera === "snapZoom" && (
              <Sequence from={startFrame + msToFrames(scene.cameraAtMs ?? 0, fps)} durationInFrames={8}>
                <Audio src={staticFile("music/sfx-pop.wav")} volume={0.14} />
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
        <Caption captions={captions} offsetMs={script.captionsOffsetMs ?? 0} y={HUD.captionTop} />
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
