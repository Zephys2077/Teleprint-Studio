import { clamp, hash, light, mix, TAU, type Scene } from "../grid";
import { koiOrbit } from "./koi";
import { coilShell, shellPose } from "./nautilus";
import { drawEnvironment } from "./environment";
import { drawingSeconds } from "../timing";

type StrokeOrder = (x: number, y: number, u: number, v: number) => number;

function strokeOrder(scene: Scene): StrokeOrder {
  const shore = scene.value.horizon / 100 + 0.069;
  switch (scene.id) {
    case "jellyfish":
      return (x, y) => (0.71 * (y - 16)) / 82 + (0.25 * Math.abs(x - 50)) / 32;
    case "capybara":
      return (x, y) =>
        y < 46
          ? 0.42 + (46 - y) / 86
          : 0.012 * Math.hypot((78 - x) * 0.93, (65 - y) * 1.4);
    case "rose":
      return (x, y) => (93 - y) / 81 + Math.abs(x - 50) / 210;
    case "eclipse": {
      const angle =
        (scene.value.bead * Math.PI) / 180 + 0.18 * Math.sin(scene.time * 0.18);
      const limb = 22;
      return (x, y) =>
        (0.58 * Math.acos(Math.cos(Math.atan2(y - 44, x - 46) - angle))) /
          Math.PI +
        Math.abs(Math.hypot(x - 46, y - 44) - limb) / 76;
    }
    case "koi": {
      const school = [koiOrbit(scene, 0), koiOrbit(scene, 1)];
      return (x, y) => {
        let first = 1;
        for (const fish of school) {
          const angle = Math.atan2(
            (y - fish.cy) / fish.ry,
            (x - fish.cx) / fish.rx,
          );
          const along = Math.atan2(
            Math.sin(angle - fish.heading),
            Math.cos(angle - fish.heading),
          );
          const nose = Math.hypot(
            x - fish.cx - fish.rx * Math.cos(fish.heading),
            y - fish.cy - fish.ry * Math.sin(fish.heading),
          );
          const distance = along < 0 ? nose / 21 : along / fish.arc;
          first = Math.min(first, distance);
        }
        return first;
      };
    }
    case "moth":
      return (x, y) => Math.abs(x - 50) / 53 + Math.abs(y - 53) / 165;
    case "tram":
      return (x, y) => 0.013 * Math.abs(x - 18) + 0.016 * Math.abs(y - 69);
    case "aurora":
      return (_x, _y, u, v) =>
        v > shore
          ? 0.3 + (v - shore) * 1.2 + 0.13 * Math.sin(u * 6)
          : 0.94 * (shore - v) + 0.47 * u;
    case "castle":
      return (x, y) => Math.abs(x - 58) / 90 +
        (y < 70 ? (70 - y) / 100 : (y - 70) / 57);
    case "knight":
      return (x, y) => Math.hypot((x - 56) * 1.15, (y - 35) * 0.84) / 80;
    case "whale":
      return (x, y) => Math.abs(x - 10) / 112 +
        Math.abs(y - (62 - 0.24 * (x - 10))) / 98;
    case "orrery":
      return (x, y) => Math.hypot(x - 50, (y - 48) * 1.3) / 71 +
        0.1 * (1 - Math.cos(Math.atan2(y - 48, x - 50) + Math.PI / 2));
    case "heron":
      return (x, y) => Math.abs(y - 23) / 99 +
        Math.abs(x - (59 + 3 * Math.cos(y * 0.15))) / 117;
    case "kiln":
      return (x, y) => {
        const body = Math.max(0, 1 - ((y - 55) / 35) ** 2);
        const distanceToRim = Math.abs(Math.abs(x - 50) - 29 * Math.sqrt(body));
        return Math.abs(y - 23) / 109 + distanceToRim / 99;
      };
    case "nautilus": {
      const { cx, cy, turn } = shellPose(scene);
      return (x, y) => {
        const coil = coilShell(x - cx, y - cy, turn);
        return coil ? (coil.wall / 48) * (0.91 + 0.09 * coil.depth) : 1;
      };
    }
    case "sail":
      return (x, y) => {
        const mast = Math.abs(x - 39) / 48 + Math.abs(y - 30) / 100;
        const rail = 0.43 + Math.abs(x - 39) / 112 + Math.abs(y - 66) / 56;
        return Math.min(mast, rail);
      };
    default:
      return (_x, _y, u, v) => 0.46 * u + 0.54 * v;
  }
}

function ease(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

function cellTone(cells: Uint8Array, offset: number) {
  if (cells[offset + 3] <= 32) return 0;
  return (
    (cells[offset] * 0.24 +
      cells[offset + 1] * 0.56 +
      cells[offset + 2] * 0.2) /
    255
  );
}

function contourGlyph(across: number, down: number, original: number) {
  if (Math.abs(across) + Math.abs(down) < 0.1)
    return original === 92 || original === 47 ? original : 39;
  if (Math.abs(across) > Math.abs(down) * 1.8) return 124;
  if (Math.abs(down) > Math.abs(across) * 1.8) return 45;
  return across * down > 0 ? 47 : 92;
}

function hatchField(scene: Scene): StrokeOrder {
  switch (scene.id) {
    case "jellyfish":
      return (x, y) =>
        Math.atan2(x - 50, 52 - y) * (y < 44 ? 18 : 6) + y * 0.37;
    case "koi":
      return (x, y) =>
        Math.atan2(y - 57, x - 50) * 44 + Math.hypot(x - 50, y - 57) * 0.88;
    case "rose":
      return (x, y) =>
        0.84 * Math.hypot((x - 50) * 0.85, y - 54) + 1.8 * Math.sin(x * 0.19);
    case "moth":
      return (x, y) =>
        Math.abs(x - 50) * 0.76 + y * 0.44 + 1.5 * Math.cos(y * 0.16);
    case "aurora":
      return (_x, _y, u, v) =>
        v > scene.value.horizon / 100 + 0.069
          ? v * 235 + 2.5 * Math.sin(u * 10)
          : u * 192 + 2.6 * Math.sin(v * 11 + u * 19);
    case "eclipse":
      return (x, y) =>
        Math.atan2(y - 44, x - 46) * 52 + Math.hypot(x - 46, y - 44) * 0.24;
    case "tram":
      return (x, y) => y * 1.08 + 0.9 * Math.sin(x * 0.13);
    case "capybara":
      return (x, y) => y * 0.91 + 2 * Math.sin(x * 0.11 + y * 0.06);
    case "castle":
      return (x, y) => y * 1.48 + 0.28 * Math.sin(x * 0.52);
    case "knight":
      return (x, y) => 0.91 * Math.hypot((x - 53) * 1.1, y - 42) + 0.22 * x;
    case "whale":
      return (x, y) => y * 0.82 + x * 0.14 + 2.9 * Math.sin(x * 0.049);
    case "orrery":
      return (x, y) => 1.52 * Math.hypot(x - 50, 1.54 * (y - 48));
    case "heron":
      return (x, y) => y * 0.76 - x * 0.6 + Math.sin(y * 0.13) * 1.7;
    case "kiln":
      return (x, y) => y * 1.41 - 0.0019 * (x - 50) ** 2;
    case "nautilus":
      return (x, y) => Math.atan2(y - 60, x - 45) * 16 +
        0.93 * Math.hypot(x - 45, y - 60);
    case "sail":
      return (x, y) => y < 61 ? x * 0.64 + y * 0.35 : y * 1.36 + 0.54 * Math.sin(x * 0.09);
    default:
      return (x, y) => x * 0.72 + y * 0.54;
  }
}

function stamp(
  cells: Uint8Array,
  offset: number,
  glyph: number,
  pigment: number,
) {
  cells[offset] = pigment >> 16;
  cells[offset + 1] = pigment >> 8;
  cells[offset + 2] = pigment;
  cells[offset + 3] = glyph;
}

function traceLandscape(scene: Scene, clock: number) {
  const { grid, colors } = scene,
    air = grid.atmosphere;
  if (!air || clock > 4.2) return;
  for (let i = 0; i < grid.cols; i++) {
    const u = (i + 0.5) / grid.cols;
    const x = Math.min(air.width - 1, Math.floor(u * air.width));
    let layer = -1,
      previousGreen = 0;
    for (let j = 0; j < grid.rows; j++) {
      const y = Math.min(
        air.height - 1,
        Math.floor(((j + 0.5) * air.height) / grid.rows),
      );
      const k = (y * air.width + x) * 4;
      const material = air.pixels[k + 3],
        green = air.pixels[k + 1];
      const horizon = layer !== -1 && layer !== material;
      const fold =
        material === 0 &&
        layer === 0 &&
        ((green >= 57 && previousGreen < 57) ||
          (green >= 102 && previousGreen < 102));
      if (horizon || fold) {
        const start = 0.18 + u * 1.33 + (fold ? 0.49 : material * 0.07);
        const opacity =
          ease((clock - start) / 0.25) * (1 - ease((clock - 2.0) / 2.2));
        if (opacity > 0)
          grid.cell(
            i,
            j,
            material === 3 ? "~" : fold ? ":" : "-",
            light(fold ? colors[1] : colors[4], opacity * (fold ? 0.76 : 0.85)),
          );
      }
      previousGreen = green;
      layer = material;
    }
  }
}

function developBackdrop(scene: Scene, clock: number, paper: number) {
  const { grid } = scene;
  drawEnvironment(scene);
  const cells = grid.data;
  for (let j = 0; j < grid.rows; j++) {
    for (let i = 0; i < grid.cols; i++) {
      const offset = (j * grid.cols + i) * 4;
      if (!cells[offset + 3]) continue;
      const current =
        0.45 + 0.38 * Math.sin((i / grid.cols) * 7.1 + (j / grid.rows) * 3.9);
      const opacity = ease(
        (clock - 0.72 - current - hash(i, j, scene.seed) * 0.4) / 2.15,
      );
      if (opacity === 0) cells[offset + 3] = 0;
      else {
        const ink =
          (cells[offset] << 16) | (cells[offset + 1] << 8) | cells[offset + 2];
        stamp(cells, offset, cells[offset + 3], mix(paper, ink, opacity));
      }
    }
  }
  const air = grid.atmosphere;
  if (!air) return;
  traceLandscape(scene, clock);
  const red = paper >> 16,
    green = (paper >> 8) & 255,
    blue = paper & 255;
  for (let y = 0; y < air.height; y++) {
    for (let x = 0; x < air.width; x++) {
      const onset =
        1.55 +
        (x / air.width) * 0.47 +
        Math.abs(y / air.height - (scene.value.horizon / 100 + 0.069)) * 1.18;
      const weight = ease((clock - onset) / 2.6);
      const k = (y * air.width + x) * 4;
      air.pixels[k] = red + (air.pixels[k] - red) * weight;
      air.pixels[k + 1] = green + (air.pixels[k + 1] - green) * weight;
      air.pixels[k + 2] = blue + (air.pixels[k + 2] - blue) * weight;
    }
  }
}

function gatherMark(
  scene: Scene,
  x: number,
  y: number,
  remaining: number,
  grain: number,
  ink: number,
  glyph: number,
) {
  const { grid } = scene;
  const phase = TAU * remaining;
  const side = Math.sin(x * 0.093 + y * 0.057) >= 0 ? 1 : -1;
  const arc = Math.sin(remaining * Math.PI);
  const travel = remaining * remaining;
  let dx = side * (9 + 12 * grain) * travel;
  let dy = -13 * travel + 3.6 * arc * Math.sin(phase + y * 0.061);
  if (scene.id === "koi" || scene.id === "eclipse") {
    const a = scene.id === "eclipse" ? Math.atan2(y - 44, x - 46) : Math.atan2(y - 57.5, x - 50);
    dx = Math.sin(a) * 17 * travel + Math.cos(a) * 4 * arc;
    dy = -Math.cos(a) * 17 * travel + Math.sin(a) * 4 * arc;
  } else if (scene.id === "rose" || scene.id === "jellyfish") {
    dx = side * 8 * travel + 4.3 * arc * Math.sin(phase + y * 0.08);
    dy = (scene.id === "rose" ? 19 : -19) * travel;
  } else if (scene.id === "nautilus" || scene.id === "orrery") {
    const machine = scene.id === "orrery";
    const cx = machine ? 50 : 45;
    const cy = machine ? 48 : 60;
    const squash = machine ? 0.64 : 1;
    const angle = (machine ? -0.38 : 0.55) * travel;
    const vx = x - cx, vy = (y - cy) / squash;
    dx = vx * (Math.cos(angle) - 1) - vy * Math.sin(angle);
    dy = (vx * Math.sin(angle) + vy * (Math.cos(angle) - 1)) * squash;
  } else if (scene.id === "castle" || scene.id === "heron") {
    dx = (scene.id === "castle" ? 1.4 : 3.6) * arc * Math.sin(phase + x * 0.13);
    dy = (8 + 9 * grain) * travel;
  } else if (scene.id === "knight" || scene.id === "kiln") {
    dx = (x - 50) * (scene.id === "kiln" ? 0.26 : 0.14) * travel;
    dy = (scene.id === "kiln" ? 3.2 : -5.5) * arc;
  } else if (scene.id === "whale" || scene.id === "sail") {
    dx = (8 + grain * 9) * travel;
    dy = (scene.id === "whale" ? -6 : 3) * travel + 2.8 * arc * Math.sin(x * 0.09 + phase);
  }
  const i = Math.floor((x + dx - grid.left) / grid.dx);
  const j = Math.floor((y + dy - grid.top) / grid.dy);
  if (i < 0 || j < 0 || i >= grid.cols || j >= grid.rows) return;
  const offset = (j * grid.cols + i) * 4;
  if (grid.data[offset + 3] > 32) return;
  const brightness =
    ease((1 - remaining) / 0.24) *
    (0.56 + (1 - remaining) * 0.33) *
    ease(((scene.formationTime ?? scene.time) - 0.12) / 0.35);
  stamp(
    grid.data,
    offset,
    remaining > 0.65 ? 46 : remaining > 0.32 ? 39 : glyph,
    light(ink, brightness),
  );
}

function drawImpressions(
  scene: Scene,
  target: Uint8Array,
  clock: number,
  order: StrokeOrder,
) {
  const { grid, colors } = scene;
  const fields = grid.data;
  const hatching = hatchField(scene);
  const tone = new Float32Array(grid.cols * grid.rows);
  for (let n = 0; n < tone.length; n++) tone[n] = cellTone(target, n * 4);

  grid.each((x, y, i, j) => {
    const n = j * grid.cols + i,
      offset = n * 4;
    const glyph = target[offset + 3];
    if (!glyph) return;
    if (glyph === 32) {
      stamp(fields, offset, 32, 0);
      return;
    }
    const u = (i + 0.5) / grid.cols,
      v = (j + 0.5) / grid.rows;
    const grain = hash(i, j, scene.seed + 83);
    const path = clamp(order(x, y, u, v));
    const left = i ? tone[n - 1] : 0,
      right = i + 1 < grid.cols ? tone[n + 1] : 0;
    const above = j ? tone[n - grid.cols] : 0,
      below = j + 1 < grid.rows ? tone[n + grid.cols] : 0;
    const edge =
      !grid.atmosphere &&
      tone[n] > 0.11 &&
      (Math.min(left, right, above, below) < tone[n] * 0.47 ||
        Math.max(Math.abs(right - left), Math.abs(below - above)) > 0.21);
    const texture = 0.5 + 0.5 * Math.sin(hatching(x, y, u, v) + 1.35 * tone[n]);
    const firstStroke = 0.12 + 1.72 * path + 0.12 * grain;
    const shading = 1.52 + path * 1.65 + texture * 0.74 + grain * 0.18;
    const finish = 3.08 + path * 1.39 + texture * 0.42 + grain * 0.21;
    const ink =
      (target[offset] << 16) | (target[offset + 1] << 8) | target[offset + 2];
    if (clock >= finish + 0.78) {
      stamp(fields, offset, glyph, ink);
      return;
    }
    const pencil = mix(ink, colors[4], 0.53);
    const stroke = contourGlyph(right - left, below - above, glyph);
    const shade = ease((clock - shading) / 0.74);
    if (shade > 0 || (edge && clock > firstStroke)) {
      const traced = edge ? ease((clock - firstStroke) / 0.22) : 0;
      const tip = traced * (1 - ease((clock - firstStroke - 0.1) / 0.54));
      const outline = traced * (0.64 + 0.31 * tone[n]);
      const tooth = texture > 0.58 ? 47 : texture < 0.35 ? 92 : 58;
      const value = Math.max(outline, shade * (0.57 + 0.32 * tone[n]));
      const hatch = edge && shade < 0.6 ? stroke : shade < 0.35 ? 46 : tooth;
      const saturation = ease((clock - finish) / 0.78);
      const graphite = mix(pencil, colors[4], 0.68 * tip);
      const colour = mix(light(graphite, value + tip * 0.15), ink, saturation);
      stamp(
        fields,
        offset,
        clock > finish + 0.16 + 0.27 * grain ? glyph : hatch,
        colour,
      );
    } else if (
      edge &&
      grain > 0.32 &&
      clock > firstStroke - 0.68 &&
      clock < firstStroke
    ) {
      gatherMark(
        scene,
        x,
        y,
        clamp((firstStroke - clock) / 0.68),
        grain,
        pencil,
        stroke,
      );
    } else if (
      grain > (grid.atmosphere ? 0.94 : 0.75) &&
      tone[n] > 0.19 &&
      clock > shading - 1.16
    ) {
      gatherMark(
        scene,
        x,
        y,
        clamp((shading - clock) / 1.16),
        grain,
        pencil,
        stroke,
      );
    }
  });
}

export function developStudy(scene: Scene, paper: number) {
  const clock = scene.formationTime ?? scene.time;
  if (clock >= drawingSeconds) {
    drawEnvironment(scene);
    return;
  }
  const target = scene.grid.data;
  scene.grid.data = new Uint8Array(target.length);
  developBackdrop(scene, clock, paper);
  drawImpressions(scene, target, clock, strokeOrder(scene));
}
