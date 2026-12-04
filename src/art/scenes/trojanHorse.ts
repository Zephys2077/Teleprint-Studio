import { clamp, hash, light, mix, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import type { Point } from "./engraving";

const outline: Point[] = [
  [295, 266],
  [285, 242],
  [288, 216],
  [301, 191],
  [331, 173],
  [367, 165],
  [409, 165],
  [448, 172],
  [480, 168],
  [511, 148],
  [532, 119],
  [555, 94],
  [582, 78],
  [608, 66],
  [616, 45],
  [630, 61],
  [632, 77],
  [647, 55],
  [652, 72],
  [648, 94],
  [656, 108],
  [665, 122],
  [683, 142],
  [691, 153],
  [686, 164],
  [673, 171],
  [655, 168],
  [632, 154],
  [620, 143],
  [610, 145],
  [603, 164],
  [599, 187],
  [593, 209],
  [581, 227],
  [562, 244],
  [536, 252],
  [509, 260],
  [476, 265],
  [428, 259],
  [394, 251],
  [366, 247],
  [342, 258],
];

function distanceFromJoint(x: number, time: number) {
  const travelled = (time - 9.5) * 14;
  return x - 546 + travelled - 168 * Math.round((x - 546 + travelled) / 168);
}

export function crossJoint(scene: Scene, x: number) {
  const distance = distanceFromJoint(x, scene.time);
  const height = 3 + scene.value.jointHeight * 0.095;
  return height * Math.exp(-((distance / 13) ** 2));
}

export function paveStreet(scene: Scene, p: FigurePress) {
  const bounds = p.bounds(),
    travelled = (scene.time - 9.5) * 14;
  const shift = (travelled * 0.12) % 310;
  const first = Math.floor((bounds.left + shift) / 310) - 1;
  for (let bay = first; bay < (bounds.right + shift) / 310 + 1; bay++) {
    const x = bay * 310 - shift;
    p.polygon(
      [
        [x, 312],
        [x + 310, 312],
        [x + 310, 409],
        [x, 409],
      ],
      p.ink(0, 0.23),
      "linen",
      0.2,
    );
    p.stroke(
      [
        [x, 312],
        [x + 310, 312],
      ],
      p.ink(0, 0.56),
    );
    for (let row = 0; row < 4; row++) {
      const y = 324 + row * 22;
      p.stroke(
        [
          [x, y],
          [x + 310, y],
        ],
        p.ink(0, 0.38),
      );
      for (let m = 0; m < 5; m++) {
        const tx = x + m * 62 + (row % 2) * 27;
        p.stroke(
          [
            [tx, y],
            [tx, y + 17],
          ],
          p.ink(0, 0.32),
        );
      }
    }
    const top = 253 + (bay % 2) * 11;
    p.polygon(
      [
        [x + 16, top],
        [x + 72, top],
        [x + 72, 405],
        [x + 16, 405],
      ],
      p.ink(0, 0.34),
      "wood",
      0.29,
    );
    for (let k = 0; k < 3; k++)
      p.polygon(
        [
          [x + 16 + k * 21, top],
          [x + 16 + k * 21, top - 8],
          [x + 28 + k * 21, top - 8],
          [x + 28 + k * 21, top],
        ],
        p.ink(0, 0.54),
      );
    p.stroke(
      [
        [x + 16, 405],
        [x + 16, top],
        [x + 72, top],
      ],
      p.ink(0, 0.66),
    );
    for (let n = 0; n < 2; n++)
      p.stroke(
        [
          [x + 36, top + 22 + n * 36],
          [x + 36, top + 32 + n * 36],
        ],
        p.ink(0, 0.13),
      );
  }
  for (let row = 0; row < 5; row++) {
    const x0 = 546 - travelled + (row % 2) * 67,
      y = 424 + row * 12 + row * row * 1.8;
    const n0 = Math.floor((bounds.left - x0) / 168);
    for (let n = n0; n < (bounds.right - x0) / 168; n++) {
      const x = x0 + n * 168;
      p.stroke(
        [
          [x + 4, y],
          [x + 151, y],
        ],
        p.ink(0, row === 0 ? 0.65 : 0.32),
      );
      p.stroke(
        [
          [x + 3, y],
          [x - 5, y + 5 + row * 1.3],
        ],
        p.ink(1, row === 0 ? 0.69 : 0.37),
      );
    }
  }
}

function cartWheel(p: FigurePress, x: number, y: number, spin: number) {
  p.oval(x, y, 21, 21, p.ink(1, 0.56), "wood");
  p.oval(x, y, 16.5, 16.5, p.ink(0, 0.29), "wood");
  for (let k = 0; k < 8; k++) {
    const a = spin + (TAU * k) / 8;
    p.stroke(
      [
        [x, y],
        [x + Math.cos(a) * 18, y + Math.sin(a) * 18],
      ],
      p.ink(k === 0 ? 4 : 2, k === 0 ? 1 : 0.91),
    );
  }
  p.oval(x, y, 5, 5, p.ink(4, 0.91), "glaze");
}

export function carveHorse(scene: Scene, p: FigurePress) {
  const rearLeg =
    "M 338 235 L 354 239 L 348 273 L 320 303 L 318 330 L 313 362 L 294 362 L 301 327 L 300 295 L 323 266 Z";
  const farFront =
    "M 538 232 L 553 238 L 559 278 L 568 313 L 570 350 L 578 362 L 553 362 L 552 318 L 542 290 Z";
  p.path(rearLeg, p.ink(1, 0.7), "wood");
  p.path(farFront, p.ink(1, 0.7), "wood");
  p.path(
    "M 313 229 L 337 235 L 344 271 L 330 298 L 343 319 L 353 353 L 361 362 L 335 362 L 322 327 L 308 303 L 316 275 Z M 514 238 L 532 242 L 539 278 L 531 299 L 531 353 L 541 362 L 512 362 L 514 340 L 515 298 L 508 273 Z",
    p.ink(2, 0.92),
    "wood",
  );
  p.path(
    "M 309 187 Q 276 188 264 220 Q 260 253 234 272 Q 255 274 276 252 Q 286 207 311 206 Z",
    p.ink(1, 0.94),
    "wood",
  );
  for (let k = 0; k < 3; k++) {
    const d = k * 5;
    p.stroke(
      [
        [301, 192 + d],
        [279, 203 + d],
        [265, 239 + d],
        [246 - d, 265 + d],
      ],
      p.ink(2, 0.81 - k * 0.1),
    );
  }
  scene.grid.polygon(
    outline.map(([x, y]) => p.point(x, y)),
    (wx, wy, i, j) => {
      const [x, y] = p.local(wx, wy);
      const seam = x + y * 0.32 + 5.4 * Math.sin(y * 0.017);
      const plank = Math.floor(seam / 26);
      const edge = seam - 26 * plank;
      const grain =
        0.54 +
        0.26 * Math.sin(seam * 0.95 + 0.9 * Math.sin(y * 0.07)) +
        0.2 * hash(plank, 7, scene.seed);
      const ink = mix(
        scene.colors[1],
        scene.colors[2],
        clamp(grain + (250 - y) * 0.0016),
      );
      scene.grid.cell(
        i,
        j,
        edge < 3
          ? "/"
          : edge > 22
            ? "i"
            : grain > 0.81
              ? "%"
              : grain > 0.52
                ? "x"
                : "r",
        light(ink, edge < 3 ? 0.47 : edge > 22 ? 1.07 : 0.92),
      );
    },
  );
  p.stroke([...outline, outline[0]], p.ink(2));
  p.trace(
    "M 349 177 Q 354 216 399 249 M 561 95 Q 601 89 623 125 L 655 154 L 679 153",
    p.ink(1, 0.59),
  );
  p.trace("M 390 194 Q 474 238 536 166 Q 554 124 584 110", p.ink(4, 0.86));
  for (let n = 0; n < 9; n++) {
    const x = 526 + n * 8,
      y = 129 - n * 6.8;
    p.stroke(
      [
        [x, y],
        [x + 1, y - 12],
        [x + 8, y - 18],
      ],
      p.ink(2),
    );
  }
  for (const [x, y] of [
    [334, 193],
    [403, 212],
    [490, 226],
    [560, 170],
    [600, 125],
  ])
    p.fleck(x, y, "o", p.ink(1, 0.55));
  p.oval(631, 109, 5.6, 4, p.ink(0, 0.3));
  p.fleck(630, 108, "*", p.ink(4));
  p.fleck(678, 152, "o", p.ink(1, 0.45));
}

function cheekGarland(scene: Scene, p: FigurePress) {
  const age = (((scene.time - 9.5) % 12) + 12) % 12;
  const sway =
    (4 + scene.value.garlandSwing * 0.23) *
    (Math.sin(age * 4) * Math.exp(-age * 0.78) +
      0.25 * Math.cos((TAU * age) / 12));
  const a: Point[] = [];
  for (let k = 0; k <= 24; k++) {
    const u = k / 24,
      sag = Math.sin(u * Math.PI);
    const x = 596 + 61 * u + sag * sway,
      y = 123 + 29 * u + 55 * sag;
    a.push([x, y]);
    if (k % 4 === 2)
      p.oval(x + 2, y + 3, 3.4, 6, p.ink(k % 8 === 2 ? 3 : 4, 0.91), "cloth");
  }
  p.stroke(a, p.ink(3));
}

export function renderTrojanHorse(scene: Scene) {
  const sheet = FigurePress.frame(scene, 516, 454, 483, 231);
  paveStreet(scene, sheet);
  const front = crossJoint(scene, 546),
    rear = crossJoint(scene, 323);
  const body = sheet.pose(0, -rear, Math.atan2(rear - front, 223), 323, 403);
  const spin = ((scene.time - 9.5) * 14) / 21;
  cartWheel(sheet, 323, 403 - rear, spin);
  cartWheel(sheet, 546, 403 - front, spin);
  body.path(
    "M 260 362 L 612 362 L 617 377 L 606 383 L 262 383 Z",
    body.ink(1),
    "wood",
  );
  body.stroke(
    [
      [262, 364],
      [613, 364],
    ],
    body.ink(4),
  );
  body.stroke(
    [
      [267, 376],
      [608, 376],
    ],
    body.ink(2),
  );
  carveHorse(scene, body);
  cheekGarland(scene, body);
  const witness = sheet.pose(686, 413);
  witness.path(
    "M -5 -28 L 3 -27 L 8 -6 L 14 -2 L 8 0 L -9 0 Z",
    witness.ink(3),
    "cloth",
  );
  witness.oval(-1, -33, 5.5, 6.7, witness.ink(4, 0.88));
  witness.trace("M 1 -22 L 9 -17 L 12 -26", witness.ink(3));
}
