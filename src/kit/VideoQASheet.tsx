/**
 * QA storyboard (REFACTOR_NOTES W12): one filmstrip row per scene (start · beat · end) with the
 * scene's facts and every issue next to it, plus a hook row and a loop row (last frame beside
 * frame 0). `showBoxes` draws the layout lint's boxes on each frame.
 */
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence } from "remotion";
import { useCaptions, VideoComposition } from "../VideoComposition";
import { msToFrames, type Script, type VideoProps } from "../script";
import { COLORS, FONTS, LAYOUT, TONES } from "../theme";
import { captionSlot, HUD } from "../layout/stage";
import { auditScript } from "../schema";
import { lintScene, readabilityIssues, sceneBoxesAt, type LintItem } from "../layout/lint";

export type VideoQASheetProps = VideoProps & {
  showSafeZones?: boolean;
  showBoxes?: boolean;
};

type Scene = Script["scenes"][number];
type Frame = { label: string; frame: number; scene?: Scene };
type Row = { key: string; title: string; meta: string[]; issues: string[]; frames: Frame[]; tone: "pass" | "warn" | "note" };

const TILE_W = 300;
const TILE_H = Math.round((TILE_W * LAYOUT.height) / LAYOUT.width); // 533
const SCALE = TILE_W / LAYOUT.width;
const GAP = 16;
const PAD = 48;
const HEADER_H = 150;
const ROW_GAP = 40;
const INFO_W = 580;
const STRIP_W = 3 * TILE_W + 2 * GAP;
const SHEET_W = PAD * 2 + STRIP_W + 28 + INFO_W;

/** The moment worth seeing in a scene: just after its first beat (action, gag, callout step). */
const beatMs = (scene: Scene): { ms: number; why: string } => {
  const dur = scene.endMs - scene.startMs;
  const beats: Array<[number, string]> = [];
  for (const a of scene.actions ?? []) beats.push([a.atMs, a.do]);
  if (scene.gag && typeof scene.gag === "object") beats.push([scene.gag.atMs ?? dur * 0.35, `gag ${scene.gag.type}`]);
  for (const c of scene.callouts ?? []) if (c.atMs !== undefined) beats.push([c.atMs, "callout step"]);
  beats.sort((a, b) => a[0] - b[0]);
  const first = beats.find(([ms]) => ms > 150 && ms < dur - 300);
  if (!first) return { ms: dur / 2, why: "mid" };
  return { ms: Math.min(dur - 120, first[0] + 450), why: first[1] };
};

const buildRows = (script: Script, fps: number): { rows: Row[]; totalFrames: number } => {
  const lastEndMs = script.scenes[script.scenes.length - 1]?.endMs ?? 1000;
  const totalFrames = Math.max(30, Math.ceil((lastEndMs / 1000 + 0.5) * fps));
  const audit = auditScript(script);
  const issuesFor = (id: string) => audit.issues.filter((i) => i.path.startsWith(`scenes[${id}]`)).map((i) => `${i.level}: ${i.message}`);
  const rows: Row[] = [];
  const first = script.scenes[0];
  if (first) {
    rows.push({
      key: "hook",
      title: "HOOK",
      meta: ["frame 0 is the thumbnail and the loop target", "f12 is the first beat a scroller sees"],
      issues: [],
      frames: [
        { label: "f0", frame: 0, scene: first },
        { label: "f12", frame: 12, scene: first },
        { label: "f30", frame: Math.min(30, msToFrames(first.endMs, fps) - 1), scene: first },
      ],
      tone: "note",
    });
  }
  for (const scene of script.scenes) {
    const s = msToFrames(scene.startMs, fps);
    const e = msToFrames(scene.endMs, fps);
    const beat = beatMs(scene);
    const issues = [
      ...issuesFor(scene.id),
      ...lintScene(scene as never).map((i) => `layout: ${i.message} by ${i.px} px`),
      ...readabilityIssues(scene as never).map((m) => `read: ${m}`),
    ];
    const tags = [
      scene.composition,
      scene.shot && scene.shot !== "wide" ? scene.shot : undefined,
      scene.camera,
      scene.transitionOut && scene.transitionOut !== "cut" ? `→ ${scene.transitionOut}` : undefined,
      scene.gag ? (typeof scene.gag === "object" ? `gag ${scene.gag.type}` : "gag (free text)") : undefined,
    ].filter(Boolean);
    rows.push({
      key: scene.id,
      title: `${scene.id} · ${(scene.startMs / 1000).toFixed(2)}–${(scene.endMs / 1000).toFixed(2)}s · ${((scene.endMs - scene.startMs) / 1000).toFixed(1)}s`,
      meta: [
        `${scene.background} · ${tags.join(" · ")}`,
        `“${scene.narration ?? ""}”`,
        ...(scene.actions?.length ? [`beats: ${scene.actions.map((a) => `${a.do}@${(a.atMs / 1000).toFixed(1)}s`).join(", ")}`] : []),
      ],
      issues,
      frames: [
        { label: "start", frame: Math.min(e - 1, s + 6), scene },
        { label: `beat (${beat.why})`, frame: Math.min(e - 1, s + msToFrames(beat.ms, fps)), scene },
        { label: "end", frame: Math.max(s, e - 2), scene },
      ],
      tone: issues.some((i) => !i.startsWith("read:")) ? "warn" : issues.length ? "note" : "pass",
    });
  }
  const last = script.scenes[script.scenes.length - 1];
  if (last) {
    rows.push({
      key: "loop",
      title: "LOOP",
      meta: ["the last frame should cut cleanly back to frame 0 (V14)"],
      issues: [],
      frames: [
        { label: `last f${totalFrames - 1}`, frame: totalFrames - 1, scene: last },
        { label: "f0", frame: 0, scene: first },
      ],
      tone: "note",
    });
  }
  return { rows, totalFrames };
};

const rowHeight = (row: Row) => Math.max(TILE_H + 30, 70 + row.meta.length * 26 + row.issues.length * 24);

export const calculateQASheetMetadata: CalculateMetadataFunction<VideoQASheetProps> = async ({ props }) => {
  const { rows } = buildRows(props.script, LAYOUT.fps);
  const height = HEADER_H + rows.reduce((h, r) => h + rowHeight(r) + ROW_GAP, 0) + 20;
  return { durationInFrames: 1, fps: LAYOUT.fps, width: SHEET_W, height };
};

const BOX_COLOR: Record<LintItem["kind"], string> = {
  character: "rgba(42,157,143,0.95)",
  prop: "rgba(231,111,81,0.95)",
  image: "rgba(31,42,68,0.9)",
  label: "rgba(242,169,59,1)",
};

const SafeZones: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "10%", borderBottom: "1.5px dashed rgba(231,111,81,0.65)", backgroundColor: "rgba(231,111,81,0.06)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "20%", borderTop: "1.5px dashed rgba(231,111,81,0.65)", backgroundColor: "rgba(231,111,81,0.06)" }} />
    <div
      style={{
        position: "absolute",
        left: `${(captionSlot().x0 / LAYOUT.width) * 100}%`,
        right: `${100 - (captionSlot().x1 / LAYOUT.width) * 100}%`,
        top: `${(captionSlot().y0 / LAYOUT.height) * 100}%`,
        height: `${((captionSlot().y1 - captionSlot().y0) / LAYOUT.height) * 100}%`,
        border: "1.5px dashed rgba(42,157,143,0.7)",
      }}
    />
    <div style={{ position: "absolute", left: 0, right: 0, top: `${HUD.stageTop * 100}%`, borderTop: "1.5px dotted rgba(42,157,143,0.6)" }} />
    <div style={{ position: "absolute", right: 0, top: "10%", bottom: "20%", width: "15%", borderLeft: "1.5px dashed rgba(231,111,81,0.65)", backgroundColor: "rgba(231,111,81,0.05)" }} />
  </div>
);

const Boxes: React.FC<{ items: LintItem[] }> = ({ items }) => (
  <svg width={TILE_W} height={TILE_H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {items.map((it, i) => (
      <g key={i}>
        <rect
          x={it.box.x0 * SCALE}
          y={it.box.y0 * SCALE}
          width={(it.box.x1 - it.box.x0) * SCALE}
          height={(it.box.y1 - it.box.y0) * SCALE}
          fill="none"
          stroke={BOX_COLOR[it.kind]}
          strokeWidth={1.6}
          strokeDasharray={it.kind === "label" ? "4 3" : undefined}
        />
        <text x={it.box.x0 * SCALE + 2} y={it.box.y0 * SCALE + 9} fontSize={8.5} fontFamily="monospace" fill={BOX_COLOR[it.kind]}>
          {it.label.replace(/^prop /, "").slice(0, 18)}
        </text>
      </g>
    ))}
  </svg>
);

const TONE_BG: Record<Row["tone"], string> = { pass: TONES.tealSoft, warn: TONES.coralSoft, note: TONES.amberSoft };

export const VideoQASheet: React.FC<VideoQASheetProps> = ({ script, showSafeZones = true, showBoxes = false }) => {
  const fps = LAYOUT.fps;
  const captions = useCaptions(script);
  const { rows, totalFrames } = buildRows(script, fps);
  const warnRows = rows.filter((r) => r.tone === "warn").length;
  let y = HEADER_H;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: PAD, right: PAD, top: 28, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ width: 64, height: 7, borderRadius: 4, backgroundColor: COLORS.amber, marginBottom: 10 }} />
          <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 42, lineHeight: 1.04, letterSpacing: -1, color: COLORS.ink }}>
            QA FILMSTRIP · {script.id}
          </div>
          <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 19, color: TONES.inkSoft, marginTop: 6, maxWidth: SHEET_W - 2 * PAD - 360 }}>
            {script.title} · {script.scenes.length} scenes · {(totalFrames / fps).toFixed(1)}s
            {showSafeZones ? " · coral = platform UI · teal = caption slot / stage top" : ""}
            {showBoxes ? " · boxes: teal character, coral prop, navy image, amber label" : ""}
          </div>
        </div>
        <div
          style={{
            backgroundColor: warnRows === 0 ? TONES.tealSoft : TONES.coralSoft,
            border: `3px solid ${COLORS.ink}`,
            borderRadius: 12,
            padding: "8px 16px",
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 18,
            color: COLORS.ink,
            boxShadow: "4px 4px 0px rgba(43,43,51,0.85)",
          }}
        >
          {warnRows === 0 ? "PASS · 0 SCENES WITH ISSUES" : `${warnRows} SCENE(S) WITH ISSUES`}
        </div>
      </div>

      {rows.map((row) => {
        const top = y;
        const h = rowHeight(row);
        y += h + ROW_GAP;
        return (
          <div key={row.key}>
            {row.frames.map((f, k) => {
              const left = PAD + k * (TILE_W + GAP);
              const sceneMs = f.scene ? (f.frame / fps) * 1000 - f.scene.startMs : 0;
              return (
                <div key={k}>
                  <div
                    style={{
                      position: "absolute",
                      left,
                      top,
                      width: TILE_W,
                      height: TILE_H,
                      borderRadius: 12,
                      border: `3px solid ${COLORS.ink}`,
                      overflow: "hidden",
                      backgroundColor: COLORS.paper,
                    }}
                  >
                    <div style={{ position: "absolute", left: 0, top: 0, width: LAYOUT.width, height: LAYOUT.height, transform: `scale(${SCALE})`, transformOrigin: "top left" }}>
                      <Sequence from={-f.frame} width={LAYOUT.width} height={LAYOUT.height} durationInFrames={totalFrames} layout="none">
                        <VideoComposition script={script} mute preloadedCaptions={captions} />
                      </Sequence>
                    </div>
                    {showSafeZones && <SafeZones />}
                    {showBoxes && f.scene && <Boxes items={sceneBoxesAt(f.scene as never, sceneMs)} />}
                  </div>
                  <div style={{ position: "absolute", left, top: top + TILE_H + 4, width: TILE_W, fontFamily: FONTS.body, fontWeight: 700, fontSize: 14, color: TONES.inkSoft }}>
                    {f.label} · f{f.frame}
                  </div>
                </div>
              );
            })}
            <div
              style={{
                position: "absolute",
                left: PAD + STRIP_W + 28,
                top,
                width: INFO_W,
                minHeight: TILE_H,
                borderRadius: 14,
                border: `3px solid ${COLORS.ink}`,
                backgroundColor: TONE_BG[row.tone],
                padding: "14px 18px",
                boxSizing: "border-box",
              }}
            >
              <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 24, color: COLORS.ink, marginBottom: 8 }}>{row.title}</div>
              {row.meta.map((m, i) => (
                <div key={i} style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 17, lineHeight: 1.3, color: COLORS.ink, marginBottom: 4 }}>
                  {m}
                </div>
              ))}
              {row.issues.length === 0 && row.tone === "pass" && (
                <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 17, color: COLORS.teal, marginTop: 8 }}>✓ no issues</div>
              )}
              {row.issues.map((m, i) => (
                <div key={i} style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 15.5, lineHeight: 1.3, color: m.startsWith("read:") ? TONES.inkSoft : "#9b3b22", marginTop: 4 }}>
                  • {m}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
