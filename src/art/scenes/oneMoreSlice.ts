import { TAU, hash, type Scene } from "../grid";
import type { Point } from "./engraving";
import { FigurePress } from "./figurePress";
import { beat, clock, portrait, rim } from "./spellDesk";

export function warmOven(p: FigurePress, time: number, tall: boolean) {
  const { left, right, top, bottom } = p.bounds();
  const oven = p.pose(tall ? -6 : -19, tall ? -17 : -5);
  oven.path(
    "M -65 27 C -67 -12 -45 -43 -7 -46 C 29 -50 57 -26 58 19 L 54 25 Z",
    oven.ink(0, 0.52),
    "wood",
    0.49,
  );
  oven.path(
    "M -58 24 C -56 -8 -39 -37 -7 -40 C 23 -43 47 -22 49 18 Z",
    oven.ink(1, 0.36),
    "glaze",
    0.4,
  );
  oven.trace(
    "M -59 24 C -57 -8 -37 -37 -7 -40 C 22 -43 46 -21 49 18",
    oven.ink(2, 0.72),
  );
  for (let i = 0; i < 14; i++) {
    const a = Math.PI + (i * Math.PI) / 13,
      x = -3 + 60 * Math.cos(a),
      y = 23 + 68 * Math.sin(a);
    oven.stroke(
      [
        [x, y],
        [x - 5 * Math.cos(a), y - 5.5 * Math.sin(a)],
      ],
      oven.ink(0, 0.92),
    );
  }
  for (const [i, x] of [-48, -36, -27, 36, 43].entries()) {
    const flame =
      5.3 +
      2.2 * Math.sin((time * TAU * 4) / 20 + i * 2) +
      1.1 * Math.cos((time * TAU * 7) / 20 + i * 1.7);
    oven.polygon(
      [
        [x - 2.6, 18],
        [x - 2.1, 14],
        [x, 14 - flame],
        [x + 1.3, 12],
        [x + 3.2, 15],
        [x + 2.7, 18],
      ],
      oven.ink(2, 1.0),
      "glaze",
      0.8,
    );
    oven.fleck(x, 16, "^", oven.ink(3, 1.12));
  }
  const counter = tall ? 13 : 15;
  const shelf = (x: number) => counter - x * 0.049;
  p.polygon(
    [
      [left, shelf(left)],
      [right, shelf(right)],
      [right, bottom],
      [left, bottom],
    ],
    p.ink(2, 0.45),
    "wood",
    0.52,
  );
  p.stroke(
    [
      [left, shelf(left)],
      [right, shelf(right)],
    ],
    p.ink(2, 0.83),
  );
  for (let y = counter + 9; y < bottom + 12; y += 10) {
    for (let x = Math.floor(left / 57) * 57; x < right; x += 57) {
      const k = hash(x, y, p.scene.seed) * 5;
      p.stroke(
        [
          [x + k, y + 2],
          [x + 16 + k, y + 0.4],
          [x + 30 + k, y + 1.2],
        ],
        p.ink(2, 0.61),
      );
    }
  }
  const cloth = p.pose(tall ? -1 : -6, tall ? 0 : 6);
  cloth.path(
    "M -53 15 L -20 9 L 19 17 L 28 28 L -2 52 L -48 48 L -56 34 Z",
    cloth.ink(1, 0.88),
    "linen",
    0.58,
  );
  for (let j = 0; j < 6; j++) {
    const x = -47 + j * 10;
    const lower = j < 4 ? 47 : 46 - (j - 3) * 6;
    cloth.stroke(
      [
        [x, 20],
        [x + 6.5, lower],
      ],
      cloth.ink(3, 0.6),
    );
  }
  for (let j = 0; j < 5; j++) {
    const y = 22 + j * 6;
    cloth.stroke(
      [
        [-51 + j * 0.7, y],
        [j < 3 ? 21 : 13 - (j - 3) * 12, y - 9],
      ],
      cloth.ink(1, 1.23),
    );
  }
  cloth.path(
    "M -52 22 L 8 9 L 34 17 L 35 21 L -25 35 L -50 29 Z",
    cloth.ink(2, 0.86),
    "wood",
    0.67,
  );
  cloth.trace(
    "M -52 22 L -25 30 L 34 17 M -25 30 L -25 35",
    cloth.ink(3, 0.95),
  );
  if (top < -62) {
    oven.stroke(
      [
        [-54, -51],
        [51, -54],
      ],
      oven.ink(0, 0.37),
    );
    oven.stroke(
      [
        [-45, -57],
        [-14, -60],
        [18, -61],
      ],
      oven.ink(0, 0.32),
    );
  }
}

function swirl(
  p: FigurePress,
  rx: number,
  ry: number,
  length: number,
  ink: number,
) {
  const pts: Point[] = [];
  const samples = Math.max(2, Math.ceil(100 * length));
  for (let i = 0; i <= samples; i++) {
    const t = (length * i) / samples,
      a = t * TAU * 1.87 - 0.9;
    pts.push([rx * t * Math.cos(a), ry * t * Math.sin(a)]);
  }
  p.stroke(pts, ink);
}

function cutFace(
  p: FigurePress,
  rx: number,
  ry: number,
  turn: number,
  crust: number,
) {
  p.oval(0, 0, rx, ry, crust, "wood", 0.74);
  p.oval(0.3, -0.1, rx * 0.85, ry * 0.91, p.ink(4, 0.93), "linen", 0.76);
  rim(p, 0, 0, rx, ry, p.ink(3, 1.05), -Math.PI * 0.94, -0.1);
  swirl(p, rx * 0.71, ry * 0.78, turn, p.blend(1, 2, 0.57, 0.75));
  for (let n = 0; n < 10; n++) {
    const a = (TAU * n) / 10 + 0.17;
    p.fleck(rx * 0.76 * Math.cos(a), ry * 0.82 * Math.sin(a), ".", crust);
  }
}

export function windCrust(
  p: FigurePress,
  time: number,
  spiral: number,
  crust: number,
) {
  const baked = p.blend(2, 3, 0.51 - crust * 0.47);
  p.path(
    "M -49 11 C -51 2 -45 -11 -36 -15 C -24 -20 0 -24 11 -22 C 22 -21 28 -11 27 1 C 29 11 24 19 16 20 C -5 25 -33 28 -42 22 Q -49 18 -49 11 Z",
    baked,
    "wood",
    0.72,
  );
  p.path(
    "M -48 8 C -46 -4 -38 -12 -30 -15 C -20 -18 -3 -21 8 -20 Q 1 -15 -1 -8 C -17 -11 -36 -4 -48 8 Z",
    p.blend(2, 3, 0.68),
    "glaze",
    0.77,
  );
  for (let j = 0; j < 4; j++) {
    const line = p.pose(-42 + j * 10, -2 - j * 1.9);
    line.trace("M 0 4 Q .5 -1 4.7 -6.3", p.ink(2, 0.69));
    line.trace("M 1 3 Q 2 -2 5.9 -6.6", p.ink(4, 0.95));
  }
  const newTurn = beat(time, 5.4, 9.35) * (1 - beat(time, 15, 19));
  cutFace(
    p.pose(16, -1),
    11.8,
    19.7,
    0.48 + (0.34 + 0.18 * spiral) * newTurn,
    baked,
  );
  for (let i = 0; i < 3; i++) {
    const puff = (time / 5 + i * 0.33) % 1,
      alpha = Math.sin(Math.PI * puff);
    const x = -28 + i * 10;
    const steam = p.pose(x + Math.sin(puff * TAU + i) * 1.5, -18 - puff * 10);
    steam.trace(
      "M 0 1 Q 2.1 -1.2 .8 -3.2 Q -.8 -4.9 .6 -6.3",
      p.ink(4, 0.15 + 0.63 * alpha),
    );
  }
}

function guestPlate(p: FigurePress, strength: number) {
  p.oval(0, 1.5, 23.5, 7.8, p.ink(0, 0.77), "glaze", 0.52);
  p.oval(0, 0, 23.8, 7.5, p.ink(4, 0.94), "glaze", 0.82);
  rim(p, 0, 0, 22.2, 6.4, p.ink(0, 0.86));
  rim(p, 0, 0, 17.8, 4.2, p.ink(2, 0.82));
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 11;
    p.fleck(20.6 * Math.cos(a), 5.4 * Math.sin(a), "'", p.ink(0, 0.87));
  }
  if (strength > 0) {
    const hand = p.pose(
      22 + (1 - strength) * Math.max(19, p.bounds().right - 17),
      1,
    );
    hand.path(
      "M 24 -4 L 12 -5 Q 9 -5 6 -3 L .5 -2 Q -1.8 -1 .6 .1 L 8 -.1 Q 5 2 2 2.6 Q 1 4.4 4.7 4.4 L 11 3.8 L 17 2.1 L 24 2 Z",
      p.blend(2, 4, 0.47),
      "skin",
    );
    hand.path("M 16 -6 L 27 -7 L 30 3 L 18 4 Z", p.ink(0, 0.9), "cloth");
  }
}

export function tipSlice(
  p: FigurePress,
  time: number,
  tall: boolean,
  spiral: number,
  crust: number,
) {
  const plateX = tall ? 21 : 54,
    plateY = tall ? 42 : 30;
  const take = beat(time, 13.8, 17.1),
    replace = beat(time, 17.2, 19.8);
  const exit = Math.max(90, p.bounds().right - plateX + 34);
  const shifted = time < 17.15 ? take : 1 - replace;
  const plate = p.pose(
    plateX + exit * shifted,
    plateY + Math.sin(Math.PI * shifted) * 1.4,
  );
  const grasp = beat(time, 12.1, 13.8) * (1 - beat(time, 16.8, 17.1));
  guestPlate(plate, grasp);
  const peel = beat(time, 7.7, 9.5),
    landing = beat(time, 9.5, 11.95);
  const travel = 0.46 * peel + 0.54 * landing;
  if (time >= 7.7 && time < 17.15 && peel > 0.004) {
    const dx = 16 + (plateX - 16) * travel + take * exit;
    const dy =
      -1 +
      (plateY + 1) * travel -
      10.3 * Math.sin(Math.PI * travel) -
      1.4 * landing;
    const slice = p.pose(
      dx,
      dy,
      (0.12 + spiral * 0.19) * Math.sin(travel * Math.PI),
    );
    const rx = (1 - landing) * (11.8 - 0.9 * peel) + landing * 16,
      ry = (1 - landing) * (19.7 - 1.7 * peel) + landing * 3.9;
    const growingTurn = 0.48 + (0.34 + 0.18 * spiral) * beat(time, 5.4, 9.35);
    cutFace(
      slice,
      rx,
      ry,
      growingTurn * (1 - landing) + (0.83 + 0.17 * spiral) * landing,
      p.blend(2, 3, 0.51 - 0.47 * crust),
    );
    if (landing > 0.23 && landing < 0.99) {
      for (let j = 0; j < 3; j++) {
        const k = beat(time, 10 + j * 0.24, 11.9 + j * 0.1);
        p.fleck(dx - 7 + j * 3, dy + ry + 5 * k, ".", p.ink(3, 0.93));
      }
    }
  }
}

function breadKnife(p: FigurePress, time: number) {
  const touch = beat(time, 3.9, 7.2) * (1 - beat(time, 8.9, 11.4));
  const knife = p.pose(
    -40 + touch * 43,
    -21 + (1 - touch) * 4,
    -0.35 + touch * 0.24,
  );
  knife.path(
    "M -17 -.5 L -5 -1.3 L 12 .2 Q 12.8 1.6 10 2.0 L -10 2 Z",
    knife.ink(0, 1.07),
    "glaze",
    0.65,
  );
  knife.stroke(
    [
      [-8, 2],
      [10, 2],
    ],
    knife.ink(4, 0.86),
  );
  knife.path(
    "M -26 -1 L -10 -1.3 L -9.5 2.2 L -25 2.8 Q -27 2 -26 -1 Z",
    knife.ink(1, 0.96),
    "wood",
    0.64,
  );
  knife.fleck(-22, 0.5, ".", knife.ink(3, 1.05));
}

export function renderOneMoreSlice(scene: Scene) {
  const time = clock(scene),
    tall = portrait(scene);
  const p = FigurePress.frame(scene, tall ? 123 : 174, tall ? 148 : 104, 0, 2);
  const food = p.pose(tall ? 1 : -8, tall ? -9 : 1);
  const spiral = scene.value.spiralTurn / 100,
    crust = scene.value.crustColor / 100;
  warmOven(p, time, tall);
  windCrust(food, time, spiral, crust);
  tipSlice(food, time, tall, spiral, crust);
  breadKnife(food, time);
}
