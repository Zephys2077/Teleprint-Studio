import type { SourceBlock } from "../art/model";
import { presets } from "../art/presets";

/** Presentation names are independent of the identifiers stored in saved scores. */
const passTitles: Record<string, string> = {
  catchTheRibbon: "The rose ribbon",
  loosenTheCurl: "A loose curl",
  lightTheFastening: "Light on the gold fastening",
  shapeBrim: "The witch's brim", hingeDoor: "The brass latch", releaseFirefly: "The departing firefly",
  writeAddress: "Ink on the desk", foldLetter: "The first creases", liftSwallow: "The paper swallow",
  branchAndRain: "The sheltering oak", unfoldEaves: "Acorn eaves", shelterWren: "Across the sill",
  braidSilver: "The silver braid", tipFlask: "Cloud in the flask", liftSeedling: "A seedling lifts",
  layMap: "The stitched map", engraveCompass: "The north mark", findDoor: "A bearing for home",
  cutHeadlands: "Two headlands", raiseTreads: "Water into steps", takeWeight: "The traveler's foot",
  openBox: "The walnut case", pinCylinder: "The brass cylinder", ringDuet: "The missing note",
  setCasements: "Two casements", joinSills: "The meeting sills", crossThreshold: "One paw in each home",
  traceLeadwork: "The leaded arch", glazePetals: "The glass garden", releaseGlasswing: "A wing leaves the glass",
  warmOven: "An oven after closing", windCrust: "The cinnamon spiral", tipSlice: "A slice for the visitor",
  layRoofline: "The snowy attic", setClock: "The extra minute", turnLastPage: "Time for a page",
  faceTheApprentice: "Two profiles", stitchGold: "The golden leaf", setHerTilt: "The apprentice's tilt",
  seedSky: "Distant stars", lensDisk: "Lensed disk", orbitKnot: "Orbiting light",
  serviceTower: "Service gantry", raiseRocket: "Clearing the crossbeam", rollExhaust: "Exhaust across the pad",
  paveStreet: "Paved street", carveHorse: "Carved timber", crossJoint: "Wheel over stone",
  setCoffers: "Curved stone panels", inlayFloor: "Marble inlay", trackSun: "Moving sunlight",
  markLanding: "Bicycle and pier", glazeCabin: "Cabin windows", lowerRamp: "Ramp to the landing",
  drawWalkers: "Coats and satchel", sewCanopy: "Umbrella ribs", shelterSatchel: "The dry side",
  foldRidges: "Ridges of the pass", stackStones: "The trail marker", lightThePass: "Light along the trail",
  frostLayers: "Layers and icing", setCandles: "Candle wicks", makeAWish: "The last flame",
  setYoke: "The bell yoke", castBell: "Bronze relief", strikeLip: "Clapper at the lip",
  layFootlights: "Stage apron", partVelvet: "Parting velvet", takeBow: "The last bow",
  bindBook: "Cloth binding", pressMaple: "The pressed leaf", turnLeaf: "Turning paper",
  bankBoards: "Track boards", laceWheel: "Spokes and rims", exchangeLead: "Change of lead",
  traceBanks: "Terrace contours", plantRice: "Seedling rows", releaseSluice: "The spillway",
  kitchenLight: "Kitchen light", leadPartner: "The leading step", turnAtHeel: "The planted heel",
  cutRelief: "Carved hare", renderFirstPull: "Block and impression", liftProof: "Peeling paper",
  leanLadder: "Orchard ladder", trainBranches: "Espalier branches", crossNightSky: "Meteor train",
  dressWarp: "Warp threads", throwShuttle: "Shuttle crossing", beatPick: "Seating the thread",
  slateRoofs: "Slate rooftops", foldWing: "Wing shapes", turnFlock: "The spreading turn",
  stripedLinen: "Table linen", chinaCup: "Porcelain rims", liftTeapot: "Pouring tea", drawSaucer: "The waiting saucer",
  engraveRibs: "Windward ribs", liftCrestGrains: "Wind at the crest", releaseSlip: "The sand fan",
  snowHedge: "The snowy hedge", crossHedgerow: "The fox’s stride", registeredPrint: "Overlapping tracks",
  mapleBelly: "Figured maple", setBridge: "Bridge and strings", reverseBow: "Bow reversal",
  raiseArches: "Iron arches", unfoldFern: "Fern leaflets", gatherRain: "Rain on glass",
  drawCourtyard: "The courtyard", payOutLine: "Reel and line", flySwallowtail: "The banking kite",
  waveAge: "Chin ripple", bellPose: "Bell propulsion", makeRibbon: "Overlapping curtains",
  shedOuterPetal: "Falling petal", contactPhase: "Solar contact", wakePath: "Tail wake",
  wingPose: "Bank and brake", service: "Platform stop", raisedHand: "Glove lift",
  whaleTravel: "Fluke stroke", renderOrrery: "Clockwork advance", heronWeight: "Weight transfer",
  wheelAngle: "Wheel coast", shellPose: "Mantle stroke", passingCrest: "Passing swell",
  cameraOffset: "Focal framing",
  developStudy: "First marks",
  shadeBell: "Bell contours",
  trailTentacles: "Trailing filaments",
  illuminateRim: "Rim light",
  rippleVeil: "Inner veil",
  shadeCoat: "Coat texture",
  floatOranges: "Floating citrus",
  renderCapybara: "Bath composition",
  folds: "Curtain folds",
  curtainLight: "Auroral light",
  waterReflection: "Water reflections",
  wrapStems: "Stems and foliage",
  placeBlooms: "Bloom placement",
  openPetals: "Opening petals",
  renderRose: "Bouquet composition",
  traceCorona: "Solar corona",
  contactBead: "Contact light",
  renderEclipse: "Eclipse composition",
  turnFish: "Swimming motion",
  pondWake: "Pond ripples",
  renderKoi: "Pond composition",
  fanWings: "Wing motion",
  lampLight: "Lamplight",
  renderMoth: "Moth composition",
  moveCar: "Tram movement",
  wetRails: "Rail reflections",
  renderTram: "Street composition",
  pixels: "Image sampling",
  mapBrightness: "Tone mapping",
  renderImage: "Glyph composition",
  traceRamparts: "Fortress masonry",
  kindleWindows: "Candlelit windows",
  wreatheCliff: "Valley mist",
  forgeVisor: "Visor and helm",
  articulatePlate: "Articulated steel",
  unfurlMantle: "Mantle folds",
  bendSpine: "Whale movement",
  pleatThroat: "Throat pleats",
  castSunshafts: "Underwater light",
  turnArmillary: "Orbital rings",
  carryPlanets: "Planet carriers",
  engravePedestal: "Pedestal engraving",
  mantleFeathers: "Wing plumage",
  bendReeds: "Reed sway",
  wadeShallows: "Shallow-water reflections",
  throwPorcelain: "Porcelain profile",
  turnFoot: "Wheel and foot",
  kindleFurnace: "Kiln fire",
  coilShell: "Shell growth",
  imageDrawing: "Drawing origin",
  developPrint: "Print reveal",
  engraveTone: "Cutting the half tones",
  traceStarAtlas: "Star atlas",
  weaveSilk: "Silk loom",
  etchSepta: "Chamber divisions",
  washNacre: "Nacre highlights",
  laceRigging: "Standing rigging",
  heaveHull: "Hull movement",
  sweepLantern: "Lightship signal",
};

export function sourcePassTitle(symbol: string) {
  return (
    passTitles[symbol] ??
    symbol
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/^./, (c) => c.toUpperCase())
  );
}

export function sourceLabel(path: string) {
  const key = (path.split(/[/\\]/).at(-1) ?? "").replace(/\.(?:ts|glsl)$/i, "");
  if (key === "motion") return "Drawing sequence";
  if (key === "marbleReveal") return "Engraving the relief";
  if (key === "portraitPrint") return "Portrait lettering";
  if (key === "printReveal") return "Print reveal";
  if (key === "glyphReveal") return "Light and thread";
  if (key === "glyphs.frag") return "Rim shader";
  return presets.find((scene) => scene.id === key)?.name ?? "Drawing";
}

export function orderedDrawingPasses(blocks: SourceBlock[]) {
  return blocks
    .map((cue, index) => ({ cue, index }))
    .sort((a, b) => a.cue.at - b.cue.at);
}

/** Numbers refer to the shared formatted listing used by the reader and the film. */
export function drawingLines(lines: string[], first: number) {
  return lines.map((code, index) => ({ code, line: first + index }));
}

type Tone = "ink" | "keyword" | "literal" | "call";
export const syntaxInk: Record<Tone, string> = {
  ink: "#e4e6e1",
  keyword: "#f3a791",
  literal: "#c2d49e",
  call: "#a5cdd1",
};

// Every match consumes its exact original text. Quoted glyph ramps remain intact.
const lexemes =
  /"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|`(?:\\.|[^`\\])*`?|0x[\da-fA-F]+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[A-Za-z_$][\w$]*|\s+|./gu;
const keywords = new Set(
  "export function const let if else return for of while break continue new void uniform precision highp float int bool vec2 vec3 vec4 out true false type interface".split(
    " ",
  ),
);

export function sourceTokens(code: string) {
  const tokens: { text: string; tone: Tone }[] = [];
  for (const match of code.matchAll(lexemes)) {
    const text = match[0];
    let tone: Tone = "ink";
    if (/^['"\x60\d]|^\.\d/.test(text)) tone = "literal";
    else if (keywords.has(text)) tone = "keyword";
    else if (
      /^[\w$]/.test(text) &&
      /^\s*\(/.test(code.slice(match.index! + text.length))
    )
      tone = "call";
    const previous = tokens.at(-1);
    if (previous?.tone === tone) previous.text += text;
    else tokens.push({ text, tone });
  }
  return tokens;
}
