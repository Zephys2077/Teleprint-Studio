import { TAU, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { arc, narrowFrame, transition } from "./gardenPress";

const oakLeaf =
  "M 0 0 Q 10 -9 1 -17 Q -5 -32 9 -28 Q 17 -27 11 -38 Q 10 -54 24 -45 Q 31 -48 25 -60 Q 29 -69 37 -61 Q 39 -77 49 -81 Q 56 -80 50 -60 Q 66 -66 55 -50 Q 50 -44 44 -44 Q 51 -34 40 -29 Q 31 -24 29 -27 Q 24 -26 28 -20 Q 28 -12 15 -13 Z";
const shell =
  "M 380 249 C 374 308 382 397 439 455 C 476 486 513 491 547 504 Q 557 488 607 473 C 669 443 708 342 703 254 Q 565 224 380 249 Z";
const roof =
  "M 348 250 C 361 189 432 151 539 153 C 633 145 700 188 728 242 Q 736 264 701 269 C 598 291 460 290 359 269 Q 345 263 348 250 Z";

function oakSpray(
  p: FigurePress,
  x: number,
  y: number,
  size: number,
  angle: number,
  time: number,
) {
  const leaf = p.pose(
    x,
    y,
    angle + 0.056 * Math.sin(time + x * 0.028),
    0,
    0,
    size,
  );
  leaf.path(oakLeaf, p.ink(1, 0.83), "cloth", 0.53);
  leaf.trace(
    "M 0 0 Q 24 -31 46 -73 M 14 -19 L 5 -23 M 24 -37 L 17 -42 M 31 -49 L 43 -51",
    p.ink(1, 1.05),
  );
}

export function branchAndRain(p: FigurePress, seconds: number, perch: number) {
  const { left, right, top, bottom } = p.bounds();
  const w = right - left,
    h = bottom - top;
  const weight = p.scene.value.rainWeight / 100;
  const count = Math.min(290, Math.ceil(w * h * (0.00012 + 0.00016 * weight)));
  const angle = (seconds * TAU) / 20;
  for (let n = 0; n < count; n++) {
    const distance = hash(n, 14, p.scene.seed);
    const y0 = hash(n, 11, p.scene.seed),
      x0 = hash(n, 12, p.scene.seed);
    const sweep = (y0 + (seconds * (distance > 0.6 ? 3 : 2)) / 20) % 1;
    const x = left + ((x0 + 0.18 * (1 - sweep)) % 1) * w,
      y = top + sweep * h;
    const len = (6 + 13 * distance) * (0.5 + weight);
    p.stroke(
      [
        [x, y],
        [x - len * 0.34, y + len],
      ],
      p.ink(0, 0.25 + 0.36 * distance),
    );
  }
  p.path(
    "M -460 -60 Q 48 9 320 57 Q 456 121 572 86 C 662 63 734 23 862 54 Q 924 74 984 46 Q 953 83 879 73 Q 744 52 620 107 C 493 155 385 115 272 98 Q 110 63 -460 84 Z",
    p.ink(2, 0.76),
    "wood",
    0.58,
  );
  p.trace(
    "M -190 32 C 97 36 382 126 538 106 C 660 101 729 48 818 55",
    p.ink(3, 0.82),
  );
  p.trace(
    "M 588 99 Q 545 120 542 168 M 582 101 Q 539 128 538 167",
    p.ink(3, 0.88),
  );
  for (const [x, y, size, turn] of [
    [99, 67, 0.81, 2.56],
    [157, 80, 1.04, 2.73],
    [212, 85, 1.2, 2.19],
    [250, 90, 0.75, 1.95],
    [679, 77, 0.73, 1.9],
    [727, 62, 1.1, 2.05],
    [810, 59, 0.9, 1.45],
    [880, 69, 0.73, 1.17],
  ]) {
    oakSpray(p, x, y, size, turn, angle);
  }
  p.polygon(
    [
      [perch - 96, 403],
      [perch + 12, 419],
      [perch + 134, 386],
      [right + 92, 335],
      [right + 92, 356],
      [perch + 133, 395],
      [perch + 8, 426],
    ],
    p.ink(2, 0.76),
    "wood",
  );
  p.stroke(
    [
      [perch - 88, 403],
      [perch + 12, 418],
      [perch + 131, 385],
    ],
    p.ink(3, 0.7),
  );
  for (let n = 0; n < 9; n++) {
    const x = left + ((right - left) * n) / 8;
    const y = bottom - 18 - 58 * Math.sin(n * 2.3);
    oakSpray(
      p,
      x,
      y,
      0.78 + 0.27 * hash(n, 4),
      -0.88 + 1.8 * hash(n, 3),
      angle,
    );
    p.stroke(
      [
        [x, y],
        [x + 31, bottom + 70],
      ],
      p.ink(1, 0.45),
    );
  }
}

export function unfoldEaves(p: FigurePress, open: number) {
  p.path(shell, p.blend(2, 3, 0.68, 0.97), "skin", 0.7);
  p.trace(shell, p.ink(3, 1.06));
  p.trace(
    "M 402 287 Q 405 384 455 442 M 424 270 Q 424 388 477 459 M 660 275 Q 650 402 610 451 M 680 277 Q 670 389 635 432",
    p.ink(2, 0.72),
  );
  const iris = 0.11 + 0.89 * open;
  p.oval(543, 367, 77 * iris, 83 * iris, p.ink(4, 0.94), "wood", 0.7);
  p.oval(543, 367, 67 * iris, 74 * iris, p.ink(2, 0.51), "wood", 0.52);
  p.oval(543, 367, 59 * iris, 67 * iris, p.ink(0, 0.19), "glaze", 0.27);
  const lift = (7 + p.scene.value.eaveLift * 0.24) * open;
  const cap = p.pose(0, -lift, -0.022 * open, 370, 248);
  cap.path(roof, p.ink(2, 0.92), "wood", 0.72);
  cap.trace(roof, p.ink(4, 0.95));
  for (const [row, y, rx] of [
    [0, 179, 64],
    [1, 198, 117],
    [2, 217, 150],
    [3, 238, 173],
    [4, 256, 165],
  ]) {
    for (let i = -6; i <= 6; i++) {
      const x = 537 + 27 * i + (row % 2) * 13;
      if (Math.abs(x - 538) > rx) continue;
      cap.stroke(
        [
          [x - 9, y - 4],
          [x - 3, y + 4],
          [x + 4, y + 7],
          [x + 11, y - 2],
        ],
        p.blend(3, 4, 0.23, 0.93),
      );
    }
  }
  const end = 543 + 175 * open;
  p.polygon(
    [
      [500, 438],
      [end, 426],
      [end + 3, 434],
      [506, 448],
    ],
    p.ink(3, 0.95),
    "wood",
    0.58,
  );
  p.stroke(
    [
      [500, 438],
      [end, 426],
    ],
    p.ink(4, 1.02),
  );
}

function wren(
  p: FigurePress,
  x: number,
  y: number,
  scale: number,
  flight: number,
  seconds: number,
  turn: number,
) {
  const wingbeat = Math.sin(seconds * TAU * 2);
  const facing = Math.cos(Math.PI * turn);
  const front = Math.sin(Math.PI * turn);
  const body = p.pose(x, y, -0.13 * flight * facing, 0, 0, scale);
  const b = body.pose(
    0,
    0,
    0,
    0,
    0,
    Math.sign(facing || 1) * Math.max(0.045, Math.abs(facing)),
    1,
  );
  const tail = b.pose(0, 0, 0.09 * Math.sin((seconds * TAU) / 4), 15, -38);
  tail.path(
    "M 0 -49 Q 46 -46 82 -111 Q 89 -87 67 -53 Q 46 -30 16 -24 Z",
    p.ink(2, 1.08),
    "fur",
    0.71,
  );
  tail.trace("M 16 -45 Q 61 -65 82 -111", p.ink(3, 1.12));
  b.path(
    "M -40 -56 C -52 -77 -44 -100 -24 -101 C -1 -106 10 -82 23 -76 C 45 -69 53 -68 63 -76 Q 69 -48 37 -26 C 10 -9 -25 -17 -40 -56 Z",
    p.blend(3, 4, 0.34, 1.14),
    "fur",
    0.74,
  );
  b.path(
    "M -40 -61 Q -34 -74 -17 -75 Q 13 -65 24 -30 Q -13 -24 -28 -44 Z",
    p.blend(3, 4, 0.78, 1.14),
    "fur",
    0.81,
  );
  const wing = b.pose(
    0,
    0,
    0.46 * flight * wingbeat,
    -11,
    -68,
    1,
    1 - 0.22 * flight,
  );
  wing.path(
    "M -13 -69 Q 13 -85 42 -60 Q 57 -54 66 -56 Q 40 -25 14 -40 Q -5 -52 -13 -69 Z",
    p.blend(0, 2, 0.42, 0.86),
    "fur",
    0.66,
  );
  wing.trace("M 4 -66 L 32 -51 M 15 -68 L 46 -54", p.ink(3, 0.88));
  b.path("M -40 -81 L -66 -72 L -39 -72 Z", p.ink(4, 0.92), "glaze", 0.65);
  b.fleck(-32, -86, "o", p.ink(0, 0.23));
  b.fleck(-33, -92, "'", p.ink(4));
  b.trace("M -40 -87 Q -28 -99 -12 -94", p.ink(4, 0.95));
  if (front > 0.03) {
    // The breast keeps its volume as the bird turns through a frontal view.
    body.oval(
      -2 * facing,
      -53,
      29 * front,
      34 * front,
      p.blend(3, 4, 0.51, 1.12),
      "fur",
      0.73,
    );
    body.oval(
      -23 * facing,
      -82,
      20 * front,
      20 * front,
      p.ink(3, 1.05),
      "fur",
      0.7,
    );
    if (front > 0.8)
      for (const side of [-1, 1])
        body.fleck(-23 * facing + side * 11 * front, -86, ".", p.ink(0, 0.6));
    const beak = -23 * facing;
    body.polygon(
      [
        [beak - 4 * front, -81],
        [beak + 4 * front, -81],
        [beak - 8 * facing, -76],
      ],
      p.ink(4, 0.94),
      "glaze",
    );
  }
  for (const foot of [-9, 13]) {
    const side = Math.sign(foot);
    const ankle = foot * facing + side * 10 * front;
    body.stroke(
      [
        [ankle, -22],
        [ankle + facing * 4 * flight, -4 - flight * 8],
        [ankle + facing * (-10 + 11 * flight) + side * 6 * front, -flight * 10],
      ],
      p.ink(3, 1.15),
    );
  }
}

export function shelterWren(p: FigurePress, t: number, perch: number) {
  const hop = transition(7.4, 10, t),
    inside = transition(10.65, 12.45, t);
  const out = transition(15.5, 18.25, t);
  const leap = Math.sin(Math.PI * hop),
    flight = Math.sin(Math.PI * out);
  const hiding = inside * (1 - out);
  const sill = 700;
  const x =
    (perch + (sill - perch) * hop - 161 * inside) * (1 - out) + perch * out;
  const y =
    (416 + 13 * hop - 50 * inside) * (1 - out) +
    416 * out -
    72 * leap -
    103 * flight;
  const size = 1.01 - 0.69 * hiding;
  const turn = transition(13.7, 15.4, t) * (1 - transition(18.45, 19.8, t));
  wren(p, x, y, size, Math.max(leap, flight), t, turn);
  if (hiding > 0.03) {
    const aperture = p.pose(0, 0, 0, 543, 367);
    arc(aperture, 543, 367, 66, 72, 1.0, 2.38, p.ink(3, 0.85), 15);
    const hood = p.pose(0, 0, 0, 487, 376, 1, hiding);
    hood.path(
      "M 483 367 Q 530 382 572 388 L 569 413 Q 529 448 485 393 Z",
      p.ink(0, 0.21),
      "glaze",
      0.29,
    );
  }
  const drip = (t % 2.5) / 2.5;
  p.fleck(361 - 6 * drip, 248 + 154 * drip * drip, "'", p.ink(4, 0.98));
}

export function renderAcornEaves(s: Scene) {
  const tight = narrowFrame(s);
  const p = FigurePress.frame(s, 981 - 403 * tight, 530, 508 + 48 * tight, 277);
  const t = s.time % 20;
  const perch = 841 - 64 * tight;
  branchAndRain(p, t, perch);
  const open = transition(4.9, 8.2, t) * (1 - transition(17.5, 19.8, t));
  unfoldEaves(p, open);
  shelterWren(p, t, perch);
}
