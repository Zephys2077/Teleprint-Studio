import { hash, TAU, type Scene } from "../grid";
import { easeBetween } from "./gesture";
import { FigurePress } from "./figurePress";

function harbourMorning(p: FigurePress, tide: number) {
  const { left, right, top, bottom } = p.bounds();
  const { seed, time, value } = p.scene;
  const coast = Array.from({ length: 72 }, (_, i) => {
    const x = left + ((right - left) * i) / 71;
    return [
      x,
      213 -
        29 * Math.sin(x * 0.006 + 0.4) ** 2 -
        23 * Math.sin(x * 0.012 - 0.6) ** 4,
    ] as const;
  });
  p.polygon(
    [...coast, [right, 233], [left, 233]],
    p.ink(0, 0.29),
    "snow",
    0.28,
  );
  p.stroke(coast, p.ink(1, 0.45));
  for (let i = 0; i < 6; i++) {
    const x = left + (right - left) * hash(i, 1, seed);
    const y = top + (160 - top) * hash(i, 8, seed);
    const wing = 3 + 2 * Math.sin((time * TAU) / 4 + i);
    p.stroke(
      [
        [x - 8, y - wing],
        [x, y],
        [x + 6, y - wing],
      ],
      p.ink(3, 0.49),
    );
  }
  const motion = value.water / 100;
  const count = Math.ceil(((right - left) * Math.max(0, bottom - 232)) / 1400);
  for (let i = 0; i < count; i++) {
    const y = 234 + hash(i, 3, seed) * (bottom - 234);
    const initial = left + (right - left) * hash(i, 10, seed);
    const crest = Math.sin(tide + initial * 0.012 + y * 0.05);
    const x = initial + crest * (3 + motion * 9);
    const reach = (6 + hash(i, 7, seed) * 31) * (0.7 + motion * 0.55);
    const pigment = p.ink(1, 0.16 + 0.29 * (crest * 0.5 + 0.5));
    p.stroke(
      [
        [x, y],
        [x + reach, y + 1.4 * crest],
      ],
      pigment,
    );
  }
}

function markLanding(p: FigurePress, narrow: number) {
  const { left } = p.bounds();
  const yAt = (x: number) => 330 + (237 - x) * 0.226;
  for (let x = 233; x > left - 30; x -= 85) {
    const y = yAt(x);
    p.polygon(
      [
        [x - 6, y],
        [x + 7, y],
        [x + 5, y + 79],
        [x - 5, y + 84],
      ],
      p.ink(2, 0.61),
      "wood",
    );
    p.stroke(
      [
        [x - 4, y + 12],
        [x - 5, y + 72],
      ],
      p.ink(2, 0.95),
    );
  }
  p.polygon(
    [
      [left, yAt(left)],
      [237, 330],
      [265, 337],
      [left, yAt(left) + 19],
    ],
    p.ink(2, 0.92),
    "wood",
  );
  p.stroke(
    [
      [left, yAt(left)],
      [237, 330],
      [265, 337],
    ],
    p.ink(4, 0.93),
  );
  for (let x = 232; x > left; x -= 26)
    p.stroke(
      [
        [x, yAt(x) + 0.3],
        [x + 17, yAt(x) + 5],
      ],
      p.ink(0, 0.7),
    );
  const bike = p.pose(88 * narrow, -20 * narrow);
  for (const [x, y] of [
    [60, 345],
    [143, 326],
  ]) {
    const rim = Array.from(
      { length: 33 },
      (_, i) =>
        [
          x + 21 * Math.cos((TAU * i) / 32),
          y + 24 * Math.sin((TAU * i) / 32),
        ] as const,
    );
    bike.stroke(rim, bike.ink(3, 0.92));
    bike.stroke(
      [
        [x - 15, y - 15],
        [x + 14, y + 16],
      ],
      bike.ink(0, 0.7),
    );
    bike.stroke(
      [
        [x - 14, y + 16],
        [x + 13, y - 17],
      ],
      bike.ink(0, 0.65),
    );
  }
  bike.trace(
    "M 60 345 L 81 306 L 100 334 L 60 345 L 115 304 L 143 326 M 100 334 L 119 293 L 131 291 M 82 307 L 76 295 M 68 297 L 87 293",
    bike.ink(2, 1.23),
  );
  bike.path(
    "M 172 340 L 174 305 L 168 301 L 171 291 L 188 289 L 194 298 L 187 306 L 188 335 Z",
    bike.ink(2, 1.04),
    "wood",
  );
}

function glazeCabin(p: FigurePress) {
  p.path(
    "M 251 285 Q 542 308 870 265 Q 851 313 795 339 Q 753 357 688 358 L 352 353 Q 278 345 251 313 Z",
    p.ink(1, 0.95),
    "glaze",
  );
  p.path(
    "M 252 286 Q 507 302 866 269 Q 860 283 850 290 Q 542 329 261 309 Z",
    p.ink(3, 1.07),
    "glaze",
  );
  p.trace(
    "M 273 316 Q 530 341 837 301 M 298 337 Q 491 363 705 349",
    p.ink(1, 1.29),
  );
  p.path(
    "M 279 286 L 287 254 L 344 244 L 358 221 L 715 216 L 760 233 L 796 276 Q 551 299 279 286 Z",
    p.ink(3, 1.1),
    "glaze",
  );
  p.path(
    "M 345 255 L 357 228 L 711 223 L 747 237 L 750 250 Z",
    p.ink(0, 0.61),
    "glaze",
    0.35,
  );
  for (let x = 366; x <= 719; x += 34) {
    const y = 227 - (x - 366) * 0.014;
    p.stroke(
      [
        [x, y],
        [x - 3, y + 26],
      ],
      p.ink(3, 1.11),
    );
  }
  p.path(
    "M 495 222 L 500 185 L 548 176 L 652 178 L 684 208 L 680 220 Z",
    p.ink(3, 1.11),
    "glaze",
  );
  p.path("M 513 188 L 558 182 L 563 208 L 513 211 Z", p.ink(0, 0.88), "glaze");
  p.path("M 573 183 L 626 184 L 634 206 L 574 208 Z", p.ink(4, 1.14), "glaze");
  p.path("M 638 185 L 650 185 L 672 206 L 647 206 Z", p.ink(1, 0.95), "glaze");
  p.trace(
    "M 486 183 L 549 171 L 650 173 L 670 180 M 537 173 L 537 136",
    p.ink(4, 0.95),
  );
  const flag = 5 * Math.sin((p.scene.time * TAU) / 4);
  p.polygon(
    [
      [538, 138],
      [559, 138 + flag],
      [573, 144],
      [554, 150 + flag],
      [538, 147],
    ],
    p.ink(2, 1.19),
    "linen",
  );
  p.path("M 390 222 L 397 174 L 427 173 L 419 222 Z", p.ink(2, 0.98), "glaze");
  p.path("M 395 181 L 396 168 L 429 168 L 426 181 Z", p.ink(0, 0.83));
  p.trace(
    "M 754 260 L 832 247 M 765 258 L 765 274 M 785 254 L 786 271 M 807 251 L 808 269 M 830 248 L 830 266",
    p.ink(3, 0.97),
  );
  p.path(
    "M 279 278 L 309 276 L 306 302 L 278 301 Z",
    p.ink(0, 0.42),
    "wood",
    0.27,
  );
}

function lowerRamp(p: FigurePress, ship: FigurePress, lowered: number) {
  const [x, y] = p.local(...ship.point(290, 293));
  const length = Math.hypot(53, 37);
  const angle = -0.96 + (Math.atan2(37, 53) + 0.96) * lowered;
  const tipX = x - Math.cos(angle) * length;
  const tipY = y + Math.sin(angle) * length;
  p.polygon(
    [
      [x, y],
      [x + 13, y + 3],
      [tipX + 13, tipY + 3],
      [tipX, tipY],
    ],
    p.ink(2, 1.2),
    "wood",
  );
  p.stroke(
    [
      [x, y - 2],
      [tipX, tipY - 2],
    ],
    p.ink(4, 1.07),
  );
}

export function renderFirstFerry(s: Scene) {
  const viewRatio = (s.grid.cols * s.grid.dx) / (s.grid.rows * s.grid.dy);
  const narrow = 1 - easeBetween(0.7, 1.35, viewRatio);
  const p = FigurePress.frame(
    s,
    919 - narrow * 379,
    490,
    460 - narrow * 95,
    278,
  );
  const phase = s.time % 20;
  const rest =
    easeBetween(0.5, 7.8, phase) * (1 - easeBetween(15, 19.5, phase));
  const travel =
    (1 - rest) * (30 + s.value.approach * 0.9) * (1 - 0.41 * narrow);
  const tide = (s.time * TAU) / 5;
  const bob = (1 - rest) * Math.sin(tide) * (0.6 + s.value.water * 0.027);
  const ship = p.pose(
    travel,
    bob,
    0,
    290,
    293,
    1 - 0.46 * narrow,
    1 - 0.22 * narrow,
  );
  harbourMorning(p, tide);
  for (let i = 0; i < 26; i++) {
    const [wx, wy] = p.local(
      ...ship.point(360 + hash(i, 9, s.seed) * 400, 369),
    );
    const level = hash(i, 21, s.seed);
    const y = wy + level * 74;
    const x = wx + Math.sin(tide + y * 0.13) * s.value.water * 0.15;
    p.stroke(
      [
        [x, y],
        [x + 8 + (1 - level) * 21, y],
      ],
      p.blend(1, 4, 1 - level, 0.28 + 0.36 * (1 - level)),
    );
  }
  glazeCabin(ship);
  markLanding(p, narrow);
  lowerRamp(
    p,
    ship,
    easeBetween(7.8, 10, phase) * (1 - easeBetween(13.3, 15, phase)),
  );
}
