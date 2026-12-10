/**
 * Figure presets: recurring people expressed as stickman silhouette modules (REFACTOR_NOTES V15).
 * A character may name a `figure` preset and/or set modules directly; direct fields win, and the
 * preset's accessories are merged with the character's own.
 * Pure data, shared by the renderer and the layout geometry (src/layout/stage.ts).
 */
import type {
  AccessoryName,
  Build,
  FacialHair,
  FigureHeight,
  FigurePreset,
  HairStyle,
  Outfit,
} from "./catalog.ts";

export type FigureLook = {
  hair: HairStyle;
  facialHair: FacialHair;
  build: Build;
  height: FigureHeight;
  outfit: Outfit;
  accessories: AccessoryName[];
};

const look = (l: Partial<FigureLook>): Partial<FigureLook> => l;

export const FIGURES: Record<FigurePreset, Partial<FigureLook> & { label: string }> = {
  wilbur: { label: "Wilbur Wright", ...look({ hair: "bald", build: "regular", height: "tall", outfit: "vest", accessories: ["flatCap"] }) },
  orville: { label: "Orville Wright", ...look({ hair: "parted", facialHair: "moustache", outfit: "vest", accessories: ["bowler"] }) },
  otis: { label: "Elisha Otis", ...look({ hair: "short", facialHair: "beard", build: "broad", outfit: "frockCoat", accessories: ["topHat"] }) },
  drais: { label: "Karl Drais", ...look({ hair: "curly", facialHair: "sideburns", outfit: "frockCoat", accessories: ["topHat"] }) },
  fleming: { label: "Alexander Fleming", ...look({ hair: "parted", height: "short", outfit: "vest", accessories: ["labCoat"] }) },
  florey: { label: "Howard Florey", ...look({ hair: "parted", height: "tall", accessories: ["labCoat"] }) },
  spencer: { label: "Percy Spencer", ...look({ hair: "short", build: "broad", outfit: "vest", accessories: ["labCoat"] }) },
  fry: { label: "Art Fry", ...look({ hair: "short", height: "tall", outfit: "vest", accessories: ["bowler"] }) },
  silver: { label: "Spencer Silver", ...look({ hair: "curly", accessories: ["labCoat", "goggles"] }) },
  mestral: { label: "George de Mestral", ...look({ hair: "bald", facialHair: "moustache", outfit: "vest", accessories: ["flatCap"] }) },
  crum: { label: "George Crum", ...look({ hair: "short", facialHair: "moustache", build: "round", accessories: ["apron"] }) },
  walterHunt: { label: "Walter Hunt", ...look({ hair: "long", facialHair: "sideburns", outfit: "frockCoat", accessories: ["bowler"] }) },
  judson: { label: "Whitcomb Judson", ...look({ hair: "short", facialHair: "moustache", build: "round", outfit: "frockCoat" }) },
  sundback: { label: "Gideon Sundback", ...look({ hair: "parted", facialHair: "moustache", height: "tall", outfit: "vest" }) },
  ancientRuler: { label: "Ancient ruler", ...look({ hair: "curly", facialHair: "beard", build: "broad", outfit: "robe", accessories: ["crown"] }) },
  ancientCommoner: { label: "Ancient commoner", ...look({ hair: "curly", facialHair: "beard", outfit: "robe" }) },
  ancientScholar: { label: "Ancient scholar", ...look({ hair: "bald", facialHair: "beard", height: "tall", outfit: "robe" }) },
  medievalTailor: { label: "Medieval tailor", ...look({ hair: "bun", outfit: "dress", accessories: ["apron"] }) },
  victorianGentleman: { label: "Victorian gentleman", ...look({ hair: "parted", facialHair: "sideburns", outfit: "frockCoat", accessories: ["topHat"] }) },
  victorianLady: { label: "Victorian lady", ...look({ hair: "bun", outfit: "dress", accessories: ["bonnet"] }) },
  factoryWorker: { label: "Factory worker", ...look({ hair: "short", build: "broad", outfit: "overalls", accessories: ["flatCap"] }) },
  chef: { label: "Chef", ...look({ hair: "short", build: "round", accessories: ["apron"] }) },
  scientist: { label: "Scientist", ...look({ hair: "curly", accessories: ["labCoat", "glasses"] }) },
  pilot: { label: "Pilot", ...look({ hair: "short", outfit: "flightJacket", accessories: ["aviatorCap", "goggles"] }) },
  noble: { label: "Noble", ...look({ hair: "periwig", outfit: "frockCoat" }) },
};

export const HEIGHT_FACTOR: Record<FigureHeight, number> = { short: 0.9, regular: 1, tall: 1.08 };

export type FigureFields = {
  figure?: FigurePreset;
  hair?: HairStyle;
  facialHair?: FacialHair;
  build?: Build;
  height?: FigureHeight;
  outfit?: Outfit;
  accessories?: readonly AccessoryName[] | readonly string[];
};

/** Resolve a character's preset + explicit modules into the final look. */
export const resolveFigure = (c: FigureFields): FigureLook => {
  const preset = c.figure ? FIGURES[c.figure] : undefined;
  const accessories = [...new Set([...(preset?.accessories ?? []), ...((c.accessories ?? []) as AccessoryName[])])];
  return {
    hair: c.hair ?? preset?.hair ?? "none",
    facialHair: c.facialHair ?? preset?.facialHair ?? "none",
    build: c.build ?? preset?.build ?? "regular",
    height: c.height ?? preset?.height ?? "regular",
    outfit: c.outfit ?? preset?.outfit ?? "none",
    accessories,
  };
};
