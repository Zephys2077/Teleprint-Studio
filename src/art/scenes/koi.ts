import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";

interface Point {
  x: number;
  y: number;
}

type KoiSettings = Pick<Scene, "time" | "value" | "seed">;

export function koiOrbit(s: KoiSettings, fish: number, time = s.time) {
  const offset = (s.value.separate - 62) * 0.13;
  const rx = 29.1 + offset - fish * 1.8;
  const ry = 32 + offset * 0.67 - fish * 2.1;
  const clock = (time * s.value.speed) / 55;
  const phase = clock * 1.26 + fish * 1.95;
  // The integral of a positive pulse: accelerate through the stroke, coast through recovery.
  const travel = 0.18 * clock - 0.1 * Math.sin(phase);
  const heading = -2.76 + fish * 2.9 + (s.seed % 17) * 0.021 - travel;
  return {
    cx: 50,
    cy: 57.5,
    rx,
    ry,
    heading,
    phase,
    arc: (fish ? 56 : 63) / ((rx + ry) / 2),
  };
}

type Orbit = ReturnType<typeof koiOrbit>;

export function koiSpine(
  s: KoiSettings,
  orbit: Orbit,
  progress: number,
  fish: number,
): Point {
  const angle = orbit.heading + orbit.arc * progress;
  const sweep = progress * progress * Math.max(0, progress - 0.2);
  const beat = orbit.phase - progress * (fish ? 4.25 : 4.7);
  const bend = (s.value.tail / 65) * sweep * 7.5 * Math.sin(beat);
  return {
    x: orbit.cx + (orbit.rx + bend) * Math.cos(angle),
    y: orbit.cy + (orbit.ry + bend) * Math.sin(angle),
  };
}

const cuePad = { x: 19, y: 32, radius: 9.2, angle: 0.75 };

let lastCue:
  | { key: string; cycle: readonly [number, number] | null }
  | undefined;

/** Signed displacement at the large pad. A rising zero crossing is the authored cue. */
export function koiPadSignal(
  value: Record<string, number>,
  seed: number,
  time: number,
) {
  const threshold = 0.22;
  if (value.wake <= 0) return -threshold;
  const s = { time, value, seed };
  let crest = 0;
  for (const fish of [0, 1]) {
    const now = koiOrbit(s, fish);
    const oldest = koiOrbit(s, fish, time - wakeAge);
    const from = now.heading + 0.93 * now.arc;
    const to = oldest.heading + 0.93 * oldest.arc;
    const bearing = Math.atan2(cuePad.y - now.cy, cuePad.x - now.cx);
    const offset = bearing - (from + to) / 2;
    // A crest can only reach this pad while its tail is in the same sector of the pond.
    // The margin includes the pad diameter and the radial displacement of the elliptical path.
    if (
      Math.abs(Math.atan2(Math.sin(offset), Math.cos(offset))) >
      (to - from) / 2 + 0.65
    )
      continue;
    crest = Math.max(
      crest,
      padWave(wakePath(s, fish), cuePad.x, cuePad.y, cuePad.radius),
    );
  }
  return crest - threshold;
}

export function koiWakeCue(
  value: Record<string, number>,
  seed: number,
): readonly [number, number] | null {
  if (value.wake <= 0) return null;
  const key = [seed, value.speed, value.separate, value.tail, value.wake].join(
    "|",
  );
  if (key === lastCue?.key) return lastCue.cycle;
  const period = (TAU * 55) / (0.18 * value.speed);
  const arrival = (time: number) => koiPadSignal(value, seed, time);
  let prev = arrival(0);
  let cycle: readonly [number, number] | null = null;
  for (let n = 1; n <= 72; n++) {
    const t = (period * n) / 72,
      wave = arrival(t);
    if (prev < 0 && wave >= 0) {
      let low = t - period / 72,
        high = t;
      for (let i = 0; i < 10; i++) {
        const middle = (low + high) / 2;
        if (arrival(middle) < 0) low = middle;
        else high = middle;
      }
      cycle = [high, period];
      break;
    }
    prev = wave;
  }
  lastCue = { key, cycle };
  return cycle;
}

function fin(
  s: Scene,
  lateral: number,
  progress: number,
  start: number,
  length: number,
  reach: number,
  finColor: number,
) {
  const u = (progress - start) / length;
  if (u <= 0 || u >= 1) return;
  const paddle = Math.sin(
    s.time * (1.24 + s.value.speed * 0.008) - u * 2 + Math.sign(lateral) * 0.8,
  );
  const root = 1.3 + reach * (1 + 0.25 * paddle) * u ** 1.6;
  const span = 4.8 * Math.sin(Math.PI * u) ** 0.74;
  const depth = (Math.abs(lateral) - root) / span;
  if (depth < 0 || depth > 1) return;
  const rays = 0.5 + 0.5 * Math.cos((depth * 3.4 + u) * TAU);
  const edge = depth > 0.79;
  return {
    color: light(
      mix(finColor, s.colors[4], 0.28 + 0.4 * rays),
      0.36 + 0.38 * rays + (edge ? 0.21 : 0),
    ),
    glyph: edge ? "'" : mark(".,:iruv", rays),
  };
}

function flank(
  s: Scene,
  progress: number,
  lateral: number,
  tangent: Point,
  width: number,
  fish: number,
) {
  const v = lateral / width;
  const u = progress;
  const side = Math.sqrt(clamp(1 - v * v));
  const scaleU = u * 30;
  const scaleV = v * 3.6 + (Math.floor(scaleU) % 2) * 0.5;
  const scaleRidge = Math.sin((scaleV - Math.floor(scaleV)) * Math.PI) ** 3;
  const facets = 0.5 + 0.5 * Math.cos(scaleU * 2.7 + Math.floor(scaleV) * 4.1);
  const lightSide = 0.15 * v * (tangent.y * 0.75 - tangent.x * 0.65);
  const warp =
    0.11 * Math.sin(u * 34 + s.seed * 0.25) +
    0.053 * Math.cos(v * 4.8 + u * 26);
  const patches = fish ? goldenMarkings : redMarkings;
  let pigmentAmount = 0;
  for (const [center, offset, length, radius] of patches) {
    const d =
      ((u - center) / length) ** 2 + ((v + warp - offset) / radius) ** 2;
    pigmentAmount = Math.max(pigmentAmount, clamp((1.16 - d) * 3.6));
  }
  const ivory = mix(s.colors[2], s.colors[4], 0.81);
  const enamel = fish
    ? mix(s.colors[1], s.colors[4], 0.22 + 0.15 * side)
    : light(mix(s.colors[0], s.colors[1], 0.11 + 0.06 * side), 1.2);
  const saddle =
    ((u - 0.53) / 0.092) ** 2 +
    ((v + 0.42 + 0.18 * Math.sin(21 * u)) / 0.67) ** 2;
  const sumi = fish ? 0 : clamp((1 - saddle) * 3);
  const pigment = mix(
    mix(ivory, enamel, pigmentAmount),
    light(s.colors[3], 0.37),
    sumi,
  );
  const baseLight = 0.65 + 0.36 * side + lightSide;
  const cheek = u < 0.26;
  const ridge = cheek ? 0 : scaleRidge * 0.12;
  const gill =
    Math.abs(u - (0.238 - 0.05 * v * v)) < 0.013 && Math.abs(v) > 0.36;
  const dorsal =
    u > 0.27 && u < 0.65 && Math.abs(v + 0.09 * Math.sin(u * 11)) < 0.15;
  const eye = ((u - 0.109) / 0.044) ** 2 + ((Math.abs(v) - 0.7) / 0.32) ** 2;
  if (eye < 1)
    return {
      glyph: eye < 0.55 ? "@" : "o",
      color: light(s.colors[3], eye < 0.55 ? 0.19 : 0.64),
    };
  if (eye < 1.64) return { glyph: "o", color: light(ivory, baseLight * 1.03) };
  if (gill) return { glyph: ")", color: light(pigment, baseLight * 0.65) };
  if (dorsal)
    return {
      glyph: "/",
      color: light(mix(pigment, s.colors[4], 0.47), baseLight),
    };
  const glyph = cheek
    ? mark(":irouxO", 0.74 * side + 0.26 * facets)
    : mark(".:iuvon8%", 0.48 * side + 0.27 * scaleRidge + 0.21 * facets);
  return { glyph, color: light(pigment, baseLight + ridge) };
}

const redMarkings = [
  [0.15, -0.05, 0.087, 0.62],
  [0.34, 0.44, 0.089, 0.79],
  [0.48, -0.37, 0.086, 0.81],
  [0.65, 0.16, 0.07, 0.73],
];

const goldenMarkings = [
  [0.19, 0.14, 0.105, 0.91],
  [0.37, -0.37, 0.09, 0.82],
  [0.5, 0.46, 0.079, 0.85],
  [0.64, -0.29, 0.082, 0.64],
];

export function turnFish(s: Scene, orbit: Orbit, fish: number) {
  const steps = 20;
  const spine = Array.from({ length: steps + 1 }, (_, i) =>
    koiSpine(s, orbit, i / steps, fish),
  );
  const segments = spine.slice(0, -1).map((point, i) => {
    const dx = spine[i + 1].x - point.x;
    const dy = spine[i + 1].y - point.y;
    const length = Math.hypot(dx, dy);
    return { ...point, dx, dy, length, tx: dx / length, ty: dy / length };
  });
  const xs = spine.map((p) => p.x),
    ys = spine.map((p) => p.y);
  const size = fish ? 1.08 : 1.22;
  const pearl = mix(s.colors[2], s.colors[3], 0.23);
  const snout = segments[0];
  for (const side of [-1, 1]) {
    const rootX = snout.x + snout.tx * 1.6 - side * snout.ty * 1.5;
    const rootY = snout.y + snout.ty * 1.6 + side * snout.tx * 1.5;
    s.grid.stroke(
      rootX,
      rootY,
      rootX - 2.3 * snout.tx - side * snout.ty * 1.8,
      rootY - 2.3 * snout.ty + side * snout.tx * 1.8,
      "'",
      light(pearl, 0.72),
    );
  }
  s.grid.region(
    Math.min(...xs) - 17,
    Math.min(...ys) - 17,
    Math.max(...xs) + 17,
    Math.max(...ys) + 17,
    (x, y, col, row) => {
      let closest = Infinity,
        t = 0,
        side = 0,
        direction = segments[0];
      for (let i = 0; i < steps; i++) {
        const segment = segments[i],
          dx = x - segment.x,
          dy = y - segment.y;
        const along = clamp(
          (dx * segment.tx + dy * segment.ty) / segment.length,
        );
        const ex = dx - along * segment.dx,
          ey = dy - along * segment.dy;
        const distance = ex * ex + ey * ey;
        if (distance >= closest) continue;
        closest = distance;
        t = (i + along) / steps;
        side = (dy * segment.tx - dx * segment.ty) / size;
        direction = segment;
      }
      if (t <= 0 || t >= 1) return;
      const peduncle = clamp((0.81 - t) / 0.6);
      const bank = 0.86 + 0.14 * Math.cos(orbit.phase - 0.8 + t * 0.85);
      const width =
        bank *
        Math.sin((Math.PI * Math.min(1, t / 0.15)) / 2) ** 0.42 *
        (1.7 + 5.7 * peduncle ** 0.87);
      let sample;
      if (t < 0.81 && Math.abs(side) < width) {
        sample = flank(
          s,
          t,
          side,
          { x: direction.tx, y: direction.ty },
          width,
          fish,
        );
      } else if (t >= 0.72) {
        const u = (t - 0.72) / 0.28;
        const fanWidth = 1.55 + 5.45 * u ** 0.91;
        const across = Math.abs(side / fanWidth);
        const edge = 0.67 + 0.32 * Math.sin(across * 1.9) - 0.036 * across ** 4;
        if (across <= 1 && u < edge) {
          const ray = 0.5 + 0.5 * Math.cos(across * 23 + u * 0.6);
          const rim = across > 0.88 || edge - u < 0.09;
          const ink = mix(pearl, s.colors[4], 0.3 + ray * 0.62);
          const fan = Math.sign(side) * across * 0.91;
          const dx = direction.tx - direction.ty * fan,
            dy = direction.ty + direction.tx * fan;
          const stroke =
            Math.abs(dx) > Math.abs(dy) * 1.6
              ? "-"
              : Math.abs(dy) > Math.abs(dx) * 1.6
                ? "|"
                : dx * dy > 0
                  ? "\\"
                  : "/";
          sample = {
            glyph: rim || ray > 0.78 ? stroke : mark(":irvun", ray),
            color: light(ink, rim ? 0.92 : 0.76 + 0.27 * ray),
          };
        }
      } else {
        sample =
          fin(s, side, t, 0.18, 0.29, 8.8, pearl) ??
          fin(s, side, t, 0.48, 0.19, 4.5, pearl);
      }
      if (sample) s.grid.cell(col, row, sample.glyph, sample.color);
    },
  );
}

type WakePoint = { x: number; y: number; age: number };
const wakeAge = 4.6;

function wakePath(s: KoiSettings, fish: number) {
  const path: WakePoint[] = [];
  for (let n = 0; n <= 44; n++) {
    const age = (wakeAge * n) / 44;
    const past = koiOrbit(s, fish, s.time - age);
    const tail = koiSpine(s, past, 0.93, fish);
    const angle = past.heading + 0.93 * past.arc;
    const width = 0.4 + (0.5 + s.value.wake / 100) * age * 2.7;
    for (const side of [-1, 1]) {
      path.push({
        x: tail.x + side * width * Math.cos(angle),
        y: tail.y + side * width * Math.sin(angle),
        age,
      });
    }
  }
  return path;
}

export function pondWake(s: Scene, path: WakePoint[]) {
  const lift = s.value.wake / 100;
  if (lift <= 0) return;
  const { grid, colors } = s;
  const water = mix(colors[3], colors[4], 0.22);
  for (const { x, y, age } of path) {
    const shine = 0.5 + 0.5 * Math.sin((s.time - age) * 2.6);
    const ink = (1 - age / 4.8) * (0.42 + 0.65 * shine) * Math.sqrt(lift);
    grid.point(x, y, shine > 0.75 ? "~" : ".", light(water, ink));
  }
}

function padWave(wakes: WakePoint[], cx: number, cy: number, radius: number) {
  let wave = 0;
  for (const p of wakes) {
    const distance = Math.hypot(p.x - cx, p.y - cy);
    wave = Math.max(wave, clamp(1 - distance / (radius + 3)) * (1 - p.age / 6));
  }
  return wave;
}

function lilyPad(
  s: Scene,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
  wakes: WakePoint[],
) {
  const { grid, colors } = s;
  const wave = padWave(wakes, cx, cy, radius);
  const wake =
    0.22 * Math.sin(s.time * 0.61 + angle) + wave * s.value.wake * 0.036;
  const turn = angle + 0.14 * wake;
  const green = mix(colors[3], colors[2], 0.24);
  const rim = mix(green, colors[4], 0.44);
  const reach = radius * 1.12;
  cy -= 1.45 * wake;
  grid.region(cx - reach, cy - reach, cx + reach, cy + reach, (x, y, i, j) => {
    const dx = (x - cx) / radius,
      dy = (y - cy) / (radius * 0.72);
    const a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy);
    const lip = 1 + 0.047 * Math.sin(5 * a + angle) + 0.025 * Math.cos(9 * a);
    const notch = Math.atan2(Math.sin(a - turn), Math.cos(a - turn));
    if (r > lip || Math.abs(notch) < 0.055 + 0.19 * r) return;
    const vein = Math.cos(a * 12 + 1.8 * r * r + angle + 0.5 * Math.sin(a * 3));
    const sun = 0.47 + 0.25 * Math.cos(a + 1.9) * r + 0.08 * vein;
    const edge = lip - r < Math.min(0.18, (grid.dx * 1.25) / radius);
    const wet = ((dx + 0.29) / 0.14) ** 2 + ((dy + 0.32) / 0.18) ** 2;
    const pigment = wet < 1 ? colors[4] : edge || vein > 0.94 ? rim : green;
    const glyph =
      wet < 1
        ? "o"
        : edge
          ? Math.abs(dx) > 0.73
            ? dx < 0
              ? "("
              : ")"
            : "_"
          : vein > 0.94
            ? "v"
            : mark(".,:icoO", sun + 0.13 * hash(i, j, 7));
    grid.cell(
      i,
      j,
      glyph,
      light(pigment, wet < 1 ? 0.9 : edge ? 0.71 : 0.45 + sun * 0.6),
    );
  });
}

function fallingBlossom(s: Scene) {
  const { grid, colors } = s;
  const elapsed = (s.time + 2.7) % 14;
  const landingX = 54,
    landingY = 57;
  const fall = Math.min(1, elapsed / 3.4);
  const resting = elapsed > 3.4;
  const afloat = clamp((elapsed - 3.4) / 10.6);
  const x = resting
    ? landingX - 7.6 * afloat + 1.4 * Math.sin(afloat * 8)
    : landingX -
      13 * (1 - fall) +
      Math.sin(Math.PI * fall * 3) * 5 * (1 - fall);
  const y = resting ? landingY + 7.2 * afloat : landingY - 27 * (1 - fall);
  const slowing = clamp((elapsed - 2.7) / 0.7);
  const phase =
    2.6 * Math.min(elapsed, 3.4) -
    0.5 * (2.6 - 0.36) * 0.7 * slowing ** 2 +
    0.36 * Math.max(0, elapsed - 3.4);
  const fade = Math.min(clamp(elapsed / 0.8), clamp((14 - elapsed) / 2));
  const cos = Math.cos(phase),
    sin = Math.sin(phase);
  const unfurl = slowing ** 2 * (3 - 2 * slowing);
  const breadth =
    (1.2 + 0.9 * Math.cos(elapsed * 3.9)) * (1 - unfurl) + 2.15 * unfurl;
  grid.region(x - 5, y - 5, x + 5, y + 5, (xx, yy, i, j) => {
    const du = (xx - x) * cos + (yy - y) * sin;
    const dv = -(xx - x) * sin + (yy - y) * cos,
      t = (dv + 3.5) / 6.8;
    if (t <= 0 || t >= 1) return;
    const half = breadth * Math.sin(Math.PI * t) ** 0.74 * (0.62 + 0.6 * t);
    if (Math.abs(du) > half || (t > 0.81 && Math.abs(du) < (t - 0.81) * 4))
      return;
    const fold = clamp(0.26 + 0.62 * t + (0.23 * du) / Math.max(0.1, half));
    grid.cell(
      i,
      j,
      Math.abs(du) < 0.36 ? "i" : mark(":cvxoO", fold),
      light(mix(s.colors[0], s.colors[4], fold), fade * (0.73 + 0.42 * t)),
    );
  });
  const spread = elapsed - 3.4;
  if (spread <= 0 || spread >= 4.5 || !s.value.wake) return;
  for (let band = 0; band < 2; band++) {
    const radius = spread * 4.4 - band * 2.1;
    if (radius <= 0) continue;
    for (let n = 0; n < 80; n++) {
      const a = (n / 80) * TAU;
      if (Math.sin(a * 3 + spread) < -0.23) continue;
      grid.ground(
        landingX + Math.cos(a) * radius,
        landingY + Math.sin(a) * radius * 0.71,
        Math.abs(Math.sin(a)) > 0.55 ? "-" : ".",
        light(colors[3], ((1 - spread / 4.5) * s.value.wake) / 100),
      );
    }
  }
}

function willowCanopy(s: Scene) {
  const { grid, colors, time } = s;
  const right = grid.left + grid.cols * grid.dx;
  const span = Math.min(74, grid.cols * grid.dx * 0.62);
  const y0 = grid.top + 3.4;
  const bark = light(mix(colors[0], colors[3], 0.67), 0.52);
  const green = mix(colors[3], 0x9ea85e, 0.69);
  const gold = mix(green, colors[4], 0.49);
  const bow = (u: number) =>
    y0 +
    9 * Math.sin(2.8 * u + 0.1) -
    6 * u +
    0.6 * u * Math.sin(time * 0.57 + u * 4);
  for (let k = 0; k < 34; k++) {
    const a = k / 34,
      b = (k + 1) / 34;
    grid.stroke(
      right + 1 - span * a,
      bow(a),
      right + 1 - span * b,
      bow(b),
      "-",
      bark,
    );
    if (a < 0.65) grid.point(right - span * a, bow(a) + 1.1 - a, "=", bark);
  }
  for (let spray = 0; spray < 11; spray++) {
    const u = 0.07 + spray * 0.083;
    const root = right - span * u,
      y = bow(u);
    const length = 8 + 14 * hash(spray, 2, s.seed) + 6 * (1 - u);
    let lastX = root,
      lastY = y;
    for (let joint = 1; joint <= 7; joint++) {
      const v = joint / 7;
      const bend = Math.sin(time * 0.62 + u * 5 - v * 1.7);
      const x = root - 5 * v + 2.2 * v * v * bend;
      const yy = y + v * length;
      grid.stroke(lastX, lastY, x, yy, "'", light(green, 0.39));
      const side = (spray + joint) % 2 ? -1 : 1;
      const size = 1.1 + 2.4 * Math.sin(Math.PI * (0.12 + 0.78 * v));
      const dx = side * size + 0.8 * bend,
        dy = 1.7 * size;
      const ink = light(gold, 0.69 + 0.2 * Math.cos(u * 4 + v + bend));
      grid.polygon(
        [
          [x, yy],
          [x + dx * 0.5 + size * 0.36, yy + dy * 0.4],
          [x + dx, yy + dy],
          [x + dx * 0.43 - size * 0.38, yy + dy * 0.57],
        ],
        (_x, _y, i, j) => grid.cell(i, j, side < 0 ? "/" : "\\", ink),
      );
      lastX = x;
      lastY = yy;
    }
  }
}

function dragonfly(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx;
  const phase = time * 0.32;
  const hover = 0.5 + 0.5 * Math.sin(phase);
  const cx =
    grid.left +
    Math.min(30, width * 0.27) +
    4.8 * Math.sin(phase) +
    Math.sin(phase * 2.7);
  const cy =
    grid.top +
    Math.max(10, (28 - grid.top) * 0.49) +
    3.1 * Math.cos(phase * 1.7);
  const heading = -0.72 + 0.33 * Math.sin(phase * 1.6);
  const wing = 0.75 + 0.24 * Math.cos(5.7 * time);
  const rot = (u: number, v: number): [number, number] => [
    cx + u * Math.cos(heading) - v * Math.sin(heading),
    cy + u * Math.sin(heading) + v * Math.cos(heading),
  ];
  const silver = mix(colors[3], colors[4], 0.72);
  for (const side of [-1, 1]) {
    for (const behind of [0, 1]) {
      const tip = rot(behind ? -3.4 : 1.8, side * (behind ? 5.2 : 6.1) * wing);
      const root = rot(behind ? -0.8 : 0.4, side * 0.45);
      const bend = rot(behind ? -3.6 : 0.6, side * 3.9 * wing);
      const ink = light(silver, 0.62 + hover * 0.34);
      grid.stroke(...root, ...tip, side > 0 ? "/" : "\\", ink);
      grid.stroke(...bend, ...tip, ":", light(ink, 0.66));
    }
  }
  const tail = rot(-6, 0),
    head = rot(2.2, 0);
  grid.stroke(...tail, ...head, ":", light(colors[3], 1.15));
  grid.point(...head, "o", light(colors[1], 0.9));
}

function riverStones(s: Scene) {
  const { grid, colors, seed, time } = s;
  const width = grid.cols * grid.dx,
    bottom = grid.top + grid.rows * grid.dy;
  const slate = mix(colors[3], 0x7c8588, 0.45);
  const sun = mix(slate, colors[2], 0.59);
  for (let n = 0; n < 33; n++) {
    const far = n >= 21;
    const along = hash(n, 17, seed),
      recess = hash(n, 22, seed);
    const x = far
      ? grid.left + width - width * 0.27 * along
      : grid.left + width * 0.79 * along;
    const y = far
      ? grid.top + 3 + along * 7 + recess * 8
      : bottom + 2 - (1 - along) ** 1.7 * 17 - recess * 8;
    const radius = (far ? 1.7 : 2.6) + (far ? 2.4 : 4.5) * hash(n, 13, seed);
    const squash = 0.49 + 0.24 * hash(n, 7, seed);
    const lean = (recess - 0.5) * 0.52;
    grid.region(
      x - radius * 1.4,
      y - radius,
      x + radius * 1.4,
      y + radius,
      (xx, yy, i, j) => {
        const v = (yy - y) / (radius * squash),
          u = (xx - x) / radius + v * lean;
        const depth = u * u + v * v;
        if (depth > 1) return;
        const crown = 0.4 + 0.29 * Math.sqrt(1 - depth) - 0.2 * v - 0.11 * u;
        const caustic = Math.sin(
          yy * 0.91 + 1.65 * Math.sin(xx * 0.16 + time * 0.55) - time * 0.65,
        );
        const seam = Math.abs(v + 0.3 - 0.22 * u - 0.1 * Math.cos(5 * u));
        const vein = n % 3 === 0 && seam < 0.11;
        const shine = crown + (caustic > 0.85 ? 0.2 : 0);
        grid.cell(
          i,
          j,
          vein ? "~" : mark(".:icoxO", shine),
          light(vein ? sun : slate, shine * (far ? 0.58 : 0.77)),
        );
      },
    );
  }
}

export function renderKoi(s: Scene) {
  riverStones(s);
  willowCanopy(s);
  const orbits = [koiOrbit(s, 0), koiOrbit(s, 1)];
  const wakes = [...wakePath(s, 0), ...wakePath(s, 1)];
  pondWake(s, wakes);
  orbits.forEach((orbit, fish) => turnFish(s, orbit, fish));
  lilyPad(s, cuePad.x, cuePad.y, cuePad.radius, cuePad.angle, wakes);
  lilyPad(s, 25, 20, 6.1, 0.25, wakes);
  lilyPad(s, 17, 15.9, 3.5, -1.1, wakes);
  lilyPad(s, 84, 84, 7.4, -2.46, wakes);
  fallingBlossom(s);
  dragonfly(s);
}
