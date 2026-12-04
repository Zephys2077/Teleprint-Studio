import { TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { beat, clock, portrait, rim } from "./spellDesk";
import type { Point } from "./engraving";

function cottagePosition(time: number, tall: boolean): Point {
  return [tall ? 36 : 63, (tall ? -38 : 0) + 1.2 * Math.sin((time * TAU) / 20)];
}

export function layMap(
  p: FigurePress,
  time: number,
  tall: boolean,
  contrast: number,
) {
  const { left, right, top, bottom } = p.bounds();
  const wave = Math.sin((time * TAU) / 20);
  const hemY = Math.min(bottom - 2, tall ? 72 : 47);
  const cornerY = Math.max(top + 1, tall ? -76 : -35);
  const folds = [
    left - 3,
    left + (right - left) * 0.21,
    left + (right - left) * 0.39,
    left + (right - left) * 0.65,
    left + (right - left) * 0.82,
    right + 3,
  ];
  const hem = (i: number) =>
    hemY + (i % 2 === 0 ? -3 : 2) * (0.85 + 0.12 * wave);
  for (let i = 0; i < folds.length - 1; i++) {
    const x = folds[i],
      next = folds[i + 1],
      rise = i % 2 ? 5 : -2;
    p.polygon(
      [
        [x, cornerY + rise],
        [next, cornerY - rise],
        [next - 3, hem(i + 1)],
        [x - 3, hem(i)],
      ],
      p.blend(0, 1, i % 2 ? 0.92 : 0.1, i % 2 ? 0.83 : 0.66),
      "linen",
      0.48,
    );
    p.stroke(
      [
        [x - 3, hem(i)],
        [next - 3, hem(i + 1)],
      ],
      p.ink(1, 0.99),
    );
    for (let u = x; u < next - 4; u += 5.5) {
      const h = hem(i) + ((hem(i + 1) - hem(i)) * (u - x)) / (next - x);
      p.stroke(
        [
          [u, h - 2],
          [u + 2.3, h - 2.4],
        ],
        p.ink(4, 0.52),
      );
    }
  }
  const [hx, hy] = cottagePosition(time, tall);
  const relief = p.pose(hx, hy);
  for (let j = 0; j < 7; j++) {
    const contour: Point[] = [];
    for (let i = 0; i <= 42; i++) {
      const a = (i * TAU) / 42,
        r = 13 + 4 * j + 1.9 * Math.sin(3 * a) + 2 * Math.sin(a + 0.9);
      contour.push([r * Math.cos(a), r * 0.67 * Math.sin(a)]);
    }
    relief.stroke(contour, p.blend(0, 1, 0.77, 0.5));
  }
  relief.trace(
    "M 55 27 Q 30 28 24 21 Q 17 15 8 18 Q -4 22 -8 16 Q -12 8 -26 15",
    p.ink(0, 1.06),
  );
  const arrival = beat(time, 7.7, 8.8) * (1 - beat(time, 15, 17));
  relief.path(
    "M -7 0 L 0 -6 L 7 -.2 L 7 7 L -7 7 Z",
    relief.ink(2, 0.85),
    "linen",
    0.62,
  );
  relief.trace(
    "M -9 1 L 0 -7.5 L 9 1 M 3 -5 L 3 -7 L 5 -7 L 5 -3",
    relief.ink(4, 0.75 + 0.28 * contrast),
  );
  relief.polygon(
    [
      [-1, 2],
      [2, 2],
      [2, 7],
      [-1, 7],
    ],
    relief.ink(4, 0.46 + 0.31 * contrast + arrival * 0.38),
    "glaze",
    0.84,
  );
  relief.fleck(-3.8, 1.5, "+", relief.ink(4, 0.75 + contrast * 0.27));
}

export function engraveCompass(p: FigurePress) {
  p.oval(0, -30, 30, 17, p.ink(2, 0.83), "wood", 0.64);
  p.oval(0, -31, 27, 14.5, p.ink(0, 0.53), "glaze", 0.46);
  rim(p, 0, -30, 29, 16.5, p.ink(3, 1.1));
  rim(p, 0, -31, 24, 11.4, p.ink(3, 0.77));
  p.trace(
    "M -11 -31 L 0 -37 L 11 -31 L 0 -26 Z M -2 -31 L 0 -36 L 1 -30",
    p.ink(3, 0.88),
  );
  for (const x of [-10, 10]) {
    p.polygon(
      [
        [x - 3, -19],
        [x + 3, -19],
        [x + 3, -15],
        [x - 3, -15],
      ],
      p.ink(3, 1.03),
      "glaze",
    );
  }
  p.oval(0, 5.4, 42, 25, p.ink(2, 0.75), "glaze", 0.74);
  p.oval(0, 2, 42, 25, p.ink(3, 1.02), "glaze", 0.82);
  p.oval(0, 1.1, 38.1, 21.2, p.ink(0, 0.54), "glaze", 0.46);
  rim(p, 0, 1.3, 39.5, 22.6, p.ink(4, 0.86));
  rim(p, 0, 1.3, 35.6, 19.8, p.ink(1, 0.84));
  rim(p, 0, 5.6, 41.5, 25, p.ink(3, 0.89), 0.1, Math.PI - 0.1);
  for (let j = 0; j < 48; j++) {
    const a = (TAU * j) / 48,
      k = j % 4 === 0 ? 0.87 : 0.95;
    p.stroke(
      [
        [35 * k * Math.cos(a), 1 + 19.1 * k * Math.sin(a)],
        [35 * Math.cos(a), 1 + 19.1 * Math.sin(a)],
      ],
      p.ink(j % 4 === 0 ? 4 : 1, j % 4 === 0 ? 0.98 : 0.7),
    );
  }
  for (let j = 0; j < 4; j++) {
    const a = (TAU * j) / 4,
      nx = Math.cos(a),
      ny = Math.sin(a);
    p.polygon(
      [
        [nx * 16, 1 + ny * 9.7],
        [-ny * 2, 1 + nx * 2],
        [ny * 2, 1 - nx * 2],
      ],
      p.ink(1, 0.9),
      "glaze",
      0.64,
    );
  }
  p.fleck(-0.3, -13.6, "N", p.ink(4, 1.1));
}

export function findDoor(
  p: FigurePress,
  time: number,
  target: Point,
  swing: number,
) {
  const bearing = Math.atan2((target[1] - 1) / 0.59, target[0]);
  const turn = beat(time, 4.9, 8.5);
  const settle =
    Math.sin(turn * Math.PI * 2.8) * (1 - turn) * turn * (0.6 + 2.3 * swing);
  const read = turn * (1 - beat(time, 16.8, 19.7));
  const a =
    -Math.PI / 2 +
    (bearing + Math.PI / 2) * read +
    settle * (1 - beat(time, 8.5, 9));
  const dx = Math.cos(a),
    dy = Math.sin(a),
    projection = 0.59;
  const onNeedle = (along: number, across: number): Point => [
    along * dx - across * dy,
    1 + projection * (along * dy + across * dx),
  ];
  const pivot = onNeedle(0, 0);
  const heel = onNeedle(-20, 0);
  const counter = onNeedle(-3.5, 0);
  p.polygon(
    [heel, onNeedle(-7, 4.6), pivot, counter],
    p.ink(2, 0.91),
    "glaze",
    0.77,
  );
  p.polygon(
    [heel, onNeedle(-7, -4.6), pivot, counter],
    p.blend(0, 2, 0.22, 0.91),
    "glaze",
    0.7,
  );
  const point = onNeedle(31, 0);
  p.polygon([point, onNeedle(4.7, 6.7), pivot], p.ink(3, 1.05), "glaze", 0.89);
  p.polygon([point, onNeedle(4.7, -6.7), pivot], p.ink(4, 1.18), "glaze", 0.97);
  p.oval(0, 1, 2.45, 1.8, p.ink(2, 0.97), "glaze", 0.78);
  p.fleck(-0.5, 0.5, "o", p.ink(4, 1.08));
}

function releaseRim(frame: FigurePress, time: number, x: number, y: number) {
  const lift = beat(time, 4.1, 6.3) * (1 - beat(time, 16.3, 19.7));
  const wrist = frame.pose(x - lift * 9, y - lift * 7, -0.18 - lift * 0.17);
  wrist.path(
    "M -33 -23 Q -20 -25 -13 -16 L -9 -14 L -14 -8 Q -24 -12 -35 -11 Z",
    wrist.ink(0, 0.9),
    "cloth",
    0.58,
  );
  wrist.path(
    "M -15 -17 Q -10 -16 -7 -14 L 0 -8 Q 5 -4 11 -3 Q 13 -2 12 -.5 Q 9 1 4 -.5 L -4 -4 Q -6 -3 -8 -2 L -16 -8 Z",
    wrist.blend(2, 4, 0.37),
    "skin",
    0.69,
  );
  wrist.trace("M -2 -5 Q 5 -1 11 -1 M -15 -9 L -12 -14", wrist.ink(1, 0.93));
}

export function renderHomeNeedle(scene: Scene) {
  const tall = portrait(scene),
    time = clock(scene);
  const p = FigurePress.frame(scene, tall ? 109 : 162, tall ? 142 : 105, 0, 0);
  const x = tall ? -5 : -23,
    y = tall ? 19 : 9;
  layMap(p, time, tall, scene.value.embroidery / 100);
  const base = p.pose(x, y);
  engraveCompass(base);
  const [hx, hy] = cottagePosition(time, tall);
  findDoor(base, time, [hx - x, hy - y], scene.value.needleSwing / 100);
  releaseRim(p, time, x - 34, y - 11);
}
