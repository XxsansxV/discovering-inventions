import React from "react";
import { COLORS, TONES } from "../theme";
import { DiagramHalo, mkStroke, type DrawingProps } from "./shared";

/**
 * Pivoted crossed-blade scissors with animated snipping blades, central rivet screw,
 * and ergonomic accent handles (flat 2D editorial craft, 200x200 viewBox).
 */
export const Scissors: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Smooth calm snipping cycle (~0.45 Hz) around the central pivot
  const snip = 0.5 + 0.5 * Math.sin(time * 2.8);
  const halfAngle = 12 + snip * 15; // 12 deg (nearly closed) to 27 deg (open)
  const px = 98;
  const py = 102;

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Subtle flat offset shadow */}
      <g opacity={0.13} transform="translate(5 7)">
        <g transform={`rotate(${-halfAngle} ${px} ${py})`}>
          <path d="M 90 95 L 178 96 Q 184 98 176 105 L 92 110 Z" fill={COLORS.ink} />
          <ellipse cx={50} cy={104} rx={24} ry={17} fill="none" stroke={COLORS.ink} strokeWidth={13} />
        </g>
        <g transform={`rotate(${halfAngle} ${px} ${py})`}>
          <path d="M 90 109 L 178 108 Q 184 106 176 99 L 92 94 Z" fill={COLORS.ink} />
          <ellipse cx={50} cy={100} rx={24} ry={17} fill="none" stroke={COLORS.ink} strokeWidth={13} />
        </g>
      </g>

      {/* Back blade + lower-traveling handle (rotates clockwise when opening) */}
      <g transform={`rotate(${halfAngle} ${px} ${py})`}>
        {/* Steel shank + pointed blade */}
        <path
          d="M 68 104 L 106 112 L 180 105 Q 184 103 177 97 L 104 94 L 68 98 Z"
          fill={TONES.paperDeep}
          {...s}
        />
        {/* Blade bevel line */}
        <path
          d="M 106 100 L 174 101"
          fill="none"
          stroke={TONES.inkSoft}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
        />
        {/* Handle bridge */}
        <path
          d="M 64 96 L 86 96 L 86 107 L 64 107 Z"
          fill={accent}
          {...s}
          strokeWidth={sw * 0.85}
        />
        {/* Outer finger loop */}
        <ellipse cx={46} cy={103} rx={26} ry={19} fill={accent} {...s} />
        {/* Finger loop cutout */}
        <ellipse cx={45} cy={103} rx={14} ry={9.5} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.85} />
      </g>

      {/* Front blade + upper-traveling handle (rotates counter-clockwise when opening) */}
      <g transform={`rotate(${-halfAngle} ${px} ${py})`}>
        {/* Steel shank + pointed blade */}
        <path
          d="M 68 98 L 104 91 L 177 97 Q 184 101 180 105 L 106 108 L 68 104 Z"
          fill={TONES.paperLight}
          {...s}
        />
        {/* Lower honed bevel tone */}
        <path
          d="M 105 101 L 176 101 L 174 104 L 106 106 Z"
          fill={TONES.paperWarm}
        />
        {/* Crisp blade highlight */}
        <path
          d="M 112 96 L 164 98"
          fill="none"
          stroke={COLORS.paper}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
        />
        {/* Handle bridge */}
        <path
          d="M 64 95 L 86 95 L 86 106 L 64 106 Z"
          fill={accent}
          {...s}
          strokeWidth={sw * 0.85}
        />
        {/* Outer thumb loop */}
        <ellipse cx={46} cy={99} rx={26} ry={19} fill={accent} {...s} />
        {/* Thumb loop cutout */}
        <ellipse cx={45} cy={99} rx={14} ry={9.5} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.85} />
        {/* Subtle handle highlight arc */}
        <path
          d="M 32 88 Q 44 82 58 86"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
          opacity={0.75}
        />
      </g>

      {/* Central pivot screw / rivet */}
      <circle cx={px} cy={py} r={10.5} fill={COLORS.amber} {...s} strokeWidth={sw * 0.88} />
      <circle cx={px} cy={py} r={5.5} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.55} />
      <line
        x1={px - 3.6}
        y1={py - 2.2}
        x2={px + 3.6}
        y2={py + 2.2}
        stroke={COLORS.ink}
        strokeWidth={sw * 0.58}
        strokeLinecap="round"
      />
    </g>
  );
};

/**
 * Ancient Egyptian one-piece bronze U-spring shears with curved elastic arch
 * connecting two opposing blades that gently press closed and spring back open.
 */
export const SpringScissors: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Smooth press-and-release elasticity cycle
  const press = 0.5 + 0.5 * Math.sin(time * 2.4);
  const flexDeg = 13.5 - press * 9.5; // 13.5 deg open -> 4 deg pressed nearly shut

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Subtle flat offset shadow */}
      <g opacity={0.12} transform="translate(5 7)">
        <path
          d="M 66 64 C 20 60 18 140 66 136"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={18}
          strokeLinecap="round"
        />
      </g>

      {/* Forged curved U-spring bronze arch (back loop) */}
      <path
        d="M 76 62 C 18 52 16 148 76 138 L 76 123 C 35 130 37 70 76 77 Z"
        fill={accent}
        {...s}
      />
      {/* Inner hammered bronze highlight on the spring arch */}
      <path
        d="M 64 69 C 30 66 29 134 64 131"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.65}
        strokeLinecap="round"
        opacity={0.75}
      />
      {/* Forged decorative notches along the outer spring arch */}
      <path
        d="M 28 91 L 36 93 M 27 100 L 35 100 M 28 109 L 36 107"
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.6}
        strokeLinecap="round"
      />

      {/* Lower arm + opposing lower cutting blade (pivots up when squeezed) */}
      <g transform={`rotate(${-flexDeg} 64 128)`}>
        {/* Forged bronze shank */}
        <path
          d="M 64 123 L 114 119 L 114 131 L 64 135 Z"
          fill={accent}
          {...s}
          strokeWidth={sw * 0.9}
        />
        {/* Tapered bronze lower blade */}
        <path
          d="M 108 115 L 178 109 Q 182 111 174 119 L 118 135 L 106 131 Z"
          fill={TONES.paperDeep}
          {...s}
        />
        {/* Honed cutting edge line */}
        <path
          d="M 112 119 L 172 113"
          fill="none"
          stroke={TONES.inkSoft}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
        />
        {/* Forged collar band */}
        <rect x={103} y={116} width={10} height={17} rx={3} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.7} />
      </g>

      {/* Upper arm + opposing upper cutting blade (pivots down when squeezed) */}
      <g transform={`rotate(${flexDeg} 64 72)`}>
        {/* Forged bronze shank */}
        <path
          d="M 64 65 L 114 69 L 114 81 L 64 77 Z"
          fill={accent}
          {...s}
          strokeWidth={sw * 0.9}
        />
        {/* Tapered bronze upper blade */}
        <path
          d="M 106 69 L 118 65 L 174 81 Q 182 89 178 91 L 108 85 Z"
          fill={TONES.paperLight}
          {...s}
        />
        {/* Bevel shading on upper blade */}
        <path
          d="M 110 79 L 174 86 L 173 89 L 108 84 Z"
          fill={TONES.paperWarm}
        />
        {/* Crisp metal glint */}
        <path
          d="M 118 71 L 160 80"
          fill="none"
          stroke={COLORS.paper}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
        />
        {/* Forged collar band */}
        <rect x={103} y={67} width={10} height={17} rx={3} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.7} />
      </g>

      {/* Small forged rivet pin on the spring arch spine */}
      <circle cx={38} cy={100} r={5} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.65} />
    </g>
  );
};

/**
 * Gem-style double-loop wire paper clip gripping a small stack of sheets
 * (flat 2D editorial craft, 200x200 viewBox; the clip glints with a calm slow sweep).
 */
export const PaperClip: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Calm slow glint travelling down the right-hand wire (~0.2 Hz)
  const glint = 0.5 + 0.5 * Math.sin(time * 1.3);
  const wire =
    "M 88 92 L 88 128 A 10 10 0 0 0 108 128 L 108 70 A 20 20 0 0 0 68 70 L 68 132 A 30 30 0 0 0 128 132 L 128 84";

  return (
    <g>
      {/* Flat offset shadow */}
      <g opacity={0.13} transform="translate(5 7)">
        <rect x={48} y={72} width={100} height={104} rx={4} fill={COLORS.ink} />
      </g>

      {/* Back sheet (tilted, warm) */}
      <g transform="rotate(-5 98 124)">
        <rect x={50} y={68} width={96} height={106} rx={4} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.85} />
      </g>
      {/* Mid sheet */}
      <g transform="rotate(3 98 124)">
        <rect x={50} y={72} width={96} height={104} rx={4} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.85} />
      </g>
      {/* Front sheet with text rules */}
      <rect x={52} y={76} width={96} height={100} rx={4} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.85} />
      {[142, 154, 166].map((y, i) => (
        <path
          key={y}
          d={"M 62 " + y + " L " + (i === 2 ? 108 : 138) + " " + y}
          fill="none"
          stroke={TONES.inkFaint}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
        />
      ))}

      {/* Wire clip: ink outline underlay, accent wire on top */}
      <path d={wire} fill="none" stroke={COLORS.ink} strokeWidth={sw * 2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={wire} fill="none" stroke={accent} strokeWidth={sw * 1.2} strokeLinecap="round" strokeLinejoin="round" />
      {/* Paper highlight arc on the outer top loop */}
      <path
        d="M 76 58 Q 88 46 100 52"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.5}
        strokeLinecap="round"
        opacity={0.8}
      />
      {/* Slow glint sliding down the right wire */}
      <path
        d={"M 128 " + (96 + glint * 22) + " L 128 " + (108 + glint * 22)}
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.5}
        strokeLinecap="round"
        opacity={0.85}
      />
    </g>
  );
};

/**
 * Ergonomic toothbrush with contoured handle, recessed grip pad, and layered bristle tufts
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const Toothbrush: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Calm gentle rocking motion (~0.35 Hz)
  const rock = Math.sin(time * 2.2) * 3.2;

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      <g transform={`rotate(${-32 + rock} 100 104)`}>
        {/* Subtle flat offset shadow */}
        <g opacity={0.13} transform="translate(5 7)">
          <path
            d="M 24 102 Q 24 94 34 94 L 116 96 L 166 95 Q 176 95 176 103 Q 176 111 166 111 L 116 110 L 34 112 Q 24 112 24 102 Z"
            fill={COLORS.ink}
          />
          <rect x={126} y={70} width={44} height={26} rx={4} fill={COLORS.ink} />
        </g>

        {/* Bristle block (layered tufts) */}
        <path
          d="M 126 96 L 128 71 Q 133 67 138 71 Q 143 67 148 71 Q 153 67 158 71 Q 163 67 168 71 L 170 96 Z"
          fill={TONES.paperLight}
          {...s}
          strokeWidth={sw * 0.9}
        />
        {/* Lower bristle root tone */}
        <rect x={129} y={86} width={38} height={8} fill={TONES.paperWarm} />
        {/* Individual bristle tuft dividers */}
        {[136, 144, 152, 160].map((x) => (
          <line
            key={x}
            x1={x}
            y1={72}
            x2={x}
            y2={94}
            stroke={TONES.inkSoft}
            strokeWidth={sw * 0.52}
            strokeLinecap="round"
          />
        ))}
        {/* Accent tip band on bristles */}
        <path
          d="M 130 74 L 166 74"
          fill="none"
          stroke={COLORS.teal}
          strokeWidth={sw * 0.7}
          strokeLinecap="round"
          opacity={0.75}
        />

        {/* Contoured handle & tapered neck */}
        <path
          d="M 22 103 Q 22 93 34 93 L 96 95 L 122 96 L 168 95 Q 178 95 178 103 Q 178 111 168 111 L 122 110 L 96 111 L 34 113 Q 22 113 22 103 Z"
          fill={accent}
          {...s}
        />

        {/* Recessed thumb grip pad */}
        <rect
          x={38}
          y={97}
          width={44}
          height={12}
          rx={6}
          fill={TONES.paperWarm}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.65}
        />
        {/* Grip texture ridges */}
        {[48, 56, 64, 72].map((x) => (
          <line
            key={x}
            x1={x}
            y1={100}
            x2={x}
            y2={106}
            stroke={TONES.inkSoft}
            strokeWidth={sw * 0.48}
            strokeLinecap="round"
          />
        ))}

        {/* Neck collar ring */}
        <line
          x1={110}
          y1={96}
          x2={110}
          y2={110}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.65}
          strokeLinecap="round"
        />

        {/* Crisp paper highlight along upper handle */}
        <path
          d="M 88 98 L 120 99"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.5}
          strokeLinecap="round"
          opacity={0.8}
        />
      </g>
    </g>
  );
};

/**
 * Classic Walter Hunt-style safety pin with coiled spring loop, tempered wire shaft,
 * and protective clasp guard (flat 2D editorial craft, 200x200 viewBox).
 */
export const SafetyPin: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Subtle calm breathing flex on the pin arm (~0.35 Hz)
  const flex = 0.5 + 0.5 * Math.sin(time * 2.2);
  const armDrop = flex * 2.5;

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      <g transform="rotate(-26 100 100)">
        {/* Subtle flat offset shadow */}
        <g opacity={0.13} transform="translate(5 7)">
          <circle cx={46} cy={100} r={19} fill="none" stroke={COLORS.ink} strokeWidth={12} />
          <path d="M 46 84 L 146 84 L 146 114 L 46 114" fill="none" stroke={COLORS.ink} strokeWidth={11} strokeLinecap="round" />
          <rect x={136} y={76} width={38} height={46} rx={12} fill={COLORS.ink} />
        </g>

        {/* Upper fixed wire spine (ink underlay + accent core) */}
        <path
          d="M 46 84 L 146 84"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 2.3}
          strokeLinecap="round"
        />
        <path
          d="M 46 84 L 146 84"
          fill="none"
          stroke={accent}
          strokeWidth={sw * 1.05}
          strokeLinecap="round"
        />

        {/* Lower spring-loaded pointed pin shaft */}
        <path
          d={`M 48 116 L 146 ${110 + armDrop}`}
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 2.1}
          strokeLinecap="round"
        />
        <path
          d={`M 48 116 L 146 ${110 + armDrop}`}
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.95}
          strokeLinecap="round"
        />

        {/* Coiled spring loop on the left (double-turn detail) */}
        <circle cx={46} cy={100} r={17} fill="none" stroke={COLORS.ink} strokeWidth={sw * 2.35} />
        <circle cx={46} cy={100} r={17} fill="none" stroke={accent} strokeWidth={sw * 1.05} />
        <circle cx={46} cy={100} r={9.5} fill={TONES.paperWarm} stroke={COLORS.ink} strokeWidth={sw * 0.72} />
        {/* Inner coil glint */}
        <path
          d="M 35 90 Q 43 82 54 85"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.45}
          strokeLinecap="round"
          opacity={0.85}
        />

        {/* Protective clasp head / guard hood on the right */}
        <path
          d="M 136 80 Q 136 74 146 74 L 160 74 Q 174 74 174 97 Q 174 120 158 120 L 144 120 Q 136 120 136 112 L 136 104 L 154 104 Q 158 104 158 97 Q 158 90 152 90 L 136 90 Z"
          fill={accent}
          {...s}
          strokeWidth={sw * 0.95}
        />
        {/* Recessed safety catch groove inside clasp */}
        <path
          d="M 142 93 L 158 93 Q 163 93 163 99 L 163 107 Q 163 113 157 113 L 142 113 Z"
          fill={TONES.paperDeep}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.62}
          strokeLinejoin="round"
        />
        {/* Tucked needle tip safely seated inside guard */}
        <path
          d={`M 142 ${108 + armDrop * 0.4} L 156 103 L 142 ${101 + armDrop * 0.4} Z`}
          fill={TONES.paperLight}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.45}
          strokeLinejoin="round"
        />
        {/* Stamped clasp highlight & crease */}
        <path
          d="M 146 80 L 161 80"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.52}
          strokeLinecap="round"
          opacity={0.8}
        />
        {/* Crisp highlight along upper wire */}
        <path
          d="M 74 82 L 118 82"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.45}
          strokeLinecap="round"
          opacity={0.8}
        />
      </g>
    </g>
  );
};

/**
 * Countertop microwave oven with glowing viewing window, spinning dish, steam wisp,
 * digital timer, and tactile dials (flat 2D editorial craft, 200x200 viewBox).
 */
export const Microwave: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Calm slow steam wisp drift (~0.4 Hz)
  const drift = Math.sin(time * 2.5) * 3;

  return (
    <g>
      {/* Sturdy rubber feet touching y = 182 (groundBottomFrac: 0.91) */}
      <rect x={32} y={170} width={22} height={12} rx={4} fill={COLORS.ink} />
      <rect x={146} y={170} width={22} height={12} rx={4} fill={COLORS.ink} />

      {/* Outer cabinet shell */}
      <rect x={20} y={54} width={160} height={118} rx={12} fill={TONES.paperLight} {...s} />
      {/* Subtle bottom cabinet bevel */}
      <path d="M 24 162 L 176 162 L 176 168 Q 176 170 172 170 L 28 170 Q 24 170 24 168 Z" fill={TONES.paperWarm} />

      {/* Top vent slits */}
      {[42, 54, 66, 78].map((x) => (
        <line
          key={x}
          x1={x}
          y1={62}
          x2={x + 6}
          y2={62}
          stroke={TONES.inkSoft}
          strokeWidth={sw * 0.48}
          strokeLinecap="round"
        />
      ))}

      {/* Door recessed frame */}
      <rect x={29} y={70} width={104} height={92} rx={7} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.8} />

      {/* Viewing window with warm lit interior */}
      <rect x={36} y={78} width={82} height={76} rx={5} fill={TONES.amberSoft} {...s} strokeWidth={sw * 0.85} />
      {/* Turntable platter */}
      <line x1={46} y1={142} x2={108} y2={142} stroke={COLORS.ink} strokeWidth={sw * 0.72} strokeLinecap="round" />
      {/* Warming bowl inside */}
      <path
        d="M 58 124 L 96 124 Q 94 140 77 140 Q 60 140 58 124 Z"
        fill={accent}
        {...s}
        strokeWidth={sw * 0.7}
      />
      {/* Gentle animated steam wisps */}
      <path
        d={`M ${68 + drift * 0.4} 116 Q ${65 - drift * 0.4} 106 ${70 + drift * 0.4} 98`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.55}
        strokeLinecap="round"
        opacity={0.7}
      />
      <path
        d={`M ${84 - drift * 0.4} 116 Q ${87 + drift * 0.4} 106 ${82 - drift * 0.4} 96`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.55}
        strokeLinecap="round"
        opacity={0.7}
      />
      {/* Diagonal glass sheen lines */}
      <line x1={44} y1={94} x2={56} y2={84} stroke={TONES.paperLight} strokeWidth={sw * 0.52} strokeLinecap="round" opacity={0.85} />
      <line x1={44} y1={104} x2={64} y2={86} stroke={TONES.paperLight} strokeWidth={sw * 0.42} strokeLinecap="round" opacity={0.7} />

      {/* Vertical door handle */}
      <rect x={123} y={88} width={7} height={54} rx={3.5} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.65} />

      {/* Right control panel */}
      <rect x={140} y={70} width={32} height={92} rx={6} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.75} />
      {/* Digital timer display */}
      <rect x={145} y={77} width={22} height={14} rx={3} fill={COLORS.ink} />
      <line x1={149} y1={84} x2={154} y2={84} stroke={COLORS.amber} strokeWidth={sw * 0.55} strokeLinecap="round" />
      <line x1={158} y1={84} x2={163} y2={84} stroke={COLORS.amber} strokeWidth={sw * 0.55} strokeLinecap="round" />

      {/* Two rotary dials */}
      <circle cx={156} cy={108} r={9} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.65} />
      <line x1={156} y1={108} x2={161} y2={103} stroke={COLORS.ink} strokeWidth={sw * 0.55} strokeLinecap="round" />

      <circle cx={156} cy={131} r={9} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.65} />
      <line x1={156} y1={131} x2={156} y2={125} stroke={COLORS.ink} strokeWidth={sw * 0.55} strokeLinecap="round" />

      {/* Start button */}
      <rect x={146} y={146} width={20} height={10} rx={4} fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={sw * 0.55} />
    </g>
  );
};

/**
 * WWII cavity magnetron cross-section with 6 resonant cavities, central cathode,
 * waveguide output horn, and pulsing microwave arcs (flat 2D editorial craft, 200x200 viewBox).
 */
export const Magnetron: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Calm slow wave pulse (~0.45 Hz)
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.8);
  const cx = 86;
  const cy = 102;
  const angles = [0, 60, 120, 180, 240, 300];

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Subtle flat offset shadow */}
      <g opacity={0.13} transform="translate(5 7)">
        <circle cx={cx} cy={cy} r={52} fill={COLORS.ink} />
        <rect x={128} y={90} width={34} height={24} rx={4} fill={COLORS.ink} />
      </g>

      {/* Top and bottom cooling fins */}
      {[64, 78, 92, 106].map((x) => (
        <g key={x}>
          <line x1={x} y1={42} x2={x} y2={54} stroke={COLORS.ink} strokeWidth={sw * 0.8} strokeLinecap="round" />
          <line x1={x} y1={150} x2={x} y2={162} stroke={COLORS.ink} strokeWidth={sw * 0.8} strokeLinecap="round" />
        </g>
      ))}

      {/* Waveguide output neck & flange on right */}
      <path d="M 128 92 L 156 92 L 156 112 L 128 112 Z" fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.85} />
      <rect x={152} y={85} width={9} height={34} rx={3} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />

      {/* Outer cylindrical copper/amber anode block */}
      <circle cx={cx} cy={cy} r={50} fill={accent} {...s} />
      {/* Inner machined ring */}
      <circle cx={cx} cy={cy} r={42} fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.45} opacity={0.55} />

      {/* 6 radially arranged keyhole resonant cavities */}
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const hx = cx + Math.cos(rad) * 29;
        const hy = cy + Math.sin(rad) * 29;
        const sx = cx + Math.cos(rad) * 16;
        const sy = cy + Math.sin(rad) * 16;
        return (
          <g key={deg}>
            <line x1={sx} y1={sy} x2={hx} y2={hy} stroke={COLORS.ink} strokeWidth={sw * 1.15} strokeLinecap="round" />
            <circle cx={hx} cy={hy} r={8.5} fill={TONES.paperWarm} stroke={COLORS.ink} strokeWidth={sw * 0.72} />
          </g>
        );
      })}

      {/* Central interaction chamber & hot cathode core */}
      <circle cx={cx} cy={cy} r={16} fill={TONES.paperDeep} stroke={COLORS.ink} strokeWidth={sw * 0.8} />
      <circle cx={cx} cy={cy} r={6.5} fill={COLORS.coral} stroke={COLORS.ink} strokeWidth={sw * 0.65} />

      {/* Radiating microwave arcs exiting waveguide */}
      <path
        d="M 167 91 Q 174 102 167 113"
        fill="none"
        stroke={COLORS.teal}
        strokeWidth={sw * 0.85}
        strokeLinecap="round"
        opacity={0.55 + pulse * 0.45}
      />
      <path
        d="M 176 84 Q 186 102 176 120"
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.75}
        strokeLinecap="round"
        opacity={0.35 + (1 - pulse) * 0.55}
      />
    </g>
  );
};
