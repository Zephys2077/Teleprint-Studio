import { TAU, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { bendJoint } from "./limbPose";
import type { Point } from "./engraving";
import { arc, narrowFrame, panel, snowfall, transition } from "./gardenPress";

export function layRoofline(
  p: FigurePress,
  tower: FigurePress,
  seconds: number,
) {
  const { left, right, top, bottom } = p.bounds();
  const moon = p.pose(65, 77);
  moon.oval(0, 0, 41, 41, p.ink(4, 0.97), "glaze", 0.83);
  moon.oval(15, -9, 39, 39, p.ink(0, 0.2), "glaze", 0.25);
  for (let i = 0; i < 23; i++) {
    const x = left + hash(i, 18, p.scene.seed) * (right - left),
      y = top + hash(i, 19, p.scene.seed) * (312 - top);
    p.fleck(
      x,
      y,
      i % 7 === 0 ? "+" : ".",
      p.ink(4, 0.47 + 0.13 * Math.cos((seconds * TAU) / 5 + i)),
    );
  }
  for (let i = Math.floor(left / 119) - 1; i <= Math.ceil(right / 119); i++) {
    const x = i * 119,
      y = 335 + 61 * hash(i, 79, p.scene.seed);
    p.polygon(
      [
        [x - 7, y + 35],
        [x + 49, y - 17],
        [x + 125, y + 36],
        [x + 118, bottom + 100],
        [x, bottom + 100],
      ],
      p.ink(0, 0.56),
      "wood",
      0.48,
    );
    p.stroke(
      [
        [x - 7, y + 36],
        [x + 48, y - 18],
        [x + 125, y + 35],
      ],
      p.blend(0, 4, 0.42, 0.87),
    );
    panel(p, x + 42, y + 75, 9, 17, p.blend(2, 3, 0.6, 0.82), "glaze");
  }
  panel(tower, 126, 138, 272, 800, p.ink(0, 0.83), "wood", 0.58);
  for (const x of [134, 150, 375, 392])
    tower.stroke(
      [
        [x, 145],
        [x, 860],
      ],
      p.blend(0, 4, 0.31, 0.89),
    );
  tower.path(
    "M 102 148 L 194 96 L 256 26 L 278 56 L 322 97 L 419 148 Z",
    p.blend(0, 4, 0.4),
    "wood",
  );
  tower.path(
    "M 124 130 L 252 47 L 269 57 L 219 128 Z",
    p.blend(0, 4, 0.67),
    "snow",
  );
  tower.trace(
    "M 103 146 L 195 96 L 256 26 L 278 56 L 321 96 L 419 146",
    p.ink(4, 0.97),
  );
  for (let j = 0; j < 5; j++) {
    const y = 428 + j * 82;
    tower.stroke(
      [
        [127, y],
        [397, y],
      ],
      p.blend(0, 4, 0.32),
    );
    for (let x = 155 + (j % 2) * 28; x < 392; x += 55)
      tower.stroke(
        [
          [x, y + 6],
          [x - 2, y + 74],
        ],
        p.ink(0, 0.57),
      );
  }
}

function hand(
  p: FigurePress,
  angle: number,
  reach: number,
  width: number,
  ink: number,
) {
  const pen = p.pose(263, 288, angle);
  pen.polygon(
    [
      [0, reach * 0.16],
      [-width, -reach * 0.36],
      [0, -reach],
      [width, -reach * 0.36],
    ],
    ink,
    "wood",
    0.82,
  );
  pen.stroke(
    [
      [0, reach * 0.12],
      [0, -reach],
    ],
    ink,
  );
}

export function setClock(p: FigurePress, t: number) {
  const amount = p.scene.value.borrowedTime / 100;
  const arrive = 9.1 - 1.75 * amount,
    depart = 12.8 + 1.65 * amount;
  const wedge =
    transition(5.8, arrive, t) *
    (1 - transition(depart + 0.22, depart + 2.1, t));
  p.oval(263, 288, 127, 127, p.blend(2, 4, 0.66), "wood", 0.69);
  p.oval(263, 288, 120, 120, p.ink(0, 0.53), "glaze", 0.52);
  arc(p, 263, 288, 112, 112, 0, TAU, p.ink(0, 1.13), 64);
  const stay = -0.19;
  const angle =
    t < arrive
      ? -4.95 + (4.95 + stay) * transition(0, arrive, t)
      : stay + (TAU - 4.95 - stay) * transition(depart, 20, t);
  const arcSize = wedge * (0.26 + amount * 0.25);
  const sector: Point[] = [[263, 288]];
  for (let j = 0; j <= 15; j++) {
    const a = -arcSize * (1 - j / 15);
    sector.push([263 + 107 * Math.sin(a), 288 - 107 * Math.cos(a)]);
  }
  if (wedge > 0.001) {
    p.polygon(sector, p.ink(1, 1.05), "glaze", 0.82);
    p.stroke([sector[0], sector[1]], p.blend(1, 4, 0.55));
    for (let i = 0; i < 4; i++) {
      const a = -arcSize * (0.18 + i * 0.17),
        r = 47 + i * 13;
      p.fleck(
        263 + r * Math.sin(a),
        288 - r * Math.cos(a),
        ".",
        p.ink(4, wedge),
      );
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = (i * TAU) / 60;
    const strong = i % 5 === 0;
    const r = strong ? 91 : 102;
    p.stroke(
      [
        [263 + 107 * Math.sin(a), 288 - 107 * Math.cos(a)],
        [263 + r * Math.sin(a), 288 - r * Math.cos(a)],
      ],
      p.ink(strong ? 4 : 0, strong ? 0.9 : 0.99),
    );
  }
  p.trace(
    "M 257 200 L 261 207 L 257 215 M 262 200 L 257 206 L 263 215 M 267 200 L 267 215 M 272 200 L 272 215",
    p.ink(4, 0.89),
  );
  hand(p, -0.65, 71, 4, p.blend(3, 4, 0.5));
  hand(p, angle, 96, 3, p.ink(4, 1.13));
  p.oval(263, 288, 7, 7, p.ink(3, 1.09), "glaze", 0.82);
}

function lamplitAttic(p: FigurePress, warmth: number, t: number) {
  p.path(
    "M 414 338 L 645 179 L 705 178 L 1000 32 L 1340 -130 L 1340 952 L 430 952 Z",
    p.blend(0, 2, 0.47, 0.77),
    "wood",
    0.5,
  );
  p.trace("M 410 337 L 645 180 L 707 178 L 1320 -127", p.blend(0, 4, 0.72));
  p.path(
    "M 488 383 L 722 202 L 951 351 L 951 534 L 488 534 Z",
    p.blend(2, 3, 0.48),
    "wood",
    0.64,
  );
  p.path(
    "M 506 384 L 723 226 L 933 357 L 933 514 L 506 514 Z",
    p.blend(2, 3, 0.65, warmth),
    "glaze",
    0.6,
  );
  p.trace("M 482 383 L 722 201 L 953 351", p.ink(4, 0.95));
  const breathe = 1.0 + 0.006 * Math.sin((t * TAU) / 5);
  const adult = p.pose(
    0,
    0,
    0.012 * Math.sin((t * TAU) / 10),
    616,
    480,
    1,
    breathe,
  );
  adult.path(
    "M 540 510 Q 551 441 614 411 Q 653 397 669 343 L 704 343 L 695 392 L 724 433 L 748 510 Z",
    p.blend(0, 1, 0.23, 0.92),
    "cloth",
    0.66,
  );
  adult.oval(632, 311, 27, 26, p.blend(0, 2, 0.47, 0.62), "fur", 0.63);
  adult.path(
    "M 622 344 Q 608 304 642 289 C 680 268 716 285 719 312 Q 719 357 690 376 Q 647 386 622 344 Z",
    p.blend(0, 2, 0.45, 0.63),
    "fur",
    0.68,
  );
  adult.path(
    "M 648 328 Q 657 296 682 300 Q 701 301 708 329 Q 717 338 723 346 Q 718 350 710 350 Q 706 380 687 374 Q 658 361 648 328 Z",
    p.blend(3, 4, 0.64, warmth),
    "skin",
    0.77,
  );
  adult.trace("M 688 330 Q 694 336 701 333", p.ink(2, 0.65));
  const child = p.pose(0, 0, -0.019 * Math.sin((t * TAU) / 5), 791, 488);
  child.path(
    "M 732 511 Q 737 439 777 403 Q 824 401 860 445 Q 878 469 892 511 Z",
    p.blend(1, 2, 0.25, 0.92),
    "cloth",
  );
  child.oval(798, 384, 41, 39, p.ink(2, 0.68), "fur", 0.7);
  child.path(
    "M 760 375 Q 787 361 808 383 Q 827 399 820 416 Q 805 435 783 422 Q 769 417 768 407 L 752 396 L 760 387 Z",
    p.blend(3, 4, 0.57, warmth),
    "skin",
    0.76,
  );
  child.trace("M 760 390 Q 766 393 771 393", p.ink(2, 0.69));
  p.trace("M 494 516 L 947 516 M 490 528 L 955 528", p.ink(4, 0.94));
}

export function turnLastPage(p: FigurePress, t: number) {
  const warmth = 0.75 + (0.4 * p.scene.value.windowWarmth) / 100;
  const closer = transition(13.5, 16.15, t) * (1 - transition(17.2, 19.65, t));
  const turn = transition(10.1, 13.48, t);
  const book = p.pose(0, 0, -0.04 * closer, 723, 488);
  for (const side of [-1, 1]) {
    const leaf = book.pose(
      0,
      0,
      -side * 0.23 * closer,
      723,
      489,
      1 - 0.9 * closer,
      1,
    );
    leaf.path(
      side < 0
        ? "M 614 414 Q 663 414 722 449 L 723 499 L 632 468 Z"
        : "M 722 449 Q 775 417 844 426 L 818 477 L 723 499 Z",
      p.ink(2, 0.99),
      "wood",
      0.67,
    );
    const x = side < 0 ? 615 : 842;
    leaf.polygon(
      [
        [723, 450],
        [x, side < 0 ? 416 : 426],
        [x - side * 23, 468],
        [723, 491],
      ],
      p.ink(4, warmth),
      "linen",
      0.77,
    );
    for (let i = 0; i < 3; i++) {
      leaf.stroke(
        [
          [723 + side * 15, 451 + i * 9],
          [723 + side * (75 - i * 8), 433 + i * 9],
        ],
        p.blend(2, 3, 0.56, 0.85),
      );
    }
  }
  if (turn > 0 && turn < 1) {
    const theta = Math.PI * turn,
      cos = Math.cos(theta),
      sin = Math.sin(theta);
    const upper: Point = [723 + 115 * cos, 425 - 59 * sin];
    const lower: Point = [723 + 91 * cos, 472 - 38 * sin];
    book.polygon(
      [[723, 450], upper, lower, [723, 490]],
      p.blend(3, 4, 0.6 + 0.27 * sin, warmth),
      "linen",
      0.83,
    );
    book.stroke([[723, 450], upper, lower, [723, 490]], p.ink(4, 1.14));
  }
  const skin = p.blend(3, 4, 0.39, warmth);
  const under = p.pose(633 + 76 * closer, 461 + 17 * closer);
  const support = p.pose(594 + 29 * closer, 486);
  support.polygon(
    [
      [0, 0],
      [-10, -9],
      [21 + 47 * closer, -32 + 17 * closer],
      [36 + 47 * closer, -18 + 17 * closer],
      [12, 3],
    ],
    p.blend(0, 1, 0.42),
    "cloth",
  );
  under.path(
    "M -15 -10 Q -9 -15 -3 -10 L 7 -13 Q 11 -13 9 -9 L 4 -5 L 14 -4 Q 18 -1 12 3 L 1 8 L -12 5 Z",
    skin,
    "skin",
  );

  // The child leads the page just past its spine and lets its weight finish the turn.
  const guide = Math.min(turn, 0.57) * Math.PI;
  const hold = transition(8.9, 10.1, t) * (1 - transition(12.0, 12.85, t));
  const tipX = 805 + (723 + 73 * Math.cos(guide) - 805) * hold;
  const tipY = 477 + (479 - 27 * Math.sin(guide) - 477) * hold;
  const wristX = tipX + 8,
    wristY = tipY + 4;
  const elbow = bendJoint(825, 434, wristX, wristY, 55, 58, -1);
  const sleeve = p.blend(1, 2, 0.39, 0.91);
  p.pose(825, 434, elbow.angle).path(
    "M -8 -7 Q 0 -13 10 -10 L 53 -8 Q 62 -5 58 5 L 49 10 L 3 11 Z",
    sleeve,
    "cloth",
  );
  p.pose(elbow.x, elbow.y, elbow.nextAngle).path(
    "M -6 -7 L 53 -6 L 58 -4 L 57 6 L 3 9 Q -7 8 -6 -7 Z",
    sleeve,
    "cloth",
  );
  const fingers = p.pose(tipX, tipY, -0.17 * hold);
  fingers.path(
    "M 14 -2 Q 6 -5 3 -4 L -1 -6 Q -5 -6 -4 -3 L 0 0 L -5 1 Q -7 4 -3 5 L 4 5 L 9 9 L 15 7 Z",
    p.blend(3, 4, 0.56, warmth),
    "skin",
  );
}

export function renderBorrowedHour(s: Scene) {
  const n = narrowFrame(s),
    t = s.time % 20;
  const p = FigurePress.frame(
    s,
    991 - 402 * n,
    548 + 131 * n,
    506,
    279 + 54 * n,
  );
  const tower = p.pose(102 * n, -87 * n, 0, 262, 288, 1 - 0.08 * n);
  const attic = p.pose(-142 * n, 104 * n, 0, 731, 408, 1 - 0.18 * n);
  layRoofline(p, tower, t);
  setClock(tower, t);
  snowfall(p, t);
  lamplitAttic(attic, 0.75 + (0.4 * s.value.windowWarmth) / 100, t);
  turnLastPage(attic, t);
}
