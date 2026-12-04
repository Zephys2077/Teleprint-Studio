import { TAU, clamp, light, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import type { Point } from "./engraving";
import { cycleSince, smooth } from "./landscapePaper";

const leftPage = "M 0 -29 Q -25 -42 -67 -32 L -64 28 Q -34 22 -1 39 Z";
const rightPage = "M 0 -29 Q 26 -42 67 -36 L 65 26 Q 30 22 0 39 Z";

export function bindBook(p: FigurePress, ribbon: number) {
  p.path(
    "M -71 -34 Q -30 -43 0 -31 Q 28 -44 72 -39 L 72 31 Q 34 29 5 44 Q 1 46 -5 43 Q -36 31 -69 36 Z",
    p.ink(0, 0.88),
    "linen",
  );
  p.path(
    "M -68 -30 Q -33 -39 0 -28 Q 35 -41 69 -35 L 68 29 Q 34 27 1 42 Q -34 29 -66 32 Z",
    p.ink(1, 0.81),
    "wood",
  );
  p.trace("M -65 30 Q -32 27 -1 40 Q 31 26 67 28", p.ink(2, 0.85));
  p.path(leftPage, p.ink(1, 0.86), "glaze", 0.37);
  p.path(rightPage, p.ink(2, 0.74), "glaze", 0.39);
  p.trace("M -66 -32 Q -35 -41 -1 -29 M 1 -29 Q 32 -41 65 -36", p.ink(2, 0.91));
  p.trace("M 0 -29 Q -2 4 0 39", p.ink(0, 0.81));
  p.trace("M -59 25 Q -34 22 -7 32", p.ink(2, 0.47));
  const movement =
    ribbon *
    (1.8 * Math.sin(p.scene.time * 0.83) +
      0.8 * Math.sin(p.scene.time * 1.46 + 0.3));
  p.polygon(
    [
      [3, 37],
      [6.5, 36],
      [9.8, 45],
      [13 + movement, 52],
      [9 + movement, 50.6],
      [7 + movement, 53],
    ],
    p.ink(0, 1.13),
    "linen",
  );
}

const maple: Point[] = [
  [29, 18],
  [13, 13],
  [15, 10],
  [8, 5],
  [15, 4],
  [11, -3],
  [20, 0],
  [18, -13],
  [26, -7],
  [30, -23],
  [34, -14],
  [38, -17],
  [38, -5],
  [47, -11],
  [45, -3],
  [56, -4],
  [52, 1],
  [57, 2],
  [46, 9],
  [47, 12],
  [33, 15],
  [31, 18],
];

export function pressMaple(p: FigurePress) {
  const leaf = p.pose(0, -1, -0.12, 29, 10);
  leaf.polygon(maple, p.blend(3, 4, 0.63), "glaze", 0.83);
  leaf.stroke([...maple, maple[0]], p.ink(3, 1.1));
  for (const [endX, endY] of [
    [10, 5],
    [18, -12],
    [30, -21],
    [47, -10],
    [55, -3],
    [47, 10],
  ]) {
    leaf.stroke(
      [
        [30, 15],
        [31, 7],
        [endX, endY],
      ],
      p.ink(3, 0.7),
    );
  }
  leaf.stroke(maple.slice(6, 14), p.ink(4, 1.08));
  leaf.trace("M 30 13 Q 29 20 25 22 Q 22 23 22 26", p.ink(3, 1.12));
  leaf.fleck(34, 3, "'", p.ink(2, 0.81));
}

export function turnLeaf(p: FigurePress, fraction: number, lift: number) {
  const angle = fraction * Math.PI;
  const reach = Math.cos(angle);
  const arch = Math.sin(angle) * (7 + lift * 13);
  function pagePoint(u: number, v: number): Point {
    const sag = Math.sin(u * Math.PI);
    const top = -29 - 7 * u - 8.8 * sag;
    const base = 39 - 13 * u - 6 * sag;
    return [
      u * (67 - 2 * v) * reach + Math.sin(angle * 2) * sag * 4,
      top +
        v * (base - top) -
        arch * (u * 0.7 + sag * 0.45) +
        2.8 * fraction * u,
    ];
  }
  const edge = Array.from({ length: 17 }, (_, i) => i / 16);
  if (Math.abs(reach) > 0.012) {
    const outline = [
      ...edge.map((u) => pagePoint(u, 0)),
      ...edge.map((u) => pagePoint(1 - u, 1)),
    ];
    const paperInk = p.blend(2, 1, fraction * 0.28 + Math.sin(angle) * 0.16);
    const shades = Array.from({ length: 12 }, (_, i) =>
      light(paperInk, 0.56 + i * 0.036),
    );
    const pageWidth = 67 * Math.abs(reach);
    const mapped = outline.map(([x, y]) => p.point(x, y));
    p.scene.grid.polygon(mapped, (worldX, worldY, col, row) => {
      const [x, y] = p.local(worldX, worldY);
      const across = clamp(Math.abs(x) / Math.max(1, pageWidth));
      const depth = Math.round(11 * Math.sin(across * Math.PI * 0.78));
      const fibre = Math.sin(y * 0.27 + across * 2.8);
      const glyph = fibre > 0.86 ? "=" : fibre < -0.86 ? "~" : "-";
      p.scene.grid.cell(col, row, glyph, shades[depth]);
    });
    for (const v of [0.27, 0.33, 0.39, 0.61, 0.67]) {
      const fold = edge.map((u) => pagePoint(0.16 + 0.66 * u, v));
      p.stroke(fold, p.blend(1, 2, 0.24, 0.75));
    }
    p.stroke(
      edge.map((u) => pagePoint(u, 0)),
      p.ink(2, 1.08),
    );
    p.stroke(
      edge.map((u) => pagePoint(u, 1)),
      p.ink(1),
    );
  }
  p.stroke([pagePoint(1, 0), pagePoint(1, 1)], p.ink(2, 1.02));
}

export function renderKeepsake(s: Scene) {
  const tall = s.grid.cols * s.grid.dx < s.grid.rows * s.grid.dy * 0.86;
  const tilt = tall ? -0.36 : -0.1;
  const frame = FigurePress.frame(s, tall ? 151 : 164, tall ? 166 : 110, 0, 3);
  const p = frame.pose(0, 0, tilt);
  const { left, right, top, bottom } = frame.bounds();
  for (let y = Math.floor(top / 25) * 25; y < bottom + 16; y += 25) {
    const points: Point[] = [];
    for (let x = left - 8; x < right + 8; x += 7) {
      points.push([x, y - 0.055 * x + 0.8 * Math.cos(x * 0.042 + y * 0.07)]);
    }
    frame.stroke(points, frame.ink(0, 0.28));
  }
  const t = cycleSince(s.time, 5, 16);
  const turn = smooth((t - 1.7) / 4.1) * (1 - smooth((t - 10.1) / 4.0));
  bindBook(p, s.value.ribbon / 100);
  pressMaple(p);
  turnLeaf(p, turn, s.value.lift / 100);
  const glint = Math.cos((s.time * TAU) / 16);
  p.fleck(-62, -31, "-", p.ink(0, 0.7 + glint * 0.08));
}
