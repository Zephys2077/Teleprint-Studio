import { clamp, hash, mix, rgb, TAU, type Scene } from "./grid";
import { blankHold, drawingSeconds } from "./timing";

function soften(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

function opening(scene: Scene) {
  return clamp(((scene.formationTime ?? scene.time) - blankHold) / (drawingSeconds - blankHold));
}

function printedBounds(scene: Scene) {
  const { cols, rows, data } = scene.grid;
  if (scene.id !== "image") return { left: 0, top: 0, width: cols, height: rows };
  let left = cols, top = rows, right = -1, bottom = -1;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (data[(row * cols + col) * 4 + 3] <= 32) continue;
      left = Math.min(left, col);
      right = Math.max(right, col);
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
    }
  }
  if (right < left) return { left: 0, top: 0, width: cols, height: rows };
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function layPigment(scene: Scene, paper: number, silk: number, coverage: (col: number, row: number) => number) {
  const { cols, rows, data, atmosphere } = scene.grid;
  const wash = atmosphere ? new Float32Array(cols * rows) : undefined;
  function dye(pixels: Uint8Array, i: number, amount: number) {
    if (amount >= 1) return;
    const ink = rgb(pixels[i], pixels[i + 1], pixels[i + 2]);
    const glint = 1.6 * amount * (1 - amount) ** 2;
    const wet = mix(paper, mix(ink, silk, glint), amount);
    pixels[i] = wet >> 16;
    pixels[i + 1] = wet >> 8;
    pixels[i + 2] = wet;
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const n = row * cols + col;
      if (!wash && data[4 * n + 3] <= 32) continue;
      const amount = coverage(col + 0.5, row + 0.5);
      if (wash) wash[n] = amount;
      if (data[4 * n + 3] > 32) dye(data, 4 * n, amount);
    }
  }
  if (!atmosphere || !wash) return;
  for (let y = 0; y < atmosphere.height; y++) {
    const row = clamp(((y + 0.5) * rows) / atmosphere.height - 0.5, 0, rows - 1);
    const top = Math.floor(row), bottom = Math.min(top + 1, rows - 1);
    for (let x = 0; x < atmosphere.width; x++) {
      const col = clamp(((x + 0.5) * cols) / atmosphere.width - 0.5, 0, cols - 1);
      const left = Math.floor(col), right = Math.min(left + 1, cols - 1);
      const a = wash[top * cols + left] + (wash[top * cols + right] - wash[top * cols + left]) * (col - left);
      const b = wash[bottom * cols + left] + (wash[bottom * cols + right] - wash[bottom * cols + left]) * (col - left);
      dye(atmosphere.pixels, 4 * (y * atmosphere.width + x), a + (b - a) * (row - top));
    }
  }
}

type Star = { col: number; row: number; rise: number };

function starsFor(scene: Scene, paper: number, bounds: ReturnType<typeof printedBounds>) {
  const heights = [0.58, 0.35, 0.44, 0.27, 0.53, 0.46, 0.63];
  const samples = heights.map(() => ({ col: 0, row: 0, weight: 0 }));
  const data = scene.grid.data;
  const paperTone = (paper >> 16) * 0.24 + ((paper >> 8) & 255) * 0.56 + (paper & 255) * 0.2;
  for (let row = bounds.top; row < bounds.top + bounds.height; row++) {
    for (let col = bounds.left; col < bounds.left + bounds.width; col++) {
      const i = (row * scene.grid.cols + col) * 4;
      if (data[i + 3] <= 32) continue;
      const tone = data[i] * 0.24 + data[i + 1] * 0.56 + data[i + 2] * 0.2;
      const weight = ((tone - paperTone) / 255) ** 2 + 0.003;
      const place = ((col + 0.5 - bounds.left) / bounds.width) * heights.length - 0.5;
      for (let j = Math.max(0, Math.floor(place)); j <= Math.min(heights.length - 1, Math.ceil(place)); j++) {
        const mass = weight * (1 - Math.abs(place - j));
        samples[j].col += (col + 0.5) * mass;
        samples[j].row += (row + 0.5) * mass;
        samples[j].weight += mass;
      }
    }
  }
  const stars = heights.map((v, i) => ({
    col: bounds.left + bounds.width * (0.07 + (0.86 * i) / (heights.length - 1)),
    row: bounds.top + bounds.height * (v + (hash(i, 19, scene.seed) - 0.5) * 0.11),
  }));
  for (const [i, star] of stars.entries()) {
    const sample = samples[i];
    if (!sample.weight) continue;
    const pull = scene.id === "image" ? 0.93 : 0.68;
    const confidence = sample.weight / (sample.weight + 0.0004 * bounds.width * bounds.height);
    star.col += (sample.col / sample.weight - star.col) * pull * confidence;
    star.row += (sample.row / sample.weight - star.row) * pull * confidence;
  }
  if (scene.revealReverse) stars.reverse();
  return stars.map((star, i) => ({ ...star, rise: i * 0.058 }));
}

function silverMarks(scene: Scene, paper: number, stars: Star[], progress: number, silver: number) {
  const grid = scene.grid;
  function mark(col: number, row: number, glyph: string, strength: number) {
    const x = Math.floor(col), y = Math.floor(row);
    if (strength < 0.002 || x < 0 || x >= grid.cols || y < 0 || y >= grid.rows) return;
    const i = 4 * (y * grid.cols + x);
    const original = grid.data[i + 3];
    if (scene.id === "image" && original <= 32) return;
    let base = paper;
    if (original > 32) {
      base = rgb(grid.data[i], grid.data[i + 1], grid.data[i + 2]);
    } else if (grid.atmosphere) {
      const air = grid.atmosphere;
      const sample = 4 * (Math.floor((y + 0.5) * air.height / grid.rows) * air.width
        + Math.floor((x + 0.5) * air.width / grid.cols));
      base = rgb(air.pixels[sample], air.pixels[sample + 1], air.pixels[sample + 2]);
    }
    grid.cell(x, y, original > 32 ? String.fromCharCode(original) : glyph, mix(base, silver, strength));
  }
  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    const age = progress - star.rise;
    const shine = soften(age / 0.065) * (1 - soften((age - 0.13) / 0.34));
    if (i + 1 < stars.length && age > 0) {
      const next = stars[i + 1], dx = next.col - star.col, dy = next.row - star.row;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      for (let step = 1; step < steps; step++) {
        const along = step / steps;
        const stroke = soften((age - along * (next.rise - star.rise)) / 0.045);
        mark(star.col + dx * along, star.row + dy * along, ".", shine * stroke * (step % 3 === 0 ? 0.39 : 0.2));
      }
    }
    mark(star.col, star.row, "*", shine);
    mark(star.col, star.row - 1, "'", shine * 0.57);
    mark(star.col, star.row + 1, ".", shine * 0.44);
    mark(star.col - 1, star.row, "-", shine * 0.48);
    mark(star.col + 1, star.row, "-", shine * 0.48);
  }
}

export function traceStarAtlas(scene: Scene, paper: number, surround: (scene: Scene) => void) {
  const progress = opening(scene);
  const bounds = printedBounds(scene);
  const stars = starsFor(scene, paper, bounds);
  surround(scene);
  const silver = mix(0xcbdce8, scene.colors.at(-1) ?? 0xe2e7e1, 0.32);
  const scale = Math.max(bounds.width * scene.grid.dx, bounds.height * scene.grid.dy, 1);
  layPigment(scene, paper, silver, (col, row) => {
    let arrival = 0.77;
    for (const star of stars) {
      const dx = ((col - star.col) * scene.grid.dx) / scale;
      const dy = ((row - star.row) * scene.grid.dy) / scale;
      arrival = Math.min(arrival, star.rise + Math.sqrt(dx * dx + dy * dy) * 1.03);
    }
    return soften((progress - arrival) / 0.23);
  });
  silverMarks(scene, paper, stars, progress, silver);
}

export function weaveSilk(scene: Scene, paper: number, surround: (scene: Scene) => void) {
  const progress = opening(scene);
  const bounds = printedBounds(scene);
  surround(scene);
  const acrossCells = scene.revealReverse ? bounds.height : bounds.width;
  const repeats = Math.max(2, Math.min(26, Math.floor(acrossCells / 5)));
  const phase = TAU * hash(13, 7, scene.seed);
  const silk = mix(0xdec7ac, scene.colors.at(-1) ?? 0xebd7b5, 0.35);
  layPigment(scene, paper, silk, (col, row) => {
    const u = (col - bounds.left) / bounds.width;
    const v = (row - bounds.top) / bounds.height;
    const beyond = Math.max(0, -u, u - 1, -v, v - 1);
    if (beyond > 0) return soften((progress - 0.36 - 0.18 * Math.min(1, beyond)) / 0.45);
    const along = scene.revealReverse ? u : v;
    const across = scene.revealReverse ? v : u;
    const bow = Math.sin(across * TAU * 1.65 + phase + along * 1.9);
    const strands = 0.5 + 0.5 * Math.cos(across * TAU * repeats + 0.76 * Math.sin(along * 5 + phase));
    const crossing = 0.5 + 0.5 * Math.cos(along * TAU * 9 - 2.4 * across + phase);
    const sizing = 0.26 * soften(progress / 0.18);
    const reach = soften((progress - 0.21 * along) / 0.21);
    const first = (sizing + (1 - sizing) * reach) * (0.1 + 0.63 * strands ** 3);
    const shuttle = clamp(0.16 + along * 0.49 + bow * 0.08 + crossing * 0.042, 0.09, 0.76);
    const cloth = soften((progress - shuttle) / 0.23);
    return first + (1 - first) * cloth;
  });
}
