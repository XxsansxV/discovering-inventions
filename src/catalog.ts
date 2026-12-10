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

export const CHARACTER_TYPES = ["stickman", "flatPerson"] as const;
export const CHARACTER_COLORS = ["ink", "paper"] as const;

export const CAMERA_MOVES = ["pushIn", "pullOut", "pan", "static"] as const;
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

/* FlatPerson modules (slated for deprecation, see REFACTOR_NOTES.md V15). */
export const FLAT_HEAD_SHAPES = ["oval", "round", "square"] as const;
export type FlatHeadShape = (typeof FLAT_HEAD_SHAPES)[number];
export const FLAT_HAIR_STYLES = ["none", "short", "parted", "curly", "long", "bun"] as const;
export type FlatHairStyle = (typeof FLAT_HAIR_STYLES)[number];
export const FLAT_FACIAL_HAIR = ["none", "mustache", "beard", "goatee"] as const;
export type FlatFacialHair = (typeof FLAT_FACIAL_HAIR)[number];
export const FLAT_CLOTHING_STYLES = ["coat", "tunic", "dress", "suit", "robe"] as const;
export type FlatClothingStyle = (typeof FLAT_CLOTHING_STYLES)[number];
export const FLAT_ACCESSORIES = ["none", "glasses", "hat", "scarf", "apron"] as const;
export type FlatAccessory = (typeof FLAT_ACCESSORIES)[number];
export const FLAT_POSE_NAMES = ["idle", "point", "think", "present", "celebrate"] as const;
export type FlatPoseName = (typeof FLAT_POSE_NAMES)[number];
export const FLAT_FACE_NAMES = ["neutral", "happy", "surprised", "thinking"] as const;
export type FlatFaceName = (typeof FLAT_FACE_NAMES)[number];
export const FLAT_HAIR_COLORS = ["ink", "paper", "amber"] as const;
