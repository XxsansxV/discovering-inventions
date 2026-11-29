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
import { Caption, type CaptionToken } from "./components/Caption/Caption";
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
import { Stickman } from "./components/Stickman";
import { YearStamp } from "./components/YearStamp/YearStamp";
import { Prop } from "./props";
import {
  msToFrames,
  resolveAssetPath,
  validateScript,
  type Script,
  type ScriptScene,
  type VideoProps,
} from "./script";
import { CARD_SHADOW, COLORS, FONTS, LAYOUT, SPRINGS, TONES, type ColorName } from "./theme";

const useCaptions = (script: Script): CaptionToken[] | null => {
  const [captions, setCaptions] = useState<CaptionToken[] | null>(null);
  const [handle] = useState(() => delayRender(`captions:${script.id}`));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!script.captionsFile) return [];
      try {
        const response = await fetch(
          staticFile(resolveAssetPath(script.id, script.captionsFile)),
        );
        if (!response.ok) return [];
        const data = await response.json();
        if (Array.isArray(data)) return data as CaptionToken[];
        if (Array.isArray(data?.tokens)) return data.tokens as CaptionToken[];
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
  }, [handle, script.captionsFile, script.id]);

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
  const fontSize = Math.min(maxFont, Math.max(40, (isHook ? 1280 : 1220) / Math.max(9, line.length)));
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
          lineHeight: 1.06,
          letterSpacing: -1.1,
          color: onNight ? COLORS.paper : COLORS.ink,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 12,
          rowGap: 2,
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

const SceneRenderer: React.FC<{
  scene: ScriptScene;
  script: Script;
  sceneIndex: number;
  enterTransition: TransitionName;
  sceneFrames: number;
  previousYear?: number;
  sameHeadlineAsPrev: boolean;
  captions: CaptionToken[] | null;
  sceneStartMs: number;
}> = ({
  scene,
  script,
  sceneIndex,
  enterTransition,
  sceneFrames,
  previousYear,
  sameHeadlineAsPrev,
  captions,
  sceneStartMs,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const onNight = scene.background === "space";
  const camera = scene.camera ?? "pushIn";
  const hasYearStamp = scene.yearStamp !== null && scene.yearStamp !== undefined;
  const isHook = sceneIndex === 0;
  const accent: ColorName = scene.accent ?? "amber";

  const cameraProgress = interpolate(frame, [0, Math.max(1, sceneFrames)], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Smooth world-space camera move (HUD typography stays rock-solid inside safe zones!)
  const cameraTransform =
    camera === "pushIn"
      ? `scale(${1 + 0.065 * cameraProgress})`
      : camera === "pullOut"
        ? `scale(${1.065 - 0.065 * cameraProgress})`
        : camera === "pan"
          ? `translateX(${-1.6 + 3.2 * cameraProgress}%) scale(1.04)`
          : "scale(1)";

  // Parallax driver (-1..1) fed to 3-plane backgrounds
  const parallax =
    camera === "pan"
      ? -1 + 2 * cameraProgress
      : camera === "pushIn"
        ? -0.35 + 0.7 * cameraProgress
        : camera === "pullOut"
          ? 0.35 - 0.7 * cameraProgress
          : 0;

  // Voice activity at this exact frame for subtle speaking cadence on lead character
  const globalTimeMs = sceneStartMs + (frame / fps) * 1000;
  const isSpeaking =
    captions?.some(
      (token) => globalTimeMs >= token.startMs - 40 && globalTimeMs <= token.endMs + 40,
    ) ?? false;

  // Smart focal anchors for FX so bursts, sparkles, eureka & dust hit real scene targets
  const leadChar =
    scene.characters?.find((c) => c.id === "host") ??
    scene.characters?.find((c) => !c.faceless) ??
    scene.characters?.[0];
  const bulbProp = scene.props?.find((p) => p.name === "lightbulb");
  const primaryProp = bulbProp ?? scene.props?.[0];

  const focalX = bulbProp
    ? bulbProp.x
    : primaryProp
      ? primaryProp.x
      : leadChar
        ? leadChar.x
        : 0.5;
  const focalY = bulbProp
    ? bulbProp.y
    : primaryProp
      ? primaryProp.y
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
        {/* WORLD SPACE: parallax backgrounds, archival photos, props, characters, world FX */}
        <AbsoluteFill
          style={{
            transform: cameraTransform,
            transformOrigin: "50% 56%",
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

          {scene.props?.map((prop, index) => (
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
              shudder={Boolean(scene.gag) && (prop.name === "crate" || prop.name === "sack")}
            />
          ))}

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
                pose={character.pose ?? "idle"}
                fromPose={character.fromPose ?? "idle"}
                face={character.face ?? "neutral"}
                x={character.x}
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
                speaking={isLead && isSpeaking}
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
        {hasYearStamp && <YearStamp year={scene.yearStamp!} from={previousYear} />}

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
        const enterTransition =
          index === 0 ? "cut" : script.scenes[index - 1].transitionOut ?? "cut";
        const fx = scene.fx ?? [];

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
          </React.Fragment>
        );
      })}
    </>
  );
};

export const VideoComposition: React.FC<VideoProps> = ({ script }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const captions = useCaptions(script);

  const previousYears: Array<number | undefined> = [];
  let lastYear: number | undefined = undefined;
  for (const scene of script.scenes) {
    previousYears.push(lastYear);
    if (scene.yearStamp !== null && scene.yearStamp !== undefined) {
      lastYear = scene.yearStamp;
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
              sceneFrames={isLast ? seqDuration : sceneFrames}
              previousYear={previousYears[index]}
              sameHeadlineAsPrev={sameHeadlineAsPrev}
              captions={captions}
              sceneStartMs={scene.startMs}
            />
          </Sequence>
        );
      })}

      {captions && <Caption captions={captions} />}

      {script.voiceFile && (
        <Audio src={staticFile(resolveAssetPath(script.id, script.voiceFile))} />
      )}
      <MusicTrack script={script} captions={captions} />
      <SfxLayer script={script} />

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

  return {
    durationInFrames: Math.max(1, Math.ceil((seconds + 0.5) * fps)),
    fps,
    width: LAYOUT.width,
    height: LAYOUT.height,
  };
};
