/**
 * Single source of truth for every enumerated value an episode may use.
 *
 * This module is intentionally dependency-free (no React, no Remotion) so it can be
 * imported by the composition (webpack), by `tsc`, and directly by Node scripts
 * (`node scripts/validate.ts`, catalog sync) via native TypeScript type stripping.
 *
 * Components derive their TypeScript types from these arrays and use
 * `Record<Name, …>` maps, so adding a value here without implementing it is a type error.
 */

export const BACKGROUND_NAMES = [
  "workshop",
  "street",
  "field",
  "sea",
  "lab",
  "space",
  "home",
  "ancient",
  "industrial",
  "office",
  /** Landmark: a mid-19th-century iron-and-glass exhibition hall (New York Crystal Palace, 1853). */
  "exhibitionHall",
  /** Landmark: a Han-dynasty palace courtyard (China, ~200 SM – 220 M): tiled roofs, red columns, moon gate. */
  "hanCourt",
] as const;
export type BackgroundName = (typeof BACKGROUND_NAMES)[number];

export const POSE_NAMES = [
  "idle",
  "walk",
  "run",
  "point",
  "think",
  "shrug",
  "surprised",
  "celebrate",
  "fail",
  "carry",
  "pull",
  "build",
  "look-up",
  "sit",
  "hold",
  "ride",
] as const;
export type PoseName = (typeof POSE_NAMES)[number];

export const FACE_NAMES = [
  "neutral",
  "happy",
  "surprised",
  "worried",
  "thinking",
  "smug",
  "determined",
  "eureka",
] as const;
export type FaceName = (typeof FACE_NAMES)[number];

export const ACCESSORY_NAMES = [
  "topHat",
  "bowler",
  "goggles",
  "labCoat",
  "cap",
  "crown",
  "toolbelt",
  "scarf",
  "glasses",
  "wig",
  "apron",
  "flatCap",
  "aviatorCap",
  "bonnet",
] as const;
export type AccessoryName = (typeof ACCESSORY_NAMES)[number];

export const PROP_NAMES = [
  "wheel",
  "solidWheel",
  "pottersWheel",
  "clayLump",
  "sack",
  "rope",
  "woodenCart",
  "spokedCart",
  "axle",
  "lightbulb",
  "gear",
  "crate",
  "clayPot",
  "stickyNote",
  "questionMark",
  "hammer",
  "book",
  "speechBubble",
  "boulder",
  "magnifyingGlass",
  "zipper",
  "claspLocker",
  "buttonBoot",
  "jacket",
  "patentDoc",
  "scissors",
  "springScissors",
  "paperClip",
  "toothbrush",
  "safetyPin",
  "microwave",
  "magnetron",
  "petriDish",
  "fungus",
  "bacteria",
  "pillBottle",
  "burdockBurr",
  "fabricLoop",
  "hookLoopFastener",
  "potato",
  "potatoChip",
  "knife",
  "button",
  "umbrella",
  "fork",
  "bicycle",
  "draisine",
  "airplane",
  "wrightFlyer",
  "elevatorPlatform",
  "safetyBrake",
  "clayTablet",
  "papyrusScroll",
  "bambooSlips",
  "paperSheet",
] as const;
export type PropName = (typeof PROP_NAMES)[number];

export const PROP_ENTERS = ["popIn", "slideUp", "drawIn", "none"] as const;
export type PropEnter = (typeof PROP_ENTERS)[number];

export const PROP_PLACEMENTS = ["grounded", "floating", "held"] as const;
export type PropPlacementName = (typeof PROP_PLACEMENTS)[number];

/** Every palette color (keys of `COLORS` in theme.ts, enforced there with `satisfies`). */
export const COLOR_NAMES = ["paper", "ink", "amber", "teal", "coral", "night"] as const;
export type CatalogColorName = (typeof COLOR_NAMES)[number];

/** Colors a script may choose for accents, prop tints and callouts. */
export const ACCENT_NAMES = ["amber", "teal", "coral"] as const;
export type AccentName = (typeof ACCENT_NAMES)[number];

export const CHARACTER_COLORS = ["ink", "paper"] as const;

/**
 * Camera moves (src/layout/camera.ts). The last four are V13's motivated moves: `tiltUp` rises over
 * a tall subject, `trackWith` follows whoever moves, `snapZoom` punches in on a word, `whipTo`
 * whips onto the subject on a word (`cameraAtMs`).
 */
export const CAMERA_MOVES = ["pushIn", "pullOut", "pan", "static", "tiltUp", "trackWith", "snapZoom", "whipTo"] as const;
export type CameraMove = (typeof CAMERA_MOVES)[number];

export const SHOT_NAMES = ["wide", "medium", "closeup"] as const;
export type ShotName = (typeof SHOT_NAMES)[number];

export const TRANSITION_NAMES = ["cut", "slide", "whipWipe", "paperTear", "iris", "inkSwipe"] as const;
export type TransitionName = (typeof TRANSITION_NAMES)[number];

export const FX_NAMES = ["impactBurst", "sparkle", "dust", "speedLines", "eureka"] as const;
export type FXName = (typeof FX_NAMES)[number];

export const IMAGE_TREATMENTS = ["duotone-torn"] as const;

export const SCRIPT_LANGS = ["id", "en"] as const;
export type ScriptLang = (typeof SCRIPT_LANGS)[number];

export const MUSIC_MOODS = ["curious", "tension", "warm"] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

/* Stickman silhouette modules (REFACTOR_NOTES V15): what makes a named figure recognisable. */
export const HAIR_STYLES = ["none", "bald", "short", "parted", "curly", "long", "bun", "periwig"] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];
export const FACIAL_HAIR = ["none", "beard", "moustache", "sideburns", "goatee"] as const;
export type FacialHair = (typeof FACIAL_HAIR)[number];
export const BUILDS = ["regular", "broad", "round"] as const;
export type Build = (typeof BUILDS)[number];
export const HEIGHTS = ["short", "regular", "tall"] as const;
export type FigureHeight = (typeof HEIGHTS)[number];
export const OUTFITS = ["none", "frockCoat", "vest", "dress", "robe", "overalls", "flightJacket"] as const;
export type Outfit = (typeof OUTFITS)[number];

/** Recurring named or archetypal people; each expands to silhouette modules (src/figures.ts). */
export const FIGURE_PRESETS = [
  "wilbur",
  "orville",
  "otis",
  "drais",
  "fleming",
  "florey",
  "spencer",
  "fry",
  "silver",
  "mestral",
  "crum",
  "walterHunt",
  "judson",
  "sundback",
  "ancientRuler",
  "ancientCommoner",
  "ancientScholar",
  "medievalTailor",
  "victorianGentleman",
  "victorianLady",
  "factoryWorker",
  "chef",
  "scientist",
  "pilot",
  "noble",
] as const;
export type FigurePreset = (typeof FIGURE_PRESETS)[number];

/** Character rig types. FlatPerson was removed in phase 4 (V15): everyone is a stickman. */
export const CHARACTER_TYPES = ["stickman"] as const;

/* Scene beat timeline (REFACTOR_NOTES V3). */
export const ACTION_KINDS = ["pose", "walkTo", "pickUp", "handTo", "putDown", "ride", "state", "move", "lookAt", "shake"] as const;
export type ActionKind = (typeof ACTION_KINDS)[number];

/** Prop states (REFACTOR_NOTES V5); each prop lists the ones it draws in src/props/meta.ts. */
export const PROP_STATES = ["open", "closed", "on", "off", "idle", "engaged", "cut", "loose", "sewn", "zipped", "buttoned"] as const;
export type PropState = (typeof PROP_STATES)[number];

/** Named stage compositions (REFACTOR_NOTES V1, V2, V11, V12, V14); see src/layout/compositions.ts. */
export const COMPOSITION_NAMES = [
  "presenter",
  "twoShot",
  "overTheShoulder",
  "heroObjectCloseup",
  "characterCloseup",
  "wideEstablishing",
  "splitCompare",
  "diagramBoard",
  "crowd",
  "walkAndTalk",
  "timelineStrip",
  "archivalReveal",
  "hook",
  "loopEnd",
] as const;
export type CompositionName = (typeof COMPOSITION_NAMES)[number];

/** Gag catalog (REFACTOR_NOTES V6): each expands into staged beats + SFX (src/scene/gags.ts). */
export const GAG_NAMES = [
  "doubleTake",
  "slowTurnToCamera",
  "propMalfunction",
  "squintSuspicious",
  "bumpyRide",
  "wrongTool",
  "faceplantRecover",
] as const;
export type GagName = (typeof GAG_NAMES)[number];

/* Visual identity pass (REFACTOR_NOTES item 8). */

/** Story beats (V16): the converter infers them when a draft gives none; chapters are runs of one beat. */
export const STORY_BEATS = ["hook", "setup", "problem", "attempt", "breakthrough", "impact", "loop"] as const;
export type StoryBeat = (typeof STORY_BEATS)[number];

/** Lighting/mood grade per chapter (V16): cool problem, coral warning, amber spotlight, full palette. */
export const MOODS = ["neutral", "cool", "warning", "spotlight", "full"] as const;
export type Mood = (typeof MOODS)[number];

/** Background time of day and weather (V7). */
export const TIMES_OF_DAY = ["day", "dusk"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];
export const WEATHERS = ["clear", "rain"] as const;
export type Weather = (typeof WEATHERS)[number];
