import { TAU, hash, type Scene } from "../grid";
import type { Point } from "./engraving";
import { FigurePress } from "./figurePress";
import { beat, clock, portrait, rim } from "./spellDesk";

export function writeAddress(p: FigurePress, time: number) {
  const { left, right, top, bottom } = p.bounds();
  const edge = (x: number) => 30 - 0.065 * x;
  p.polygon(
    [
      [left, edge(left)],
      [right, edge(right)],
      [right, bottom],
      [left, bottom],
    ],
    p.ink(1, 0.38),
    "wood",
    0.42,
  );
  p.stroke(
    [
      [left, edge(left)],
      [right, edge(right)],
    ],
    p.ink(1, 0.69),
  );
  for (let y = 42; y < bottom + 18; y += 12) {
    for (let x = Math.floor(left / 66) * 66; x < right; x += 66) {
      const k = hash(x, y, p.scene.seed);
      p.stroke(
        [
          [x + 8, y + 3 * k],
          [x + 24, y + 2 * k],
          [x + 41 + k * 13, y - 2],
        ],
        p.ink(1, 0.51),
      );
    }
  }
  for (let x = Math.floor(left / 27) * 27; x < right; x += 27) {
    const y = Math.max(top + 5, -62) + Math.cos(x * 0.04) * 3;
    p.stroke(
      [
        [x, -1],
        [x, y + 6],
        [x + 5, y + 1],
        [x + 11, y - 2],
      ],
      p.ink(0, 0.45),
    );
    const k = hash(x, 9, p.scene.seed);
    p.fleck(
      x + 15,
      y + 8 + k * 13,
      k > 0.7 ? "+" : ".",
      p.ink(3, 0.49 + 0.14 * Math.cos((time * TAU) / 20 + k * TAU)),
    );
  }

  const tall = portrait(p.scene);
  const letter = p.pose(tall ? -8 : 13, tall ? 6 : 0);
  const breeze =
    Math.sin((time * TAU) / 20) * 0.25 +
    Math.sin((time - 11) * 4) *
      beat(time, 11, 12) *
      (1 - beat(time, 12, 14)) *
      1.4;
  letter.polygon(
    [
      [-25, 36],
      [9, 28],
      [37, 33 + breeze],
      [2, 45],
    ],
    letter.ink(4, 0.84),
    "linen",
    0.68,
  );
  letter.stroke(
    [
      [-25, 36],
      [3, 38],
      [9, 28],
    ],
    letter.ink(1, 0.99),
  );
  letter.stroke(
    [
      [2, 45],
      [7, 38],
      [37, 33 + breeze],
    ],
    letter.ink(1, 0.83),
  );
  letter.oval(4, 38, 3.1, 1.7, letter.ink(1, 1.1), "glaze", 0.85);
  const bottle = p.pose(tall ? -29 : -64, tall ? 45 : 36);
  bottle.path(
    "M -8 2 L -6 -5 L -2 -7 L -2 -10 L 4 -10 L 4 -7 L 8 -5 L 10 1 L 8 5 L -5 7 Z",
    bottle.ink(0, 0.9),
    "glaze",
  );
  bottle.trace(
    "M -8 2 L -6 -5 L -2 -7 M 4 -7 L 8 -5 L 10 1 L 8 5",
    bottle.ink(3, 0.82),
  );
  rim(bottle, 1, -10, 3.4, 1.15, bottle.ink(4, 0.86));
  bottle.stroke(
    [
      [14, 8],
      [38, 1],
    ],
    bottle.ink(1, 0.94),
  );
  bottle.polygon(
    [
      [36, 1],
      [42, -3],
      [40, 0],
      [36, 2],
    ],
    bottle.ink(4, 0.91),
    "glaze",
  );
}

function paperPoint(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function foldLetter(
  p: FigurePress,
  fold: number,
  wingbeat: number,
  blue: number,
) {
  const near: Point = [32, -37 + wingbeat * 10];
  const back: Point = [-40, -23 - wingbeat * 7];
  const at = (flat: Point, bird: Point) => paperPoint(flat, bird, fold);
  const hinge = at([1, 3], [-3, 1.9]),
    throat = at([10, -4], [24, -4]);
  const tail = at([-29, 10], [-59, 14]),
    fork = at([-22, 11], [-48, 27]);
  const aft = at([-24, 0], [-24, 7]);
  const farWing = at([-22, -8], back),
    nearWing = at([26, -13], near);
  const elbow = at([5, -8], [7, -20 + wingbeat * 3]);
  const farElbow = at([-8, -8], [-22, -16 - wingbeat * 2]);
  const head = at([24, -7], [31, -11]);
  const crown = at([27, -7], [40, -10.2]);
  const jaw = at([28, -5], [37, -4.6]);
  const breast = at([19, 7], [16, 4.4]);
  const page = [
    at([-30, -3], [-26, 7]),
    at([16, -13.5], [16, -4]),
    at([30, 0.5], [24, -1]),
    at([-16, 12.5], [-16, 11]),
  ];
  p.polygon(page, p.blend(4, 3, 0.5 * fold), "linen", 0.74);
  p.stroke([...page, page[0]], p.blend(1, 3, 0.73 * fold));
  p.polygon(
    [hinge, farWing, farElbow, at([-10, 0], [-8, -6])],
    p.blend(4, 2, 0.66 * fold),
    "linen",
    0.73,
  );
  p.polygon(
    [hinge, farWing, aft],
    p.blend(4, 2, 0.85 * fold, 0.88),
    "linen",
    0.54,
  );
  p.stroke([aft, farWing, farElbow], p.ink(3, 1.06));
  p.polygon(
    [
      tail,
      at([-27, 4], [-36, 6]),
      at([-27, 2], [-40, 2]),
      aft,
      hinge,
      throat,
      breast,
      at([-10, 10], [-13, 13]),
      fork,
      at([-21, 9], [-34, 12]),
    ],
    p.blend(4, 2, 0.76 * fold),
    "linen",
    0.7,
  );
  p.polygon(
    [aft, throat, head, crown, jaw, breast, at([-12, 9], [-21, 14])],
    p.blend(4, 3, 0.45 * fold),
    "linen",
    0.85,
  );
  p.stroke([aft, throat, head], p.ink(3, 0.88));
  p.polygon(
    [
      hinge,
      elbow,
      nearWing,
      at([23, 0], [24, -15 + wingbeat * 4]),
      at([6, 8], [6, 3]),
    ],
    p.blend(4, 2, 0.79 * fold),
    "linen",
    0.77,
  );
  p.polygon(
    [hinge, elbow, nearWing, at([11, -2], [22, -19 + wingbeat * 4])],
    p.ink(3, 1.1),
    "linen",
    0.84,
  );
  p.stroke([hinge, elbow, nearWing], p.ink(4, 1.06));

  const stroke = [
    at([-13, 2], [8, -10]),
    at([-8, 0], [13, -13 - wingbeat * 0.2]),
    at([-7, 0.5], [15, -13.2]),
    at([-4, 0], [16, -15]),
    at([0, -1], [18, -15.5]),
    at([6, -3], [22, -21 + wingbeat * 3]),
  ];
  p.stroke(stroke, p.blend(0, 2, blue, 0.46 + blue * 0.42));
  if (fold > 0.22) {
    const bill = at([29, -7], [47, -8.5]);
    p.polygon(
      [
        at([20, -5], [24, -5]),
        at([23, -9], [29, -12]),
        at([25, -9], [33, -13.3]),
        at([27, -7], [37.8, -12.5]),
        crown,
        at([25, -5], [35.5, -7.1]),
        at([22, -4], [31, -6.1]),
      ],
      p.blend(0, 2, 0.3, 0.73),
      "glaze",
      0.66,
    );
    p.polygon([crown, bill, jaw], p.ink(4, 0.97), "glaze", 0.82);
    p.stroke([crown, bill], p.ink(4, 0.99));
    p.fleck(...at([23, -6], [35, -10.3]), "o", p.ink(4, 1.1));
  }
}

export function liftSwallow(p: FigurePress, time: number, tall: boolean) {
  const pace = p.scene.value.foldPace / 100,
    blue = p.scene.value.inkBlue / 100;
  const folding = beat(time, 5.0 - 2.2 * pace, 8);
  const away = beat(time, 9.5, 16.3);
  const scale = 1 - away;
  const wingbeat = Math.sin((time - 8) * (2.7 + pace)) * beat(time, 7.9, 9.0);
  const x = (tall ? -5 : 1) + away * (tall ? 34 : 102);
  const y =
    (tall ? 10 : 12) - folding * (tall ? 20 : 15) - away * (tall ? 66 : 53);
  if (scale > 0.004) {
    const paper = p.pose(
      x,
      y,
      -0.1 - folding * 0.03 + away * 0.42,
      0,
      0,
      scale,
    );
    foldLetter(paper, folding, wingbeat, blue);
  }
  const next = beat(time, 14.8, 19.8);
  if (next > 0) {
    const fresh = p.pose(
      (tall ? -5 : 1) + (next - 1) * 9,
      tall ? 10 : 12,
      -0.1,
      0,
      0,
      next,
    );
    foldLetter(fresh, 0, 0, blue);
  }
}

export function renderInkSwallow(scene: Scene) {
  const tall = portrait(scene);
  const p = FigurePress.frame(
    scene,
    tall ? 121 : 168,
    tall ? 151 : 105,
    0,
    tall ? -1 : 0,
  );
  const time = clock(scene);
  writeAddress(p, time);
  liftSwallow(p, time, tall);
}
