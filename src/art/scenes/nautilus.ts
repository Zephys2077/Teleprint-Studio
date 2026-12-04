import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";

import { contour, engrave, silhouette, type Point } from "./etching";
import { easeBetween } from "./gesture";

function mantleBeat(time: number) {
  const phase = (time % 7.8) / 7.8;
  const squeeze = Math.max(0, 1 - Math.abs((phase - 0.59) / 0.115));
  return squeeze * squeeze * (3 - 2 * squeeze);
}

const expansion = 0.157;
const whorlRatio = Math.exp(-expansion * TAU);
const aperture = 0.68;

export function shellPose(s: Scene) {
  const tide = s.value.tide / 100;
  const squeeze = mantleBeat(s.time);
  const t = ((s.time % 7.8) + 7.8) % 7.8;
  const coast = easeBetween(4.05, 5.95, t) - easeBetween(0.15, 3.9, t);
  return {
    turn:
      -0.08 -
      0.067 * squeeze * tide +
      tide * (0.115 * Math.sin(s.time * 0.27) + 0.024 * s.sound),
    cx: 40.2 - (7 + 6 * tide) * coast + tide * 1.5 * Math.sin(s.time * 0.22),
    cy: 51.3 - (4 + 3.5 * tide) * coast + tide * 1.7 * Math.cos(s.time * 0.31),
  };
}

export function coilShell(x: number, y: number, turn: number) {
  const angle = (aperture + turn - Math.atan2(y, x) + TAU * 2) % TAU;
  const radius = Math.max(0.12, Math.hypot(x, y));
  const outer = 48 * Math.exp(-expansion * angle);
  if (radius > outer) return null;
  const revolution = Math.max(
    0,
    Math.floor(Math.log(outer / radius) / (expansion * TAU)),
  );
  const arc = angle + revolution * TAU;
  const wall = outer * whorlRatio ** revolution;
  const inner = wall * whorlRatio;
  const depth = clamp((radius - inner) / (wall - inner));
  const opening =
    0.15 * (1 - depth) ** 2 + 0.19 * Math.sin(Math.PI * depth) ** 1.5;
  if (arc < opening) return null;
  return { radius, arc, wall, inner, depth, revolution, opening };
}

export function etchSepta(
  arc: number,
  radius: number,
  depth: number,
  count: number,
) {
  const interval = TAU / count;
  const arch = 1.27 * Math.sin(Math.PI * depth) - 0.51 * depth;
  const divisions = (arc - 1.6) / interval + arch;
  const rib = Math.round(divisions);
  const distance =
    rib < 0 ? 100 : Math.abs(divisions - rib) * interval * radius;
  return { distance, divisions };
}

export function washNacre(s: Scene, arc: number, depth: number) {
  const drift = s.time * (0.18 + s.value.tide * 0.0052);
  const prism = Math.cos(arc * 1.4 + depth * 2.6 - drift);
  const gleam =
    Math.max(0, Math.cos(arc * 1.1 - drift * 1.15 + depth * 0.85)) ** 7;
  const strength = (s.value.sheen / 100) * (0.92 + 0.12 * s.sound);
  return {
    ivory: mix(s.colors[4], s.colors[3], clamp(0.12 + 0.6 * prism) * strength),
    glint: gleam * strength,
  };
}

function readCurrent(s: Scene, cx: number, cy: number, turn: number) {
  const { grid, colors, time } = s;
  const axis = aperture + turn;
  const cosine = Math.cos(axis),
    sine = Math.sin(axis);
  const press = mantleBeat(time);
  const release = mantleBeat(time - 0.48);
  const at = (u: number, v: number): Point => [
    cx + (31 + u) * cosine - v * sine,
    cy + (31 + u) * sine + v * cosine,
  ];
  const burnished = mix(colors[1], colors[2], 0.52);
  for (let k = 0; k < 20; k++) {
    const spread = (k - 9.5) / 9.5;
    const length = (14.4 + 8.6 * Math.cos(k * 2.39)) * (1 - 0.49 * press);
    const root = 1 + spread * 7.1;
    const wave = Math.sin(time * 0.82 + k * 0.68) * (1.8 + 0.7 * Math.sin(k));
    const tip =
      root + spread * (9 + length * 0.54) + wave * 2.3 + 4.5 * release;
    const arm = contour(at(root, 8.1), [
      ...at(root + spread * 2, 14.4),
      ...at(tip - wave * 2.4, 13.2 + length),
      ...at(tip, 8.2 + length + 3.1 * Math.cos(k * 1.92 + time * 0.57)),
    ]);
    const ink = mix(colors[1], colors[4], (k % 4) / 4);
    engrave(grid, arm, light(ink, 0.81 + 0.24 * Math.cos(k * 0.82)));
    if (k % 4 === 1)
      grid.point(...arm[arm.length - 1], "'", light(colors[4], 0.96));
  }
  const hood = contour(
    at(-11.8, -3),
    [...at(-13, 3), ...at(-11, 9.6), ...at(-4.2, 11.9 - 2 * press)],
    [...at(1.2, 14), ...at(7.2, 11.4), ...at(10.4, 6)],
    [...at(14.3, 1.6), ...at(14.3, -4), ...at(12, -5.6)],
    [...at(2, -3), ...at(-4, -4), ...at(-11.8, -3)],
  );
  silhouette(grid, hood, (x, y) => {
    const u = (x - cx) * cosine + (y - cy) * sine - 31;
    const v = -(x - cx) * sine + (y - cy) * cosine;
    const ridge = Math.cos(u * 0.97 + 0.54 * v + Math.sin(v * 0.52));
    const lit = clamp(0.4 + v / 26 - u / 31);
    const ink = mix(burnished, colors[4], lit * 0.91);
    return [
      mark(":rvcuO8", 0.45 + 0.32 * ridge + lit * 0.2),
      light(ink, 0.59 + 0.37 * lit),
    ];
  });
  const eye = at(2.5, 7.7 - press);
  grid.region(
    eye[0] - 2.55,
    eye[1] - 2.0,
    eye[0] + 2.55,
    eye[1] + 2.0,
    (x, y, i, j) => {
      const d = ((x - eye[0]) / 2.55) ** 2 + ((y - eye[1]) / 2.0) ** 2;
      if (d < 1)
        grid.cell(
          i,
          j,
          d < 0.42 ? "." : "o",
          d < 0.42 ? light(colors[0], 0.32) : colors[4],
        );
    },
  );
  grid.point(eye[0] - 0.56, eye[1] - 0.44, "'", colors[4]);
}

function refractTide(s: Scene) {
  const { grid, colors, time } = s;
  const broad = grid.cols * grid.dx;
  const reach = grid.left + broad;
  const tide = s.value.tide / 100;
  for (let strand = 0; strand < 10; strand++) {
    const base = 103 + strand * 4.7;
    for (let x = grid.left; x < reach; x += grid.dx) {
      const bend = Math.sin(x * 0.053 + strand * 0.64 - time * 0.25);
      const opening = Math.cos(
        x * 0.12 + strand * 1.91 + bend * 1.5 - time * 0.45,
      );
      if (opening < 0.28) continue;
      const y = base + 1.8 * bend + 0.7 * Math.sin(x * 0.12 - time * 0.39);
      grid.point(
        x,
        y,
        opening > 0.77 ? "~" : "-",
        light(colors[3], 0.11 + tide * 0.27 * opening),
      );
    }
  }
}

function strataAt(x: number) {
  return 3 * Math.cos(x * 0.16 + 0.39) + 0.82 * Math.sin(x * 0.53);
}

function reefFloor(x: number, u: number, bottom: number, strata: number) {
  const rise =
    13 * Math.exp(-(((u - 0.08) / 0.18) ** 2)) +
    19 * Math.exp(-(((u - 1.0) / 0.21) ** 2));
  return bottom - 4 - rise - 4 * Math.cos(x * 0.053) - strata;
}

function reefLedge(s: Scene) {
  const { grid, colors, seed, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const left = grid.left,
    top = grid.top,
    bottom = top + height;
  const shadow = mix(colors[0], colors[3], 0.46);
  const mineral = mix(colors[1], colors[3], 0.67);
  const tide = 0.23 + s.value.tide * 0.012;
  for (let j = 0; j < grid.rows; j++) {
    const v = (j + 0.5) / grid.rows,
      y = top + v * height;
    const terrace =
      5.5 +
      11 * Math.sin(2.6 + v * 5) ** 4 +
      5.7 * Math.exp(-((v - 0.24) ** 2) / 0.012) +
      1.8 * Math.sin(y * 0.42) +
      1.5 * Math.sin(y * 0.12);
    const edge = left + width - terrace;
    for (
      let i = Math.max(0, Math.floor((edge - left) / grid.dx));
      i < grid.cols;
      i++
    ) {
      const x = left + (i + 0.5) * grid.dx;
      const d = x - edge;
      const fissure = Math.cos(
        (y + x * 0.23 + 1.4 * Math.sin(x * 0.14)) * 1.26,
      );
      if (d < 0 || (d > grid.dx && fissure < 0.34)) continue;
      const current = 0.5 + 0.5 * Math.cos(time * tide - 0.26 * y + 0.13 * x);
      const ridge = Math.exp(-d / 3.7);
      grid.cell(
        i,
        j,
        d < grid.dx ? ":" : fissure > 0.82 ? "-" : ".",
        light(
          mix(shadow, mineral, 0.41 * ridge),
          0.26 + 0.23 * ridge + 0.1 * current,
        ),
      );
    }
  }
  for (let i = 0; i < grid.cols; i++) {
    const u = (i + 0.5) / grid.cols;
    const x = left + width * u;
    const strata = strataAt(x);
    const lip =
      top - 2 + 17 * Math.exp(-u * 4.5) + strata + 1.6 * Math.sin(x * 0.084);
    const floor = reefFloor(x, u, bottom, strata);
    const rock = (from: number, to: number, edge: number, below: boolean) => {
      const start = Math.max(0, Math.floor((from - top) / grid.dy));
      const end = Math.min(grid.rows, Math.ceil((to - top) / grid.dy));
      for (let j = start; j < end; j++) {
        const y = top + (j + 0.5) * grid.dy,
          depth = Math.abs(y - edge);
        const seam = Math.cos(
          (y + strata * 0.58 + x * (below ? 0.11 : -0.16)) * 1.25,
        );
        const grain = hash(i, j, seed);
        const caustic = Math.cos(
          x * 0.19 +
            y * 0.16 -
            time * tide +
            1.7 * Math.sin(x * 0.055 + time * 0.22),
        );
        if (depth > grid.dy && seam < 0.2 && grain < 0.85) continue;
        const rim = Math.exp(-depth / 3.6);
        const lightband = 0.12 * Math.max(0, caustic) ** 4;
        const pigment = mix(shadow, mineral, rim * 0.74 + lightband);
        grid.cell(
          i,
          j,
          depth < grid.dy
            ? below
              ? "~"
              : "_"
            : mark(".:-ci", 0.23 + 0.39 * grain + 0.19 * seam),
          light(pigment, 0.32 + 0.31 * rim + 0.15 * grain + lightband),
        );
      }
    };
    if (lip > top) rock(top, lip, lip, false);
    rock(floor, bottom, floor, true);
  }
}

function seaFans(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const bottom = grid.top + height;
  for (const [u, h, span, lean] of [
    [0.075, 29, 14, 4],
    [0.13, 15, 7, -3],
    [0.962, 35, 11, -6],
    [0.887, 16, 8, 3],
  ]) {
    const rootX = grid.left + width * u;
    const rootY = reefFloor(rootX, u, bottom, strataAt(rootX)) + 0.5 * grid.dy;
    const tide = (0.52 + s.value.tide * 0.012) * Math.sin(time * 0.62 + u * 8);
    const at = (ray: number, v: number): Point => [
      rootX +
        lean * v +
        ray * span * v ** 1.45 +
        v ** 2.3 *
          (tide * 2.3 + 0.95 * Math.sin(4.1 * v + ray * 4.2 + time * 0.48)),
      rootY - h * v * (1 - 0.33 * ray * ray) + 0.9 * v * Math.sin(ray * 19),
    ];
    const ink = mix(colors[1], colors[u < 0.2 ? 2 : 3], 0.63);
    for (let branch = -4; branch <= 4; branch++) {
      const ray = branch / 4;
      const length = 1 - 0.063 * Math.cos(3 * branch);
      const stalk = Array.from({ length: 14 }, (_, i) =>
        at(ray, (i * length) / 13),
      );
      engrave(grid, stalk, light(ink, 0.49 + 0.15 * (1 - Math.abs(ray))));
      for (let k = 3; k < 9; k++) {
        const r = k * 0.11;
        if (branch === 4 || (k + branch) % 5 === 0) continue;
        const a = at(ray, r);
        const b = at(ray + 0.25, r + 0.09);
        const middle = at(ray + 0.115, r + 0.1);
        engrave(grid, [a, middle, b], light(ink, 0.4 + 0.17 * r));
      }
      const tip = at(ray, length);
      grid.point(...tip, "'", light(mix(ink, colors[4], 0.22), 0.8));
    }
  }
}

function cleanerShrimp(s: Scene) {
  const { grid, colors, time } = s;
  const right = grid.left + grid.cols * grid.dx;
  const scale = 0.94;
  const tide = 0.5 + s.value.tide / 120;
  const x = right - 13 - 4.9 * Math.cos(time * 0.24 * tide);
  const y = grid.top + grid.rows * grid.dy * 0.25 + 2.5 * Math.sin(time * 0.34);
  const slide = 0.75 * Math.sin(time * 2.7);
  const p = (u: number, v: number): Point => [x + u * scale, y + v * scale];
  const pearl = mix(colors[2], colors[4], 0.5);
  const body = contour(
    p(-3.6, 0),
    [...p(-1, -2.0), ...p(3.3, -3.2), ...p(5.5, -0.3)],
    [...p(6.4, 0.8), ...p(6.0, 2.0), ...p(5.7, 2.4)],
  );
  engrave(grid, body, light(pearl, 0.85));
  engrave(
    grid,
    [p(5.2, 1.2), p(7.7, 2.6 + slide * 0.55), p(6.0, 3.0)],
    light(colors[1], 0.82),
  );
  for (let k = 0; k < 4; k++) {
    const u = -2.5 + k * 1.45;
    grid.stroke(
      ...p(u, 0),
      ...p(u - 0.6 + slide, 1.8 + k * 0.08),
      "/",
      light(colors[1], 0.64),
    );
  }
  engrave(
    grid,
    contour(p(-2.8, 0), [
      ...p(-4, -3.6),
      ...p(-7.5, -5.0),
      ...p(-10.7, -3.9 + slide * 0.44),
    ]),
    light(colors[3], 0.65),
  );
  engrave(
    grid,
    contour(p(-2.8, 0.1), [
      ...p(-5, -1.3),
      ...p(-8, -2.2),
      ...p(-11.4, -1.3 - slide * 0.41),
    ]),
    light(colors[3], 0.52),
  );
  grid.point(...p(-3.5, -0.8), "o", light(colors[4], 0.94));
}

export function renderNautilus(s: Scene) {
  refractTide(s);
  reefLedge(s);
  seaFans(s);
  cleanerShrimp(s);
  const { grid, colors } = s;
  const { turn, cx, cy } = shellPose(s);
  readCurrent(s, cx, cy, turn);
  const travel = s.time * (0.31 + 0.0104 * s.value.tide);
  const softness = Math.max(0.5, Math.min(1.45, grid.dx * 0.87));
  grid.region(cx - 49, cy - 49, cx + 49, cy + 49, (x, y, i, j) => {
    const dx = x - cx,
      dy = y - cy;
    const coil = coilShell(dx, dy, turn);
    if (!coil) return;
    const { arc, depth, radius, wall, inner, revolution } = coil;
    const septum = etchSepta(arc, radius, depth, s.value.chambers);
    const nacre = washNacre(s, arc, depth);
    const flash = clamp(
      (0.85 + 0.15 * Math.cos(depth * 2)) *
        (0.5 + 0.5 * Math.cos(arc * 1.63 - travel - depth * 1.8)) ** 4,
    );
    const across = radius - inner;
    const along = wall - radius;
    const shellEdge = Math.min(across, along);
    const rim = revolution === 0 ? 1.8 : 0.9;
    const lip = (arc - coil.opening) * radius;
    const grain = hash(Math.floor(dx * 1.7), Math.floor(dy * 1.7), s.seed);
    const ridges =
      0.5 + 0.5 * Math.cos(arc * 64 - depth * 4 + 1.4 * Math.sin(arc * 8));
    const ribWidth =
      Math.max(softness * 0.91, 0.05 * radius) * (1.2 - 0.28 * depth);
    let ink: number, glyph: string;
    if (radius < 2.0 || shellEdge < softness * rim || lip < softness) {
      const warm = 0.3 + 0.45 * (0.5 + 0.5 * Math.cos(arc * 3.7));
      ink = light(
        mix(colors[2], nacre.ivory, warm + nacre.glint * 0.5),
        0.9 + 0.23 * flash,
      );
      glyph = mark("ctxnoO%8@", 0.56 + 0.23 * grain + 0.21 * nacre.glint);
    } else if (septum.distance < ribWidth) {
      ink = light(
        mix(colors[2], nacre.ivory, 0.65 + 0.34 * depth),
        0.96 + 0.25 * nacre.glint,
      );
      const tangent = aperture + turn - arc + 0.8 * Math.cos(Math.PI * depth);
      glyph =
        Math.abs(Math.sin(tangent)) > 0.84
          ? "|"
          : Math.abs(Math.cos(tangent)) > 0.86
            ? "="
            : Math.sin(2 * tangent) > 0
              ? "\\"
              : "/";
      if (septum.distance < ribWidth * 0.62)
        glyph = mark(
          "txonO8",
          0.35 + 0.4 * depth + 0.16 * grain + 0.14 * nacre.glint,
        );
    } else {
      const cavity = Math.sin(depth * Math.PI);
      const pocket = 0.53 + 0.47 * Math.cos(septum.divisions * TAU + 0.62);
      const facing = clamp(0.48 + 0.44 * Math.cos(arc - 0.8));
      const reflected = Math.exp(-septum.distance / 2.5);
      const lining = Math.exp(-shellEdge / 2.6);
      const open = clamp((1.6 - arc) * 3);
      const striation = ridges * (0.13 + 0.24 * open);
      const nacreBed =
        open * (0.35 + 0.61 * Math.exp(-lip / 6)) * (0.45 + 0.55 * depth);
      const stripe =
        open *
        depth ** 1.5 *
        Math.max(
          0,
          Math.cos(arc * 19 + 3.1 * depth + 1.3 * Math.sin(4.6 * arc)),
        ) **
          3;
      const value = clamp(
        0.21 +
          0.27 * facing +
          0.2 * (1 - cavity) +
          0.19 * pocket +
          0.24 * reflected +
          striation +
          0.12 * nacre.glint,
      );
      const undercut = (1 - open) * cavity * (0.27 + 0.67 * (1 - pocket));
      const plane = mix(
        colors[0],
        colors[3],
        0.33 + 0.66 * flash + 0.1 * depth,
      );
      ink = mix(plane, colors[2], 0.08 + 0.28 * value + 0.12 * reflected);
      ink = mix(ink, mix(colors[3], nacre.ivory, depth), nacreBed);
      ink = light(
        mix(
          ink,
          nacre.ivory,
          0.33 * lining + 0.28 * reflected + 0.18 * open * striation,
        ),
        (0.34 + 0.74 * value) * (1 - 0.42 * stripe - 0.57 * undercut),
      );
      const glancing =
        (s.value.sheen / 100) * (0.25 + 0.73 * flash) * reflected;
      ink = mix(
        ink,
        colors[3],
        glancing + 0.43 * flash * depth * (s.value.sheen / 100),
      );
      const stripeInk = open * clamp((depth - 0.38) * 2.0) * stripe;
      ink = mix(ink, colors[1], stripeInk * 0.73);
      glyph = mark(
        ".,:;i=rtcnoaO%#",
        clamp(
          0.85 * value -
            0.22 * cavity +
            0.12 * grain +
            0.16 * nacreBed -
            0.18 * stripe -
            0.13 * undercut,
        ),
      );
    }
    if (revolution === 0 && arc < 1.62) {
      const slip = clamp((1.62 - arc) * 3.4) * clamp((depth - 0.58) * 2.6);
      const line = Math.cos(arc * 17 + 2.9 * depth + 1.7 * Math.sin(arc * 3.5));
      const band = clamp((line - 0.11) * 4.2);
      ink = mix(ink, mix(colors[4], colors[1], band * 0.93), slip * 0.82);
      if (slip > 0.5)
        glyph = mark("cornoO8%", 0.68 - 0.44 * band + 0.15 * ridges);
    }
    grid.cell(i, j, glyph, ink);
  });
}
