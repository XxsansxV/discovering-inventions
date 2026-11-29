import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, type ColorName } from "../../theme";

export type BackgroundName =
  | "workshop"
  | "street"
  | "field"
  | "sea"
  | "lab"
  | "space"
  | "home";

export const BACKGROUND_NAMES: BackgroundName[] = [
  "workshop",
  "street",
  "field",
  "sea",
  "lab",
  "space",
  "home",
];

export type BackgroundProps = {
  accent?: ColorName;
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
  opacity = 0.5,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    <path
      d="M -60 10 Q -64 -18 -38 -22 Q -32 -50 -2 -44 Q 16 -60 40 -42 Q 68 -44 66 -16 Q 84 -2 62 10 Z"
      fill={COLORS.paper}
      stroke={COLORS.ink}
      strokeWidth={4}
      strokeLinejoin="round"
    />
  </g>
);

const ground = (
  <>
    <path d="M 0 1450 L 1080 1450" stroke={COLORS.ink} strokeWidth={6} opacity={0.55} />
    <path d="M 0 1536 L 1080 1536" stroke={COLORS.ink} strokeWidth={4} opacity={0.2} />
    {Array.from({ length: 7 }, (_, i) => (
      <path
        key={i}
        d={`M ${i * 170 - 40} 1452 L ${i * 170 - 100} 1920`}
        stroke={COLORS.ink}
        strokeWidth={3}
        opacity={0.12}
      />
    ))}
  </>
);

const Workshop: React.FC<BackgroundProps> = ({ accent = "amber" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {ground}

        {/* Hanging work lamp */}
        <g transform={`rotate(${Math.sin(t * 0.9) * 1.6} 540 0)`}>
          <line x1={540} y1={0} x2={540} y2={104} stroke={COLORS.ink} strokeWidth={4} />
          <path
            d="M 486 104 L 594 104 L 574 168 L 506 168 Z"
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <circle cx={540} cy={166} r={17} fill={accentColor} stroke={COLORS.ink} strokeWidth={4} />
        </g>

        {/* Pegboard */}
        <rect
          x={70}
          y={300}
          width={420}
          height={500}
          rx={10}
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={6}
        />
        {Array.from({ length: 9 }, (_, row) =>
          Array.from({ length: 8 }, (_, col) => (
            <circle
              key={`${row}-${col}`}
              cx={104 + col * 48}
              cy={332 + row * 52}
              r={3}
              fill={COLORS.ink}
              opacity={0.22}
            />
          )),
        )}

        {/* Tools on the pegboard */}
        <g stroke={COLORS.ink} strokeWidth={5} strokeLinecap="round" fill="none">
          <path d="M 128 372 L 158 470" />
          <path d="M 112 372 L 174 372 L 174 392 L 112 392 Z" fill={COLORS.paper} />
          <path d="M 250 360 Q 232 388 250 408 L 266 392 L 258 372 Z" fill={COLORS.paper} />
          <path d="M 250 408 L 282 472" />
          <path d="M 352 352 L 352 470" />
          <path d="M 352 352 L 388 366 L 388 390 L 352 376 Z" fill={COLORS.paper} />
          <path d="M 420 380 L 420 470" />
          <path d="M 404 470 L 436 470 L 428 438 L 412 438 Z" fill={COLORS.paper} />
        </g>

        {/* Window */}
        <rect
          x={720}
          y={286}
          width={292}
          height={330}
          rx={8}
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={6}
        />
        <circle cx={878} cy={382} r={48} fill={accentColor} />
        <path d="M 720 470 L 1012 470" stroke={COLORS.ink} strokeWidth={4} opacity={0.4} />
        <path d="M 866 286 L 866 616" stroke={COLORS.ink} strokeWidth={4} opacity={0.4} />
        <path d="M 720 470 L 1012 470" stroke={COLORS.ink} strokeWidth={4} opacity={0.4} />

        {/* Shelf and jars */}
        <path d="M 650 780 L 1030 780" stroke={COLORS.ink} strokeWidth={7} strokeLinecap="round" />
        <rect
          x={690}
          y={716}
          width={58}
          height={64}
          rx={6}
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
        <rect x={694} y={742} width={50} height={34} rx={4} fill={accentColor} opacity={0.75} />
        <rect
          x={784}
          y={690}
          width={48}
          height={90}
          rx={8}
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
        <rect x={788} y={736} width={40} height={40} rx={5} fill={COLORS.teal} opacity={0.6} />
        <circle cx={906} cy={744} r={32} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
        <path d="M 906 712 L 906 738" stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" />

        {/* Workbench */}
        <rect
          x={60}
          y={1258}
          width={960}
          height={28}
          rx={6}
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={6}
        />
        <rect
          x={88}
          y={1286}
          width={904}
          height={150}
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={5}
        />
        <path d="M 88 1356 L 992 1356" stroke={COLORS.ink} strokeWidth={3} opacity={0.25} />
        <path d="M 150 1436 L 150 1450" stroke={COLORS.ink} strokeWidth={6} />
        <path d="M 930 1436 L 930 1450" stroke={COLORS.ink} strokeWidth={6} />
        <g stroke={COLORS.ink} strokeWidth={5} fill={COLORS.paper} strokeLinejoin="round">
          <rect x={140} y={1218} width={76} height={40} rx={4} />
          <path d="M 176 1218 L 176 1180 L 190 1180 L 190 1218" />
          <circle cx={176} cy={1172} r={10} fill={accentColor} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Street: React.FC<BackgroundProps> = ({ accent = "teal" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  const windows = (x: number, y: number, cols: number, rows: number) =>
    Array.from({ length: cols * rows }, (_, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      return (
        <rect
          key={`${x}-${y}-${index}`}
          x={x + col * 62}
          y={y + row * 78}
          width={38}
          height={48}
          rx={3}
          fill={index % 5 === 0 ? accentColor : COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={3}
        />
      );
    });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <Cloud x={210 + Math.sin(t * 0.18) * 12} y={300} scale={1.05} opacity={0.45} />
        <Cloud x={700 + Math.sin(t * 0.14 + 2) * 16} y={210} scale={0.8} opacity={0.35} />

        {/* Buildings */}
        <g>
          <rect
            x={30}
            y={800}
            width={250}
            height={650}
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={6}
          />
          {windows(58, 840, 3, 5)}
          <rect
            x={330}
            y={680}
            width={286}
            height={770}
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={6}
          />
          {windows(360, 720, 3, 6)}
          <rect
            x={650}
            y={860}
            width={300}
            height={590}
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={6}
          />
          {windows(682, 900, 3, 4)}
          <rect
            x={980}
            y={760}
            width={130}
            height={690}
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={6}
          />
          {windows(998, 800, 1, 5)}
        </g>

        {/* Awning */}
        <path
          d="M 330 760 L 616 760 L 596 806 L 350 806 Z"
          fill={accentColor}
          stroke={COLORS.ink}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <path d="M 366 760 L 366 806 M 436 760 L 436 806 M 506 760 L 506 806" stroke={COLORS.ink} strokeWidth={3} />

        {/* Road and sidewalk */}
        <rect x={0} y={1450} width={1080} height={470} fill={COLORS.paper} />
        <path d="M 0 1450 L 1080 1450" stroke={COLORS.ink} strokeWidth={7} />
        <path d="M 0 1512 L 1080 1512" stroke={COLORS.ink} strokeWidth={4} opacity={0.35} />
        {Array.from({ length: 6 }, (_, i) => (
          <rect
            key={i}
            x={40 + i * 190}
            y={1660}
            width={90}
            height={12}
            rx={6}
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={3}
            opacity={0.5}
          />
        ))}

        {/* Street lamp */}
        <path d="M 900 1450 L 900 900" stroke={COLORS.ink} strokeWidth={9} strokeLinecap="round" />
        <path d="M 900 900 Q 900 862 938 862" stroke={COLORS.ink} strokeWidth={7} fill="none" strokeLinecap="round" />
        <path
          d="M 908 862 L 968 862 L 954 900 L 922 900 Z"
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <circle cx={938} cy={898} r={12} fill={accentColor} />
        <ellipse cx={900} cy={1450} rx={26} ry={8} fill={COLORS.ink} opacity={0.12} />
      </Svg>
    </AbsoluteFill>
  );
};

const Field: React.FC<BackgroundProps> = ({ accent = "amber" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <circle cx={830} cy={310} r={88} fill={accentColor} />
        <Cloud x={210 + Math.sin(t * 0.16) * 14} y={270} scale={0.95} opacity={0.4} />
        <Cloud x={640 + Math.sin(t * 0.12 + 1) * 10} y={430} scale={0.62} opacity={0.3} />

        {/* Birds */}
        <g stroke={COLORS.ink} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.55}>
          <path d="M 300 560 Q 314 546 328 560 Q 342 546 356 560" />
          <path d="M 380 512 Q 390 502 400 512 Q 410 502 420 512" />
        </g>

        {/* Hills */}
        <path
          d="M 0 1220 Q 220 1080 470 1200 Q 760 1330 1080 1160 L 1080 1536 L 0 1536 Z"
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={6}
          strokeLinejoin="round"
        />
        <path
          d="M 0 1350 Q 300 1240 620 1330 Q 860 1390 1080 1300 L 1080 1536 L 0 1536 Z"
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={5}
          strokeLinejoin="round"
        />

        {/* Tree */}
        <g>
          <path d="M 168 1320 L 176 1130 L 196 1130 L 204 1320 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <circle cx={186} cy={1078} r={78} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <circle cx={128} cy={1122} r={46} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <circle cx={246} cy={1122} r={44} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
        </g>

        {/* Fence */}
        <g stroke={COLORS.ink} strokeWidth={6} strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1={650 + i * 56} y1={1370} x2={650 + i * 56} y2={1440} />
          ))}
          <line x1={640} y1={1390} x2={1060} y2={1390} />
          <line x1={640} y1={1420} x2={1060} y2={1420} />
        </g>

        {/* Grass */}
        <g stroke={COLORS.ink} strokeWidth={3} strokeLinecap="round" opacity={0.5}>
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M ${40 + i * 76} 1500 q 6 -16 12 -22`} fill="none" />
          ))}
        </g>
        <path d="M 0 1536 L 1080 1536" stroke={COLORS.ink} strokeWidth={4} opacity={0.3} />
      </Svg>
    </AbsoluteFill>
  );
};

const Sea: React.FC<BackgroundProps> = ({ accent = "teal" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        <circle cx={820} cy={280} r={78} fill={COLORS.amber} />
        <Cloud x={230 + Math.sin(t * 0.15) * 14} y={260} scale={0.9} opacity={0.4} />
        <Cloud x={640 + Math.sin(t * 0.11 + 1) * 10} y={400} scale={0.6} opacity={0.3} />

        {/* Sea */}
        <rect x={0} y={1110} width={1080} height={426} fill={accentColor} opacity={0.16} />
        <path d="M 0 1110 L 1080 1110" stroke={COLORS.ink} strokeWidth={6} />
        <g stroke={COLORS.ink} strokeWidth={4} fill="none" opacity={0.5}>
          {Array.from({ length: 6 }, (_, i) => {
            const y = 1170 + i * 56;
            const shift = Math.sin(t * 0.8 + i) * 16;
            return (
              <path
                key={i}
                d={`M ${60 + shift} ${y} q 24 -14 48 0 q 24 14 48 0 q 24 -14 48 0`}
              />
            );
          })}
        </g>

        {/* Lighthouse */}
        <g>
          <path
            d="M 150 1450 L 176 830 L 236 830 L 262 1450 Z"
            fill={COLORS.paper}
            stroke={COLORS.ink}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <path d="M 168 1080 L 248 1080 L 252 1150 L 164 1150 Z" fill={COLORS.ink} opacity={0.85} />
          <path d="M 158 1240 L 254 1240 L 258 1310 L 154 1310 Z" fill={COLORS.ink} opacity={0.85} />
          <rect x={162} y={796} width={88} height={38} rx={4} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <circle cx={206} cy={814} r={12} fill={COLORS.amber} />
          <path d="M 162 796 L 132 760 M 250 796 L 280 760" stroke={COLORS.amber} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
          <path d="M 120 1450 L 292 1450" stroke={COLORS.ink} strokeWidth={7} strokeLinecap="round" />
        </g>

        {/* Dock */}
        <g>
          <rect x={330} y={1470} width={620} height={22} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <path d="M 380 1492 L 380 1560 M 470 1492 L 470 1560 M 560 1492 L 560 1560 M 650 1492 L 650 1560 M 740 1492 L 740 1560 M 830 1492 L 830 1560 M 920 1492 L 920 1560" stroke={COLORS.ink} strokeWidth={6} />
          <path d="M 330 1470 L 950 1470" stroke={COLORS.ink} strokeWidth={4} opacity={0.4} />
        </g>

        {/* Boat */}
        <g transform={`translate(${720 + Math.sin(t * 0.7) * 6} ${1260 + Math.sin(t * 1.1) * 4})`}>
          <path d="M -70 0 L 70 0 L 44 34 L -44 34 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 0 0 L 0 -90 L 58 -18 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M -6 0 L -6 -74" stroke={COLORS.ink} strokeWidth={5} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Lab: React.FC<BackgroundProps> = ({ accent = "teal" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {ground}

        {/* Chalkboard */}
        <rect x={70} y={280} width={570} height={380} rx={8} fill={COLORS.ink} />
        <rect x={70} y={280} width={570} height={380} rx={8} fill="none" stroke={COLORS.ink} strokeWidth={10} />
        <g stroke={COLORS.paper} strokeWidth={3} fill="none" opacity={0.85} strokeLinecap="round">
          <path d="M 108 340 L 230 340" />
          <path d="M 108 380 L 196 380" />
          <path d="M 108 420 L 250 420" />
          <path d="M 108 470 Q 148 430 188 470 T 268 470" />
          <path d="M 330 340 L 380 340 M 355 315 L 355 365" />
          <circle cx={480} cy={380} r={34} />
          <path d="M 446 380 L 514 380" />
          <path d="M 108 530 L 300 530" strokeWidth={2} />
        </g>
        <path d="M 70 660 L 640 660" stroke={COLORS.ink} strokeWidth={8} />
        <rect x={96} y={660} width={70} height={10} rx={5} fill={COLORS.paper} />

        {/* Shelf */}
        <path d="M 680 760 L 1030 760" stroke={COLORS.ink} strokeWidth={7} strokeLinecap="round" />
        <g stroke={COLORS.ink} strokeWidth={4} fill={COLORS.paper} strokeLinejoin="round">
          <path d="M 720 760 L 720 704 L 742 704 L 756 672 L 770 704 L 792 704 L 792 760 Z" />
          <rect x={812} y={690} width={54} height={70} rx={6} />
          <path d="M 880 760 L 880 706 L 926 706 L 926 760 Z" />
        </g>
        <rect x={724} y={730} width={64} height={30} fill={accentColor} opacity={0.7} />
        <rect x={816} y={716} width={46} height={44} rx={4} fill={COLORS.amber} opacity={0.6} />

        {/* Bench */}
        <rect x={60} y={1310} width={960} height={30} rx={6} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={6} />
        <rect x={90} y={1340} width={900} height={110} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
        <path d="M 90 1392 L 990 1392" stroke={COLORS.ink} strokeWidth={3} opacity={0.25} />

        {/* Bench equipment */}
        <g stroke={COLORS.ink} strokeWidth={5} fill={COLORS.paper} strokeLinejoin="round">
          <path d="M 700 1310 L 700 1262 L 736 1262 L 744 1230 L 752 1262 L 788 1262 L 788 1310 Z" />
          <rect x={826} y={1256} width={62} height={54} rx={8} />
          <path d="M 846 1256 L 846 1220 M 868 1256 L 868 1220" />
        </g>
        <rect x={704} y={1284} width={80} height={26} fill={accentColor} opacity={0.65} />
        <circle cx={857} cy={1284} r={16} fill={COLORS.amber} opacity={0.8} />

        {/* Stool */}
        <g stroke={COLORS.ink} strokeWidth={6} fill={COLORS.paper}>
          <ellipse cx={320} cy={1380} rx={62} ry={16} />
          <path d="M 274 1390 L 258 1460 M 366 1390 L 382 1460 M 300 1394 L 294 1460 M 340 1394 L 346 1460" fill="none" />
        </g>

        {/* Ceiling light */}
        <g transform={`rotate(${Math.sin(t * 0.8 + 1) * 1.2} 820 0)`}>
          <line x1={820} y1={0} x2={820} y2={96} stroke={COLORS.ink} strokeWidth={4} />
          <path d="M 772 96 L 868 96 L 850 150 L 790 150 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={820} cy={148} r={14} fill={accentColor} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const STARS = Array.from({ length: 44 }, (_, i) => {
  const x = ((i * 137 + 61) % 1000) + 40;
  const y = ((i * 263 + 113) % 1320) + 80;
  const r = 1.6 + ((i * 7) % 5) * 0.7;
  return { x, y, r, phase: (i * 1.7) % 6.28 };
});

const Space: React.FC<BackgroundProps> = ({ accent = "amber" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.night }}>
      <Svg>
        {STARS.map((star, index) => (
          <circle
            key={index}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill={COLORS.paper}
            opacity={0.35 + 0.45 * Math.abs(Math.sin(t * 0.7 + star.phase))}
          />
        ))}

        {/* Planet */}
        <g transform={`translate(820 ${470 + Math.sin(t * 0.4) * 4})`}>
          <circle r={132} fill={accentColor} />
          <ellipse
            rx={196}
            ry={44}
            fill="none"
            stroke={COLORS.paper}
            strokeWidth={7}
            opacity={0.8}
            transform="rotate(-18)"
          />
          <circle cx={-42} cy={-30} r={18} fill={COLORS.night} opacity={0.18} />
          <circle cx={30} cy={44} r={26} fill={COLORS.night} opacity={0.14} />
          <circle cx={62} cy={-52} r={12} fill={COLORS.night} opacity={0.16} />
        </g>

        {/* Moon surface */}
        <path
          d="M -60 1560 Q 220 1480 540 1520 Q 860 1560 1140 1500 L 1140 1980 L -60 1980 Z"
          fill={COLORS.paper}
          stroke={COLORS.ink}
          strokeWidth={6}
        />
        <g fill={COLORS.ink} opacity={0.12}>
          <ellipse cx={240} cy={1640} rx={58} ry={18} />
          <ellipse cx={620} cy={1680} rx={40} ry={13} />
          <ellipse cx={840} cy={1600} rx={30} ry={10} />
          <ellipse cx={450} cy={1580} rx={22} ry={8} />
        </g>

        {/* Little rocket in the distance */}
        <g transform={`translate(${230 + Math.sin(t * 0.5) * 6} 980) rotate(18)`} opacity={0.9}>
          <path d="M 0 -54 Q 26 -18 22 30 L -22 30 Q -26 -18 0 -54 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <path d="M -22 30 L -44 58 L -14 48 Z" fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={4} />
          <path d="M 22 30 L 44 58 L 14 48 Z" fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={4} />
          <circle cx={0} cy={-10} r={11} fill={COLORS.night} stroke={COLORS.ink} strokeWidth={4} />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Home: React.FC<BackgroundProps> = ({ accent = "coral" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const accentColor = COLORS[accent];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper }}>
      <Svg>
        {ground}

        {/* Window with curtains */}
        <rect x={690} y={280} width={300} height={330} rx={6} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={6} />
        <circle cx={840} cy={370} r={44} fill={COLORS.amber} />
        <path d="M 690 450 L 990 450" stroke={COLORS.ink} strokeWidth={4} opacity={0.4} />
        <path d="M 840 280 L 840 610" stroke={COLORS.ink} strokeWidth={4} opacity={0.4} />
        <path
          d={`M 668 268 Q 704 ${330 + Math.sin(t * 0.7) * 6} 686 470 L 712 470 Q 700 340 700 268 Z`}
          fill={accentColor}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
        <path
          d={`M 1012 268 Q 976 ${330 + Math.sin(t * 0.7 + 1) * 6} 994 470 L 968 470 Q 980 340 980 268 Z`}
          fill={accentColor}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
        <path d="M 666 266 L 1014 266" stroke={COLORS.ink} strokeWidth={7} strokeLinecap="round" />

        {/* Wall picture */}
        <rect x={150} y={330} width={250} height={190} rx={4} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={7} />
        <path d="M 166 500 L 230 420 L 280 470 L 330 410 L 384 500 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
        <circle cx={210} cy={390} r={18} fill={COLORS.amber} />

        {/* Sofa */}
        <g>
          <rect x={110} y={1190} width={540} height={150} rx={18} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={6} />
          <rect x={92} y={1090} width={576} height={140} rx={20} fill={accentColor} stroke={COLORS.ink} strokeWidth={6} />
          <rect x={110} y={1190} width={260} height={92} rx={14} fill={accentColor} stroke={COLORS.ink} strokeWidth={5} />
          <rect x={390} y={1190} width={260} height={92} rx={14} fill={accentColor} stroke={COLORS.ink} strokeWidth={5} />
          <path d="M 370 1196 L 370 1340" stroke={COLORS.ink} strokeWidth={4} />
          <path d="M 132 1340 L 132 1380 M 628 1340 L 628 1380" stroke={COLORS.ink} strokeWidth={8} strokeLinecap="round" />
        </g>

        {/* Rug */}
        <ellipse cx={540} cy={1580} rx={400} ry={96} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} opacity={0.9} />
        <ellipse cx={540} cy={1580} rx={330} ry={70} fill="none" stroke={COLORS.ink} strokeWidth={3} opacity={0.25} />

        {/* Floor lamp */}
        <g>
          <path d="M 930 1450 L 930 1040" stroke={COLORS.ink} strokeWidth={7} />
          <ellipse cx={930} cy={1450} rx={44} ry={12} fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={5} />
          <path d="M 872 1040 L 988 1040 L 966 944 L 894 944 Z" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d="M 900 1000 L 960 1000" stroke={COLORS.ink} strokeWidth={3} opacity={0.3} />
        </g>

        {/* Plant */}
        <g>
          <path d="M 760 1450 L 812 1450 L 802 1382 L 770 1382 Z" fill={accentColor} stroke={COLORS.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 786 1382 Q 758 1320 776 1278 Q 802 1330 790 1382" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
          <path d="M 792 1382 Q 832 1330 828 1286 Q 792 1320 786 1382" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
          <path d="M 780 1382 Q 744 1346 730 1310 Q 770 1332 782 1382" fill={COLORS.paper} stroke={COLORS.ink} strokeWidth={4} />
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
};

export const Background: React.FC<BackgroundProps & { name: string }> = ({ name, accent }) => {
  const Component = REGISTRY[name as BackgroundName] ?? Workshop;
  return <Component accent={accent} />;
};

export const BACKGROUND_COMPONENTS = REGISTRY;
