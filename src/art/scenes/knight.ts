import { clamp, hash, light, mark, mix, type Scene } from "../grid";
import { incise, outline, ridge, type Point } from "./engraving";
import { easeBetween } from "./gesture";

const crown = outline(
  [24.8, 43.0],
  [27, 37, 27.1, 30.3, 32.8, 23.9],
  [36.2, 18, 44.4, 15.2, 48.8, 12.7],
  [53.8, 16.5, 60.1, 15.1, 65.0, 19.1],
  [70.3, 22.6, 70.8, 28, 71.4, 32.1],
  [67.4, 37.8],
  [52.5, 47.4],
  [33.4, 49.1],
  [22.0, 49.2],
  [24.8, 43],
);
const skullFlute = outline(
  [28.9, 42.0],
  [31.6, 27.6, 43.5, 17.2, 48.8, 12.7],
  [52.9, 17.0, 54.4, 23.3, 54.4, 30.3],
);
const actualVisor = outline(
  [30.0, 36.2],
  [36.3, 33.7, 44.5, 31.2, 51.3, 30.9],
  [59.6, 30.2, 66.0, 29.6, 70.5, 30.2],
  [72.4, 30.4, 73.3, 32.4, 74.6, 33.6],
  [71.3, 35.4],
  [73, 37.6, 74.8, 38.9, 77.4, 40.7],
  [76.0, 42.4],
  [70.5, 45.8, 66.9, 49.2, 62.1, 53.1],
  [57.3, 57.5],
  [45.5, 54.0],
  [37.2, 48.5],
  [33.4, 46.2],
  [29.2, 46.4],
  [30, 36.2],
);
const eyeSlit = outline(
  [39.2, 37.3],
  [46.2, 34.7, 52.2, 33.4, 56.7, 33.0],
  [62.0, 32.4, 67.1, 32.0, 70.1, 32.4],
  [71.1, 33.7],
  [66.2, 36.0, 61.4, 36.3, 56.7, 36.8],
  [51.1, 36.9, 46.2, 37.4, 40.4, 39.3],
  [39.2, 37.3],
);
const bevor = outline(
  [37, 45],
  [41.4, 49.2, 47.1, 50.5, 54.6, 53.2],
  [58.9, 55.1, 62, 52.7, 65.9, 49.1],
  [65.1, 55.3],
  [62.8, 60.6],
  [58.1, 63.4],
  [45.0, 59.7],
  [36.7, 53.7],
  [37, 45],
);
const gorget = outline(
  [36.5, 48],
  [42, 56.3, 52.2, 59.8, 57.4, 59.9],
  [62.6, 59.6, 64.6, 56, 66.2, 54.6],
  [67.1, 59.5],
  [70.8, 63.1],
  [68.2, 68.7],
  [60.6, 71.4],
  [42.0, 65.3],
  [32, 58.2],
  [36.5, 48],
);
const cuirass = outline(
  [36.1, 58.5],
  [40.7, 62.8, 52.1, 65.3, 59.2, 67.2],
  [64.5, 68, 69.6, 64.1, 72, 60.7],
  [77.2, 62.8, 81.3, 68.6, 82.5, 74.5],
  [85.0, 83.8, 79.3, 91.0, 75.2, 94.0],
  [73.5, 99.2],
  [59.6, 103.5],
  [38.2, 98.6],
  [27.4, 90.4],
  [25, 74.9],
  [36.1, 58.5],
);
const breastRidge = outline(
  [64.4, 66.4],
  [68.2, 76.7, 63.2, 88.5, 59.5, 100.6],
);
const breastSkirt = outline(
  [27.7, 88.5],
  [42.7, 94, 51.4, 94.3, 60.4, 92.8],
  [67.5, 91.8, 71.6, 89.9, 77.6, 86.4],
  [75.9, 95.4],
  [72.1, 100.5],
  [60.7, 106.3],
  [37, 104],
  [26.9, 99.7],
  [27.7, 88.5],
);
const rearShoulder = outline(
  [65.1, 59.4],
  [71.4, 55.3, 79, 55.8, 83, 61.8],
  [87.2, 67.1, 86.5, 72.1, 86.8, 75.9],
  [81.3, 78.8],
  [74.1, 74.0],
  [68.4, 67.4],
  [65.1, 59.4],
);
const shoulder = outline(
  [12.7, 72.3],
  [13.4, 63.4, 22.8, 59, 29.3, 58.2],
  [35.6, 56.2, 42.0, 54.9, 45.3, 52.4],
  [44.3, 59.3, 43.5, 66.3, 40.7, 71.5],
  [36.3, 77.5, 27.9, 79.1, 20.6, 78.1],
  [15, 77.1, 12.9, 75.4, 12.7, 72.3],
);
const lowerArm = outline(
  [13.1, 73.5],
  [11.3, 80.3, 13.7, 86.3, 15, 89.4],
  [19.0, 97],
  [25.3, 96.4],
  [31.8, 89.8],
  [37.2, 77.8],
  [28.9, 72.9],
  [13.1, 73.5],
);
const rearArm = outline(
  [79.0, 66.9],
  [85, 67, 89, 73.3, 89.1, 80.2],
  [89.6, 87.1, 86.4, 94.2, 85.2, 101.0],
  [78, 101],
  [75.1, 94.5],
  [78.4, 77.0],
  [79, 66.9],
);
const hem = outline(
  [82.6, 73],
  [86.4, 80.8, 88, 90.5, 87.4, 101],
  [81, 105],
  [73, 103],
  [72.2, 97.8],
  [77.8, 84.9],
  [82.6, 73],
);
const shoulderTrim = outline(
  [14.2, 74.3],
  [21.8, 78.0, 32.3, 78.6, 40.8, 69.7],
);
const browTrim = outline([39.2, 37.2], [49, 33.2, 62.8, 31.3, 70.5, 32]);
const noseTrim = outline([45.8, 41.8], [55.8, 40.1, 70, 39, 77, 40.7]);
const cheekTrim = outline(
  [35.3, 42.6],
  [39.3, 45.9, 47.2, 49.7, 55.4, 52.4],
  [57.0, 53.5, 57.9, 54.1, 58.3, 54.3],
);

function steel(s: Scene, i: number, j: number, value: number, hatch?: string) {
  const grain = hash(i, j, s.seed);
  const shine = s.value.gleam / 100;
  const tone = clamp(value + (grain - 0.5) * 0.095);
  const bright = clamp((tone - 0.49) * (1.52 + 0.65 * shine));
  const ink = mix(
    mix(s.colors[0], s.colors[1], clamp(tone * 1.38)),
    s.colors[4],
    bright,
  );
  s.grid.cell(
    i,
    j,
    hatch ?? mark(".,:i1txnvUHO#MW@", tone),
    light(ink, 0.38 + tone * (0.56 + 0.43 * shine)),
  );
}

function rivet(
  s: Scene,
  x: number,
  y: number,
  size: number,
  shift: number,
  brass = false,
) {
  const { grid, colors } = s;
  grid.region(
    x - size,
    y - size + shift,
    x + size,
    y + size + shift,
    (xx, yy, i, j) => {
      const dx = (xx - x) / size,
        dy = (yy - y - shift) / size;
      if (dx * dx + dy * dy > 1) return;
      const lit = dx * 0.35 - dy * 0.85;
      grid.cell(
        i,
        j,
        lit > 0.25 ? "o" : ":",
        light(brass ? colors[3] : colors[4], 0.54 + lit * 0.49),
      );
    },
  );
}

function emberChapel(s: Scene) {
  const { grid, colors, time } = s;
  const left = grid.left,
    top = grid.top;
  const width = grid.dx * grid.cols,
    height = grid.dy * grid.rows;
  grid.each((x, y, i, j) => {
    const grain = hash(i, j, s.seed);
    const bay = Math.round((x - 52) / 37);
    const local = x - (52 + bay * 37);
    const radius = 20.8,
      offset = 4.7,
      spring = 33;
    const voussoir =
      Math.hypot(Math.abs(local) + offset, Math.min(0, y - spring)) - radius;
    const edge = Math.min(Math.abs(voussoir), Math.abs(voussoir - 1.9));
    const falloff = clamp(1 - Math.abs(y - 37) / 117);
    if (edge < 0.78 && y < 92) {
      const rise = spring - y;
      const ch =
        rise < (Math.abs(local) + offset) * 0.37 ? "|" : local < 0 ? "/" : "\\";
      grid.cell(
        i,
        j,
        ch,
        light(colors[1], (0.36 + 0.11 * grain - edge * 0.13) * falloff),
      );
    } else if (bay === -1 && Math.hypot(local, y - 31.5) < 8.5) {
      roseGlass(s, local, y - 31.5, 7.1, i, j);
    } else if (
      bay === 1 &&
      Math.abs(local) < 7.6 &&
      y > 18 + 0.85 * Math.abs(local) &&
      y < 55
    ) {
      const arch =
        clamp((y - 18 - 0.85 * Math.abs(local)) / 6) * clamp((55 - y) / 6);
      const centre = 1 - Math.abs(local / 8.0);
      const petal =
        Math.hypot(local * 0.94, y - 34) +
        1.65 * Math.cos(4 * Math.atan2(y - 34, local));
      const lattice =
        Math.abs(petal - 5.1) < 0.62 ||
        Math.abs(local) < 0.46 ||
        Math.abs(y - 45.0) < 0.51;
      const pane = clamp((0.23 + 0.43 * centre + 0.15 * grain) * arch);
      const glass = mix(
        colors[2],
        colors[3],
        petal < 5.3 ? 0.77 : 0.25 + 0.22 * centre,
      );
      grid.cell(
        i,
        j,
        lattice ? "." : mark(".:iconu", pane),
        light(glass, lattice ? 0.095 : 0.15 + pane * 0.72),
      );
    }
  });
  for (
    let n = 0;
    n <
    Math.round((0.35 * s.value.embers * width) / 100 + 0.15 * s.value.embers);
    n++
  ) {
    const drift = hash(n, 32, s.seed);
    const p = (hash(n, 17, s.seed) + time * (0.018 + 0.033 * drift)) % 1;
    const x =
      left + hash(n, 7, s.seed) * width + Math.sin(p * 5.9 + n * 2.6) * 2.1;
    const y = top + height * (1 - p);
    const glow = Math.sin(p * Math.PI) ** 0.7 * (0.32 + 0.55 * drift);
    grid.point(
      x,
      y,
      n % 5 ? "'" : "*",
      light(mix(colors[2], colors[3], drift), glow),
    );
  }
}

export function unfurlMantle(s: Scene, shift: number) {
  const { grid, colors, time } = s;
  const wind = s.value.wind / 100;
  grid.region(0, 82, 90, 156 + shift, (x, y, i, j) => {
    const v = y - shift - 89;
    const windward = clamp((v + 2) / 39);
    const wave = wind * windward * 1.6 * Math.sin(time * 0.56 - v * 0.07);
    const xx = x - wave,
      left = 13.7 + 0.049 * v,
      right = 83 + 1.5 * Math.cos(v * 0.1);
    if (xx < left || xx > right) return;
    const distance = clamp(v / 54);
    const fold =
      (xx - 32) * 0.46 + 0.035 * v + 0.53 * Math.sin(v * 0.054 + xx * 0.19);
    const crown = 0.5 + 0.5 * Math.cos(fold);
    const end = 125 + 9 * Math.sin(xx * 0.18) + 4 * crown;
    const fade =
      clamp((end - y + shift) / 18) * Math.exp(-Math.max(0, v - 12) / 17);
    const heraldry = Math.abs(xx - 56 + 0.09 * v) < 5.5;
    const strength =
      (0.14 + 0.42 * crown ** 1.6) * (1 - 0.53 * distance) * fade;
    const pigment = heraldry
      ? mix(colors[0], colors[3], 0.47)
      : mix(colors[0], colors[2], 0.62);
    if (strength > 0.025)
      grid.cell(
        i,
        j,
        mark(" .:ilxtnH", strength + 0.065 * hash(i, j, s.seed)),
        light(pigment, 0.22 + strength * 0.98),
      );
  });
  grid.region(-5, 54, 52, 131 + shift, (x, y, i, j) => {
    const v = y - shift - 55;
    if (v < 0) return;
    const billow =
      (0.28 + wind * 1.85) *
      (v / 48) ** 1.12 *
      Math.sin(v * 0.125 - time * (0.6 + wind * 0.42));
    const xx = x - billow;
    const outer = 34.4 - 0.76 * v + 1.7 * Math.sin(v * 0.14);
    const inner = 42.0 - 0.13 * v + 3.4 * Math.sin(v * 0.1 + 0.5);
    const hemline =
      117.4 + 3.7 * Math.sin(xx * 0.35) + 4.5 * Math.sin(xx * 0.13);
    if (xx < outer || xx > inner || y - shift > hemline) return;
    const u = (xx - outer) / (inner - outer);
    const pleat =
      0.5 +
      0.5 *
        Math.cos(
          (xx - 32) * 0.69 + v * 0.23 + 0.54 * Math.sin(time * 0.63 + v * 0.11),
        );
    const brocade =
      Math.cos((xx - billow) * 0.7 + v * 0.28) * Math.cos(v * 0.3 - xx * 0.62);
    const border =
      Math.abs(xx - outer - 1.5) < 0.59 ||
      Math.abs(y - shift - hemline + 1.4) < 0.59;
    const fade = Math.exp(-Math.max(0, v - 40) / 22);
    const level = clamp(
      (0.19 +
        0.52 * pleat ** 1.6 +
        0.12 * (1 - u) +
        0.065 * hash(i, j, s.seed)) *
        fade,
    );
    grid.cell(
      i,
      j,
      border ? "x" : brocade > 0.83 ? "o" : mark(":ijtucXHO%", level),
      border
        ? light(colors[3], 0.68 * fade)
        : light(
            mix(colors[0], colors[2], 0.61 + 0.39 * pleat),
            (0.59 + 0.91 * level) * fade,
          ),
    );
  });
  s.grid.polygon(
    hem,
    (_x, y, i, j) => {
      const fold = 0.5 + 0.5 * Math.cos(_x * 0.9 + y * 0.14 + time * 0.46);
      grid.cell(
        i,
        j,
        mark(":ixtH", fold),
        light(mix(colors[0], colors[2], 0.8), 0.38 + 0.52 * fold),
      );
    },
    shift,
  );
}

function raisedHand(time: number, shift = 0) {
  const t = ((time % 15.8) + 15.8) % 15.8;
  const lift = easeBetween(8.25, 10.15, t) * (1 - easeBetween(12.2, 14.6, t));
  const reach = -0.38 - 0.49 * lift;
  const cos = Math.cos(reach),
    sin = Math.sin(reach);
  const at = (u: number, v: number): Point => [
    26 + u * cos - v * sin,
    92 + u * sin + v * cos + shift,
  ];
  const wrist = at(37, 0);
  const landing: Point = [wrist[0] + 9.4, wrist[1] - 2.3 - 1.2 * lift];
  return { at, wrist, landing, lift };
}

function mothFlight(time: number, shift = 0) {
  const angle = time * ((Math.PI * 2) / 15.8);
  const rise = 0.5 - 0.5 * Math.cos(angle);
  const clock = ((time % 15.8) + 15.8) % 15.8;
  const perch =
    easeBetween(4.5, 7.8, clock) * (1 - easeBetween(11.45, 13.6, clock));
  const { landing } = raisedHand(time, shift);
  const freeX = 83 + 9.3 * rise + 1.9 * Math.sin(angle * 2 + 0.3);
  const freeY =
    39 - 20.3 * rise + 2.1 * Math.sin(time * 1.18) + 1.5 * Math.cos(angle * 3);
  return {
    x: freeX + (landing[0] - freeX) * perch,
    y: freeY + (landing[1] - freeY) * perch,
    rise: rise * (1 - perch),
    perch,
  };
}

function headInclination(time: number) {
  const moth = mothFlight(time - 0.55);
  return 0.045 - 0.21 * moth.rise + 0.23 * moth.perch;
}

const helmScale = 0.73;

function headPoint(
  [x, y]: Point,
  angle: number,
  shift: number,
  scale = helmScale,
): Point {
  const a = (x - 52) * scale,
    b = (y - 55) * scale;
  return [
    52 + a * Math.cos(angle) - b * Math.sin(angle),
    55 + a * Math.sin(angle) + b * Math.cos(angle) + shift,
  ];
}

export function followCinderMoth(s: Scene, shift = 0) {
  const { grid, colors, time } = s;
  const { x, y, perch } = mothFlight(time, shift);
  const flap =
    (0.5 + 0.5 * Math.sin(time * 5.5 + Math.sin(time * 0.63))) *
    (1 - 0.9 * perch);
  for (const side of [-1, 1]) {
    const spread = 2.15 + 3.15 * flap + 0.65 * perch;
    const tip = x + side * spread;
    const crown = y - 2.6 - flap * 0.8 - 1.65 * perch + 0.36 * side;
    const wing: Point[] = [
      [x, y + 0.35],
      [x + side * 0.5, y - 1.2],
      [tip, crown],
      [tip - side * 0.29, y - 0.8],
      [x + side * spread * 0.58, y + 1.6],
    ];
    grid.polygon(wing, (xx, yy, i, j) => {
      const edge = Math.abs(xx - x) / spread;
      const eyespot = Math.hypot(
        (xx - x - side * spread * 0.62) * 1.2,
        yy - y + 0.76,
      );
      const gold = eyespot < 0.78 ? 0.33 : 0.66 + 0.33 * edge;
      grid.cell(
        i,
        j,
        eyespot < 0.78 ? "o" : mark(":xOW", gold),
        light(mix(colors[3], colors[4], 0.25 + edge * 0.63), gold * 1.19),
      );
    });
    incise(
      s,
      [wing[0], wing[1], wing[2]],
      light(mix(colors[3], colors[4], 0.36), 1.04),
    );
    grid.point(tip, crown, "'", light(colors[4], 0.93));
  }
  grid.point(x, y, "|", colors[3]);
}

function offerGauntlet(s: Scene, shift: number) {
  const { at, wrist, landing } = raisedHand(s.time, shift);
  const { grid, colors } = s;
  const vambrace = [
    at(-2, -3.3),
    at(3, -5.1),
    at(30, -3.4),
    at(37, -2.3),
    at(36, 2.2),
    at(12, 4.7),
    at(1, 4.2),
  ];
  grid.polygon(vambrace, (x, y, i, j) => {
    const d = Math.hypot(x - wrist[0], y - wrist[1]);
    steel(
      s,
      i,
      j,
      0.64 + 0.16 * Math.cos(d * 0.18) + 0.16 * Math.cos(d * 0.83),
    );
  });
  incise(s, vambrace.slice(0, 4), light(colors[4], 1.12));
  incise(s, vambrace.slice(4), light(colors[0], 0.43));
  for (const u of [9, 15, 31, 34])
    incise(s, [at(u, -3.3), at(u + 1.1, 2.9)], light(colors[1], 0.56));
  const [wx, wy] = wrist;
  const [fx, fy] = landing;
  const glove: Point[] = [
    [wx - 1, wy - 2.6],
    [wx + 3, wy - 3.6],
    [fx - 3.8, fy + 0.8],
    [fx + 1.3, fy + 0.5],
    [fx + 1.8, fy + 2.1],
    [fx - 1.5, fy + 3.3],
    [wx + 3.7, wy + 3.1],
    [wx - 1.2, wy + 2.4],
  ];
  grid.polygon(glove, (_x, y, i, j) =>
    steel(s, i, j, 0.64 + 0.14 * Math.cos((y - wy) * 1.3)),
  );
  incise(s, glove.slice(0, 5), light(colors[4], 0.96));
  for (let k = 0; k < 3; k++)
    grid.point(fx - 1.4 * k, fy + 1.6 + k * 0.38, "o", light(colors[3], 0.82));
  rivet(s, ...at(2, 0), 1.9, 0, true);
}

function plume(s: Scene, shift: number) {
  const { grid, colors, time } = s;
  const wind = s.value.wind / 100;
  const [rootX, rootY] = headPoint([50.2, 17.1], headInclination(time), shift);
  grid.region(rootX - 40, rootY - 13, rootX + 1, rootY + 28, (x, y, i, j) => {
    const u = (rootX - x) / 39.3;
    if (u < 0 || u > 1) return;
    const fan = Math.sin(Math.PI * u);
    const wave =
      wind *
      u *
      u *
      (2.1 * Math.sin(time * 0.72 - u * 5.3) +
        0.75 * Math.sin(time * 1.19 + u * 9.3));
    const quill = rootY - 6.2 * Math.sin(u * 3.35) + 15.1 * u * u + wave;
    const barb = (y - quill) / (0.82 + 4.5 * fan ** 0.72 + 1.5 * u);
    const strand = Math.cos(u * 32.0 + barb * 4.6 + 0.51 * Math.sin(u * 10.4));
    const cutback = 0.76 + 0.29 * Math.cos(u * 46 - barb * 2.8);
    if (
      Math.abs(barb) > cutback ||
      (u > 0.72 && Math.abs(barb) * 1.6 + u > 1.78 + 0.13 * strand)
    )
      return;
    const level = 0.37 + 0.4 * ridge(barb + 0.3, 0.94) + 0.19 * strand;
    const pigment = mix(colors[2], colors[3], 0.31 * ridge(barb + 0.42, 0.64));
    grid.cell(
      i,
      j,
      mark(":ij/tnmWH", level),
      light(pigment, 0.4 + 0.86 * level),
    );
  });
}

export function articulatePlate(s: Scene, shift: number) {
  const movingLight = 0.62 * Math.sin(s.time * 0.71) + 0.18 * s.sound;
  s.grid.polygon(
    rearArm,
    (x, y, i, j) => {
      const t = x - 83 - 0.05 * (y - 75);
      steel(
        s,
        i,
        j,
        0.2 +
          0.48 * ridge(t - 1.4 + movingLight, 3.9) +
          0.09 * Math.cos(y * 1.5),
      );
    },
    shift,
  );
  s.grid.polygon(
    rearShoulder,
    (x, y, i, j) => {
      const r = Math.hypot((x - 75) * 0.83, y - 68);
      steel(
        s,
        i,
        j,
        0.34 + 0.42 * ridge(r - 8.1, 3.2) + 0.17 * ridge(r - 4.6, 1.1),
      );
    },
    shift,
  );
  s.grid.polygon(
    cuirass,
    (x, y, i, j) => {
      const rib = 65.4 + 2.0 * Math.sin((y - 66) * 0.13) - (y - 67) * 0.105;
      const u = x - rib;
      const roll = 0.34 + 0.2 * Math.cos((u + 5) * 0.12 + (y - 70) * 0.027);
      const lightBand = 0.4 * ridge(u + 4 - movingLight, 9.8);
      const crease =
        u < 0
          ? Math.sin((u + 6) * 0.82 + (y - 68) * 0.31 + (y - 69) ** 2 * 0.003)
          : Math.sin(u * 1.05 - (y - 69) * 0.22);
      const flutes =
        (0.18 * crease + 0.08 * crease ** 2) * clamp((y - 65) / 13);
      steel(s, i, j, roll + lightBand + flutes + 0.2 * ridge(u, 1.2));
    },
    shift,
  );
  incise(s, breastRidge, light(s.colors[4], 0.66), shift);
  s.grid.polygon(
    breastSkirt,
    (x, y, i, j) => {
      const d = y - 93.0 + 0.012 * (x - 55) ** 2;
      const lip = ((d % 3.4) + 3.4) % 3.4;
      steel(
        s,
        i,
        j,
        0.21 + 0.22 * ridge(x - 61, 15) + 0.4 * ridge(lip - 0.8, 1.08),
        lip < 1.15 ? "=" : undefined,
      );
    },
    shift,
  );
  s.grid.polygon(
    lowerArm,
    (x, y, i, j) => {
      const flute = x - 18 - (y - 77) * 0.11;
      const lame = (y - 74 - (x - 19) * 0.29 + 40) % 4.4;
      steel(
        s,
        i,
        j,
        0.2 + 0.34 * ridge(flute, 5) + 0.36 * ridge(lame - 0.8, 1.1),
        lame < 1.29 ? "=" : undefined,
      );
    },
    shift,
  );
  s.grid.polygon(
    shoulder,
    (x, y, i, j) => {
      const lx = x - 25.8,
        ly = y - 69.0;
      const u = lx * 0.93 + ly * 0.34,
        v = ly - lx * 0.34;
      const fold = Math.hypot(u * 0.64, (v + 6.7) * 1.12);
      const rim = Math.abs(v - 7.8 + 0.022 * u * u);
      const sheen = 0.44 * ridge(v + 2.8 + 0.02 * u * u - movingLight, 5.5);
      steel(
        s,
        i,
        j,
        0.32 + sheen + 0.32 * ridge(rim, 1.4) + 0.18 * ridge(fold - 5.5, 1.25),
      );
    },
    shift,
  );
  incise(s, shoulderTrim, light(s.colors[3], 0.86), shift);
  for (const [x, y] of [
    [17.1, 74.2],
    [22.8, 75.6],
    [29.7, 75.0],
    [35.9, 72.8],
    [81, 68.7],
    [84.1, 73.4],
  ])
    rivet(s, x, y, 0.72, shift, true);
  s.grid.polygon(
    gorget,
    (x, y, i, j) => {
      const curve = y - 61.4 + 0.33 * (57 - x) + 0.008 * (x - 57) ** 2;
      const roll = (curve + 34) % 3.25;
      steel(
        s,
        i,
        j,
        0.25 +
          0.28 * ridge(roll - 1, 1.22) +
          0.31 * ridge(x - 59 - movingLight, 8.3),
        roll < 1.45 ? "=" : undefined,
      );
    },
    shift,
  );
  const pinX = 34.1,
    pinY = 66.6;
  const favour = outline(
    [33.5, 65.9],
    [36.4, 68.6, 39.4, 68.5, 39.6, 73.7],
    [41, 84, 54, 88, 55.6, 99.1],
    [51.7, 96.8],
    [47.8, 100.4],
    [47.6, 91.3, 34.1, 84.2, 34.9, 75.3],
    [32.4, 70.7, 30.7, 69.2, 33.5, 65.9],
  );
  s.grid.polygon(
    favour,
    (x, y, i, j) => {
      const along = clamp((y - pinY) / 33);
      const seam = 34.4 + 17.2 * along ** 1.6 + 0.85 * Math.sin(along * 13);
      const fold = x - seam + 0.35 * Math.sin(s.time * 0.61 + along * 8);
      const braid = Math.abs(fold + 1.9) < 0.49 && Math.cos(along * 76) > -0.24;
      const face =
        0.66 + 0.37 * Math.cos(fold * 0.77) + 0.12 * Math.sin(y * 0.25);
      s.grid.cell(
        i,
        j,
        braid ? "x" : mark(":ixnuHO%", face),
        braid ? light(s.colors[3], 0.99) : light(s.colors[2], face * 1.18),
      );
    },
    shift,
  );
  s.grid.region(
    pinX - 3.0,
    pinY - 3.3 + shift,
    pinX + 3.0,
    pinY + 3.3 + shift,
    (x, y, i, j) => {
      const dx = x - pinX,
        dy = y - shift - pinY,
        r = Math.hypot(dx, dy);
      const leaf = Math.cos(5 * Math.atan2(dy, dx) - 0.3);
      if (r > 2.12 + 0.61 * leaf) return;
      const body = r < 0.81 ? 0.98 : 0.52 + 0.28 * leaf;
      s.grid.cell(
        i,
        j,
        r < 0.81 ? "*" : leaf > 0 ? "o" : "x",
        light(s.colors[3], body),
      );
    },
  );
  for (let k = 0; k <= 17; k++) {
    const t = k / 17;
    const x = pinX + 36.5 * t,
      y = pinY - 3.3 * t + 3.8 * Math.sin(Math.PI * t);
    s.grid.point(
      x,
      y + shift,
      k % 2 ? "o" : "-",
      light(s.colors[3], 0.66 + 0.14 * Math.cos(k * 2.4)),
    );
  }
}

export function forgeVisor(s: Scene, shift: number) {
  const { colors, grid } = s;
  const angle = headInclination(s.time);
  const rotate = (point: Point) => headPoint(point, angle, shift);
  const moth = mothFlight(s.time);
  const candle = 1 - moth.rise;
  const sweep = 2.1 * Math.sin(s.time * 0.408 - 0.2) + s.sound * 0.24;
  function panel(
    shape: readonly Point[],
    shade: (x: number, y: number, i: number, j: number) => void,
  ) {
    grid.polygon(shape.map(rotate), (xx, yy, i, j) => {
      const [x, y] = headPoint([xx, yy - shift], -angle, 0, 1 / helmScale);
      shade(x, y, i, j);
    });
  }
  panel(crown, (x, y, i, j) => {
    const dome = x - 49 + (y - 22) * 0.31;
    const crest = 48.8 + (y - 13) * 0.34 - 0.018 * (y - 20) ** 2;
    const arch = 28.7 + 0.037 * (x - 58) ** 2;
    const lightEdge = 0.54 * ridge(dome - 7 - sweep, 15);
    steel(
      s,
      i,
      j,
      0.23 +
        0.19 * ridge(dome, 19) +
        lightEdge +
        0.28 * ridge(x - crest, 1.65) +
        0.17 * ridge(y - arch, 1.05),
    );
  });
  incise(s, skullFlute.map(rotate), light(colors[4], 0.81));
  panel(bevor, (x, y, i, j) => {
    const groove = 0.31 * ridge(y - 52.8 - (x - 49) * 0.39, 1.15);
    steel(s, i, j, 0.24 + 0.36 * ridge(x - 56, 10) + groove);
  });
  panel(actualVisor, (x, y, i, j) => {
    const angle = x - 55,
      edge = 41.9 - 0.15 * angle + 0.009 * angle * angle;
    const face = 0.24 + 0.17 * clamp((x - 32) / 27);
    const ridgeLight = 0.47 * ridge(y - edge - sweep, 3.1);
    const browLight =
      0.34 * ridge(y - (30.8 - 0.056 * angle + 0.006 * angle * angle), 1.5);
    const chin = 0.17 * ridge(x - (58.3 - 0.26 * (y - 46)), 2.1);
    steel(
      s,
      i,
      j,
      face + ridgeLight + browLight + chin + 0.15 * ridge(x - 69 - sweep, 6.3),
    );
    const bevel = ridge(y - edge - 0.4, 2.4) * clamp((x - 55) / 19) * candle;
    if (bevel > 0.035)
      grid.cell(
        i,
        j,
        mark("cnuO@W", 0.25 + 0.68 * bevel),
        mix(light(colors[1], 1.12), light(colors[3], 1.22), bevel * 0.95),
      );
  });
  panel(eyeSlit, (x, y, i, j) => {
    const glint = ridge(x - 60.5 - candle * 3.8, 2.9) * ridge(y - 34.9, 1.2);
    grid.cell(
      i,
      j,
      glint > 0.23 ? "-" : ".",
      glint > 0.23
        ? light(colors[3], 0.51 + glint * 0.75)
        : light(colors[0], 0.12),
    );
  });
  incise(s, browTrim.map(rotate), light(colors[4], 0.94));
  incise(s, noseTrim.map(rotate), light(colors[4], 0.79));
  incise(s, cheekTrim.map(rotate), light(colors[1], 0.73));
  for (let k = 0; k < 6; k++) {
    const x = 48.9 + k * 2.22,
      y = 44.3 + 0.062 * (x - 55);
    const length = 2.8 - 0.2 * Math.abs(k - 2.3);
    grid.stroke(
      ...rotate([x, y]),
      ...rotate([x - 0.64, y + length]),
      "|",
      light(colors[0], 0.19),
    );
    grid.point(
      ...rotate([x - 0.32, y + length + 0.72]),
      ".",
      light(colors[1], 0.97),
    );
  }
  for (let k = 0; k < 3; k++)
    grid.point(
      ...rotate([65.5 + 1.7 * k, 43.3 - 0.2 * k]),
      "o",
      light(colors[0], 0.31),
    );
  rivet(s, ...rotate([34.1, 39.7]), 2.05, 0);
  rivet(s, ...rotate([34.1, 39.7]), 0.86, 0, true);
  for (const x of [25.6, 28.9]) rivet(s, ...rotate([x, 46.8]), 0.62, 0, true);
}

function roseGlass(
  s: Scene,
  dx: number,
  dy: number,
  radius: number,
  i: number,
  j: number,
) {
  const { grid, colors } = s;
  const r = Math.hypot(dx, dy) / radius;
  const theta = Math.atan2(dy, dx);
  if (r > 1.2) return;
  if (r > 1.07 || Math.abs(r - 0.97) < 0.07 || Math.abs(r - 0.21) < 0.04) {
    grid.cell(i, j, r > 1.07 ? ":" : "o", light(colors[1], 0.46));
    return;
  }
  const lobe = 0.49 + 0.23 * Math.cos(8 * theta);
  const lead =
    r * Math.abs(Math.sin(theta * 4)) < 0.075 || Math.abs(r - lobe) < 0.062;
  const pane =
    r < lobe ? colors[3] : Math.cos(4 * theta) > 0 ? colors[2] : colors[1];
  const daylight =
    0.28 + 0.27 * (1 - r) + 0.11 * Math.cos(theta - s.time * 0.12);
  grid.cell(
    i,
    j,
    lead ? "." : mark(":icon@O", daylight + 0.19 * hash(i, j, s.seed)),
    light(pane, lead ? 0.16 : daylight + 0.25),
  );
}

function clerestory(s: Scene) {
  const { grid, colors } = s;
  const right = grid.left + grid.cols * grid.dx;
  const cy = Math.min(grid.top + 12.5, -9);
  if (cy + 15.3 < grid.top) return;
  const radius = 9.5;
  const ink = light(colors[1], 0.46);
  grid.region(grid.left, grid.top, right, cy + 16.5, (x, y, i, j) => {
    const course = Math.floor((y - cy) / 4.1);
    const bed = Math.abs(y - cy - 4.1 * Math.round((y - cy) / 4.1));
    const joint = (x - 4.5 * (course & 1)) / 10.2;
    const stone = Math.min(bed, 10.2 * Math.abs(joint - Math.round(joint)));
    const stain = 0.5 + 0.5 * Math.cos(x * 0.23 + y * 0.16);
    if (stone < 0.58 && hash(i, j, s.seed) < 0.78)
      grid.cell(
        i,
        j,
        bed < stone + 0.01 ? "-" : ":",
        light(colors[1], 0.18 + stain * 0.13),
      );
  });
  grid.stroke(
    grid.left,
    cy + 15.3,
    right,
    cy + 15.3,
    "=",
    light(colors[0], 0.61),
  );
  const firstBay = Math.ceil((grid.left - 16.5 - 52) / 37);
  for (let bay = firstBay; 52 + bay * 37 - 16.5 < right; bay++) {
    const cx = 52 + bay * 37;
    const paired = bay % 2 === 0;
    grid.region(cx - 13, cy - 12, cx + 13, cy + 13, (x, y, i, j) => {
      const dx = x - cx,
        dy = y - cy;
      if (paired) {
        const lancet = Math.abs(Math.abs(dx) - 4.2);
        const lip = -6.1 + 1.15 * lancet + 0.1 * lancet ** 2;
        if (dy < lip || lancet > 3.5 || dy > 10.5) return;
        const solder =
          Math.abs(((dy + lancet * 1.38 + 12) % 6.5) - 3.25) < 0.53 ||
          Math.abs(((dy - lancet * 1.38 + 12) % 6.5) - 3.25) < 0.53;
        const hue = mix(
          colors[1],
          colors[3],
          0.28 + 0.32 * Math.cos(dy * 0.32 + Math.sign(dx)),
        );
        grid.cell(
          i,
          j,
          solder ? "." : mark(":icnoO", 0.4 + 0.24 * Math.cos(dy * 0.46)),
          light(
            hue,
            solder ? 0.2 : 0.53 + 0.1 * Math.cos(s.time * 0.23 + dy * 0.14),
          ),
        );
        return;
      }
      roseGlass(s, dx, dy, radius, i, j);
    });
    incise(
      s,
      [
        [cx - 15, cy + 14],
        [cx - 15, cy - 2],
        [cx - 10, cy - 10],
        [cx, cy - 15],
        [cx + 10, cy - 10],
        [cx + 15, cy - 2],
        [cx + 15, cy + 14],
      ],
      ink,
    );
    grid.stroke(
      cx - 16.5,
      cy + 14,
      cx + 16.5,
      cy + 14,
      "=",
      light(colors[0], 0.69),
    );
  }
}

function votiveStand(s: Scene, x: number, shelf: number, size: number) {
  const { grid, colors, time } = s;
  const iron = light(mix(colors[0], colors[3], 0.46), 0.65);
  const bottom = grid.top + grid.rows * grid.dy;
  grid.stroke(x, shelf, x, bottom, "|", iron);
  incise(
    s,
    [
      [x - 9 * size, shelf],
      [x - 6 * size, shelf + 1.6 * size],
      [x + 6 * size, shelf + 1.6 * size],
      [x + 9 * size, shelf],
    ],
    iron,
  );
  for (let n = 0; n < 5; n++) {
    const wick = x + (n - 2) * 3.2 * size;
    const wax = shelf - (2.7 + 4 * hash(n, 11, s.seed)) * size;
    const flicker =
      Math.sin(time * 3.5 + n * 2) + 0.34 * Math.cos(time * 6.3 - n);
    grid.stroke(
      wick,
      shelf,
      wick,
      wax,
      "i",
      light(mix(colors[4], colors[3], 0.49), 0.67),
    );
    grid.point(wick, wax - size, "o", light(colors[3], 0.94));
    grid.point(
      wick + 0.28 * size * flicker,
      wax - 1.85 * size,
      "'",
      light(colors[4], 0.84 + 0.1 * flicker),
    );
  }
  incise(
    s,
    [
      [x - 6 * size, shelf + 2 * size],
      [x - 4 * size, shelf + 5 * size],
      [x, shelf + 7.6 * size],
      [x + 4 * size, shelf + 5 * size],
      [x + 6 * size, shelf + 2 * size],
    ],
    iron,
  );
}

function chapelFloor(s: Scene) {
  const { grid, colors } = s;
  const right = grid.left + grid.cols * grid.dx;
  const bottom = grid.top + grid.rows * grid.dy;
  const horizon = 88;
  grid.region(grid.left, 94, right, bottom, (x, y, i, j) => {
    const depth = y - horizon;
    const u = ((x - 67) * 2.9) / depth;
    const v = 50 / depth;
    const seam = Math.min(
      (Math.abs(u - Math.round(u)) * depth) / 2.9,
      (Math.abs(v - Math.round(v)) * depth * depth) / 50,
    );
    const spill =
      0.5 + 0.5 * Math.cos(u * 1.9 + 0.6 * Math.sin(v * 3.5 + s.time * 0.21));
    if (seam < 0.57 || (spill > 0.42 && hash(i, j, s.seed) > 0.31)) {
      const tile = (Math.floor(u) + Math.floor(v)) & 1;
      const hue = mix(colors[0], tile ? colors[2] : colors[3], spill * 0.49);
      grid.cell(
        i,
        j,
        seam < 0.57 ? "-" : mark(".:;inc", spill * 0.79),
        light(hue, seam < 0.57 ? 0.52 : 0.23 + 0.25 * spill),
      );
    }
  });
}

export function renderKnight(s: Scene) {
  const breath = s.value.breath / 100;
  const shift =
    breath *
    (0.72 * Math.sin(s.time * 0.91) + 0.19 * Math.sin(s.time * 1.82 - 0.4));
  emberChapel(s);
  clerestory(s);
  chapelFloor(s);
  const { grid } = s;
  const floor = Math.min(115, grid.top + grid.rows * grid.dy - 11);
  votiveStand(s, grid.left + 8, floor - 6.5, 0.78);
  votiveStand(s, grid.left + grid.cols * grid.dx - 8, floor, 1);
  plume(s, shift);
  unfurlMantle(s, shift - 1.65 * raisedHand(s.time - 0.35).lift);
  articulatePlate(s, shift);
  forgeVisor(s, shift);
  offerGauntlet(s, shift);
  followCinderMoth(s, shift);
}
