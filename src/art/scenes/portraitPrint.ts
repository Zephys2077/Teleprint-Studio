import { clamp, mix, TAU, type Scene } from "../grid";

type Pair = readonly [number, number];

export interface PortraitMotion {
  at: Pair;
  radius: Pair;
  travel: Pair;
  light?: number;
  phase?: number;
  tint?: number;
}

interface PortraitPlate {
  width: number;
  height: number;
  tones: string;
}

interface Exposure {
  width: number;
  height: number;
  samples: Uint8Array;
}

interface EngravingLayout {
  key: string;
  motions: readonly PortraitMotion[];
  stationary: Uint16Array;
  moving: number[];
}

// The stationary engraving stores tone and character, so changing inks or
// modulating lustre with audio does not invalidate the plate.
const layouts = new WeakMap<PortraitPlate, EngravingLayout[]>();

const negatives = new WeakMap<PortraitPlate, Exposure[]>();
const left = 6,
  top = 3,
  width = 88,
  height = 110;

function exposures(plate: PortraitPlate) {
  const existing = negatives.get(plate);
  if (existing) return existing;
  const samples = Uint8Array.from(atob(plate.tones), (digit) =>
    digit.charCodeAt(0),
  );
  if (samples.length !== plate.width * plate.height)
    throw new Error("The portrait tones do not match its dimensions.");
  const levels: Exposure[] = [
    { width: plate.width, height: plate.height, samples },
  ];
  let last = levels[0];
  while (last.width >= 60 && last.height >= 60) {
    const w = Math.ceil(last.width / 2),
      h = Math.ceil(last.height / 2);
    const reduced = new Uint8Array(w * h);
    for (let row = 0; row < h; row++) {
      const upper = row * 2 * last.width;
      const lower = Math.min(
        upper + last.width,
        (last.height - 1) * last.width,
      );
      for (let col = 0; col < w; col++) {
        const a = col * 2,
          b = Math.min(a + 1, last.width - 1);
        reduced[row * w + col] = Math.round(
          (last.samples[upper + a] +
            last.samples[upper + b] +
            last.samples[lower + a] +
            last.samples[lower + b]) /
            4,
        );
      }
    }
    last = { width: w, height: h, samples: reduced };
    levels.push(last);
  }
  negatives.set(plate, levels);
  return levels;
}

function portraitInks(colors: number[], paper: number, lustre: number) {
  const stops = [paper, colors[0], colors[1], colors[2], colors[3]];
  const inks = new Uint32Array(256);
  for (let i = 0; i < inks.length; i++) {
    const tone = i / 255;
    const value = Math.min(
      3.999,
      (tone + (lustre - 0.5) * 0.32 * tone * tone) * 4,
    );
    const index = Math.floor(value);
    inks[i] = mix(stops[index], stops[index + 1], value - index);
  }
  return inks;
}

// Sparse punctuation holds the shadows. Open counters model the half tones,
// then a closely set capital carries the brightest part of the impression.
const engravingMarks = ".-,:~;!=+rcvzistxnfoeaywhEXAbmHGOD#%BM0WN&Q";
const inkScreen = [
  0, 0.5, 0.125, 0.625, 0.75, 0.25, 0.875, 0.375, 0.1875, 0.6875, 0.0625,
  0.5625, 0.9375, 0.4375, 0.8125, 0.3125,
];

function engraveTone(
  tone: number,
  across: number,
  down: number,
  col: number,
  row: number,
) {
  if (tone < 0.68 && Math.max(Math.abs(across), Math.abs(down)) > 26) {
    if (Math.abs(across) > Math.abs(down) * 1.8) return "|";
    if (Math.abs(down) > Math.abs(across) * 1.8) return "-";
    return across * down > 0 ? "/" : "\\";
  }
  const screen = inkScreen[(row & 3) * 4 + (col & 3)];
  const index = Math.floor(tone * (engravingMarks.length - 1) + screen);
  return engravingMarks[index];
}

export function printPortrait(
  scene: Scene,
  plate: PortraitPlate,
  motions: readonly PortraitMotion[],
  paper = 0x101419,
) {
  const { grid, colors } = scene;
  const levels = exposures(plate);
  const level =
    levels.find(
      (negative) =>
        Math.max(
          (negative.width * grid.dx) / width,
          (negative.height * grid.dy) / height,
        ) < 2.1,
    ) ?? levels[levels.length - 1];
  const { samples, width: w, height: h } = level;
  const inks = portraitInks(colors, paper, scene.value.lustre ?? 0.65);
  const gesture = clamp(scene.value.gesture ?? 0.7);
  const clock = ((scene.time % 12) + 12) % 12;
  const layers = motions.map((motion) => {
    const phase = (clock - 9) / 12 - (motion.phase ?? 0);
    const breath = 0.5 + 0.5 * Math.cos(phase * TAU);
    const weight = breath * (0.4 + 0.6 * breath) * gesture;
    return {
      x: motion.at[0],
      y: motion.at[1],
      invX: 1 / motion.radius[0],
      invY: 1 / motion.radius[1],
      dx: motion.travel[0] * weight,
      dy: motion.travel[1] * weight,
      light: (motion.light ?? 0) * weight,
      tint: (motion.tint ?? 0) * weight,
    };
  });

  const key = [grid.cols, grid.rows, grid.dx, grid.dy, grid.left, grid.top].join("/");
  const saved = layouts.get(plate) ?? [];
  const existing = saved.find(entry => entry.key === key && entry.motions === motions);
  const layout: EngravingLayout = existing ?? {
    key, motions, stationary: new Uint16Array(grid.cols * grid.rows), moving: [],
  };

  function engraveCell(x: number, y: number, col: number, row: number) {
    const u = (x - left) / width,
      v = (y - top) / height;
    let sx = u,
      sy = v,
      light = 0,
      tint = 0;
    let moving = false;
    for (const layer of layers) {
      const rx = (u - layer.x) * layer.invX,
        ry = (v - layer.y) * layer.invY;
      const distance = rx * rx + ry * ry;
      if (distance >= 1) continue;
      moving = true;
      const falloff = (1 - distance) ** 2;
      sx -= layer.dx * falloff;
      sy -= layer.dy * falloff;
      light += layer.light * falloff;
      tint += layer.tint * falloff;
    }
    const cell = row * grid.cols + col;
    if (!existing && moving) layout.moving.push(cell);
    const px = clamp(sx * (w - 1), 0, w - 1.001);
    const py = clamp(sy * (h - 1), 0, h - 1.001);
    const ix = Math.floor(px),
      iy = Math.floor(py);
    const fx = px - ix,
      fy = py - iy,
      p = iy * w + ix;
    const a = samples[p],
      b = samples[p + 1];
    const c = samples[p + w],
      d = samples[p + w + 1];
    const north = a + (b - a) * fx,
      south = c + (d - c) * fx;
    const exposure = (north + (south - north) * fy) / 255;
    // Lift the ink off the outer shoulders like the bottom of a vignetted print.
    const shoulder = (u * 2 - 1) ** 2;
    const hem = (1 - v - 0.027 * shoulder) / (0.11 + 0.045 * shoulder);
    const edge = clamp(
      Math.min(u / 0.05, (1 - u) / 0.05, v / 0.035, hem),
    );
    const tone = clamp(exposure * (1 + light) * edge * edge * (3 - 2 * edge));
    if (tone < 0.026) return;
    const gx = (b - a) * (1 - fy) + (d - c) * fy,
      gy = south - north;
    const shade = Math.round(tone * 255);
    const glyph = engraveTone(tone, gx, gy, col, row);
    if (!existing && !moving) layout.stationary[cell] = (shade << 8) | glyph.charCodeAt(0);
    const ink = inks[shade];
    grid.cell(
      col,
      row,
      glyph,
      tint > 0 ? mix(ink, colors[4], tint * tone) : ink,
    );
  }

  if (!existing) {
    grid.region(left, top, left + width, top + height, engraveCell);
    // Keep the editor and one other framing such as the gallery proof or film.
    layouts.set(plate, [layout, ...saved.slice(0, 1)]);
    return;
  }
  for (let cell = 0; cell < layout.stationary.length; cell++) {
    const mark = layout.stationary[cell];
    if (!mark) continue;
    const ink = inks[mark >> 8], offset = cell * 4;
    grid.data[offset] = ink >> 16;
    grid.data[offset + 1] = ink >> 8;
    grid.data[offset + 2] = ink;
    grid.data[offset + 3] = mark & 255;
  }
  for (const cell of layout.moving) {
    const col = cell % grid.cols, row = Math.floor(cell / grid.cols);
    engraveCell(grid.left + (col + 0.5) * grid.dx, grid.top + (row + 0.5) * grid.dy, col, row);
  }
}
