import { clamp, hash, light, mix, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { easeBetween } from "./gesture";
import type { Point } from "./engraving";
import { LandscapePaper } from "./landscapePaper";

const skyline: Point[] = [
  [0, 40],
  [0.08, 34],
  [0.14, 36],
  [0.22, 27],
  [0.27, 31],
  [0.33, 22],
  [0.39, 27],
  [0.45, 25],
  [0.55, 12],
  [0.59, 19],
  [0.63, 15],
  [0.69, 24],
  [0.78, 31],
  [0.82, 28],
  [0.89, 18],
  [0.94, 22],
  [1, 14],
];
const middleRidge: Point[] = [
  [0, 48],
  [0.12, 40],
  [0.21, 45],
  [0.31, 41],
  [0.37, 47],
  [0.47, 38],
  [0.55, 42],
  [0.65, 36],
  [0.73, 41],
  [0.8, 37],
  [0.89, 29],
  [1, 36],
];
const nearRidge: Point[] = [
  [0, 58],
  [0.12, 53],
  [0.24, 59],
  [0.34, 57],
  [0.47, 63],
  [0.57, 59],
  [0.66, 60],
  [0.75, 53],
  [0.87, 46],
  [1, 38],
];
const trail: Point[] = [
  [0.54, 105],
  [0.61, 97],
  [0.69, 92],
  [0.65, 88],
  [0.49, 82],
  [0.43, 77],
  [0.47, 73],
  [0.6, 68],
  [0.68, 63],
  [0.76, 57],
  [0.81, 50],
  [0.86, 45],
];

function ridgeHeight(ridge: Point[], u: number) {
  let j = 1;
  while (j < ridge.length - 1 && ridge[j][0] < u) j++;
  const [x1, y1] = ridge[j - 1],
    [x2, y2] = ridge[j];
  return y1 + (y2 - y1) * clamp((u - x1) / (x2 - x1));
}

function sunlight(s: Scene) {
  const t = s.time % 20;
  const outgoing = easeBetween(6.4, 14.4, t);
  return {
    center: 0.17 + 0.66 * outgoing,
    width: 0.055 + s.value.opening * 0.00135,
    strength: easeBetween(3, 6.5, t) * (1 - easeBetween(14.5, 18.8, t)),
  };
}

function foldRidges(s: Scene, sheet: LandscapePaper) {
  const { grid, colors, seed } = s;
  const { width, column, row } = sheet;
  const lightGap = sunlight(s);
  for (let i = 0; i < grid.cols; i++) {
    const u = (i + 0.5) / grid.cols;
    const far = ridgeHeight(skyline, u);
    const mid = ridgeHeight(middleRidge, u);
    const near = ridgeHeight(nearRidge, u);
    const beam =
      lightGap.strength *
      Math.exp(-((u - lightGap.center) ** 2) / lightGap.width ** 2);
    for (let j = 0; j < grid.rows; j++) {
      const y = (j + 0.5) * row;
      const noise = hash(i, j, seed);
      if (y < far) continue;
      if (y < mid) {
        const ridge = y - far;
        const slope = (u * 12 + (y - far) * 0.083) % 1;
        const snow =
          ridge < 1.6 || (u > 0.44 && u < 0.66 && ridge < 7.5 && slope > 0.68);
        const cut = Math.sin(u * 45 + y * 0.16) > 0.56;
        grid.cell(
          i,
          j,
          snow ? "/" : cut ? "-" : ".",
          light(
            snow ? colors[1] : colors[0],
            snow ? 0.7 + 0.31 * beam : 0.25 + 0.15 * noise + 0.16 * beam,
          ),
        );
      } else if (y < near) {
        const valley = u * 4.6 + Math.sin(y * 0.13 + u * 7) * 0.28;
        const scar = Math.cos(valley * 12 + 1.7 * Math.sin(u * 23) + y * 0.21);
        const bright = y - mid < 1.2;
        grid.cell(
          i,
          j,
          bright ? "v" : scar > 0.87 && y - mid < 9 ? "/" : ":",
          light(
            colors[1],
            bright ? 0.69 : 0.26 + 0.1 * Math.sin(valley * 5) + noise * 0.05,
          ),
        );
      } else {
        const ribs = Math.sin(
          i * column * 0.13 + y * 0.25 + 2.4 * Math.sin(u * 17 + y * 0.11),
        );
        if (noise < 0.31 && ribs < 0.6) continue;
        const side = ribs > 0.76 && Math.sin(u * 17 - y * 0.085) > -0.18;
        const lightOnGrass = beam * clamp(1 - Math.abs(y - (88 - u * 36)) / 15);
        const tint = mix(side ? colors[1] : colors[0], colors[3], lightOnGrass);
        grid.cell(
          i,
          j,
          side ? "r" : lightOnGrass > 0.6 ? ":" : ".",
          light(
            tint,
            0.19 + noise * 0.13 + (side ? 0.1 : 0) + lightOnGrass * 0.54,
          ),
        );
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const anchor =
      (hash(i, 7, seed) + 0.018 * Math.sin((s.time * TAU) / 20 + i)) * width;
    const cy = 5 + 13 * hash(i, 12, seed);
    const len = 2 + width * 0.055 * hash(i, 14, seed);
    sheet.line(anchor, cy, anchor + len, cy - 0.3, light(colors[0], 0.23), "-");
  }
}

function lightThePass(s: Scene, paper: LandscapePaper) {
  const sun = sunlight(s);
  const contrast = s.value.trail / 100;
  const { grid, colors } = s;
  for (let row = 0; row < grid.rows; row++) {
    const y = (row + 0.5) * paper.row;
    if (y < trail[trail.length - 1][1] || y > trail[0][1]) continue;
    let k = 1;
    while (k < trail.length - 1 && y < trail[k][1]) k++;
    const [ax, ay] = trail[k - 1],
      [bx, by] = trail[k];
    const t = clamp((ay - y) / (ay - by));
    const u = ax + (bx - ax) * t;
    const distance = clamp((y - 45) / 58);
    const halfWidth = 0.003 + 0.055 * distance ** 1.68;
    const glow =
      sun.strength * Math.exp(-(((u - sun.center) / sun.width) ** 2));
    const pigment = mix(mix(colors[0], colors[2], 0.5), colors[4], glow);
    const left = Math.max(0, Math.floor((u - halfWidth) * grid.cols));
    const right = Math.min(
      grid.cols - 1,
      Math.ceil((u + halfWidth) * grid.cols),
    );
    for (let i = left; i <= right; i++) {
      const edge = i === left || i === right;
      const grain = hash(i, row, s.seed);
      grid.cell(
        i,
        row,
        edge ? (ax < bx ? "/" : "\\") : grain > 0.75 ? "v" : "-",
        light(pigment, (edge ? 0.91 : 0.58) + contrast * 0.22 + glow * 0.21),
      );
    }
  }
}

const stones: { body: string; face: string; edge: string }[] = [
  {
    body: "M -23 0 Q -29 -3 -25 -7 L -13 -12 Q 4 -15 17 -12 L 25 -8 Q 28 -4 21 -2 L 1 1 Z",
    face: "M -24 -5 L -13 -11 Q 2 -14 16 -12 L 20 -10 L 8 -7 L -10 -7 Z",
    edge: "M -23 -6 L -14 -11 L -4 -13",
  },
  {
    body: "M -11 -12 Q -15 -14 -13 -18 L -6 -23 Q 8 -25 16 -22 L 22 -18 L 19 -14 Q 9 -11 -1 -11 Z",
    face: "M -13 -17 L -6 -22 L 10 -23 L 15 -21 L 8 -18 L -4 -17 Z",
    edge: "M -12 -19 L -6 -22 L 7 -23",
  },
  {
    body: "M -22 -23 Q -27 -25 -24 -28 L -11 -32 L 6 -35 Q 10 -34 9 -29 L 4 -25 L -13 -22 Z",
    face: "M -24 -26 L -10 -32 L 6 -34 L 6 -32 L -3 -29 L -17 -27 Z",
    edge: "M -21 -28 L -11 -31 L 3 -34",
  },
  {
    body: "M -7 -33 Q -9 -36 -5 -40 L 1 -44 L 9 -43 L 13 -39 L 10 -35 L 2 -33 Z",
    face: "M -6 -37 L 1 -43 L 8 -42 L 10 -40 L 5 -39 L 0 -39 Z",
    edge: "M -4 -40 L 2 -43 L 7 -42",
  },
  {
    body: "M -10 -43 Q -13 -46 -9 -49 L -4 -51 L 2 -50 L 5 -47 L 3 -44 L -3 -43 Z",
    face: "M -10 -46 L -5 -50 L 1 -49 L 2 -47 L -4 -47 Z",
    edge: "M -9 -48 L -4 -50 L 1 -49",
  },
];

function stackStones(s: Scene, sheet: LandscapePaper) {
  const w = s.grid.cols * s.grid.dx,
    h = s.grid.rows * s.grid.dy;
  const scale = Math.min(w * 0.0073, h * 0.0087);
  const p = new FigurePress(s, [
    scale,
    0,
    0,
    scale,
    s.grid.left + w * 0.285,
    s.grid.top + h * 0.783,
  ]);
  const sun = sunlight(s);
  const warm =
    sun.strength *
    Math.exp(-(((0.285 - sun.center) / (sun.width * 1.45)) ** 2));
  stones.forEach(({ body, face, edge }, i) => {
    p.path(body, p.blend(0, 1, 0.45, 0.93), "wood", 0.62);
    p.trace(body, p.ink(1, 0.84));
    p.path(
      face,
      p.blend(i % 2 ? 3 : 1, 4, 0.22 + i * 0.09, 1.02 + warm * 0.23),
      "glaze",
      0.89,
    );
    p.trace(edge, p.blend(3, 4, 0.61 + warm * 0.39, 1.13));
  });
  p.trace(
    "M -14 -6 L -8 -6 L -5 -9 M -2 -14 L 5 -15 M -16 -25 L -9 -25",
    p.ink(0, 0.68),
  );
  p.trace(
    "M -17 -1 L -4 0 L 6 -1 M -7 -12 L 1 -12 L 9 -13 M -12 -23 L -4 -24",
    p.ink(0, 0.52),
  );
  for (let i = 0; i < 13; i++) {
    const x = sheet.width * (0.14 + hash(i, 2, s.seed) * 0.29),
      y = 79 + hash(i, 4, s.seed) * 5;
    sheet.line(x, y, x + 1.1, y - 0.4, s.colors[1], "-");
  }
}

export function renderSummitCairn(scene: Scene) {
  const paper = new LandscapePaper(scene);
  foldRidges(scene, paper);
  lightThePass(scene, paper);
  stackStones(scene, paper);
}
