import { clamp, hash, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { easeBetween } from "./gesture";
import type { Point } from "./engraving";

const taper = [
  { foot: [371, 272], top: [365, 191], ink: 1 },
  { foot: [453, 272], top: [458, 169], ink: 0 },
  { foot: [549, 264], top: [542, 148], ink: 2 },
  { foot: [628, 272], top: [636, 195], ink: 3 },
] as const;

function birthdayRoom(p: FigurePress) {
  const { left, right, bottom, top } = p.bounds();
  const edgeY = 418;
  p.polygon(
    [
      [left, edgeY + 7],
      [right, edgeY - 6],
      [right, bottom],
      [left, bottom],
    ],
    p.ink(1, 0.22),
    "wood",
    0.28,
  );
  p.stroke(
    [
      [left, edgeY + 7],
      [220, edgeY + 3],
    ],
    p.ink(0, 0.49),
  );
  p.stroke(
    [
      [783, edgeY - 3],
      [right, edgeY - 6],
    ],
    p.ink(0, 0.41),
  );
  const count = Math.ceil(
    ((right - left) * Math.max(0, bottom - edgeY)) / 3800,
  );
  for (let i = 0; i < count; i++) {
    const x = left + hash(i, 71, p.scene.seed) * (right - left);
    const y = edgeY + hash(i, 15, p.scene.seed) * (bottom - edgeY);
    p.stroke(
      [
        [x, y],
        [x + 8 + hash(i, 27, p.scene.seed) * 39, y - 0.5],
      ],
      p.ink(3, 0.28),
    );
  }
  const cy = Math.min(47, top + 80);
  const line: Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    line.push([left + (right - left) * u, cy + 26 * Math.sin(u * Math.PI)]);
  }
  p.stroke(line, p.ink(0, 0.3));
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.44) / 9,
      x = left + (right - left) * u,
      y = cy + 26 * Math.sin(u * Math.PI);
    const width = Math.min(26, (right - left) / 24);
    const drift = 2.2 * Math.sin((p.scene.time * TAU) / 10 + i * 1.7);
    p.polygon(
      [
        [x - width, y - 1],
        [x + width, y + 1],
        [x + drift, y + 21],
      ],
      p.ink(i % 2 ? 2 : 3, 0.34),
      "linen",
      0.36,
    );
  }
  p.path("M 749 414 L 810 399 L 882 420 L 810 437 Z", p.ink(2, 0.66), "linen");
  p.trace(
    "M 749 414 L 810 399 L 882 420 L 810 437 Z M 770 416 L 810 408 L 861 420",
    p.ink(3, 0.75),
  );
}

function frostLayers(p: FigurePress, flame: number) {
  p.oval(497, 465, 99, 14, p.ink(0, 0.68), "glaze");
  p.path(
    "M 441 423 L 554 423 Q 540 439 542 449 L 554 458 Q 508 469 449 458 L 459 448 Z",
    p.ink(0, 0.94),
    "glaze",
  );
  p.trace("M 456 459 Q 507 469 547 457", p.ink(3, 0.9));
  p.oval(497, 408, 291, 31, p.ink(0, 0.75), "glaze");
  p.oval(497, 400, 290, 28, p.blend(0, 3, 0.34), "glaze");
  p.trace("M 211 401 Q 279 446 523 427 Q 726 426 783 401", p.ink(3, 1.03));
  p.path(
    "M 272 272 Q 493 244 722 272 L 719 378 Q 648 411 498 411 Q 328 411 275 382 Z",
    p.ink(1, 0.99),
    "wood",
    0.61,
  );
  p.path(
    "M 276 330 Q 503 365 720 330 L 719 342 Q 547 379 276 344 Z",
    p.ink(3, 1.05),
    "linen",
  );
  p.path(
    "M 276 343 Q 501 378 719 341 L 719 354 Q 518 389 276 355 Z",
    p.ink(2, 0.62),
    "linen",
  );
  p.trace("M 276 378 Q 503 424 719 378", p.ink(1, 0.78));
  for (let i = 0; i < 59; i++) {
    const x = 281 + hash(i, 5, p.scene.seed) * 427;
    const z = Math.max(0, 1 - ((x - 497) / 224) ** 2);
    const y = 308 + hash(i, 9, p.scene.seed) * 69 + 16 * z;
    if (y > 327 + 20 * z && y < 352 + 20 * z) continue;
    p.fleck(x, y, i % 3 === 0 ? "o" : ".", p.blend(1, 3, 0.23, 0.88));
  }
  p.path(
    "M 272 267 Q 484 208 722 267 L 722 289 Q 711 301 698 301 Q 685 332 678 304 Q 624 314 615 313 Q 610 345 598 333 L 590 315 Q 523 322 469 317 Q 459 334 453 318 L 383 313 Q 379 341 369 338 Q 361 336 355 309 Q 315 307 309 304 Q 300 326 292 301 L 272 294 Z",
    p.blend(3, 4, 0.19, 1.0 + 0.04 * flame),
    "linen",
    0.78,
  );
  p.oval(
    497,
    271,
    225,
    35,
    p.blend(3, 4, 0.27, 1.02 + 0.05 * flame),
    "glaze",
    0.75,
  );
  p.trace(
    "M 290 271 Q 317 247 433 247 M 603 296 Q 675 291 700 275 M 311 286 Q 351 298 400 298",
    p.ink(1, 0.79),
  );
}

function setCandles(p: FigurePress, flame: number) {
  for (const candle of taper) {
    const [x, y] = candle.foot,
      [tx, ty] = candle.top;
    p.polygon(
      [
        [x - 7, y],
        [x + 7, y],
        [tx + 7, ty],
        [tx - 6, ty],
      ],
      p.ink(candle.ink, 1.12),
      "glaze",
      0.72,
    );
    for (let j = 1; j < 4; j++) {
      const t = j / 4,
        mx = tx + (x - tx) * t,
        my = ty + (y - ty) * t;
      p.stroke(
        [
          [mx - 5, my + 3],
          [mx + 5, my - 2],
        ],
        p.ink(4, 1.02),
      );
    }
    p.stroke(
      [
        [tx, ty],
        [tx - 1, ty - 9],
      ],
      p.blend(0, 3, 0.65),
    );
  }
  if (flame > 0.05) {
    const width = 18 + 11 * flame;
    p.stroke(
      [
        [548 - width, 282],
        [549, 284],
        [548 + width, 280],
      ],
      p.ink(4, 1.03 + 0.1 * flame),
    );
  }
}

function wickSmoke(
  p: FigurePress,
  x: number,
  y: number,
  age: number,
  height: number,
  curl: number,
  strength: number,
) {
  if (height < 3 || strength < 0.05) return;
  const trail: Point[] = [];
  for (let i = 0; i <= 19; i++) {
    const t = i / 19;
    const offset = curl * t * (0.38 + Math.sin(t * 5.7 - age * 2.1) * 0.69);
    const point = [x + offset + t * t * curl * 0.29, y - t * height] as const;
    trail.push(point);
    if (i % 3 === 2 || i === 19) {
      p.stroke(
        trail,
        p.blend(0, 3, 0.48, (1.15 - 0.47 * t) * Math.sqrt(strength)),
      );
      trail.splice(0, trail.length - 1);
    }
  }
}

function makeAWish(p: FigurePress, phase: number, flame: number) {
  const { time, value } = p.scene;
  const gust =
    easeBetween(8.2, 10.85, phase) * (1 - easeBetween(11.4, 12.8, phase));
  const flicker =
    Math.sin(time * TAU * 0.8) + 0.37 * Math.sin(time * TAU * 1.6);
  const wickX = 541,
    wickY = 138;
  if (flame > 0.01) {
    const h = (47 + 4 * flicker) * (1 - 0.59 * gust) * flame;
    const lean = (2.4 * flicker + gust * (12 + value.lean * 0.44)) * flame;
    const tipX = wickX + lean,
      tipY = wickY - h;
    p.polygon(
      [
        [wickX, wickY],
        [wickX - 8 * flame, wickY - 6 * flame],
        [wickX - 10 * flame + 0.2 * lean, wickY - 0.46 * h],
        [tipX - 4, tipY + 8 * flame],
        [tipX, tipY],
        [tipX + 4, tipY + 0.22 * h],
        [wickX + 11 * flame + 0.3 * lean, wickY - 0.4 * h],
        [wickX + 7 * flame, wickY - 4],
      ],
      p.blend(1, 4, 0.45, 1.2),
      "glaze",
      0.91,
    );
    p.polygon(
      [
        [wickX, wickY],
        [wickX - 4, wickY - 6 * flame],
        [wickX + 0.35 * lean, wickY - h * 0.59],
        [wickX + 5, wickY - 6 * flame],
      ],
      p.ink(4, 1.2),
      "glaze",
      0.93,
    );
    p.fleck(wickX, wickY - 3, "*", p.ink(4, 1.18));
  }
  const smoke =
    easeBetween(11.05, 11.8, phase) * (1 - easeBetween(16.2, 18.4, phase));
  const height = (46 + value.curl * 0.35) * easeBetween(11.05, 13.2, phase);
  wickSmoke(p, wickX, wickY, phase - 11, height, 11 + 0.51 * value.curl, smoke);
  const lastWick = clamp(
    1 - easeBetween(9.8, 13.5, phase) + easeBetween(18, 20, phase),
  );
  wickSmoke(
    p,
    457,
    159,
    phase,
    24 + 5 * Math.sin((time * TAU) / 5),
    9 + value.curl * 0.13,
    lastWick * 0.61,
  );
}

export function renderBirthdayWish(s: Scene) {
  const p = FigurePress.frame(s, 600, 463, 494, 264);
  const phase = s.time % 20;
  const flame =
    1 - easeBetween(10.51, 11, phase) + easeBetween(18.5, 19.7, phase);
  birthdayRoom(p);
  frostLayers(p, flame);
  setCandles(p, flame);
  makeAWish(p, phase, flame);
}
