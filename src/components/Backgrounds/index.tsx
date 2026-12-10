import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TONES, type ColorName } from "../../theme";

import { BACKGROUND_NAMES, type BackgroundName, type TimeOfDay, type Weather } from "../../catalog";

export { BACKGROUND_NAMES };
export type { BackgroundName };

export type BackgroundProps = {
  accent?: ColorName;
  /** -1..1 horizontal/depth parallax factor driven by scene camera move. */
  parallax?: number;
  /** Rain hides the sun on outdoor sets. */
  weather?: Weather;
};

/** Sets open to the sky: rain falls here; indoors it only greys the light. */
const OUTDOOR = new Set<BackgroundName>(["street", "field", "sea", "ancient", "space", "hanCourt"]);

const softAccent = (accent: ColorName): string => {
  if (accent === "teal") return TONES.tealSoft;
  if (accent === "coral") return TONES.coralSoft;
  return TONES.amberSoft;
};

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    viewBox="0 0 1080 1920"
    width="100%"
    height="100%"
    preserveAspectRatio="xMidYMid slice"
    style={{ position: "absolute", inset: 0 }}
  >
    {children}
  </svg>
);

const Cloud: React.FC<{ x: number; y: number; scale?: number; opacity?: number }> = ({
  x,
  y,
  scale = 1,
  opacity = 0.75,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    <path
      d="M -66 12 Q -70 -16 -42 -20 Q -34 -50 -4 -44 Q 16 -62 42 -42 Q 72 -44 70 -14 Q 88 2 66 12 Z"
      fill={TONES.paperLight}
      stroke={TONES.inkFaint}
      strokeWidth={3}
      strokeLinejoin="round"
    />
  </g>
);

/** Calm, grounded interior floor aligned with groundY = 0.735 (y = 1411). */
const InteriorStage: React.FC<{
  parallax: number;
  wallTint?: string;
}> = ({ parallax, wallTint = TONES.paperWarm }) => (
  <>
    {/* Subtle lower wall wainscot */}
    <rect x={-60} y={1090} width={1200} height={268} fill={wallTint} opacity={0.55} />
    <line x1={-60} y1={1090} x2={1140} y2={1090} stroke={TONES.inkFaint} strokeWidth={3} />
    {/* Floor plane */}
    <g transform={`translate(${parallax * 26} 0)`}>
      <rect x={-120} y={1358} width={1320} height={600} fill={TONES.paperDeep} opacity={0.58} />
      <line x1={-120} y1={1358} x2={1200} y2={1358} stroke={TONES.inkSoft} strokeWidth={4} opacity={0.65} />
      <line x1={-120} y1={1445} x2={1200} y2={1445} stroke={TONES.inkFaint} strokeWidth={2.5} opacity={0.55} />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M ${i * 165 - 120} 1358 L ${i * 165 - 210} 1940`}
          stroke={TONES.inkFaint}
          strokeWidth={2.5}
          opacity={0.45}
        />
      ))}
    </g>
  </>
);

const Workshop: React.FC<BackgroundProps> = ({ accent = "amber", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Far wall subtle vertical paneling */}
        <g transform={`translate(${parallax * 8} 0)`}>
          {Array.from({ length: 8 }, (_, i) => (
            <line
              key={i}
              x1={90 + i * 145}
              y1={0}
              x2={90 + i * 145}
              y2={1358}
              stroke={TONES.paperWarm}
              strokeWidth={3}
            />
          ))}
        </g>

        <InteriorStage parallax={parallax} />

        {/* Soft sunlit window + diagonal light shaft (far/mid) */}
        <g transform={`translate(${parallax * 14} 0)`}>
          {/* Diagonal flat sunbeam */}
          <polygon
            points="710,740 995,740 610,1358 250,1358"
            fill={tint}
            opacity={0.34}
          />
          {/* Floating gentle dust motes inside the sunbeam */}
          {[
            { bx: 680, by: 880, r: 4.5, ph: 0 },
            { bx: 560, by: 1010, r: 3.5, ph: 1.7 },
            { bx: 750, by: 960, r: 3, ph: 3.1 },
            { bx: 480, by: 940, r: 4, ph: 4.4 },
          ].map((m, i) => (
            <circle
              key={i}
              cx={m.bx + Math.sin(t * 0.6 + m.ph) * 14}
              cy={m.by + Math.cos(t * 0.45 + m.ph) * 18}
              r={m.r}
              fill={TONES.paperLight}
              opacity={0.75}
            />
          ))}

          {/* Window frame (below the text band) */}
          <g transform="translate(0 456)">
          <rect
            x={710}
            y={270}
            width={285}
            height={310}
            rx={10}
            fill={TONES.paperLight}
            stroke={TONES.inkSoft}
            strokeWidth={4}
          />
          <circle cx={878} cy={365} r={40} fill={tint} />
          <line x1={710} y1={425} x2={995} y2={425} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.45} />
          <line x1={852} y1={270} x2={852} y2={580} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.45} />
          <rect x={696} y={580} width={313} height={14} rx={5} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />
          </g>
        </g>

        {/* Midground pegboard & shelf (soft ink so foreground characters pop) */}
        <g transform={`translate(${parallax * 18} 0)`}>
          <g transform="translate(0 450)">
          <rect
            x={64}
            y={310}
            width={365}
            height={300}
            rx={12}
            fill={TONES.paperWarm}
            stroke={TONES.inkSoft}
            strokeWidth={3.5}
          />
          {Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 7 }, (_, col) => (
              <circle
                key={`${row}-${col}`}
                cx={102 + col * 48}
                cy={346 + row * 54}
                r={2.8}
                fill={TONES.inkFaint}
                opacity={0.75}
              />
            )),
          )}

          {/* Muted hanging tools */}
          <g stroke={TONES.inkSoft} strokeWidth={3.8} strokeLinecap="round" fill={TONES.paperLight} opacity={0.78}>
            <path d="M 134 388 L 154 472" fill="none" />
            <rect x={112} y={376} width={52} height={18} rx={4} />
            <path d="M 226 376 Q 210 398 226 416 L 240 402 L 234 384 Z" />
            <path d="M 226 416 L 250 472" fill="none" />
            <path d="M 320 368 L 320 472" fill="none" />
            <path d="M 320 368 L 352 380 L 352 400 L 320 388 Z" />
          </g>
          </g>

          {/* Craft jars on the window sill */}
          <g transform="translate(20 324)">
          <rect x={704} y={668} width={50} height={58} rx={6} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3} />
          <rect x={708} y={692} width={42} height={30} rx={3} fill={accentColor} opacity={0.55} />
          <rect x={782} y={644} width={44} height={82} rx={7} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3} />
          <rect x={786} y={684} width={36} height={38} rx={4} fill={COLORS.teal} opacity={0.45} />
          <circle cx={886} cy={692} r={30} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3} />
          <path d="M 886 672 L 886 692 L 900 698" fill="none" stroke={TONES.inkSoft} strokeWidth={3} strokeLinecap="round" />
          </g>

          {/* Recessed side worktable on far left (never cuts across center stage!) */}
          <rect x={44} y={1204} width={250} height={22} rx={6} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <rect x={68} y={1226} width={202} height={132} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3} />
          <line x1={68} y1={1286} x2={270} y2={1286} stroke={TONES.inkFaint} strokeWidth={2.5} />
          {/* Small table lantern/vise */}
          <rect x={110} y={1172} width={54} height={32} rx={4} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3} />
          <circle cx={137} cy={1156} r={9} fill={accentColor} opacity={0.8} />
        </g>

        {/* Hanging work lamp at top edge */}
        <g transform={`translate(${parallax * 22} 0) rotate(${Math.sin(t * 0.9) * 1.8} 540 0)`}>
          <line x1={540} y1={-10} x2={540} y2={82} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <path
            d="M 492 82 L 588 82 L 570 138 L 510 138 Z"
            fill={TONES.paperWarm}
            stroke={TONES.inkSoft}
            strokeWidth={3.8}
            strokeLinejoin="round"
          />
          <circle cx={540} cy={138} r={14} fill={accentColor} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Street: React.FC<BackgroundProps> = ({ accent = "teal", parallax = 0, weather = "clear" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);

  const softWindows = (x: number, y: number, cols: number, rows: number, seedOffset: number) =>
    Array.from({ length: cols * rows }, (_, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const lit = (index + seedOffset) % 6 === 0;
      return (
        <rect
          key={`${x}-${y}-${index}`}
          x={x + col * 58}
          y={y + row * 72}
          width={34}
          height={44}
          rx={5}
          fill={lit ? tint : TONES.paperLight}
          stroke={TONES.inkFaint}
          strokeWidth={2.5}
        />
      );
    });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Warm sky tint */}
        <rect x={0} y={0} width={1080} height={1358} fill={TONES.paperLight} opacity={0.5} />

        {/* Far clouds + distant pale silhouette skyline */}
        <g transform={`translate(${parallax * 10} 0)`}>
          {weather !== "rain" && <circle cx={880} cy={150} r={64} fill={TONES.amberSoft} />}
          <Cloud x={215 + Math.sin(t * 0.18) * 14} y={295} scale={1.0} opacity={0.85} />
          <Cloud x={685 + Math.sin(t * 0.14 + 2) * 16} y={210} scale={0.78} opacity={0.7} />

          {/* Far silhouette buildings (no strokes, pure depth!) */}
          <rect x={-40} y={640} width={220} height={720} rx={8} fill={TONES.paperWarm} opacity={0.6} />
          <rect x={240} y={560} width={250} height={800} rx={8} fill={TONES.paperWarm} opacity={0.5} />
          <rect x={570} y={620} width={280} height={740} rx={8} fill={TONES.paperWarm} opacity={0.55} />
          <rect x={890} y={590} width={230} height={770} rx={8} fill={TONES.paperWarm} opacity={0.6} />
        </g>

        {/* Midground muted townhouses — low-contrast strokes so stickman pops 100%! */}
        <g transform={`translate(${parallax * 20} 0)`}>
          <rect x={16} y={820} width={236} height={540} rx={6} fill={TONES.paperWarm} stroke={TONES.inkFaint} strokeWidth={3.5} />
          {softWindows(48, 860, 3, 4, 1)}

          <rect x={286} y={710} width={280} height={650} rx={6} fill={COLORS.paper} stroke={TONES.inkFaint} strokeWidth={3.5} />
          {softWindows(322, 825, 3, 4, 2)}
          {/* Charming awning */}
          <path
            d="M 282 746 L 570 746 L 552 790 L 300 790 Z"
            fill={accentColor}
            opacity={0.72}
            stroke={TONES.inkSoft}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          <rect x={604} y={850} width={286} height={510} rx={6} fill={TONES.paperWarm} stroke={TONES.inkFaint} strokeWidth={3.5} />
          {softWindows(642, 892, 3, 4, 3)}

          <rect x={922} y={760} width={190} height={600} rx={6} fill={COLORS.paper} stroke={TONES.inkFaint} strokeWidth={3.5} />
          {softWindows(952, 804, 2, 5, 4)}

          {/* Classic street lamp on far right */}
          <path d="M 888 1358 L 888 890 Q 888 852 926 852" stroke={TONES.inkSoft} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path
            d="M 900 852 L 952 852 L 940 886 L 912 886 Z"
            fill={TONES.paperLight}
            stroke={TONES.inkSoft}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          <circle cx={926} cy={884} r={11} fill={accentColor} opacity={0.85} />
        </g>

        {/* Near sidewalk & road aligned cleanly with groundY = 0.735 */}
        <g transform={`translate(${parallax * 32} 0)`}>
          <rect x={-120} y={1358} width={1320} height={96} fill={TONES.paperWarm} />
          <rect x={-120} y={1454} width={1320} height={500} fill={TONES.paperDeep} opacity={0.78} />
          <line x1={-120} y1={1358} x2={1200} y2={1358} stroke={TONES.inkSoft} strokeWidth={4} opacity={0.65} />
          <line x1={-120} y1={1454} x2={1200} y2={1454} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.4} />
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={-40 + i * 185}
              y={1625}
              width={86}
              height={12}
              rx={6}
              fill={TONES.paperLight}
              opacity={0.7}
            />
          ))}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Field: React.FC<BackgroundProps> = ({ accent = "amber", parallax = 0, weather = "clear" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Far sky, warm sun with flat halo, drifting clouds & gliding birds */}
        <g transform={`translate(${parallax * 10} 0)`}>
          {weather !== "rain" && <circle cx={870} cy={140} r={98} fill={tint} opacity={0.55} />}
          {weather !== "rain" && <circle cx={870} cy={140} r={64} fill={accentColor} opacity={0.9} />}
          <Cloud x={210 + Math.sin(t * 0.16) * 16} y={275} scale={0.95} opacity={0.85} />
          <Cloud x={630 + Math.sin(t * 0.12 + 1.2) * 12} y={425} scale={0.64} opacity={0.68} />

          {/* Gliding birds */}
          <g
            transform={`translate(${Math.sin(t * 0.4) * 18} ${Math.cos(t * 0.9) * 6})`}
            stroke={TONES.inkMuted}
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          >
            <path d="M 290 540 Q 304 526 318 540 Q 332 526 346 540" />
            <path d="M 372 496 Q 382 486 392 496 Q 402 486 412 496" />
          </g>

          {/* Distant rolling hill (pure tonal wash) */}
          <path
            d="M -100 1165 Q 240 1030 520 1135 Q 820 1240 1180 1090 L 1180 1560 L -100 1560 Z"
            fill={TONES.paperWarm}
          />
        </g>

        {/* Midground hill, stylized sculpted tree, warm fence */}
        <g transform={`translate(${parallax * 20} 0)`}>
          <path
            d="M -100 1245 Q 260 1140 600 1235 Q 870 1300 1180 1190 L 1180 1600 L -100 1600 Z"
            fill={TONES.paperDeep}
            opacity={0.55}
            stroke={TONES.inkFaint}
            strokeWidth={3.5}
          />

          {/* Sculpted stylized tree tucked to far-left */}
          <g transform={`rotate(${Math.sin(t * 1.1) * 1.1} 152 1260)`}>
            <path d="M 142 1275 L 146 1110 L 160 1110 L 166 1275 Z" fill={TONES.inkSoft} opacity={0.65} />
            <path
              d="M 153 980 C 102 980 76 1026 84 1076 C 72 1106 102 1138 153 1132 C 204 1138 234 1106 222 1076 C 230 1026 204 980 153 980 Z"
              fill={TONES.tealSoft}
              stroke={TONES.inkSoft}
              strokeWidth={3.5}
            />
            <path d="M 153 1025 L 153 1126 M 153 1068 L 128 1046 M 153 1084 L 178 1062" stroke={TONES.inkSoft} strokeWidth={3} strokeLinecap="round" opacity={0.45} />
          </g>

          {/* Soft fence on right */}
          <g stroke={TONES.inkMuted} strokeWidth={4.5} strokeLinecap="round" opacity={0.7}>
            {Array.from({ length: 7 }, (_, i) => (
              <line key={i} x1={690 + i * 56} y1={1282} x2={690 + i * 56} y2={1354} />
            ))}
            <line x1={676} y1={1302} x2={1060} y2={1302} />
            <line x1={676} y1={1330} x2={1060} y2={1330} />
          </g>
        </g>

        {/* Near meadow ground aligned with groundY = 0.735 */}
        <g transform={`translate(${parallax * 32} 0)`}>
          <path
            d="M -120 1358 Q 360 1344 740 1356 Q 980 1364 1200 1352 L 1200 1960 L -120 1960 Z"
            fill={TONES.paperWarm}
            stroke={TONES.inkSoft}
            strokeWidth={4}
            opacity={0.95}
          />
          <g stroke={TONES.inkMuted} strokeWidth={3} strokeLinecap="round" opacity={0.5}>
            {Array.from({ length: 13 }, (_, i) => {
              const gx = 30 + i * 86;
              const gy = 1435 + (i % 3) * 28;
              const sway = Math.sin(t * 1.8 + i) * 3;
              return (
                <path
                  key={i}
                  d={`M ${gx} ${gy} q ${4 + sway} -14 10 -20 M ${gx + 8} ${gy} q ${-2 + sway} -12 -6 -16`}
                  fill="none"
                />
              );
            })}
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Sea: React.FC<BackgroundProps> = ({ accent = "teal", parallax = 0, weather = "clear" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Far sky & sun */}
        <g transform={`translate(${parallax * 10} 0)`}>
          {weather !== "rain" && <circle cx={870} cy={140} r={98} fill={TONES.amberSoft} opacity={0.6} />}
          {weather !== "rain" && <circle cx={870} cy={140} r={64} fill={COLORS.amber} opacity={0.9} />}
          <Cloud x={225 + Math.sin(t * 0.15) * 14} y={260} scale={0.92} opacity={0.85} />
          <Cloud x={640 + Math.sin(t * 0.11 + 1) * 12} y={395} scale={0.62} opacity={0.68} />
        </g>

        {/* Layered sea */}
        <g transform={`translate(${parallax * 18} 0)`}>
          <rect x={-100} y={1080} width={1280} height={860} fill={TONES.tealSoft} opacity={0.62} />
          <rect x={-100} y={1210} width={1280} height={730} fill={accentColor} opacity={0.14} />
          <line x1={-100} y1={1080} x2={1180} y2={1080} stroke={TONES.inkSoft} strokeWidth={4} opacity={0.65} />

          {/* Undulating wave crests */}
          <g stroke={TONES.inkSoft} strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.42}>
            {Array.from({ length: 6 }, (_, i) => {
              const y = 1135 + i * 52;
              const shift = Math.sin(t * 1.1 + i * 1.1) * 20;
              return (
                <path
                  key={i}
                  d={`M ${80 + i * 95 + shift} ${y} q 24 -12 48 0 q 24 12 48 0 q 24 -12 48 0`}
                />
              );
            })}
          </g>

          {/* Lighthouse with gentle sweeping light beam */}
          <g>
            <polygon
              points="204,798 940,610 940,740 204,820"
              fill={TONES.amberSoft}
              opacity={0.34 + 0.14 * Math.sin(t * 1.5)}
            />
            <path
              d="M 148 1380 L 174 820 L 234 820 L 260 1380 Z"
              fill={TONES.paperLight}
              stroke={TONES.inkSoft}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path d="M 164 1030 L 244 1030 L 248 1094 L 160 1094 Z" fill={COLORS.coral} opacity={0.7} />
            <path d="M 155 1190 L 252 1190 L 256 1254 L 151 1254 Z" fill={COLORS.coral} opacity={0.7} />
            <rect x={162} y={786} width={84} height={36} rx={5} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <circle cx={204} cy={804} r={12} fill={COLORS.amber} />
          </g>

          {/* Bobbing sailboat */}
          <g transform={`translate(${730 + Math.sin(t * 0.7) * 8} ${1215 + Math.sin(t * 1.3) * 5}) rotate(${Math.sin(t * 1.1) * 2.5})`}>
            <path d="M -68 0 L 68 0 L 42 32 L -42 32 Z" fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3.8} strokeLinejoin="round" />
            <path d="M 0 -4 L 0 -92 L 56 -16 Z" fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3.5} strokeLinejoin="round" />
            <path d="M -8 -4 L -8 -74 L -46 -14 Z" fill={TONES.amberSoft} stroke={TONES.inkSoft} strokeWidth={3} strokeLinejoin="round" />
          </g>
        </g>

        {/* Near wooden dock stage aligned with groundY = 0.735 */}
        <g transform={`translate(${parallax * 32} 0)`}>
          <rect x={-100} y={1365} width={1280} height={34} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={4} />
          <rect x={-100} y={1399} width={1280} height={540} fill={TONES.paperDeep} opacity={0.7} />
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x={60 + i * 140}
              y={1399}
              width={22}
              height={110}
              rx={4}
              fill={TONES.paperWarm}
              stroke={TONES.inkSoft}
              strokeWidth={3}
            />
          ))}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Lab: React.FC<BackgroundProps> = ({ accent = "teal", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <InteriorStage parallax={parallax} wallTint={TONES.tealSoft} />

        {/* Soft muted chalkboard + bubbling glassware shelf */}
        <g transform={`translate(${parallax * 16} 0)`}>
          <g transform="translate(0 455)">
          <rect x={68} y={295} width={540} height={300} rx={12} fill={TONES.nightMid} stroke={TONES.inkSoft} strokeWidth={5} />
          <g stroke={COLORS.paper} strokeWidth={3} fill="none" opacity={0.62} strokeLinecap="round">
            <path d="M 106 355 L 222 355" />
            <path d="M 106 392 L 188 392" />
            <path d="M 106 430 L 236 430" />
            <path d="M 106 485 Q 146 445 186 485 T 266 485" />
            <path d="M 326 356 L 372 356 M 349 333 L 349 379" />
            <circle cx={466} cy={395} r={34} />
            <ellipse cx={466} cy={395} rx={52} ry={16} transform="rotate(-24 466 395)" />
          </g>
          <rect x={64} y={592} width={548} height={14} rx={5} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />
          </g>

          {/* Shelf & flasks with rising bubbles */}
          <g transform="translate(0 330)">
          <rect x={672} y={736} width={332} height={14} rx={5} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />
          <g stroke={TONES.inkSoft} strokeWidth={3.5} fill={TONES.paperLight} strokeLinejoin="round">
            <path d="M 716 736 L 716 686 L 736 686 L 748 654 L 760 686 L 780 686 L 780 736 Z" />
            <rect x={806} y={670} width={52} height={66} rx={7} />
            <path d="M 880 736 L 880 686 L 926 686 L 926 736 Z" />
          </g>
          <rect x={720} y={708} width={56} height={24} rx={3} fill={accentColor} opacity={0.6} />
          <rect x={810} y={696} width={44} height={36} rx={4} fill={COLORS.amber} opacity={0.55} />
          {/* Gentle animated bubbles above flask */}
          <circle cx={748 + Math.sin(t * 2) * 3} cy={642 - ((t * 24) % 34)} r={4} fill={accentColor} opacity={0.55} />
          <circle cx={756} cy={630 - ((t * 18 + 14) % 34)} r={3} fill={accentColor} opacity={0.45} />
          </g>

          {/* Recessed side lab cabinet (far right, clear of stage center) */}
          <rect x={765} y={1208} width={250} height={22} rx={6} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <rect x={785} y={1230} width={210} height={128} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3} />
          <rect x={845} y={1156} width={54} height={52} rx={8} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3} />
          <circle cx={872} cy={1182} r={14} fill={COLORS.amber} opacity={0.7} />
        </g>

        {/* Ceiling light */}
        <g transform={`translate(${parallax * 20} 0) rotate(${Math.sin(t * 0.8 + 1) * 1.4} 810 0)`}>
          <line x1={810} y1={-10} x2={810} y2={84} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <path d="M 766 84 L 854 84 L 838 134 L 782 134 Z" fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} strokeLinejoin="round" />
          <circle cx={810} cy={134} r={13} fill={accentColor} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const STARS = Array.from({ length: 48 }, (_, i) => {
  const x = ((i * 137 + 61) % 1020) + 30;
  const y = ((i * 263 + 113) % 1280) + 60;
  const r = 1.6 + ((i * 7) % 5) * 0.7;
  return { x, y, r, phase: (i * 1.7) % 6.28, near: i % 3 === 0 };
});

const Space: React.FC<BackgroundProps> = ({ accent = "amber", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.night }}>
      <Svg>
        {/* Subtle flat cosmic backdrop rings */}
        <g transform={`translate(${parallax * 8} 0)`}>
          <circle cx={540} cy={780} r={540} fill={TONES.nightMid} opacity={0.35} />
          {STARS.filter((s) => !s.near).map((star, index) => (
            <circle
              key={index}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill={COLORS.paper}
              opacity={0.3 + 0.5 * Math.abs(Math.sin(t * 0.9 + star.phase))}
            />
          ))}
        </g>

        {/* Mid stars + ringed planet + retro rocket */}
        <g transform={`translate(${parallax * 18} 0)`}>
          {STARS.filter((s) => s.near).map((star, index) => (
            <circle
              key={index}
              cx={star.x}
              cy={star.y}
              r={star.r * 1.15}
              fill={COLORS.paper}
              opacity={0.45 + 0.45 * Math.abs(Math.sin(t * 1.2 + star.phase))}
            />
          ))}

          {/* Ringed planet */}
          <g transform={`translate(830 ${960 + Math.sin(t * 0.45) * 6}) scale(0.8)`}>
            <circle r={126} fill={accentColor} />
            <circle cx={-38} cy={-26} r={18} fill={COLORS.night} opacity={0.16} />
            <circle cx={28} cy={42} r={24} fill={COLORS.night} opacity={0.14} />
            <ellipse
              rx={192}
              ry={40}
              fill="none"
              stroke={COLORS.paper}
              strokeWidth={7}
              opacity={0.82}
              transform="rotate(-18)"
            />
          </g>

          {/* Drifting rocket with subtle flame */}
          <g transform={`translate(${220 + Math.sin(t * 0.6) * 8} ${900 + Math.cos(t * 0.8) * 6}) rotate(18)`}>
            <path
              d={`M -10 34 Q 0 ${58 + Math.sin(t * 18) * 8} 10 34 Z`}
              fill={COLORS.amber}
              opacity={0.9}
            />
            <path d="M 0 -54 Q 26 -18 22 30 L -22 30 Q -26 -18 0 -54 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
            <path d="M -22 30 L -42 54 L -14 44 Z" fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={3.5} />
            <path d="M 22 30 L 42 54 L 14 44 Z" fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={3.5} />
            <circle cx={0} cy={-10} r={11} fill={COLORS.night} stroke={COLORS.ink} strokeWidth={3.5} />
          </g>
        </g>

        {/* Near lunar surface aligned cleanly with groundY = 0.735 */}
        <g transform={`translate(${parallax * 32} 0)`}>
          <path
            d="M -100 1375 Q 240 1325 540 1352 Q 860 1380 1180 1335 L 1180 1980 L -100 1980 Z"
            fill={COLORS.paper}
            stroke={TONES.inkSoft}
            strokeWidth={4}
          />
          <g fill={TONES.paperDeep}>
            <ellipse cx={220} cy={1465} rx={62} ry={18} />
            <ellipse cx={640} cy={1510} rx={44} ry={14} />
            <ellipse cx={860} cy={1430} rx={32} ry={10} />
            <ellipse cx={440} cy={1415} rx={24} ry={8} />
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Home: React.FC<BackgroundProps> = ({ accent = "coral", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <InteriorStage parallax={parallax} wallTint={TONES.paperWarm} />

        {/* Midground window, curtains, framed art, cozy sofa & floor lamp */}
        <g transform={`translate(${parallax * 16} 0)`}>
          {/* Window with soft curtains */}
          <g transform="translate(0 470)">
          <rect x={694} y={272} width={290} height={310} rx={8} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={4} />
          <circle cx={840} cy={360} r={42} fill={COLORS.amber} opacity={0.85} />
          <line x1={694} y1={430} x2={984} y2={430} stroke={TONES.inkFaint} strokeWidth={3} />
          <line x1={839} y1={272} x2={839} y2={582} stroke={TONES.inkFaint} strokeWidth={3} />
          <path
            d={`M 672 262 Q 708 ${325 + Math.sin(t * 0.7) * 6} 690 475 L 716 475 Q 704 335 704 262 Z`}
            fill={accentColor}
            opacity={0.78}
            stroke={TONES.inkSoft}
            strokeWidth={3}
          />
          <path
            d={`M 1006 262 Q 970 ${325 + Math.sin(t * 0.7 + 1) * 6} 988 475 L 962 475 Q 974 335 974 262 Z`}
            fill={accentColor}
            opacity={0.78}
            stroke={TONES.inkSoft}
            strokeWidth={3}
          />
          <line x1={666} y1={260} x2={1012} y2={260} stroke={TONES.inkSoft} strokeWidth={6} strokeLinecap="round" />
          </g>

          {/* Framed picture */}
          <g transform="translate(0 450)">
          <rect x={140} y={320} width={230} height={175} rx={6} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={5} />
          <path d="M 156 476 L 216 404 L 260 448 L 306 394 L 354 476 Z" fill={TONES.paperWarm} stroke={TONES.inkFaint} strokeWidth={3} />
          <circle cx={198} cy={374} r={16} fill={COLORS.amber} opacity={0.8} />
          </g>

          {/* Cozy sofa tucked lower-left behind stage */}
          <g opacity={0.88}>
            <rect x={80} y={1145} width={450} height={110} rx={20} fill={tint} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <rect x={96} y={1210} width={206} height={82} rx={14} fill={accentColor} opacity={0.55} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <rect x={308} y={1210} width={206} height={82} rx={14} fill={accentColor} opacity={0.55} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <path d="M 118 1292 L 118 1358 M 492 1292 L 492 1358" stroke={TONES.inkSoft} strokeWidth={6} strokeLinecap="round" />
          </g>

          {/* Floor lamp with warm flat glow */}
          <g>
            <polygon points="870,1010 966,1010 1030,1358 806,1358" fill={TONES.amberSoft} opacity={0.34} />
            <path d="M 918 1358 L 918 1010" stroke={TONES.inkSoft} strokeWidth={5.5} />
            <ellipse cx={918} cy={1358} rx={38} ry={10} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <path d="M 866 1010 L 970 1010 L 950 924 L 886 924 Z" fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={4} strokeLinejoin="round" />
          </g>

          {/* Potted plant */}
          <g>
            <path d="M 754 1358 L 800 1358 L 792 1298 L 762 1298 Z" fill={accentColor} opacity={0.75} stroke={TONES.inkSoft} strokeWidth={3.5} strokeLinejoin="round" />
            <path d="M 777 1298 Q 752 1244 768 1204 Q 792 1252 781 1298" fill={TONES.tealSoft} stroke={TONES.inkSoft} strokeWidth={3} />
            <path d="M 782 1298 Q 818 1250 814 1212 Q 782 1242 777 1298" fill={TONES.tealSoft} stroke={TONES.inkSoft} strokeWidth={3} />
          </g>
        </g>

        {/* Near woven oval rug on the floor */}
        <g transform={`translate(${parallax * 28} 0)`}>
          <ellipse cx={540} cy={1470} rx={385} ry={76} fill={TONES.paperWarm} stroke={TONES.inkFaint} strokeWidth={4} />
          <ellipse cx={540} cy={1470} rx={315} ry={56} fill="none" stroke={accentColor} strokeWidth={3} opacity={0.35} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Ancient: React.FC<BackgroundProps> = ({ accent = "amber", parallax = 0, weather = "clear" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Warm desert sky wash */}
        <rect x={0} y={0} width={1080} height={1358} fill={TONES.paperLight} opacity={0.45} />

        {/* Far plane: sun, drifting clouds, stepped ziggurat silhouette & desert dunes */}
        <g transform={`translate(${parallax * 10} 0)`}>
          {weather !== "rain" && <circle cx={870} cy={140} r={98} fill={TONES.amberSoft} opacity={0.62} />}
          {weather !== "rain" && <circle cx={870} cy={140} r={64} fill={COLORS.amber} opacity={0.88} />}
          <Cloud x={210 + Math.sin(t * 0.14) * 14} y={270} scale={0.9} opacity={0.78} />
          <Cloud x={615 + Math.sin(t * 0.11 + 1.8) * 12} y={405} scale={0.6} opacity={0.62} />

          {/* Distant Mesopotamian stepped ziggurat (soft silhouette, zero heavy ink) */}
          <g fill={TONES.paperWarm} opacity={0.85}>
            <rect x={365} y={965} width={350} height={180} rx={4} />
            <rect x={415} y={885} width={250} height={86} rx={4} />
            <rect x={465} y={818} width={150} height={72} rx={4} />
            <rect x={505} y={774} width={70} height={48} rx={3} />
            {/* Central temple staircase hint */}
            <polygon points="524,1145 556,1145 548,885 532,885" fill={TONES.paperDeep} opacity={0.55} />
          </g>

          {/* Distant sun-baked dunes */}
          <path
            d="M -100 1145 Q 200 1055 510 1130 Q 820 1200 1180 1080 L 1180 1440 L -100 1440 Z"
            fill={TONES.paperWarm}
          />
        </g>

        {/* Mid plane: mudbrick colonnade framing left & right, terracotta canopy, palm & amphorae */}
        <g transform={`translate(${parallax * 20} 0)`}>
          {/* Low mudbrick courtyard wall behind stage */}
          <rect
            x={-80}
            y={1145}
            width={1240}
            height={213}
            fill={TONES.paperWarm}
            stroke={TONES.inkFaint}
            strokeWidth={3.5}
          />
          {/* Subtle mudbrick course lines */}
          <g stroke={TONES.inkFaint} strokeWidth={2.5} opacity={0.45}>
            <line x1={-60} y1={1205} x2={1140} y2={1205} />
            <line x1={-60} y1={1265} x2={1140} y2={1265} />
            <line x1={260} y1={1145} x2={260} y2={1205} />
            <line x1={520} y1={1205} x2={520} y2={1265} />
            <line x1={740} y1={1145} x2={740} y2={1205} />
          </g>

          {/* Left mudbrick archway & recessed market awning (frames stage without crowding center) */}
          <g>
            <path
              d="M -40 590 L 236 590 L 236 1358 L 166 1358 L 166 890 Q 166 790 88 790 Q 10 790 10 890 L 10 1358 L -40 1358 Z"
              fill={TONES.paperWarm}
              stroke={TONES.inkSoft}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            {/* Sunlit terracotta fabric canopy */}
            <path
              d="M -20 692 L 268 692 L 246 742 L -20 742 Z"
              fill={accentColor}
              opacity={0.72}
              stroke={TONES.inkSoft}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <line x1={70} y1={692} x2={62} y2={742} stroke={TONES.paperLight} strokeWidth={4} opacity={0.55} />
            <line x1={154} y1={692} x2={144} y2={742} stroke={TONES.paperLight} strokeWidth={4} opacity={0.55} />
            {/* Small stacked clay amphorae tucked on far left */}
            <ellipse cx={64} cy={1314} rx={24} ry={34} fill={TONES.coralSoft} stroke={TONES.inkSoft} strokeWidth={3} />
            <rect x={54} y={1272} width={20} height={14} rx={4} fill={TONES.coralSoft} stroke={TONES.inkSoft} strokeWidth={3} />
            <ellipse cx={114} cy={1326} rx={18} ry={24} fill={tint} stroke={TONES.inkSoft} strokeWidth={3} />
          </g>

          {/* Right mudbrick pillar & gently swaying date palm tucked on far right */}
          <g>
            <rect
              x={908}
              y={650}
              width={190}
              height={708}
              rx={6}
              fill={TONES.paperWarm}
              stroke={TONES.inkSoft}
              strokeWidth={3.5}
            />
            {/* Arched alcove window on right mudbrick wall */}
            <path
              d="M 948 845 Q 948 792 988 792 Q 1028 792 1028 845 L 1028 940 L 948 940 Z"
              fill={TONES.paperDeep}
              stroke={TONES.inkFaint}
              strokeWidth={3}
            />
            {/* Gently swaying date palm peeking beside the right pillar */}
            <g transform={`rotate(${Math.sin(t * 0.95) * 1.4} 875 1358)`}>
              <path
                d="M 862 1358 Q 872 1180 854 1030 L 876 1030 Q 894 1180 888 1358 Z"
                fill={TONES.paperDeep}
                stroke={TONES.inkSoft}
                strokeWidth={3}
              />
              <g fill={TONES.tealSoft} stroke={TONES.inkSoft} strokeWidth={3} strokeLinejoin="round">
                <path d="M 865 1034 Q 800 985 752 1022 Q 810 1020 865 1044 Z" />
                <path d="M 865 1032 Q 815 954 768 968 Q 824 988 865 1038 Z" />
                <path d="M 865 1030 Q 892 954 948 972 Q 896 992 868 1038 Z" />
                <path d="M 868 1036 Q 928 996 972 1032 Q 918 1026 868 1044 Z" />
              </g>
            </g>
          </g>
        </g>

        {/* Near plane: sun-baked sandstone courtyard road aligned cleanly with groundY = 0.735 */}
        <g transform={`translate(${parallax * 32} 0)`}>
          <rect x={-120} y={1358} width={1320} height={600} fill={TONES.paperDeep} opacity={0.68} />
          <line x1={-120} y1={1358} x2={1200} y2={1358} stroke={TONES.inkSoft} strokeWidth={4} opacity={0.68} />
          <line x1={-120} y1={1446} x2={1200} y2={1446} stroke={TONES.inkFaint} strokeWidth={2.5} opacity={0.55} />
          <line x1={-120} y1={1565} x2={1200} y2={1565} stroke={TONES.inkFaint} strokeWidth={2.5} opacity={0.42} />
          {/* Flagstone perspective joints */}
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={`M ${i * 180 - 110} 1358 L ${i * 180 - 210} 1940`}
              stroke={TONES.inkFaint}
              strokeWidth={2.5}
              opacity={0.45}
            />
          ))}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Industrial: React.FC<BackgroundProps> = ({ accent = "amber", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);
  const gearRot = t * 10;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <InteriorStage parallax={parallax} wallTint={TONES.paperWarm} />

        {/* Far plane: subtle masonry brickwork & distant rooftop chimneys outside arched window */}
        <g transform={`translate(${parallax * 10} 0)`}>
          {/* Subtle brick course ticks on left wall */}
          <g stroke={TONES.paperWarm} strokeWidth={3} opacity={0.8}>
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1={-20} y1={160 + i * 90} x2={640} y2={160 + i * 90} />
            ))}
          </g>
        </g>

        {/* Mid plane: arched factory window, diagonal light beam, riveted iron girder & slow flywheel */}
        <g transform={`translate(${parallax * 18} 0)`}>
          {/* Diagonal flat light shaft from arched factory window */}
          <polygon
            points="670,770 985,770 560,1358 190,1358"
            fill={tint}
            opacity={0.28}
          />

          {/* Large arched industrial multi-pane window on right (below the text band) */}
          <g transform="translate(0 420)">
            <path
              d="M 672 410 A 156 146 0 0 1 984 410 L 984 748 L 672 748 Z"
              fill={TONES.paperLight}
              stroke={TONES.inkSoft}
              strokeWidth={4.5}
              strokeLinejoin="round"
            />
            {/* Distant factory chimney & drifting steam puffs visible through window */}
            <rect x={852} y={585} width={28} height={162} fill={TONES.paperDeep} opacity={0.75} />
            <rect x={896} y={625} width={22} height={122} fill={TONES.paperDeep} opacity={0.65} />
            <circle
              cx={866 + ((t * 14) % 44)}
              cy={568 - ((t * 16) % 48)}
              r={12}
              fill={TONES.paperWarm}
              opacity={0.75}
            />
            <circle
              cx={880 + ((t * 11 + 20) % 44)}
              cy={548 - ((t * 13 + 22) % 48)}
              r={15}
              fill={TONES.paperWarm}
              opacity={0.55}
            />
            {/* Multi-pane iron mullions */}
            <g stroke={TONES.inkSoft} strokeWidth={3} opacity={0.5}>
              <line x1={672} y1={410} x2={984} y2={410} />
              <line x1={672} y1={525} x2={984} y2={525} />
              <line x1={672} y1={640} x2={984} y2={640} />
              <line x1={776} y1={276} x2={776} y2={748} />
              <line x1={880} y1={276} x2={880} y2={748} />
            </g>
            <rect x={658} y={748} width={340} height={16} rx={4} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3.5} />
          </g>

          {/* Overhead riveted iron I-beam girder */}
          <g>
            <rect x={-40} y={136} width={1160} height={36} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3.5} />
            {Array.from({ length: 12 }, (_, i) => (
              <circle key={i} cx={40 + i * 92} cy={154} r={4.5} fill={TONES.inkMuted} />
            ))}
          </g>

          {/* Slowly rotating background machinery gears, left wall below the text band */}
          <g transform={`translate(210 900) rotate(${gearRot})`} opacity={0.48}>
            <circle r={88} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={4} />
            <circle r={42} fill={COLORS.paper} stroke={TONES.inkSoft} strokeWidth={3.5} />
            {Array.from({ length: 8 }, (_, i) => (
              <rect
                key={i}
                x={-11}
                y={-106}
                width={22}
                height={24}
                rx={4}
                fill={TONES.paperWarm}
                stroke={TONES.inkSoft}
                strokeWidth={3.5}
                transform={`rotate(${i * 45})`}
              />
            ))}
            <line x1={-82} y1={0} x2={82} y2={0} stroke={TONES.inkSoft} strokeWidth={4} />
            <line x1={0} y1={-82} x2={0} y2={82} stroke={TONES.inkSoft} strokeWidth={4} />
          </g>
          <g transform={`translate(342 990) rotate(${-gearRot * 1.45})`} opacity={0.45}>
            <circle r={54} fill={tint} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <circle r={22} fill={COLORS.paper} stroke={TONES.inkSoft} strokeWidth={3} />
            {Array.from({ length: 6 }, (_, i) => (
              <rect
                key={i}
                x={-8}
                y={-68}
                width={16}
                height={18}
                rx={3}
                fill={tint}
                stroke={TONES.inkSoft}
                strokeWidth={3}
                transform={`rotate(${i * 60})`}
              />
            ))}
          </g>

          {/* Recessed heavy steel tool chest on far left */}
          <rect x={42} y={1180} width={226} height={178} rx={6} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <line x1={42} y1={1238} x2={268} y2={1238} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.6} />
          <line x1={42} y1={1298} x2={268} y2={1298} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.6} />
          <rect x={126} y={1204} width={58} height={10} rx={4} fill={accentColor} opacity={0.75} />
          <rect x={126} y={1262} width={58} height={10} rx={4} fill={TONES.inkSoft} opacity={0.55} />
        </g>

        {/* Near hanging industrial enamel lamp */}
        <g transform={`translate(${parallax * 24} 0) rotate(${Math.sin(t * 0.85) * 1.3} 480 172)`}>
          <line x1={480} y1={172} x2={480} y2={236} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <path
            d="M 432 236 L 528 236 L 546 272 L 414 272 Z"
            fill={TONES.inkSoft}
            opacity={0.75}
            stroke={TONES.inkSoft}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <circle cx={480} cy={274} r={12} fill={accentColor} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Office: React.FC<BackgroundProps> = ({ accent = "teal", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Far plane: crisp vertical office wall pinstripes */}
        <g transform={`translate(${parallax * 8} 0)`}>
          {Array.from({ length: 10 }, (_, i) => (
            <line
              key={i}
              x1={60 + i * 110}
              y1={0}
              x2={60 + i * 110}
              y2={1358}
              stroke={TONES.paperWarm}
              strokeWidth={2.5}
              opacity={0.7}
            />
          ))}
        </g>

        <InteriorStage parallax={parallax} wallTint={TONES.paperWarm} />

        {/* Mid plane: corkboard with pinned notes, slatted blind window, filing cabinet & desk lamp */}
        <g transform={`translate(${parallax * 18} 0)`}>
          <g transform="translate(0 440)">
          {/* Framed corkboard on upper-left */}
          <rect
            x={68}
            y={305}
            width={450}
            height={320}
            rx={10}
            fill={TONES.paperWarm}
            stroke={TONES.inkSoft}
            strokeWidth={4.5}
          />
          <rect
            x={82}
            y={319}
            width={422}
            height={292}
            rx={5}
            fill={TONES.paperDeep}
            opacity={0.52}
          />
          {/* Pinned sticky notes & index cards (clean editorial cluster) */}
          <g stroke={TONES.inkSoft} strokeWidth={2.8} strokeLinejoin="round">
            <rect x={110} y={352} width={96} height={92} rx={5} fill={TONES.amberSoft} transform="rotate(-3 158 398)" />
            <rect x={228} y={346} width={118} height={82} rx={5} fill={TONES.paperLight} transform="rotate(2 287 387)" />
            <rect x={368} y={360} width={96} height={92} rx={5} fill={TONES.tealSoft} transform="rotate(-2 416 406)" />
            <rect x={144} y={472} width={114} height={90} rx={5} fill={TONES.coralSoft} transform="rotate(3 201 517)" />
            <rect x={294} y={468} width={132} height={94} rx={5} fill={TONES.paperLight} transform="rotate(-1.5 360 515)" />
          </g>
          {/* Pushpins */}
          <circle cx={158} cy={360} r={5} fill={COLORS.coral} />
          <circle cx={287} cy={356} r={5} fill={accentColor} />
          <circle cx={416} cy={368} r={5} fill={COLORS.amber} />
          <circle cx={201} cy={480} r={5} fill={COLORS.teal} />
          <circle cx={360} cy={478} r={5} fill={COLORS.coral} />
          {/* Faint sketched lines on index card */}
          <g stroke={TONES.inkFaint} strokeWidth={3} strokeLinecap="round">
            <line x1={248} y1={378} x2={324} y2={378} />
            <line x1={248} y1={398} x2={308} y2={398} />
            <line x1={314} y1={504} x2={406} y2={504} />
            <line x1={314} y1={526} x2={388} y2={526} />
          </g>

          {/* Slatted blind office window on upper-right */}
          <rect
            x={648}
            y={280}
            width={346}
            height={360}
            rx={8}
            fill={TONES.paperLight}
            stroke={TONES.inkSoft}
            strokeWidth={4}
          />
          <circle cx={878} cy={386} r={46} fill={TONES.amberSoft} opacity={0.85} />
          {/* Venetian blind slats */}
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={656}
              y={292 + i * 24}
              width={330}
              height={10}
              rx={3}
              fill={TONES.paperWarm}
              stroke={TONES.inkFaint}
              strokeWidth={2}
            />
          ))}
          <rect x={636} y={640} width={370} height={14} rx={5} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />

          {/* Wall clock */}
          <g transform="translate(580 355)">
            <circle r={34} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <line x1={0} y1={0} x2={0} y2={-18} stroke={TONES.inkSoft} strokeWidth={3.5} strokeLinecap="round" />
            <line
              x1={0}
              y1={0}
              x2={Math.cos(t * 0.4) * 14}
              y2={Math.sin(t * 0.4) * 14}
              stroke={accentColor}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>
          </g>

          {/* Recessed filing cabinet + banker desk lamp tucked on far right */}
          <g>
            <polygon points="846,1120 930,1120 976,1358 800,1358" fill={TONES.amberSoft} opacity={0.28} />
            <rect x={806} y={1156} width={206} height={202} rx={6} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
            <line x1={806} y1={1224} x2={1012} y2={1224} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.6} />
            <line x1={806} y1={1290} x2={1012} y2={1290} stroke={TONES.inkSoft} strokeWidth={3} opacity={0.6} />
            <rect x={882} y={1182} width={54} height={16} rx={3} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={2.5} />
            <rect x={882} y={1248} width={54} height={16} rx={3} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={2.5} />
            <rect x={882} y={1314} width={54} height={16} rx={3} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={2.5} />
            {/* Desk lamp sitting cleanly on cabinet */}
            <path d="M 888 1156 L 888 1106 L 866 1094" stroke={TONES.inkSoft} strokeWidth={4.5} fill="none" strokeLinecap="round" />
            <path d="M 848 1108 L 916 1108 L 902 1084 L 862 1084 Z" fill={tint} stroke={TONES.inkSoft} strokeWidth={3} strokeLinejoin="round" />
            <ellipse cx={888} cy={1156} rx={22} ry={5} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />
          </g>
        </g>

        {/* Near plane: clean modern editorial rug */}
        <g transform={`translate(${parallax * 28} 0)`}>
          <rect
            x={165}
            y={1418}
            width={750}
            height={118}
            rx={20}
            fill={TONES.paperWarm}
            stroke={TONES.inkFaint}
            strokeWidth={3.5}
          />
          <rect
            x={190}
            y={1434}
            width={700}
            height={86}
            rx={14}
            fill="none"
            stroke={accentColor}
            strokeWidth={3}
            opacity={0.35}
          />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

/**
 * Landmark (V7): an iron-and-glass exhibition hall of the 1850s (New York Crystal Palace, 1853):
 * arched cast-iron ribs over glazed panes, a gallery balcony, bunting and display stands.
 */
const ExhibitionHall: React.FC<BackgroundProps> = ({ accent = "amber", parallax = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const tint = softAccent(accent);
  const flags = [COLORS.coral, COLORS.amber, COLORS.teal];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {/* Far plane: glazed end wall under one great arch */}
        <g transform={`translate(${parallax * 8} 0)`}>
          <path d="M 70 1090 L 70 640 A 470 430 0 0 1 1010 640 L 1010 1090 Z" fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={5} />
          <g stroke={TONES.inkFaint} strokeWidth={3} opacity={0.75}>
            {Array.from({ length: 8 }, (_, i) => (
              <line key={`v${i}`} x1={70 + (i + 1) * 104.4} y1={1090} x2={70 + (i + 1) * 104.4} y2={i === 0 || i === 7 ? 420 : 250} />
            ))}
            {[760, 880, 1000].map((y) => (
              <line key={`h${y}`} x1={70} y1={y} x2={1010} y2={y} />
            ))}
          </g>
          {/* Flat light falling through the glass */}
          <polygon points="420,640 660,640 820,1358 260,1358" fill={tint} opacity={0.3} />
        </g>

        {/* Mid plane: gallery balcony on iron columns, bunting along its rail */}
        <g transform={`translate(${parallax * 16} 0)`}>
          <rect x={-40} y={930} width={1160} height={30} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <g stroke={TONES.inkSoft} strokeWidth={2.5} opacity={0.6}>
            {Array.from({ length: 30 }, (_, i) => (
              <line key={i} x1={-30 + i * 40} y1={890} x2={-30 + i * 40} y2={930} />
            ))}
          </g>
          <line x1={-40} y1={890} x2={1120} y2={890} stroke={TONES.inkSoft} strokeWidth={4} />
          {[60, 330, 750, 1020].map((x) => (
            <g key={x}>
              <rect x={x - 11} y={960} width={22} height={398} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
              <rect x={x - 20} y={958} width={40} height={14} rx={3} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />
            </g>
          ))}
          {/* Bunting: flat triangles, a gentle sway */}
          {Array.from({ length: 13 }, (_, i) => {
            const x = -10 + i * 88;
            const sway = Math.sin(t * 1.6 + i * 0.7) * 3;
            return (
              <path
                key={i}
                d={`M ${x} 962 L ${x + 64} 962 L ${x + 32 + sway} ${1010 + Math.abs(sway)} Z`}
                fill={flags[i % 3]}
                stroke={TONES.inkSoft}
                strokeWidth={2.5}
                strokeLinejoin="round"
                opacity={0.8}
              />
            );
          })}
        </g>

        <InteriorStage parallax={parallax} wallTint={TONES.paperWarm} />

        {/* Near plane: display stands with exhibits */}
        <g transform={`translate(${parallax * 24} 0)`}>
          <rect x={30} y={1220} width={190} height={138} rx={6} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <path d="M 70 1220 L 70 1176 L 180 1176 L 180 1220" fill="none" stroke={TONES.inkSoft} strokeWidth={3.5} />
          <circle cx={125} cy={1160} r={18} fill={tint} stroke={TONES.inkSoft} strokeWidth={3} />
          <rect x={862} y={1240} width={190} height={118} rx={6} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={3.5} />
          <rect x={900} y={1196} width={56} height={44} rx={4} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={3} />
          <rect x={966} y={1210} width={44} height={30} rx={4} fill={accentColor} opacity={0.7} stroke={TONES.inkSoft} strokeWidth={3} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

/**
 * Landmark (V7): a Han-dynasty palace courtyard. Pale sky over a sweeping tiled roof line (kept
 * above the stage but low-contrast in the text band), red lacquer columns, a round moon gate,
 * hanging lanterns and a stone-paved court.
 */
const HanCourt: React.FC<BackgroundProps> = ({ accent = "coral", parallax = 0, weather = "clear" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];
  const lacquer = COLORS.coral;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <rect x={0} y={0} width={1080} height={1358} fill={TONES.paperLight} opacity={0.5} />
        {weather !== "rain" && <circle cx={880} cy={150} r={64} fill={TONES.amberSoft} />}

        {/* Far plane: distant mountains and a pagoda silhouette, pure tone */}
        <g transform={`translate(${parallax * 8} 0)`} fill={TONES.paperWarm}>
          <path d="M -40 900 L 150 700 L 300 820 L 470 640 L 640 830 L 820 700 L 1120 900 Z" opacity={0.75} />
          <g opacity={0.9}>
            <rect x={850} y={660} width={50} height={220} />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M ${820 - i * 4} ${700 + i * 70} L ${930 + i * 4} ${700 + i * 70} L 905 ${680 + i * 70} L 845 ${680 + i * 70} Z`} />
            ))}
          </g>
        </g>

        {/* Mid plane: courtyard wall with a moon gate, pavilion roof and red columns */}
        <g transform={`translate(${parallax * 18} 0)`}>
          <rect x={-60} y={930} width={1200} height={428} fill={TONES.paperWarm} stroke={TONES.inkFaint} strokeWidth={3.5} />
          {/* Wall coping tiles */}
          <rect x={-60} y={910} width={1200} height={26} rx={6} fill={TONES.inkMuted} opacity={0.55} />
          {/* Moon gate */}
          <circle cx={540} cy={1150} r={150} fill={TONES.paperLight} stroke={TONES.inkSoft} strokeWidth={4.5} />
          <rect x={360} y={1290} width={360} height={70} fill={TONES.paperWarm} />
          <line x1={390} y1={1290} x2={690} y2={1290} stroke={TONES.inkSoft} strokeWidth={4} />
          <path d="M 470 1250 Q 540 1180 610 1250" fill="none" stroke={TONES.inkFaint} strokeWidth={3} />
          {/* Pavilion on the left: sweeping roof, two red columns */}
          <g>
            <path d="M -40 812 Q 150 840 330 790 L 300 850 L -20 850 Z" fill={TONES.inkSoft} opacity={0.82} />
            <path d="M -40 812 Q 150 840 330 790" fill="none" stroke={TONES.inkSoft} strokeWidth={5} strokeLinecap="round" />
            <g stroke={TONES.paperDeep} strokeWidth={3} opacity={0.5}>
              {Array.from({ length: 9 }, (_, i) => (
                <line key={i} x1={-10 + i * 36} y1={822} x2={-6 + i * 36} y2={848} />
              ))}
            </g>
            <rect x={20} y={850} width={26} height={508} fill={lacquer} opacity={0.8} stroke={TONES.inkSoft} strokeWidth={3} />
            <rect x={250} y={850} width={26} height={508} fill={lacquer} opacity={0.8} stroke={TONES.inkSoft} strokeWidth={3} />
            <rect x={10} y={850} width={276} height={22} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={3} />
          </g>
          {/* Right: a red column pair and a tiled eave */}
          <path d="M 760 842 Q 930 870 1120 830 L 1120 880 L 780 880 Z" fill={TONES.inkSoft} opacity={0.82} />
          <rect x={820} y={880} width={26} height={478} fill={lacquer} opacity={0.8} stroke={TONES.inkSoft} strokeWidth={3} />
          <rect x={1020} y={880} width={26} height={478} fill={lacquer} opacity={0.8} stroke={TONES.inkSoft} strokeWidth={3} />
        </g>

        {/* Hanging lanterns under the eaves, a gentle sway */}
        {[
          { x: 150, y: 872, ph: 0 },
          { x: 930, y: 900, ph: 1.4 },
        ].map((l, i) => (
          <g key={i} transform={`translate(${parallax * 24} 0) rotate(${Math.sin(t * 0.9 + l.ph) * 3} ${l.x} ${l.y})`}>
            <line x1={l.x} y1={l.y} x2={l.x} y2={l.y + 40} stroke={TONES.inkSoft} strokeWidth={3} />
            <ellipse cx={l.x} cy={l.y + 74} rx={30} ry={36} fill={accentColor} opacity={0.85} stroke={TONES.inkSoft} strokeWidth={3} />
            <rect x={l.x - 16} y={l.y + 36} width={32} height={8} rx={2} fill={TONES.inkSoft} />
            <rect x={l.x - 16} y={l.y + 104} width={32} height={8} rx={2} fill={TONES.inkSoft} />
            <line x1={l.x} y1={l.y + 112} x2={l.x} y2={l.y + 134} stroke={accentColor} strokeWidth={4} strokeLinecap="round" />
          </g>
        ))}

        {/* Near plane: stone-paved court aligned with groundY = 0.735 */}
        <g transform={`translate(${parallax * 30} 0)`}>
          <rect x={-120} y={1358} width={1320} height={600} fill={TONES.paperDeep} opacity={0.6} />
          <line x1={-120} y1={1358} x2={1200} y2={1358} stroke={TONES.inkSoft} strokeWidth={4} opacity={0.65} />
          {Array.from({ length: 4 }, (_, r) => (
            <line key={`r${r}`} x1={-120} y1={1420 + r * 90} x2={1200} y2={1420 + r * 90} stroke={TONES.inkFaint} strokeWidth={2.5} opacity={0.5} />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M ${i * 150 - 60} 1358 L ${i * 165 - 160} 1940`} stroke={TONES.inkFaint} strokeWidth={2.5} opacity={0.45} />
          ))}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const REGISTRY: Record<BackgroundName, React.FC<BackgroundProps>> = {
  workshop: Workshop,
  street: Street,
  field: Field,
  sea: Sea,
  lab: Lab,
  space: Space,
  home: Home,
  ancient: Ancient,
  industrial: Industrial,
  office: Office,
  exhibitionHall: ExhibitionHall,
  hanCourt: HanCourt,
};

/** Falling rain (V7 weather): flat diagonal strokes, deterministic per frame. */
const Rain: React.FC = () => {
  const frame = useCurrentFrame();
  const drops = Array.from({ length: 70 }, (_, i) => {
    const r = Math.sin((i + 1) * 91.17) * 43758.5453;
    const f = r - Math.floor(r);
    const g = Math.sin((i + 1) * 17.31) * 9973.13;
    const h = g - Math.floor(g);
    const speed = 38 + 22 * h;
    const y = ((f * 2100 + frame * speed) % 2100) - 120;
    return { x: (i * 157.3) % 1180 - 50, y, len: 46 + 30 * h };
  });
  return (
    <Svg>
      {drops.map((d, i) => (
        <line key={i} x1={d.x} y1={d.y} x2={d.x - d.len * 0.28} y2={d.y + d.len} stroke={TONES.inkSoft} strokeWidth={3} strokeLinecap="round" opacity={0.42} />
      ))}
    </Svg>
  );
};

export const Background: React.FC<
  BackgroundProps & { name: string; variant?: number; time?: TimeOfDay; weather?: Weather }
> = ({ name, accent, parallax = 0, variant = 0, time = "day", weather = "clear" }) => {
  const Component = REGISTRY[name as BackgroundName] ?? Workshop;
  // Variant 1 (V7): the mirrored arrangement, so a set seen twice in an episode reads differently.
  const mirrored = variant % 2 === 1;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={mirrored ? { transform: "scaleX(-1)" } : undefined}>
        <Component accent={accent} parallax={mirrored ? -parallax : parallax} weather={weather} />
      </AbsoluteFill>
      {time === "dusk" && (
        <>
          <AbsoluteFill style={{ backgroundColor: "#E8936B", mixBlendMode: "multiply", opacity: 0.2 }} />
          <AbsoluteFill style={{ backgroundColor: COLORS.night, mixBlendMode: "multiply", opacity: 0.08 }} />
        </>
      )}
      {weather === "rain" && (
        <>
          <AbsoluteFill style={{ backgroundColor: "#8A9096", mixBlendMode: "multiply", opacity: 0.16 }} />
          {OUTDOOR.has(name as BackgroundName) && <Rain />}
        </>
      )}
    </AbsoluteFill>
  );
};

export const BACKGROUND_COMPONENTS = REGISTRY;
