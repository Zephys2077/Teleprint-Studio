import { clamp, hash, type Scene } from "../grid";
import { easeBetween } from "./gesture";
import { FigurePress } from "./figurePress";

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const trackOrigin = 632,
  nearHindFoot = 478,
  stanceOffset = 0.24;
function strideDistance(values: Record<string, number>) {
  return (
    85 +
    65 *
      clamp(
        (Number.isFinite(values.strideLength) ? values.strideLength : 54) / 100,
      )
  );
}

export function foxPrintCycle(
  values: Record<string, number>,
): readonly [number, number] {
  return [
    (trackOrigin - nearHindFoot) / strideDistance(values) - stanceOffset,
    1,
  ];
}

function snowHedge(
  p: FigurePress,
  time: number,
  travel: number,
  stride: number,
) {
  const { left, right, top, bottom } = p.bounds(),
    skyline = p.blend(0, 1, 0.67);
  const drift = p.blend(1, 4, 0.41),
    snow = p.blend(1, 4, 0.59),
    twig = p.ink(1, 0.92);
  const horizon = (x: number) =>
    207 +
    13 * Math.sin(x * 0.009 + Math.sin((time * Math.PI) / 6) * 0.11) +
    9 * Math.cos(x * 0.017);
  const shore = (y: number) =>
    Array.from({ length: 35 }, (_, n) => {
      const x = left + ((right - left) * n) / 34;
      return [x, horizon(x) + y] as const;
    });
  p.polygon([...shore(-47), ...shore(25).reverse()], skyline, "snow", 0.38);
  // The tree belt wraps at the same distance as twelve strides of the tracking camera.
  const treeWidth = stride * 0.44,
    pan = travel * 0.44;
  for (
    let n = Math.floor((left + pan) / treeWidth) - 1;
    n < (right + pan) / treeWidth + 1;
    n++
  ) {
    const k = wrap(n, 12),
      r = hash(k, 3, p.scene.seed);
    const x = n * treeWidth - pan + 12 * r,
      y = horizon(x) - 60,
      height = 42 + 55 * r;
    p.stroke(
      [
        [x, y + 28],
        [x - 1, y - height],
      ],
      p.ink(1, 0.8),
    );
    for (let j = 1; j < 5; j++) {
      const half = j * 3.4 * (0.8 + r * 0.3),
        at = y - height + j * height * 0.21;
      p.polygon(
        [
          [x, at - 22],
          [x - half, at + 8],
          [x, at + 3],
          [x + half, at + 8],
        ],
        p.blend(0, 1, 0.84),
        "fur",
        0.43,
      );
    }
  }
  p.polygon([...shore(24), ...shore(108).reverse()], drift, "snow", 0.49);
  p.stroke(shore(27), p.blend(1, 4, 0.68));
  p.polygon(
    [...shore(107), [right, bottom], [left, bottom]],
    snow,
    "snow",
    0.51,
  );
  const yFork = top + Math.min(100, (224 - top) * 0.34);
  const ash = p.pose(left, 0);
  ash.polygon(
    [
      [-36, 266],
      [-4, 222],
      [12, 170],
      [5, yFork],
      [17, top],
      [23, top],
      [13, yFork],
      [22, 163],
      [7, 225],
      [-21, 271],
    ],
    p.blend(0, 1, 0.9),
    "wood",
  );
  ash.stroke(
    [
      [10, yFork],
      [61, yFork - 17],
      [113, yFork - 13],
      [153, yFork - 34],
    ],
    p.blend(1, 4, 0.39),
  );
  ash.stroke(
    [
      [58, yFork - 19],
      [70, yFork - 46],
      [91, yFork - 60],
    ],
    twig,
  );
  ash.stroke(
    [
      [107, yFork - 15],
      [122, yFork + 3],
      [139, yFork + 11],
    ],
    twig,
  );
  for (
    let n = Math.floor((left + travel) / stride) - 1;
    n < (right + travel) / stride + 1;
    n++
  ) {
    const k = wrap(n, 12),
      x = n * stride - travel,
      noise = hash(k, 39, p.scene.seed);
    if (k % 3 === 0 || k % 4 === 0) {
      const y = 200 + 67 * noise;
      for (let j = 0; j < 8; j++) {
        const lean = (hash(k, j + 11, p.scene.seed) - 0.5) * 105;
        const tall = 47 + 103 * hash(k, j + 21, p.scene.seed);
        const tip = x + lean;
        p.stroke(
          [
            [x + 9 * j, y + 13],
            [x + lean * 0.5, y - tall * 0.44],
            [tip, y - tall],
          ],
          twig,
        );
        p.stroke(
          [
            [x + lean * 0.45, y - tall * 0.42],
            [tip + 14, y - tall * 0.73],
            [tip + 19, y - tall * 0.91],
          ],
          twig,
        );
        if (j % 2 === 0) p.fleck(tip, y - tall, "o", p.blend(1, 2, 0.52));
      }
    }
    if (k % 4 === 1) {
      const y = bottom + 4,
        tall = 52 + noise * 64;
      p.stroke(
        [
          [x + 20, y],
          [x + 16, y - tall * 0.5],
          [x + 23, y - tall],
        ],
        p.ink(1, 0.92),
      );
      p.stroke(
        [
          [x + 17, y - tall * 0.44],
          [x + 5, y - tall * 0.58],
          [x - 3, y - tall * 0.66],
        ],
        twig,
      );
      p.oval(x + 23, y - tall, 4, 8, twig, "fur");
      p.fleck(x + 23, y - tall - 8, "'", p.ink(4, 0.9));
    }
    for (let j = 0; j < 7; j++) {
      const px = x + stride * hash(k, j + 18, p.scene.seed),
        py = 331 + hash(k, j + 26, p.scene.seed) * Math.max(80, bottom - 330);
      p.stroke(
        [
          [px, py],
          [px + 4 + 7 * noise, py - 2],
        ],
        p.blend(1, 4, 0.7),
      );
    }
  }
  // A few airborne crystals are most visible against the dark belt and open sky.
  for (let i = 0; i < 34; i++) {
    const px =
      left +
      wrap(
        hash(i, 12, p.scene.seed) * (right - left) +
          10 * Math.sin((time * Math.PI) / 6 + i),
        right - left,
      );
    const py =
      top +
      wrap(
        (hash(i, 17, p.scene.seed) + time / 12) * Math.max(30, 292 - top),
        Math.max(30, 292 - top),
      );
    p.fleck(px, py, i % 7 === 0 ? "'" : ".", p.blend(1, 4, 0.28, 0.78));
  }
}

function registeredPrint(
  p: FigurePress,
  x: number,
  y: number,
  weight: number,
  softness: number,
  far: boolean,
) {
  const size = (far ? 0.71 : 1) * (0.83 + 0.26 * softness);
  const hollow = p.blend(0, 1, 0.66),
    lip = p.blend(3, 4, 0.74, 0.99);
  const w = (9 + 3.4 * weight) * size;
  p.oval(x, y + 1, w + 2, 3.7 * size + weight, lip, "snow", 0.55);
  p.oval(x, y - 1, w, 3.2 * size + weight * 0.7, hollow, "snow", 0.44);
  for (const [forward, side] of [
    [6, -3.5],
    [11, -1.25],
    [11, 1.25],
    [6, 3.5],
  ])
    p.fleck(x + forward * size, y + side * size, "'", p.ink(1, 0.92));
  if (weight > 0.13) {
    p.fleck(x - w - 2 - 3 * weight, y + 2.5, "'", lip);
    p.fleck(x + w * 0.9 + 3 * weight, y + 3 + weight, ".", p.ink(4));
  }
}

function paw(
  p: FigurePress,
  travel: number,
  stride: number,
  x: number,
  origin: number,
  ground: number,
) {
  const beat = (travel + x - origin) / stride + stanceOffset,
    n = Math.floor(beat),
    phase = beat - n;
  const swing = easeBetween(0.54, 1, phase),
    lift = phase < 0.54 ? 0 : Math.sin((Math.PI * (phase - 0.54)) / 0.46);
  const footX = origin + (n + swing) * stride - travel;
  return {
    x: footX,
    y: ground + snowSlope(p) * (632 - footX) - 23 * lift,
    phase,
  };
}

function snowSlope(p: FigurePress) {
  const g = p.scene.grid;
  return 0.018 + 0.067 * clamp(1 - (g.cols * g.dx) / (g.rows * g.dy));
}

function stepLeg(
  p: FigurePress,
  hip: number,
  y: number,
  foot: ReturnType<typeof paw>,
  hind: boolean,
  far: boolean,
) {
  const russet = far ? p.blend(1, 2, 0.46) : p.ink(2, 1.06),
    black = p.blend(0, 1, far ? 0.73 : 0.34);
  const fx = foot.x,
    fy = foot.y;
  const airborne =
    foot.phase <= 0.54 ? 0 : Math.sin((Math.PI * (foot.phase - 0.54)) / 0.46);
  const knee =
    hip + (hind ? 17 + 6 * airborne : -10 - 5 * airborne) + (fx - hip) * 0.17;
  const hock = hind ? fx - 14 - 5 * airborne : fx + 4;
  p.polygon(
    [
      [hip - 18, y - 6],
      [hip + 14, y - 7],
      [knee + 11, y + 27],
      [hock + 6, fy - 24],
      [fx + 4, fy - 8],
      [fx + 14, fy - 4],
      [fx + 13, fy + 2],
      [fx - 8, fy + 2],
      [hock - 9, fy - 24],
      [knee - 11, y + 29],
      [hip - 20, y + 13],
    ],
    russet,
    "fur",
  );
  p.polygon(
    [
      [hock - 9, fy - 25],
      [hock + 6, fy - 25],
      [fx + 4, fy - 8],
      [fx + 14, fy - 4],
      [fx + 13, fy + 2],
      [fx - 8, fy + 2],
    ],
    black,
    "fur",
  );
  const rim = far ? p.blend(1, 3, 0.48) : p.blend(3, 4, 0.37);
  p.stroke(
    [
      [hock + 3, fy - 24],
      [fx + 2, fy - 7],
      [fx + 9, fy - 4],
    ],
    rim,
  );
  if (!far) {
    p.oval(fx + 4, fy - 2, 11, 4.2, p.blend(0, 2, 0.55), "fur", 0.63);
    p.stroke(
      [
        [fx + 1, fy - 5],
        [fx + 7, fy - 6],
        [fx + 13, fy - 3],
      ],
      rim,
    );
  }
  p.stroke(
    [
      [fx - 4, fy + 1],
      [fx + 4, fy + 2],
      [fx + 11, fy],
    ],
    p.blend(0, 1, 0.85),
  );
  if (foot.phase <= 0.54) {
    p.stroke(
      [
        [fx - 8, fy + 4],
        [fx + 7, fy + 4],
        [fx + 13, fy + 2],
      ],
      p.blend(1, 4, far ? 0.38 : 0.56),
    );
  }
}

function crossHedgerow(
  p: FigurePress,
  time: number,
  travel: number,
  stride: number,
) {
  const b = Math.sin(time * Math.PI * 2),
    fox = p.pose(0, 3 * b);
  const rust = p.ink(2),
    guard = p.blend(2, 3, 0.52),
    white = p.ink(4),
    umber = p.blend(0, 1, 0.65);
  const nearFront = paw(p, travel, stride, 626, trackOrigin, 417),
    nearHind = paw(p, travel, stride, nearHindFoot, trackOrigin, 417);
  const farFront = paw(p, travel, stride, 638, 632 + stride * 0.47, 403),
    farHind = paw(p, travel, stride, 491, 632 + stride * 0.47, 403);
  const tail = fox.pose(
    0,
    0,
    0.055 * Math.sin(time * Math.PI * 2 - 0.64) +
      0.04 * Math.sin((time * Math.PI) / 3),
    471,
    304,
  );
  tail.path(
    "M 477 288 C 426 280 393 304 347 330 C 303 357 259 350 212 336 Q 243 385 316 381 Q 368 387 418 355 Q 456 342 494 326 Z",
    rust,
    "fur",
  );
  tail.path(
    "M 210 335 Q 252 354 295 350 Q 273 361 291 364 L 276 369 L 304 379 Q 242 381 210 335 Z",
    white,
    "fur",
  );
  stepLeg(p, 497, 315 + 3 * b, farHind, true, true);
  stepLeg(p, 633, 311 + 3 * b, farFront, false, true);
  fox.path(
    "M 442 301 Q 462 261 520 250 Q 563 244 612 256 Q 641 258 673 232 L 707 237 Q 711 269 689 292 Q 677 309 650 318 Q 604 336 550 329 Q 503 330 481 346 L 457 339 Q 441 326 442 301 Z",
    guard,
    "fur",
    0.73,
  );
  fox.path(
    "M 457 296 Q 477 261 528 254 Q 578 247 611 259 Q 564 253 544 262 Q 504 260 480 279 Z",
    p.blend(2, 3, 0.78),
    "fur",
  );
  fox.path(
    "M 485 326 Q 519 314 560 320 Q 608 325 642 305 Q 625 326 585 329 L 544 327 L 507 333 L 479 343 Z",
    p.blend(1, 2, 0.52),
    "fur",
    0.48,
  );
  stepLeg(p, 476, 315 + 3 * b, nearHind, true, false);
  stepLeg(p, 642, 312 + 3 * b, nearFront, false, false);
  const head = fox.pose(
    0,
    0,
    0.045 * Math.sin((time * Math.PI) / 3) - 0.02 * b,
    683,
    277,
  );
  head.path(
    "M 669 230 Q 684 220 692 198 L 690 167 L 710 175 L 728 203 L 748 185 L 761 171 L 760 216 Q 778 235 790 246 L 827 258 L 819 269 L 782 275 Q 765 296 741 297 L 705 311 L 672 326 L 652 321 Q 677 286 674 271 Z",
    guard,
    "fur",
    0.72,
  );
  head.path(
    "M 697 175 L 707 185 L 723 206 L 705 210 Z M 754 181 L 755 216 L 739 212 Z",
    umber,
    "fur",
  );
  head.path(
    "M 692 276 Q 710 269 724 265 L 748 269 L 767 261 L 791 269 L 816 262 Q 789 277 776 281 Q 755 300 733 301 L 699 322 L 666 327 Z",
    white,
    "fur",
  );
  head.path(
    "M 818 255 Q 832 252 829 259 L 819 269 L 813 264 Z",
    p.ink(0),
    "skin",
  );
  head.oval(768, 242, 6, 4, p.ink(0));
  head.trace(
    "M 747 234 Q 755 231 768 233 M 786 263 Q 801 266 816 262",
    p.blend(0, 2, 0.6),
  );
  head.fleck(771, 240, "'", white);
}

export function renderFoxTracks(s: Scene) {
  const time = wrap(s.time, 12),
    stride = strideDistance(s.value),
    softness = clamp(s.value.snowSoftness / 100);
  const travel = stride * time,
    drift = 31 * Math.sin((time * Math.PI) / 6 - 0.6);
  const p = FigurePress.frame(s, 745, 505, 524 - drift, 265);
  snowHedge(p, time, travel, stride);
  const bounds = p.bounds();
  for (const far of [true, false]) {
    const origin = far ? trackOrigin + stride * 0.47 : trackOrigin,
      trackY = far ? 403 : 417;
    const front = far ? 638 : 626,
      rear = far ? 491 : nearHindFoot;
    const first = Math.ceil((bounds.left + travel - origin - 20) / stride);
    const last = Math.floor((travel + front - origin) / stride + stanceOffset);
    for (let i = first; i <= last; i++) {
      const age = (travel + rear - origin) / stride + stanceOffset - i;
      const settled = easeBetween(-0.01, 0.32, age);
      registeredPrint(
        p,
        origin + i * stride - travel,
        trackY + snowSlope(p) * (632 - origin - i * stride + travel),
        settled,
        softness,
        far,
      );
    }
  }
  crossHedgerow(p, time, travel, stride);
}
