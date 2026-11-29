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
import { Caption, type CaptionToken } from "./components/Caption/Caption";
import { Background } from "./components/Backgrounds";
import { Callout } from "./components/Callout/Callout";
import { FlatPerson, type FlatFaceName, type FlatPoseName } from "./components/FlatPerson";
import { FXLayer, PaperGrain } from "./components/FX";
import { ImageFrame } from "./components/ImageFrame/ImageFrame";
import { SceneTransition, transitionDuration } from "./components/SceneTransition/SceneTransition";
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
import { COLORS, FONTS, LAYOUT, SHADOW, SPRINGS } from "./theme";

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

const KeyLine: React.FC<{ line: string; index: number; onNight: boolean }> = ({
  line,
  index,
  onNight,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: frame - 2 - index * 4,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 10,
  });
  const clamped = Math.min(1.1, Math.max(0, p));
  const fontSize = Math.min(80, Math.max(46, 1300 / Math.max(8, line.length)));

  return (
    <div
      style={{
        transform: `scale(${0.9 + 0.1 * clamped})`,
        textAlign: "center",
        maxWidth: "100%",
        backgroundColor: onNight ? "rgba(31, 42, 68, 0.88)" : "rgba(246, 239, 227, 0.94)",
        borderRadius: 18,
        padding: "10px 26px 14px",
        boxShadow: SHADOW,
        border: onNight
          ? "3px solid rgba(246, 239, 227, 0.16)"
          : "3px solid rgba(43, 43, 51, 0.1)",
      }}
    >
      <div
        style={{
          fontFamily: FONTS.display,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.04,
          letterSpacing: -1.2,
          color: onNight ? COLORS.paper : COLORS.ink,
        }}
      >
        {line}
      </div>
      <div
        style={{
          height: 8,
          marginTop: 6,
          backgroundColor: COLORS.amber,
          borderRadius: 4,
          transform: `scaleX(${Math.min(1, clamped)})`,
          transformOrigin: "left center",
        }}
      />
    </div>
  );
};

const KeyText: React.FC<{ lines: string[]; onNight: boolean; hasYearStamp: boolean }> = ({
  lines,
  onNight,
  hasYearStamp,
}) => {
  const { width, height } = useVideoConfig();
  const padLeft = Math.round(width * LAYOUT.safe.left) + 20;
  const padRight = Math.round(width * LAYOUT.safe.right) + 16;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: height * (hasYearStamp ? 0.24 : 0.135),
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
          <KeyLine key={`${line}-${index}`} line={line} index={index} onNight={onNight} />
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
  enterTransition: "cut" | "slide" | "whipWipe" | "paperTear" | "iris";
  sceneFrames: number;
  previousYear?: number;
}> = ({ scene, script, enterTransition, sceneFrames, previousYear }) => {
  const frame = useCurrentFrame();
  const onNight = scene.background === "space";
  const camera = scene.camera ?? "pushIn";
  const hasYearStamp = scene.yearStamp !== null && scene.yearStamp !== undefined;

  const cameraProgress = interpolate(frame, [0, Math.max(1, sceneFrames)], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const cameraTransform =
    camera === "pushIn"
      ? `scale(${1 + 0.08 * cameraProgress})`
      : camera === "pullOut"
        ? `scale(${1.08 - 0.08 * cameraProgress})`
        : camera === "pan"
          ? `translateX(${-2 + 4 * cameraProgress}%) scale(1.05)`
          : "scale(1)";

  const hasEureka = scene.fx?.includes("eureka") ?? false;
  const eurekaBackdropOpacity = hasEureka
    ? interpolate(frame, [0, 4, 22], [0, 0.52, 0], {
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
        <AbsoluteFill
          style={{
            transform: cameraTransform,
            transformOrigin: "50% 50%",
            overflow: "hidden",
          }}
        >
          <Background name={scene.background} accent={scene.accent} />
          {hasEureka && !onNight && (
            <AbsoluteFill
              style={{
                backgroundColor: COLORS.night,
                opacity: eurekaBackdropOpacity,
                pointerEvents: "none",
              }}
            />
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
            />
          ))}

          {scene.characters?.map((character, index) =>
            character.type === "flatPerson" ? (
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
                delay={character.delay ?? 2}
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
                delay={character.delay ?? 2}
                seed={character.id ?? `character-${index}`}
                faceless={character.faceless}
              />
            ),
          )}

          {scene.text && scene.text.length > 0 && (
            <KeyText lines={scene.text} onNight={onNight} hasYearStamp={hasYearStamp} />
          )}

          {hasYearStamp && (
            <YearStamp year={scene.yearStamp!} from={previousYear} />
          )}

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

          <FXLayer items={scene.fx ?? []} eurekaBackdrop={false} />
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
        const enterTransition =
          index === 0 ? "cut" : script.scenes[index - 1].transitionOut ?? "cut";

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
              enterTransition={enterTransition}
              sceneFrames={isLast ? seqDuration : sceneFrames}
              previousYear={previousYears[index]}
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
