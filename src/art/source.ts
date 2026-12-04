import type { SourceBlock } from "./model";
import type { DrawingListing } from "./formatListing.mjs";
import { sceneMotionVersion, collectionStudies } from "./collections";
import { sceneResources } from "./sceneResources";
import jellyfish from "./scenes/jellyfish.ts?drawing";
import image from "./scenes/image.ts?drawing";
import motion from "./motion.ts?drawing";
import marbleReveal from "./marbleReveal.ts?drawing";
import portraitPrint from "./scenes/portraitPrint.ts?drawing";
import { marbleById } from "./livingMarble";
import printReveal from "./printReveal.ts?drawing";
import glyphReveal from "./glyphReveal.ts?drawing";
import { normalizeRevealStyle, type RevealStyle } from "./reveal";
import shader from "./glyphs.frag.glsl?drawing";

import classicMotion from "./classic/motion.ts?drawing";

const listingLoaders = import.meta.glob<DrawingListing>(
  [
    "./classic/{aurora,capybara,castle,eclipse,heron,image,jellyfish,kiln,knight,koi,moth,nautilus,orrery,rose,sail,tram,whale}.ts",
    "./scenes/{aurora,capybara,castle,eclipse,heron,kiln,knight,koi,moth,nautilus,orrery,rose,sail,tram,whale}.ts",
    "./scenes/{waterSteps,kitchenWaltz,firstPull,meteorOrchard,indigoLoom,starlingFold,secondCup,duneLace,foxTracks,rosin,glasshouse,silkKite,farSide,towerClear,trojanHorse,oculus,firstFerry,sharedShelter,summitCairn,birthdayWish,bronzeNoon,curtainCall,keepsake,velodrome}.ts",
    "./scenes/{openLantern,inkSwallow,acornEaves,rainkeeper,homeNeedle,tideStair,pocketDuet,twoWindows,glasswing,oneMoreSlice,borrowedHour,herOwnHat}.ts",
    "./scenes/{sideB,twoPortraits,alongside,signalDelay,blueHem,pearlButton,sunPatch,paperHouse,blueSpool,orangeCourt,snowLace,moonBasin}.ts",
    "./scenes/{medusa,daphne,ariadne,psyche,eurydice,penelope,persephone,atalanta,selene,iris,hestia,amphitrite}.ts",
  ],
  { query: "?drawing", import: "default" },
);
const listings = sceneResources(listingLoaders, {
  "./scenes/jellyfish.ts": jellyfish,
  "./scenes/image.ts": image,
  "./classic/motion.ts": classicMotion,
});

function listingKey(id: string, version: 1 | 2) {
  return (sceneMotionVersion(id, version) === 1 ? "./classic/" : "./scenes/") + id + ".ts";
}

export function prepareDrawingSource(id: string, version: 1 | 2 = 2) {
  return listings.prepare(listingKey(id, version));
}

if (import.meta.env.SSR) await Promise.all(Object.keys(listingLoaders).map(listings.prepare));
const cues: Record<string, [number, string][]> = {
  ...Object.fromEntries(collectionStudies.map(study => [study.id, study.passages])),
  jellyfish: [
    [1.9, "shadeBell"],
    [4, "trailTentacles"],
    [8, "illuminateRim"],
    [12, "rippleVeil"],
  ],
  capybara: [
    [1.9, "shadeCoat"],
    [5, "floatOranges"],
    [10, "renderCapybara"],
  ],
  aurora: [
    [1.9, "folds"],
    [4, "curtainLight"],
    [10, "waterReflection"],
  ],
  rose: [
    [1.9, "wrapStems"],
    [4, "placeBlooms"],
    [8, "openPetals"],
    [15, "renderRose"],
  ],
  eclipse: [
    [1.9, "traceCorona"],
    [6, "contactBead"],
    [13, "observatory"],
  ],
  koi: [
    [1.9, "turnFish"],
    [7, "pondWake"],
    [13, "fallingBlossom"],
  ],
  moth: [
    [1.9, "fanWings"],
    [7, "lampLight"],
    [14, "renderMoth"],
  ],
  tram: [
    [1.9, "moveCar"],
    [7, "wetRails"],
    [13, "service"],
  ],
  image: [
    [1.9, "pixels"],
    [5, "mapBrightness"],
    [11, "renderImage"],
  ],
  castle: [[1.9, "traceRamparts"], [4.6, "kindleWindows"], [8, "crossCauseway"]],
  knight: [[1.9, "forgeVisor"], [4.8, "articulatePlate"], [8, "followCinderMoth"]],
  whale: [[1.9, "bendSpine"], [4.3, "pleatThroat"], [8, "shelterCalf"]],
  orrery: [[1.9, "turnArmillary"], [4.5, "carryPlanets"], [9, "swingPendulum"]],
  heron: [[1.9, "mantleFeathers"], [4.8, "bendReeds"], [8, "watchWater"]],
  kiln: [[1.9, "throwPorcelain"], [4.5, "turnFoot"], [8, "kindleFurnace"]],
  nautilus: [[1.9, "coilShell"], [4.3, "etchSepta"], [8, "readCurrent"]],
  sail: [[1.9, "laceRigging"], [4.6, "heaveHull"], [8, "breakSwell"]],
};

export function getDrawingListing(path: string, version: 1 | 2 = 2) {
  const file = path.split(/[/\\]/).at(-1) ?? "";
  if (file === "printReveal.ts") return printReveal;
  if (file === "marbleReveal.ts") return marbleReveal;
  if (file === "portraitPrint.ts") return portraitPrint;
  if (file === "glyphReveal.ts") return glyphReveal;
  if (file.endsWith(".ts") && sceneMotionVersion(file.slice(0, -3), version) === 1)
    return listings.get("./classic/" + file);
  if (file === "motion.ts") return motion;
  if (file === "glyphs.frag.glsl") return shader;
  return file.endsWith(".ts") ? listings.get("./scenes/" + file) : undefined;
}

const cached = new Map<string, SourceBlock[]>();
const gesturePasses: Record<string, [number, string]> = {
  capybara: [7.6, "waveAge"], jellyfish: [8.3, "bellPose"],
  aurora: [9, "makeRibbon"], rose: [11.9, "shedOuterPetal"],
  eclipse: [10.4, "contactPhase"], koi: [9, "wakePath"],
  moth: [8.2, "wingPose"], tram: [8.1, "service"],
  castle: [9.8, "traceRamparts"], knight: [7.8, "raisedHand"],
  whale: [10, "whaleTravel"], orrery: [10.4, "renderOrrery"],
  heron: [9.7, "heronWeight"], kiln: [8.8, "wheelAngle"],
  nautilus: [12.9, "shellPose"], sail: [9.3, "passingCrest"],
  image: [8, "cameraOffset"],
};

function passage(file: string, symbol: string, at: number, version: 1 | 2): SourceBlock {
  const listing = getDrawingListing(file, version);
  const range = listing?.functions[symbol];
  if (!range || !listing)
    throw new Error(
      "The drawing pass is missing from its source listing: " + symbol,
    );
  const [start, end] = range;
  const lines = listing.code.split("\n");
  return {
    file,
    symbol,
    at,
    language: file.endsWith(".glsl") ? "GLSL" : "TypeScript",
    startLine: start,
    text: lines.slice(start - 1, end).join("\n"),
    context: {
      before: lines.slice(Math.max(0, start - 49), start - 1),
      after: lines.slice(end, end + 48),
    },
  };
}

export function getSourceBlocks(id: string, version: 1 | 2 = 2, revealStyle?: RevealStyle): SourceBlock[] {
  const key = Object.hasOwn(cues, id) ? id : "jellyfish";
  version = sceneMotionVersion(key, version);
  const style = normalizeRevealStyle(revealStyle);
  const authored = style === "authored";
  const newPass = style === "atlas" ? "traceStarAtlas" : style === "loom" ? "weaveSilk" : undefined;
  const cacheKey = key + version + (authored ? "" : newPass ?? ":print");
  const existing = cached.get(cacheKey);
  if (existing) return existing;
  const blocks = cues[key].map(([at, symbol]) =>
    passage(
      symbol === "illuminateRim" ? "glyphs.frag.glsl" : key + ".ts",
      symbol,
      at,
      version,
    ),
  );
  // The fixed-excerpt index is persisted in existing projects and portable variations.
  const opening = authored ? (marbleById.has(key)
    ? passage("marbleReveal.ts", "carveRelief", 0, version) : passage("motion.ts", "developStudy", 0, version))
    : newPass ? passage("glyphReveal.ts", newPass, 0, version)
    : passage("printReveal.ts", "developPrint", 0, version);
  blocks.push(opening);
  if (marbleById.has(key))
    blocks.push(passage("portraitPrint.ts", "engraveTone", 5.7, version));
  if (version === 2 && gesturePasses[key]) {
    const [at, symbol] = gesturePasses[key];
    blocks.push(passage(key + ".ts", symbol, at, version));
  }
  if (key === "image" && version === 2)
    blocks.push(passage("image.ts", "imageDrawing", 2.3, version));
  cached.set(cacheKey, blocks);
  return blocks;
}
