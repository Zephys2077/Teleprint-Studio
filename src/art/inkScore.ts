import { clamp, type Grid } from "./grid";

export interface InkCue {
  id: string;
  x: number;
  y: number;
  time: number;
  hold: number;
  radius: number;
  /** Shape of the unmounted picture when this cue was placed. */
  aspect?: number;
}

export interface InkScore {
  enabled: boolean;
  cues: InkCue[];
}

export const maxInkCues = 3;
export const defaultInkHold = 0.9;
export const defaultInkRadius = 0.16;
export const inkRelease = 0.65;
const minimumInkContrast = 9;

function inkRiseTime(hold: number) {
  return Math.min(0.36, hold * 0.6);
}

/** First fully developed film frame, clipped to the frames available in this passage. */
export function inkInspectionFrame(cue: InkCue, start: number, fps: number, frameCount: number) {
  const settled = cue.time + inkRiseTime(cue.hold);
  return clamp(Math.ceil((settled - start) * fps - 1e-7), 0, Math.max(0, frameCount - 1));
}

function between(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

function validCue(value: unknown): value is InkCue {
  if (typeof value !== "object" || !value) return false;
  const cue = value as Partial<InkCue>;
  return typeof cue.id === "string" && cue.id.trim().length > 0 && cue.id.length <= 80 &&
    between(cue.x, 0, 1) && between(cue.y, 0, 1) && between(cue.time, 0, 120) &&
    between(cue.hold, 0.2, 6) && between(cue.radius, 0.04, 0.5) &&
    (cue.aspect === undefined || between(cue.aspect, 0.01, 100));
}

export function isInkScore(value: unknown): value is InkScore {
  if (typeof value !== "object" || !value) return false;
  const score = value as Partial<InkScore>;
  return typeof score.enabled === "boolean" && Array.isArray(score.cues) &&
    score.cues.length <= maxInkCues && score.cues.every(validCue) &&
    new Set(score.cues.map(cue => cue.id)).size === score.cues.length;
}

export function normalizeInkScore(value: unknown): InkScore {
  const score = value as Partial<InkScore> | null;
  const cues: InkCue[] = [];
  if (Array.isArray(score?.cues)) {
    for (const candidate of score.cues) {
      if (!candidate || typeof candidate !== "object") continue;
      const {id, x, y, time, hold, radius, aspect} = candidate;
      if (typeof id !== "string" || !id.trim() || id.length > 80 ||
        ![x, y, time].every(Number.isFinite) || cues.some(cue => cue.id === id)) continue;
      const cue: InkCue = {
        id, x: clamp(x), y: clamp(y), time: clamp(time, 0, 120),
        hold: Number.isFinite(hold) ? clamp(hold, 0.2, 6) : defaultInkHold,
        radius: Number.isFinite(radius) ? clamp(radius, 0.04, 0.5) : defaultInkRadius,
      };
      if (between(aspect, 0.01, 100)) cue.aspect = aspect;
      cues.push(cue);
      if (cues.length === maxInkCues) break;
    }
  }
  return {enabled: score?.enabled === true, cues: cues.sort((a, b) => a.time - b.time)};
}

function ease(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

export type InkPoint = Pick<InkCue, "x" | "y" | "radius">;
interface Exposure extends InkPoint {
  phase: number;
  strength: number;
}

export function activeInkCues(
  score: InkScore | undefined, time: number, project: (cue: InkCue) => InkPoint,
): Exposure[] {
  if (!score?.enabled) return [];
  const active: Exposure[] = [];
  for (const cue of score.cues) {
    const elapsed = time - cue.time;
    if (elapsed <= 0 || elapsed >= cue.hold + inkRelease) continue;
    const point = project(cue);
    // A detail cropped out of the new framing must not darken the remaining picture.
    if (point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) continue;
    const phase = clamp(elapsed / inkRiseTime(cue.hold));
    const strength = ease(phase) * (1 - ease((elapsed - cue.hold) / inkRelease));
    active.push({...point, phase, strength});
  }
  return active;
}

interface ProjectedExposure extends Exposure {
  scaleX: number;
  scaleY: number;
}

function feather(distance: number) {
  return 1 - ease((distance - 0.30) / 0.70);
}

function inkInFootprint(
  full: Uint8Array, cols: number, rows: number, cue: ProjectedExposure, paper: number, glyphs: boolean,
) {
  const left = Math.max(0, Math.ceil((cue.x - 1 / cue.scaleX) * cols - 0.5));
  const right = Math.min(cols - 1, Math.floor((cue.x + 1 / cue.scaleX) * cols - 0.5));
  const top = Math.max(0, Math.ceil((cue.y - 1 / cue.scaleY) * rows - 0.5));
  const bottom = Math.min(rows - 1, Math.floor((cue.y + 1 / cue.scaleY) * rows - 0.5));
  const red = paper >> 16, green = (paper >> 8) & 255, blue = paper & 255;
  let coverage = 0;
  for (let row = top; row <= bottom; row++) {
    const dy = ((row + 0.5) / rows - cue.y) * cue.scaleY;
    for (let col = left; col <= right; col++) {
      const i = 4 * (row * cols + col);
      if (glyphs && full[i + 3] <= 32) continue;
      const dx = ((col + 0.5) / cols - cue.x) * cue.scaleX;
      const distance = dx * dx + dy * dy;
      if (distance >= 1) continue;
      const contrast = Math.max(Math.abs(full[i] - red), Math.abs(full[i + 1] - green), Math.abs(full[i + 2] - blue));
      const visibility = ease((contrast - minimumInkContrast + 1) / 12);
      coverage = Math.max(coverage, feather(distance) * visibility);
      if (coverage === 1) return 1;
    }
  }
  return coverage;
}

function exposePlane(
  data: Uint8Array, full: Uint8Array, cols: number, rows: number,
  cues: ProjectedExposure[], strength: number, paper: number, glyphs: boolean,
) {
  const red = paper >> 16, green = (paper >> 8) & 255, blue = paper & 255;
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) / rows;
    for (let col = 0; col < cols; col++) {
      const i = (row * cols + col) * 4;
      if (glyphs && data[i + 3] <= 32 && full[i + 3] <= 32) continue;
      const x = (col + 0.5) / cols;
      let detail = 0, retained = 0;
      for (const cue of cues) {
        const dx = (x - cue.x) * cue.scaleX, dy = (y - cue.y) * cue.scaleY;
        const distance = dx * dx + dy * dy;
        if (distance > 1) continue;
        // The inner strokes arrive before the feathered edge of the impression.
        const spread = ease((cue.phase * 1.9 - distance) / 0.72);
        const local = cue.strength * feather(distance);
        retained = Math.max(retained, local);
        detail = Math.max(detail, local * spread);
      }
      const density = 1 - (strength - retained) * 0.74;
      const fullGlyph = full[i + 3] > 32;
      const add = glyphs && !fullGlyph ? 0 : detail;
      const oldGlyph = data[i + 3];
      if (glyphs && fullGlyph && (oldGlyph <= 32 ? add > 0.002 : add > 0.5))
        data[i + 3] = full[i + 3];
      const oldR = glyphs && oldGlyph <= 32 ? red : data[i];
      const oldG = glyphs && oldGlyph <= 32 ? green : data[i + 1];
      const oldB = glyphs && oldGlyph <= 32 ? blue : data[i + 2];
      data[i] = Math.round(red + (oldR + (full[i] - oldR) * add - red) * density);
      data[i + 1] = Math.round(green + (oldG + (full[i + 1] - oldG) * add - green) * density);
      data[i + 2] = Math.round(blue + (oldB + (full[i + 2] - oldB) * add - blue) * density);
    }
  }
}

export function applyInkScore(
  grid: Grid, full: Uint8Array, fullAir: Uint8Array | undefined, aspect: number,
  cues: Exposure[], paper: number,
) {
  if (!cues.length) return;
  const air = grid.atmosphere;
  const visible: ProjectedExposure[] = [];
  let strength = 0;
  for (const cue of cues) {
    const projected = {
      ...cue,
      scaleX: Math.max(1, aspect) / cue.radius,
      scaleY: Math.max(1, 1 / aspect) / cue.radius,
    };
    let coverage = inkInFootprint(full, grid.cols, grid.rows, projected, paper, true);
    if (air && coverage < 1) {
      coverage = Math.max(coverage, inkInFootprint(fullAir ?? air.pixels, air.width, air.height, projected, paper, false));
    }
    if (!coverage) continue;
    projected.strength *= coverage;
    visible.push(projected);
    strength = Math.max(strength, projected.strength);
  }
  if (!visible.length) return;
  exposePlane(grid.data, full, grid.cols, grid.rows, visible, strength, paper, true);
  if (air) exposePlane(air.pixels, fullAir ?? air.pixels, air.width, air.height, visible, strength, paper, false);
}

export function inspectInkGrid(grid: Grid, point: InkPoint, aspect: number, paper: number) {
  const sx = Math.max(1, aspect), sy = Math.max(1, 1 / aspect);
  const red = paper >> 16, green = (paper >> 8) & 255, blue = paper & 255;
  let count = 0, best = Infinity;
  let nearest: {x: number; y: number} | null = null;
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const i = 4 * (row * grid.cols + col);
      if (grid.data[i + 3] <= 32) continue;
      const contrast = Math.max(Math.abs(grid.data[i] - red),
        Math.abs(grid.data[i + 1] - green), Math.abs(grid.data[i + 2] - blue));
      if (contrast < minimumInkContrast) continue;
      const x = (col + 0.5) / grid.cols, y = (row + 0.5) / grid.rows;
      const distance = ((x - point.x) * sx) ** 2 + ((y - point.y) * sy) ** 2;
      if (distance <= point.radius ** 2) count++;
      const weight = distance / (0.75 + 0.25 * contrast / 255);
      if (weight < best) { best = weight; nearest = {x, y}; }
    }
  }
  return {count, nearest};
}
