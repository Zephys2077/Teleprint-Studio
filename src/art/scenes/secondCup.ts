import { clamp, hash, type Scene } from "../grid";
import { easeBetween } from "./gesture";
import { FigurePress } from "./figurePress";

function stripedLinen(p: FigurePress) {
  const { left, right, top, bottom } = p.bounds();
  const sill = p.blend(0, 1, 0.76),
    wood = p.blend(1, 3, 0.31, 0.72);
  p.polygon(
    [
      [left, top],
      [right, top],
      [right, 138],
      [left, 138],
    ],
    p.blend(0, 1, 0.32),
    "glaze",
    0.29,
  );
  const branch = p.pose(right - 215, Math.min(45, top + 120));
  branch.trace(
    "M 236 -58 Q 132 -7 69 19 Q 25 36 -38 41 M 132 -2 Q 108 -38 67 -52 M 57 23 Q 31 6 -4 -8",
    sill,
  );
  for (const [x, y] of [
    [148, -12],
    [113, -14],
    [71, 18],
    [45, 14],
    [10, 38],
    [-5, 25],
  ]) {
    branch.polygon(
      [
        [x, y],
        [x - 15, y - 2],
        [x - 26, y - 15],
        [x - 12, y - 13],
      ],
      p.blend(1, 3, 0.24),
      "linen",
    );
  }
  for (let x = left + 40; x < right; x += 207) {
    p.stroke(
      [
        [x, top],
        [x, 135],
      ],
      sill,
    );
    p.stroke(
      [
        [x + 5, top],
        [x + 5, 135],
      ],
      p.ink(1),
    );
    for (let n = 0; n < 10; n++) {
      const y = top + (138 - top) * hash(n, Math.floor(x), p.scene.seed);
      p.fleck(x + 30 + 18 * n, y, "'", p.blend(1, 4, 0.25, 0.57));
    }
  }
  p.stroke(
    [
      [left, 136],
      [right, 136],
    ],
    wood,
  );
  const runner = p.ink(1, 0.91);
  p.polygon(
    [
      [left + 68, 232],
      [right + 60, 290],
      [right + 60, bottom + 50],
      [left + 7, bottom + 50],
    ],
    runner,
    "linen",
    0.36,
  );
  p.polygon(
    [
      [355, 264],
      [429, 267],
      [689, Math.min(bottom, 540)],
      [563, Math.min(bottom, 540)],
    ],
    p.blend(1, 3, 0.31),
    "linen",
    0.46,
  );
  for (let x = Math.floor((left - 70) / 26) * 26; x < right + 140; x += 26) {
    const up = 235 + (x - left - 68) * 0.063;
    p.stroke(
      [
        [x, up],
        [x - (bottom - up) * 0.28, bottom],
      ],
      p.blend(0, 3, 0.42, 0.93),
    );
    if (Math.round(x / 26) % 3 === 0)
      p.stroke(
        [
          [x + 4, up + 1],
          [x + 4 - (bottom - up) * 0.28, bottom],
        ],
        p.blend(1, 4, 0.33, 0.95),
      );
  }
  for (let y = 173; y < bottom; y += 51) {
    p.stroke(
      [
        [left, y + 2],
        [left + 44, y],
      ],
      wood,
    );
    p.fleck(right - 13, y, "-", wood);
  }
  const spoon = p.pose(
    Math.max(left + 35, 202),
    Math.min(bottom - 25, 445),
    -0.045,
  );
  spoon.oval(0, -8, 22, 9, p.blend(1, 4, 0.71), "glaze");
  spoon.oval(-2, -9, 16, 5, p.ink(1), "glaze");
  spoon.polygon(
    [
      [15, -4],
      [108, 31],
      [122, 31],
      [129, 37],
      [120, 40],
      [14, 0],
    ],
    p.blend(3, 4, 0.41),
    "glaze",
  );
}

function chinaCup(
  p: FigurePress,
  level: number,
  ripple: number,
  china: number,
  lift = 0,
) {
  const shade = p.ink(1),
    rim = p.ink(4),
    tea = p.blend(2, 3, 0.41);
  p.oval(0, 49, 80, 15, china, "glaze");
  p.oval(0, 46, 68, 8, p.blend(1, 3, 0.59), "glaze");
  if (lift > 0) p = p.pose(13 * lift, -26 * lift, -0.12 * lift);
  p.oval(48, 5, 21, 16, china, "glaze");
  p.oval(49, 5, 12, 9, p.ink(0), "glaze");
  p.path(
    "M -51 -9 Q -49 17 -30 33 L -18 39 L 15 39 Q 42 27 50 -9 Z",
    china,
    "glaze",
  );
  p.oval(0, 36, 19, 5, china);
  p.oval(0, -9, 51, 12, rim);
  p.oval(0, -9, 46, 8, shade);
  p.oval(0, -7 - level * 2, 34 + 11 * level, 3 + 3.5 * level, tea, "glaze");
  for (const x of [-35, -27, 26, 35]) {
    p.stroke(
      [
        [x, 2],
        [x * 0.68, 23],
      ],
      p.blend(1, 3, 0.28),
    );
  }
  if (ripple > 0.02) {
    const rx = 4 + 13 * ripple;
    p.stroke(
      [
        [-rx, -8],
        [0, -6 - ripple],
        [rx, -8],
      ],
      p.blend(3, 4, 0.61),
    );
  }
}

function liftTeapot(p: FigurePress) {
  const pot = p.blend(1, 4, 0.48),
    shade = p.ink(1),
    rim = p.blend(3, 4, 0.63);
  p.trace("M 207 186 C 163 133 119 145 111 178 C 102 212 136 239 197 236", pot);
  p.trace("M 199 183 C 160 151 134 154 129 182 Q 124 207 194 225", rim);
  p.path(
    "M 374 224 Q 421 224 460 181 Q 470 164 501 167 L 505 182 Q 479 188 473 211 Q 457 257 392 280 Z",
    pot,
    "glaze",
  );
  p.trace("M 386 231 Q 437 220 465 180", rim);
  p.path(
    "M 213 180 Q 256 151 319 157 Q 382 164 399 208 C 421 258 395 304 338 319 Q 274 334 217 305 C 176 285 168 230 191 201 Z",
    pot,
    "glaze",
    0.73,
  );
  p.path(
    "M 208 201 Q 234 175 274 177 Q 251 201 247 239 Q 235 274 260 301 Q 200 295 192 250 Q 190 222 208 201 Z",
    p.blend(3, 4, 0.43),
    "glaze",
  );
  p.path(
    "M 246 171 Q 283 135 323 153 L 344 168 Q 295 184 246 171 Z",
    shade,
    "glaze",
  );
  p.trace("M 244 169 Q 282 181 344 167 M 238 311 Q 289 325 344 311", rim);
  p.oval(291, 142, 13, 9, rim);
  for (const [x, y] of [
    [263, 238],
    [291, 218],
    [320, 236],
    [351, 216],
    [304, 260],
    [342, 251],
  ]) {
    p.polygon(
      [
        [x - 11, y + 7],
        [x - 7, y - 2],
        [x + 8, y - 9],
        [x + 5, y],
        [x - 2, y + 6],
      ],
      p.blend(1, 2, 0.62),
      "glaze",
    );
  }
}

function drawSaucer(p: FigurePress, x: number, y: number, reach: number) {
  const hand = p.pose(x, y);
  const skin = p.blend(2, 4, 0.49),
    sleeve = p.blend(0, 2, 0.55);
  hand.polygon(
    [
      [9, 6],
      [38, -3],
      [68, -15],
      [98, -12],
      [110, -2],
      [80, 6],
      [51, 8],
      [29, 17],
      [6, 18],
      [-4, 13],
    ],
    skin,
    "skin",
  );
  hand.polygon(
    [
      [9, 11],
      [17, 9],
      [0, 2],
      [-7, 4],
      [-7, 9],
    ],
    skin,
    "skin",
  );
  hand.stroke(
    [
      [5, 16],
      [21, 13],
      [31, 11],
    ],
    p.ink(2),
  );
  hand.polygon(
    [
      [70, -15],
      [88, -27],
      [180 + reach, -36],
      [190 + reach, 2],
      [99, 6],
      [82, 11],
    ],
    sleeve,
    "linen",
  );
  hand.stroke(
    [
      [80, -19],
      [93, 7],
    ],
    p.ink(3),
  );
}

export function renderSecondCup(s: Scene) {
  const p = FigurePress.frame(s, 760, 483, 466, 248);
  stripedLinen(p);
  const beat = ((s.time % 6) + 6) % 6,
    strength = clamp(s.value.pourStrength / 100);
  const pouring =
    easeBetween(0.2, 1.02, beat) * (1 - easeBetween(2.48, 3.22, beat));
  const tip = easeBetween(0.02, 1.1, beat) - easeBetween(2.57, 3.54, beat);
  const slide = easeBetween(3.25, 4.58, beat) - easeBetween(4.85, 6, beat);
  const reach = easeBetween(2.85, 3.73, beat) - easeBetween(4.55, 5.68, beat);
  const shift = 38 + 82 * clamp(s.value.saucerTravel / 100);
  const rearX = 745 - shift * slide,
    rearY = 270 + 19 * slide;
  chinaCup(p.pose(rearX, rearY, 0, 0, 0, 0.88), 0.34, 0, p.blend(1, 4, 0.58));
  if (reach > 0.001) {
    const off = p.bounds().right + 20;
    const handX = off + (rearX + 65 - off) * reach;
    drawSaucer(p, handX, rearY + 39, off - handX);
  }
  const frontX = 570,
    frontY = 365;
  const full = easeBetween(0.36, 2.85, beat);
  const lift = easeBetween(4.4, 5.2, beat) - easeBetween(5.32, 6, beat);
  // An after-dinner sip lowers the near cup again before the next pour.
  const liquid =
    0.21 +
    (0.42 + 0.27 * strength) * full * (1 - easeBetween(4.72, 5.37, beat));
  if (lift > 0.001) {
    const off = p.bounds().right + 66;
    const x = off + (frontX + 91 - off) * easeBetween(0, 0.43, lift);
    drawSaucer(p, x, frontY + 7 - 33 * lift, off - x);
  }
  chinaCup(
    p.pose(frontX, frontY, 0, 0, 0, 1.27),
    liquid,
    pouring * (0.52 + 0.48 * Math.cos(s.time * 8)),
    p.blend(3, 4, 0.63),
    lift,
  );
  const draining =
    easeBetween(1.02, 2.5, beat) * (1 - easeBetween(2.57, 3.54, beat));
  const pot = p.pose(63, -37, 0.03 + 0.34 * tip + 0.085 * draining, 296, 235);
  const servingHand = pot.pose(114, 188);
  const entry = servingHand.bounds().left - 80;
  const sleeve = p.blend(1, 3, 0.48);
  const skin = p.blend(2, 4, 0.72);
  servingHand.path(
    `M ${entry} -2 Q -103 -11 -58 -12 L -40 -17 L -31 12 Q -72 27 ${entry} 64 Z`,
    sleeve,
    "linen",
  );
  servingHand.path(
    "M -58 -12 L -40 -17 L -32 12 L -48 16 Z",
    p.blend(1, 3, 0.75),
    "linen",
  );
  servingHand.path(
    "M -43 -14 Q -31 -18 -21 -26 Q -12 -33 3 -30 Q 12 -29 16 -22 L 22 -12 Q 24 -6 17 -5 L 5 -12 L -2 -16 Q -6 -10 -1 -4 L 9 5 L 5 15 Q -4 18 -15 12 L -35 9 Z",
    skin,
    "skin",
  );
  liftTeapot(pot);
  servingHand.path(
    "M -4 -20 Q 2 -26 10 -20 L 23 -11 Q 27 -4 20 -3 L 7 -9 L 2 -9 L 16 -1 Q 21 4 16 8 Q 13 10 7 6 L 1 3 L 7 9 Q 11 14 6 17 Q 2 19 -4 13 L -13 4 Z",
    skin,
    "skin",
  );
  servingHand.trace("M 1 -10 Q 8 -8 16 -3 M -3 0 L 7 6", p.ink(2, 0.65));
  const [xx, yy] = pot.point(503, 178);
  const [lipX, lipY] = p.local(xx, yy);
  if (pouring > 0.015) {
    const end = frontY - 11,
      curve = (frontX - lipX) * 0.63;
    const edge = 0.85 + (1.7 + 4 * strength) * pouring;
    const ribbon = (side: number) =>
      Array.from({ length: 17 }, (_, i) => {
        const u = i / 16;
        return [
          lipX +
            (frontX - lipX) * u +
            curve * u * (1 - u) +
            side * edge * (1 - 0.65 * u),
          lipY + (end - lipY) * u ** 1.27,
        ] as const;
      });
    p.polygon([...ribbon(-1), ...ribbon(1).reverse()], p.ink(3, 1.13), "glaze");
    p.stroke(ribbon(0), p.blend(3, 4, 0.4));
  }
  if (pouring > 0.3) p.fleck(frontX, frontY - 10, "~", p.ink(4));
}
