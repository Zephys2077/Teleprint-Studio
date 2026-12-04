import { Grid, gridGeometry, clamp, hex, type Scene } from "./grid";
import { activeInkCues, applyInkScore, inspectInkGrid, type InkCue, type InkPoint } from "./inkScore";
import { platePanels, scenePaintings } from "./plates/fifth/framing";
import { swatchColor } from "./swatchColor";
import { drawGrid } from "./paint";
import { drawMountedPrint, normalizeArtworkFrame } from "./artworkFrame";
import { developStudy } from "./motion";
import { normalizeRevealStyle } from "./reveal";
import { developPrint } from "./printReveal";
import { traceStarAtlas, weaveSilk } from "./glyphReveal";
import { drawEnvironment } from "./environment";
import { drawEnvironment as drawClassicEnvironment } from "./classic/environment";
import { classicScenes } from "./classic";
import { developStudy as developClassicStudy } from "./classic/motion";
import { drawingTime, blankHold, drawingSeconds } from "./timing";
import { getPreset } from "./presets";
import { collectionLeadIn, collectionStudies, sceneMotionVersion } from "./collections";
import { isFourthLook } from "./fourthLook";
import { isFifthLook } from "./fifthLook";
import { marbleById, marblePeriod, marblePlates } from "./livingMarble";
import { carveRelief } from "./marbleReveal";
import { printMarbleGround } from "./marbleGround";
import { portraitRenderer } from "./portraitRenderers";
import { renderSideB } from "./scenes/sideB";
import { renderTwoPortraits } from "./scenes/twoPortraits";
import { renderAlongside } from "./scenes/alongside";
import { renderSignalDelay } from "./scenes/signalDelay";
import { renderBlueHem } from "./scenes/blueHem";
import { renderPearlButton } from "./scenes/pearlButton";
import { renderSunPatch } from "./scenes/sunPatch";
import { renderPaperHouse } from "./scenes/paperHouse";
import { renderBlueSpool } from "./scenes/blueSpool";
import { renderOrangeCourt } from "./scenes/orangeCourt";
import { renderSnowLace } from "./scenes/snowLace";
import { renderMoonBasin } from "./scenes/moonBasin";
import { renderOpenLantern } from "./scenes/openLantern";
import { renderInkSwallow } from "./scenes/inkSwallow";
import { renderAcornEaves } from "./scenes/acornEaves";
import { renderRainkeeper } from "./scenes/rainkeeper";
import { renderHomeNeedle } from "./scenes/homeNeedle";
import { renderTideStair } from "./scenes/tideStair";
import { renderPocketDuet } from "./scenes/pocketDuet";
import { renderTwoWindows } from "./scenes/twoWindows";
import { renderGlasswing } from "./scenes/glasswing";
import { renderOneMoreSlice } from "./scenes/oneMoreSlice";
import { renderBorrowedHour } from "./scenes/borrowedHour";
import { renderHerOwnHat } from "./scenes/herOwnHat";
import { renderFarSide } from "./scenes/farSide";
import { renderTowerClear } from "./scenes/towerClear";
import { renderTrojanHorse } from "./scenes/trojanHorse";
import { renderOculus } from "./scenes/oculus";
import { renderFirstFerry } from "./scenes/firstFerry";
import { renderSharedShelter } from "./scenes/sharedShelter";
import { renderSummitCairn } from "./scenes/summitCairn";
import { renderBirthdayWish } from "./scenes/birthdayWish";
import { renderBronzeNoon } from "./scenes/bronzeNoon";
import { renderCurtainCall } from "./scenes/curtainCall";
import { renderKeepsake } from "./scenes/keepsake";
import { renderVelodrome } from "./scenes/velodrome";
import { renderWaterSteps } from "./scenes/waterSteps";
import { renderKitchenWaltz } from "./scenes/kitchenWaltz";
import { renderFirstPull } from "./scenes/firstPull";
import { renderMeteorOrchard } from "./scenes/meteorOrchard";
import { renderIndigoLoom } from "./scenes/indigoLoom";
import { renderStarlingFold } from "./scenes/starlingFold";
import { renderSecondCup } from "./scenes/secondCup";
import { renderDuneLace } from "./scenes/duneLace";
import { renderFoxTracks } from "./scenes/foxTracks";
import { renderRosin } from "./scenes/rosin";
import { renderGlasshouse } from "./scenes/glasshouse";
import { renderSilkKite } from "./scenes/silkKite";
import { renderJellyfish } from "./scenes/jellyfish";
import { renderCapybara } from "./scenes/capybara";
import { renderAurora } from "./scenes/aurora";
import { renderRose } from "./scenes/rose";
import { renderEclipse } from "./scenes/eclipse";
import { renderKoi } from "./scenes/koi";
import { renderMoth } from "./scenes/moth";
import { renderTram } from "./scenes/tram";
import { renderCastle } from "./scenes/castle";
import { renderKnight } from "./scenes/knight";
import { renderWhale } from "./scenes/whale";
import { renderOrrery } from "./scenes/orrery";
import { renderHeron } from "./scenes/heron";
import { renderKiln } from "./scenes/kiln";
import { renderNautilus } from "./scenes/nautilus";
import { renderSail } from "./scenes/sail";
import { imageFrame, renderImage } from "./scenes/image";
import type { ArtOptions } from "./model";
export type { Preset, Control, ArtOptions, SourceBlock } from "./model";
export { presets, getPreset } from "./presets";
export { getSourceBlocks } from "./source";
const renderers: Record<string, (s: Scene) => void> = {
  sideB:renderSideB, twoPortraits:renderTwoPortraits, alongside:renderAlongside,
  signalDelay:renderSignalDelay, blueHem:renderBlueHem, pearlButton:renderPearlButton,
  sunPatch:renderSunPatch, paperHouse:renderPaperHouse, blueSpool:renderBlueSpool,
  orangeCourt:renderOrangeCourt, snowLace:renderSnowLace, moonBasin:renderMoonBasin,
  openLantern: renderOpenLantern,
  inkSwallow: renderInkSwallow,
  acornEaves: renderAcornEaves,
  rainkeeper: renderRainkeeper,
  homeNeedle: renderHomeNeedle,
  tideStair: renderTideStair,
  pocketDuet: renderPocketDuet,
  twoWindows: renderTwoWindows,
  glasswing: renderGlasswing,
  oneMoreSlice: renderOneMoreSlice,
  borrowedHour: renderBorrowedHour,
  herOwnHat: renderHerOwnHat,
  farSide: renderFarSide, towerClear: renderTowerClear, trojanHorse: renderTrojanHorse, oculus: renderOculus,
  firstFerry: renderFirstFerry, sharedShelter: renderSharedShelter, summitCairn: renderSummitCairn, birthdayWish: renderBirthdayWish,
  bronzeNoon: renderBronzeNoon, curtainCall: renderCurtainCall, keepsake: renderKeepsake, velodrome: renderVelodrome,
  waterSteps: renderWaterSteps, kitchenWaltz: renderKitchenWaltz,
  firstPull: renderFirstPull, meteorOrchard: renderMeteorOrchard,
  indigoLoom: renderIndigoLoom, starlingFold: renderStarlingFold,
  secondCup: renderSecondCup, duneLace: renderDuneLace,
  foxTracks: renderFoxTracks, rosin: renderRosin,
  glasshouse: renderGlasshouse, silkKite: renderSilkKite,
  capybara: renderCapybara,
  jellyfish: renderJellyfish,
  aurora: renderAurora,
  rose: renderRose,
  eclipse: renderEclipse,
  koi: renderKoi,
  moth: renderMoth,
  tram: renderTram,
  castle: renderCastle,
  knight: renderKnight,
  whale: renderWhale,
  orrery: renderOrrery,
  heron: renderHeron,
  kiln: renderKiln,
  nautilus: renderNautilus,
  sail: renderSail,
  image: renderImage,
};
const backgrounds: Record<string, number> = {
  ...Object.fromEntries(collectionStudies.map(study => [study.id, study.paper])),
  jellyfish: 0x080b10,
  capybara: 0x0b0c0c,
  aurora: 0x0a172c,
  rose: 0x0b0a0d,
  eclipse: 0x07090f,
  koi: 0x071417,
  moth: 0x0b1014,
  tram: 0x0a1019,
  castle: 0x090b14,
  knight: 0x0e0c12,
  whale: 0x040f18,
  orrery: 0x100f10,
  heron: 0x091113,
  kiln: 0x120e0e,
  nautilus: 0x101217,
  sail: 0x0b1015,
  image: 0x080a0b,
};
const framing: Record<string, number> = {
  ...Object.fromEntries(collectionStudies.map(study => [study.id, 100])),
  ...Object.fromEntries(marblePlates.map(plate => [plate.id, 85])),
  moth: 101,
  koi: 102,
  tram: 100,
  capybara: 91,
  rose: 90,
  eclipse: 92,
  castle: 100,
  knight: 98,
  whale: 100,
  orrery: 100,
  heron: 100,
  kiln: 100,
  nautilus: 100,
  sail: 100,
};
const enhancedFraming = { ...framing, jellyfish: 102, whale: 110, moth: 107 } as Record<string, number>;
// A wide canvas with a code band still needs headroom for the stacked fruit,
// the upper wing during a bank and the jelly's longest tentacles.
const verticalFrames: Record<string, [height: number, center: number]> = {
  ...Object.fromEntries(collectionStudies.map(study => [study.id, [100, 50] as [number, number]])),
  ...Object.fromEntries(marblePlates.map(plate => [plate.id, [105, 58] as [number, number]])),
  capybara: [118, 52],
  moth: [114, 54],
  jellyfish: [128, 64],
};
export function renderArt(canvas: HTMLCanvasElement, opts: ArtOptions): void {
  if (!canvas.width || !canvas.height) return;
  const frame = normalizeArtworkFrame(opts.artworkFrame);
  if (frame !== "bleed") {
    drawMountedPrint(canvas, surface => renderImpression(surface, opts), frame, opts.compactFrame);
    return;
  }
  renderImpression(canvas, opts);
}

function gridArguments(id: string, classic: boolean, columns: number): [number, number | undefined, number?, number?] {
  const vertical = classic ? undefined : verticalFrames[id];
  return [columns, (classic ? framing : enhancedFraming)[id], vertical?.[0], vertical?.[1]];
}

export function projectInkCue(cue: InkCue, width: number, height: number, opts: ArtOptions): InkPoint {
  const aspect = width / height;
  const source = cue.aspect;
  if (!source || Math.abs(source / aspect - 1) < 0.003) return cue;
  const preset = getPreset(opts.id, opts.motionVersion);
  const classic = sceneMotionVersion(opts.id, opts.motionVersion ?? 2) === 1;
  const args = gridArguments(preset.id, classic, opts.columns || preset.columns);
  const from = gridGeometry(source, 1, ...args), into = gridGeometry(aspect, 1, ...args);
  const widthOf = (g: typeof from) => g.cols * g.dx;
  const heightOf = (g: typeof from) => g.rows * g.dy;
  const painting = scenePaintings[preset.id];
  if (painting) {
    const panels = (g: typeof from, ratio: number) => platePanels(painting, g.cols * 2, g.rows * 2, ratio);
    const previous = panels(from, source), next = panels(into, aspect);
    const px = cue.x * from.cols * 2, py = cue.y * from.rows * 2;
    const index = previous.findIndex(({destination:[x,y,w,h]}) => px >= x && py >= y && px <= x+w && py <= y+h);
    if (index < 0) return cue;
    const {source: [sx, sy, sw, sh], destination: [dx, dy, dw, dh]} = previous[index];
    const u = sx + (px-dx)*sw/dw, v = sy + (py-dy)*sh/dh;
    const covers = ({source:[x,y,w,h]}: typeof next[number]) => u >= x && v >= y && u <= x+w && v <= y+h;
    const panel = next[index] && covers(next[index]) ? next[index] : next.find(covers);
    if (!panel) return {...cue, x: -1, y: -1};
    const [x,y,w,h] = panel.source, [left,top,pw,ph] = panel.destination;
    const radiusScale = (sw / dw * from.cols) / (w / pw * into.cols) *
      Math.min(1, 1/source) / Math.min(1, 1/aspect);
    return {x:(left+(u-x)/w*pw)/(into.cols*2), y:(top+(v-y)/h*ph)/(into.rows*2), radius:cue.radius*radiusScale};
  }
  let worldX = from.left + cue.x * widthOf(from), worldY = from.top + cue.y * heightOf(from);
  let scale = 1;
  if (preset.id === "image" && !classic && opts.image?.naturalWidth) {
    const value = Object.fromEntries(preset.controls.map(c => [c.key, opts.values?.[c.key] ?? c.default]));
    Object.assign(value, { focusX: opts.values?.focusX ?? 50, focusY: opts.values?.focusY ?? 50,
      cameraFixed: opts.values?.cameraFixed ?? 0 });
    const origin = imageFrame({grid: from, time: cue.time, value}, opts.image);
    const destination = imageFrame({grid: into, time: cue.time, value}, opts.image);
    scale = destination.width / origin.width;
    worldX = destination.left + (worldX-origin.left)*scale;
    worldY = destination.top + (worldY-origin.top)*destination.height/origin.height;
  }
  return { x: (worldX-into.left)/widthOf(into), y: (worldY-into.top)/heightOf(into),
    radius: cue.radius * scale * Math.min(widthOf(from), heightOf(from)) / Math.min(widthOf(into), heightOf(into)) };
}

function setupImpression(width: number, height: number, opts: ArtOptions) {
  const classic = sceneMotionVersion(opts.id, opts.motionVersion ?? 2) === 1;
  const preset = getPreset(opts.id, opts.motionVersion),
    value: Record<string, number> = {};
  for (const ctrl of preset.controls) {
    const n = opts.values?.[ctrl.key];
    value[ctrl.key] = clamp(
      Number.isFinite(n) ? n : ctrl.default,
      ctrl.min,
      ctrl.max,
    );
  }
  if (preset.id === "image" && !classic) {
    const input = opts.values ?? {};
    value.focusX = Number.isFinite(input.focusX) ? clamp(input.focusX, 0, 100) : 50;
    value.focusY = Number.isFinite(input.focusY) ? clamp(input.focusY, 0, 100) : 50;
    value.focusPlaced = input.focusPlaced === 1 || value.focusX !== 50 || value.focusY !== 50 ? 1 : 0;
    value.cameraFixed = input.cameraFixed === 1 ? 1 : 0;
  }
  const palette = clamp(
    Math.round(opts.palette) || 0,
    0,
    preset.palettes.length - 1,
  );
  const namedColors = preset.palettes[palette].colors.map(hex);
  const overrides = Array.isArray(opts.colorOverrides)
    ? opts.colorOverrides
    : [];
  const colors = namedColors.map((color, index) =>
    swatchColor(overrides[index], color),
  );
  const factoryColors = colors.some(
    (color, index) => color !== namedColors[index],
  )
    ? namedColors
    : undefined;
  const grid = new Grid(
    width, height, ...gridArguments(preset.id, classic, opts.columns || preset.columns),
  );
  const time = Number.isFinite(opts.time) ? Math.max(0, opts.time) : 0;
  const studyClock = Number.isFinite(opts.formationTime)
    ? Math.max(0, opts.formationTime!)
    : undefined;
  const formationTime =
    studyClock ?? drawingTime(time, opts.duration, opts.processingSpeed);
  const paper = backgrounds[preset.id];
  // Subject gestures retain their authored timing, including the condensed
  // choreography for short films. Scrubbing a study poses both clocks explicitly.
  const subjectClock = drawingTime(time, opts.duration);
  const poseTime = time + collectionLeadIn(preset.id, opts.duration);
  const scene: Scene = {
    ...opts,
    id: preset.id,
    palette,
    grid,
    value,
    colors,
    factoryColors,
    time: marbleById.has(preset.id) ? poseTime % marblePeriod : poseTime,
    formationTime:
      studyClock ?? (subjectClock !== time ? subjectClock : undefined),
    sound: clamp(opts.audio || 0, -1, 1),
  };
  return {scene, classic, time, formationTime, paper};
}

function pose(scene: Scene, classic: boolean) {
  const renderer = classic ? classicScenes[scene.id] : renderers[scene.id] ?? portraitRenderer(scene.id);
  if (!renderer) throw new Error("This artwork has not finished loading.");
  renderer(scene);
  const plate = marbleById.get(scene.id);
  return plate ? printMarbleGround(scene, plate) : undefined;
}

function printGrid(canvas: HTMLCanvasElement, scene: Scene, paper: number) {
  const id = scene.id;
  const glow = marbleById.has(id) ? 0.31 : isFifthLook(id) ? 0.22 : isFourthLook(id) ? 0.14
    : id === "image" ? 0.015 : id === "jellyfish" ? 0.045 : 0.032;
  drawGrid(canvas, scene.grid, paper, glow, id === "jellyfish" ? 0.55 : 0);
}

function inkReference(width: number, height: number, opts: ArtOptions) {
  const {scene, classic, paper} = setupImpression(width, height, opts);
  pose(scene, classic);
  (classic ? drawClassicEnvironment : drawEnvironment)(scene);
  return {scene, paper};
}

export function renderInkReference(canvas: HTMLCanvasElement, opts: ArtOptions) {
  if (!canvas.width || !canvas.height) return;
  const {scene, paper} = inkReference(canvas.width, canvas.height, opts);
  printGrid(canvas, scene, paper);
}

export function inspectInkPoint(width: number, height: number, opts: ArtOptions, point: InkPoint) {
  if (width <= 0 || height <= 0) return {count: 0, nearest: null};
  const {scene, paper} = inkReference(width, height, opts);
  return inspectInkGrid(scene.grid, point, width/height, paper);
}

function renderImpression(canvas: HTMLCanvasElement, opts: ArtOptions): void {
  const {scene, classic, time, formationTime, paper} = setupImpression(canvas.width, canvas.height, opts);
  const scoreTime = Number.isFinite(opts.inkScoreTime) ? opts.inkScoreTime! : time;
  const exposures = activeInkCues(opts.inkScore, scoreTime, cue => projectInkCue(cue, canvas.width, canvas.height, opts));
  if (formationTime <= blankHold && !exposures.length) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("The browser cannot create an artwork canvas.");
    ctx.fillStyle = "#" + paper.toString(16).padStart(6, "0");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return;
  }
  const margin = pose(scene, classic);
  scene.formationTime = formationTime;
  const reveal = normalizeRevealStyle(opts.revealStyle);
  const grid = scene.grid;
  let full: Uint8Array | undefined, fullAir: Uint8Array | undefined;
  if (exposures.length && formationTime < drawingSeconds) {
    // Keep the finished marks at THIS pose. Each reveal may mutate the grid in place.
    const raw = grid.data;
    grid.data = raw.slice();
    (classic ? drawClassicEnvironment : drawEnvironment)(scene);
    full = grid.data;
    grid.data = raw;
    fullAir = grid.atmosphere?.pixels.slice();
  }
  if (formationTime <= blankHold) {
    grid.data.fill(0);
    const air = grid.atmosphere;
    if (air) for (let i=0; i<air.pixels.length; i+=4) {
      air.pixels[i]=paper >> 16; air.pixels[i+1]=(paper>>8)&255; air.pixels[i+2]=paper&255;
    }
  } else if (reveal === "authored" || formationTime >= drawingSeconds) {
    const marble = marbleById.get(scene.id);
    if (marble) carveRelief(scene, marble, margin);
    else (classic ? developClassicStudy : developStudy)(scene, paper);
  } else {
    const surround = classic ? drawClassicEnvironment : drawEnvironment;
    if (reveal === "atlas") traceStarAtlas(scene, paper, surround);
    else if (reveal === "loom") weaveSilk(scene, paper, surround);
    else {
      surround(scene);
      developPrint(scene, paper, reveal);
    }
  }
  applyInkScore(grid, full ?? grid.data, fullAir, canvas.width/canvas.height, exposures, paper);
  printGrid(canvas, scene, paper);
}
