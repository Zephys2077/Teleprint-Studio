import { clamp, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import type { Point } from "./engraving";
import { cycleSince, smooth } from "./landscapePaper";

export function layFootlights(p: FigurePress) {
  const { left, right, bottom } = p.bounds();
  const apron = 115;
  p.polygon(
    [
      [left, apron],
      [right, apron],
      [right, bottom],
      [left, bottom],
    ],
    p.ink(0, 0.39),
    "wood",
    0.27,
  );
  p.oval(103, 117, 40, 6, p.ink(3, 0.64), "wood", 0.48);
  for (let x = Math.floor(left / 23) * 23; x < right + 25; x += 23) {
    const distance = (x - 100) * 0.62;
    p.stroke(
      [
        [100 + distance, apron],
        [x, bottom],
      ],
      p.ink(0, 0.55),
    );
  }
  p.stroke(
    [
      [left, 131],
      [right, 131],
    ],
    p.ink(1, 0.58),
  );
  for (let x = 100 + Math.floor((left - 100) / 23) * 23; x < right; x += 23) {
    p.oval(x, 132, 2.2, 1.1, p.ink(3, 0.73));
    p.fleck(x, 131, "-", p.ink(4));
  }
  for (let i = 0; i < 21; i++) {
    const t = p.scene.time;
    const x = 100 + (hash(i, 13, p.scene.seed) - 0.5) * 61;
    const y = 24 + hash(i, 7, p.scene.seed) * 78;
    p.fleck(
      x + 0.9 * Math.sin(t * 0.4 + i),
      y + Math.sin(t * 0.27 + i),
      ".",
      p.ink(3, 0.2 + 0.11 * Math.sin(i + t * 0.3)),
    );
  }
}

export function takeBow(p: FigurePress, depth: number, t: number) {
  const counterweight = Math.sin(depth);
  const hipX = 96 - 2.8 * counterweight;
  const hipY = 87 + 1.7 * counterweight;
  for (const [hip, knee, ankle, shade] of [
    [-3.3, 91.8, 88.5, 0.82],
    [3, 100, 97.8, 1],
  ]) {
    const kneeX = knee + 1.8 * counterweight;
    p.polygon(
      [
        [hipX + hip - 2.7, hipY - 1.9],
        [hipX + hip + 3, hipY - 1.9],
        [kneeX + 2, 100],
        [ankle + 1.6, 114.8],
        [ankle - 1.9, 114.8],
        [kneeX - 2, 100.6],
      ],
      p.ink(0, shade),
      "cloth",
    );
    p.stroke(
      [
        [kneeX + 0.9, 99.6],
        [ankle + 0.5, 112.5],
      ],
      p.blend(0, 2, 0.34, shade),
    );
  }
  p.path(
    "M 86 113 Q 91 113 92 115 L 95 116 Q 93 118 84 117 Z M 96 114 L 100 113 L 105 116 L 105 117 L 95 117 Z",
    p.ink(3, 0.8),
    "glaze",
  );
  const body = p.pose(hipX - 96, hipY - 87, depth, 96, 87);
  const tails = p.pose(hipX - 96, hipY - 87, 0.46 * depth, 96, 87);
  tails.path(
    "M 90 82 L 99 83 Q 97 88 94 93 L 91 96 L 92 88 L 87 94 Q 87 90 90 82 Z",
    p.ink(0, 0.78),
    "cloth",
  );
  body.path(
    "M 89 64 Q 93 60 100 61 L 105 65 Q 106 74 101 80 L 104 86 L 101 89 L 95 87 L 89 90 L 89 81 Q 87 72 89 64 Z",
    p.ink(0, 0.95),
    "cloth",
    0.75,
  );
  body.path(
    "M 97 63 L 102 63 L 101 68 L 98 71 L 97 66 Z",
    p.ink(4, 0.97),
    "linen",
  );
  body.path(
    "M 93 62 L 97 62 L 98 71 L 94 67 L 95 65 Z",
    p.ink(2, 0.85),
    "cloth",
  );
  body.path(
    "M 91 64 Q 85 68 85 77 Q 84 80 87 83 L 94 85 L 96 83 L 90 79 L 92 71 Z",
    p.ink(0, 0.8),
    "cloth",
  );
  body.trace("M 88 68 Q 86 72 86 79 L 92 84", p.blend(0, 2, 0.58));
  body.path(
    "M 101 65 Q 106 65 106 69 L 104 76 L 96 80 L 94 78 L 100 73 Z",
    p.ink(0, 0.94),
    "cloth",
  );
  body.trace("M 105 68 L 103 75 L 96 79", p.ink(4, 0.81));
  body.path(
    "M 96.4 77.4 Q 94.4 76.7 93 77.1 L 91.1 76.6 Q 90.4 77.5 91.1 78.1 L 93.1 79.7 Q 94.5 80.4 96.7 79.6 Z",
    p.ink(3, 0.98),
    "skin",
  );
  const head = body.pose(
    0,
    0,
    0.02 * Math.sin(t * 0.72) + depth * 0.13,
    97,
    62,
  );
  head.path(
    "M 94 55 L 98.8 55 L 98.9 59.5 L 100.2 62.3 L 96.4 63.1 L 93.5 61.7 Q 95.2 59.2 94 55 Z",
    p.ink(3, 0.8),
    "skin",
  );
  head.path(
    "M 92.5 52 Q 92.3 47.3 97 47.1 Q 101.7 47.1 102.2 51 L 101.9 53 L 103.5 54.6 L 102.1 55.2 L 101.7 57.4 Q 101.3 59.4 98.5 59.4 Q 94.4 58.6 92.5 54.1 Z",
    p.ink(3),
    "skin",
  );
  head.path(
    "M 92.6 54.4 Q 89.9 51.8 91.1 48.6 Q 92.2 45 97.3 45.5 Q 101.3 45.4 102.3 49.5 Q 98.6 50.1 96.3 48.9 L 94.4 52.7 L 94.5 55.2 Z",
    p.ink(0, 0.87),
    "cloth",
  );
  head.trace("M 92.2 48.2 Q 95.9 44.8 100.4 47.4", p.ink(2, 0.76));
  head.trace("M 98.2 52.1 Q 99.7 51.5 101.3 52.2", p.ink(0, 0.69));
  head.fleck(100.3, 53.1, depth > 0.7 ? "-" : ".", p.ink(0, 0.56));
  head.trace(
    "M 102.8 55.3 L 101.6 55.6 M 99.6 57.3 L 101.5 57",
    p.ink(2, 0.79),
  );
  head.trace("M 94 52.8 Q 92.4 52 93 54.5 L 94.3 55.4", p.ink(2, 0.72));
}

export function partVelvet(p: FigurePress, aperture: number) {
  const { left, right, top } = p.bounds();
  for (const side of [-1, 1]) {
    const outer = side < 0 ? left : right;
    const half = Math.abs(outer - 100);
    const open = Math.min(half * 0.68, 61 + half * 0.11) * aperture;
    const heights = [top - 2, 12, 38, 69, 83, 100, 129];
    const offsets = [0.57, 0.63, 0.81, 0.99, 1, 0.88, 0.73];
    const inner: Point[] = heights.map((y, k) => [
      100 + side * (1 + open * offsets[k]),
      y,
    ]);
    p.polygon(
      [[outer, top - 2], ...inner, [outer, 129]],
      p.ink(1, 0.92),
      "cloth",
      0.55,
    );
    const strength = aperture * 0.3 + 0.7;
    const folds = Math.max(4, Math.floor(half / 13));
    for (let i = 1; i <= folds; i++) {
      const f = i / (folds + 1);
      const fold = inner.map(([x, y], k): Point => {
        const pinch =
          Math.sin(Math.PI * f) * (k === 3 || k === 4 ? 0.18 * aperture : 0);
        return [x + (outer - x) * (f + pinch), y];
      });
      p.stroke(
        fold,
        p.ink(i % 3 === 0 ? 2 : 1, (i % 3 === 0 ? 0.83 : 0.49) * strength),
      );
    }
    p.stroke(inner, p.ink(2, 0.96));
    const knot = inner[3];
    p.stroke([[outer, 77], knot, [knot[0] + side * 5, 82]], p.ink(3, 0.78));
    p.fleck(knot[0] + side * 5, 82, "v", p.ink(4, 0.91));
  }
}

export function renderCurtainCall(s: Scene) {
  const p = FigurePress.frame(s, 125, 153, 100, 70);
  const t = cycleSince(s.time, 3, 16);
  const open = smooth((t - 1.1) / 3.4) * (1 - smooth((t - 11.7) / 3.6));
  const bow = smooth((t - 5.3) / 2.9) * (1 - smooth((t - 9.5) / 2.5));
  layFootlights(p);
  takeBow(p, bow * (0.32 + 0.94 * clamp(s.value.bow / 100)), s.time);
  partVelvet(p, 0.022 + open * (0.43 + (0.55 * s.value.opening) / 100));
}
