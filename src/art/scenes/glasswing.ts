import { TAU, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { outline } from "./engraving";
import { arc, narrowFrame, panel, transition } from "./gardenPress";

const portal =
  "M 234 526 L 234 251 C 234 160 395 78 504 19 C 625 78 774 165 774 251 L 774 526 Z";
const reveal =
  "M 253 509 L 253 253 C 252 173 401 94 504 41 C 614 96 755 175 755 253 L 755 509 Z";
const wingOutline =
  "M 0 8 C 35 -75 73 -155 139 -192 Q 165 -210 167 -177 C 166 -112 125 -40 52 0 C 83 5 106 34 90 62 C 56 105 19 66 4 39 Z";
const shadeRim = outline(
  [0, 8],
  [35, -75, 73, -155, 139, -192],
  [153, -202, 167, -200, 167, -177],
  [166, -112, 125, -40, 52, 0],
  [83, 5, 106, 34, 90, 62],
  [56, 105, 19, 66, 4, 39],
  [0, 8],
);
const upperGem = "M 10 -6 C 36 -69 83 -144 154 -183 C 125 -115 82 -49 10 -6 Z";
const middleGem = "M 25 -2 Q 108 -55 153 -148 Q 139 -48 50 -10 Z";
const lowerGem = "M 18 16 Q 52 8 81 38 Q 63 76 34 51 Z";

export function traceLeadwork(p: FigurePress) {
  const b = p.bounds();
  for (let y = Math.floor(b.top / 64) * 64; y < b.bottom; y += 64) {
    const edge = p.ink(0, 0.31);
    p.stroke(
      [
        [b.left, y],
        [b.right, y],
      ],
      edge,
    );
    for (
      let x = Math.floor(b.left / 163) * 163 + (Math.round(y / 64) % 2) * 81;
      x < b.right;
      x += 163
    ) {
      p.stroke(
        [
          [x, y],
          [x, y + 62],
        ],
        edge,
      );
    }
  }
  for (const x of [117, 891]) {
    const side = p.pose(x, 98, 0, 0, 0, 0.281, 0.85);
    const lancet = side.pose(-504, -19);
    lancet.path(portal, p.blend(0, 1, 0.32, 0.65), "wood", 0.6);
    lancet.path(reveal, p.ink(0, 0.8), "glaze", 0.57);
    lancet.trace(reveal, p.blend(0, 4, 0.32, 0.75));
    for (const y of [272, 362, 444]) {
      p.polygon(
        [
          [x - 32, y],
          [x, y - 40],
          [x + 32, y],
          [x, y + 39],
        ],
        p.ink(1, 0.72),
        "glaze",
      );
      p.stroke(
        [
          [x - 64, y],
          [x - 32, y],
          [x, y + 39],
          [x + 32, y],
          [x + 64, y],
        ],
        p.ink(0, 0.35),
      );
    }
    p.stroke(
      [
        [x, 157],
        [x, 506],
      ],
      p.ink(0, 0.42),
    );
  }
  p.path(portal, p.blend(0, 1, 0.24, 0.91), "wood", 0.7);
  p.trace(portal, p.blend(0, 4, 0.46));
  p.path(reveal, p.blend(3, 0, 0.58, 0.97), "glaze", 0.55);
  p.trace(reveal, p.ink(0, 0.4));
  for (let j = 0; j < 4; j++) {
    const y = 535 + j * 11;
    panel(
      p,
      217 - 7 * j,
      y,
      572 + 14 * j,
      8,
      p.blend(0, 1, 0.17, 0.86 - 0.092 * j),
    );
    p.stroke(
      [
        [211 - 7 * j, y],
        [796 + 7 * j, y],
      ],
      p.blend(0, 4, 0.35, 0.86),
    );
  }
}

export function glazePetals(p: FigurePress, t: number) {
  const lead = p.ink(0, 0.31);
  const panels = [
    [
      "M 520 179 Q 564 120 639 90 Q 652 170 747 190 L 753 202 Q 718 250 642 274 Q 570 236 520 179 Z",
      0.91,
    ],
    ["M 254 514 L 254 274 Q 299 304 344 315 L 423 513 Z", 0.68],
    ["M 425 513 L 345 315 Q 395 322 440 286 L 511 513 Z", 0.18],
    ["M 511 512 L 441 286 Q 480 279 530 249 L 619 513 Z", 0.76],
    ["M 619 513 L 531 249 Q 596 244 643 278 L 753 419 L 753 513 Z", 0.23],
    ["M 755 417 L 644 277 Q 711 247 755 204 Z", 0.92],
  ] as const;
  const sun = 0.95 + 0.055 * Math.cos((t * TAU) / 10);
  for (const [path, rose] of panels) {
    p.path(path, p.blend(3, 1, rose, sun * 0.91), "glaze", 0.66);
    p.trace(path, lead);
  }
  p.trace(
    "M 267 200 C 348 217 399 162 420 92 M 438 117 Q 522 157 562 77 M 641 90 Q 651 164 747 189",
    lead,
  );
  for (const x of [281, 726]) {
    for (const y of [355, 426]) {
      p.polygon(
        [
          [x, y - 14],
          [x + 10, y],
          [x, y + 14],
          [x - 10, y],
        ],
        p.ink(4, 0.87),
        "glaze",
        0.79,
      );
    }
  }
  // The little bubbles in each old pane stay with the glass.
  for (let i = 0; i < 23; i++) {
    const x = 268 + 467 * hash(i, 12, p.scene.seed),
      y = 310 + 178 * hash(i, 17, p.scene.seed);
    p.fleck(x, y, i % 5 === 0 ? "o" : ".", p.blend(1, 4, 0.43, 0.77));
  }
}

function castShadow(p: FigurePress, strength: number) {
  const g = p.scene.grid,
    through = 1 - strength;
  g.polygon(
    shadeRim.map(([x, y]) => p.point(x, y)),
    (_x, _y, col, row) => {
      const at = 4 * (row * g.cols + col);
      g.data[at] *= through;
      g.data[at + 1] *= through;
      g.data[at + 2] *= 1 - strength * 0.87;
    },
  );
}

function butterflyWing(wing: FigurePress, near: boolean, angle: number) {
  const blue = wing.blend(
    0,
    2,
    near ? 0.94 : 0.75,
    0.94 + 0.06 * Math.cos(angle),
  );
  const veins = wing.ink(0, 0.38);
  wing.path(wingOutline, blue, "glaze", 0.78);
  wing.trace(wingOutline, veins);
  wing.path(upperGem, wing.blend(2, 3, near ? 0.69 : 0.32), "glaze", 0.81);
  wing.path(middleGem, wing.ink(2, 0.96), "glaze", 0.74);
  wing.path(lowerGem, wing.blend(2, 3, 0.55), "glaze", 0.79);
  wing.trace(upperGem, veins);
  wing.trace(middleGem, veins);
  wing.trace(lowerGem, veins);
  for (const [x, y] of [
    [143, -170],
    [119, -150],
    [98, -129],
    [78, -105],
    [57, -76],
    [51, 36],
    [70, 42],
  ]) {
    wing.fleck(x, y, "o", wing.ink(4, 1.05));
  }
  wing.trace("M 13 -10 Q 74 -93 147 -181", wing.ink(3, 0.96));
}

export function releaseGlasswing(p: FigurePress, t: number) {
  const near = transition(8.1, 10.5, t) * (1 - transition(17.8, 19.8, t));
  const far = transition(10.7, 12.4, t) * (1 - transition(16.8, 19.1, t));
  const rise = transition(11.7, 15.5, t) * (1 - transition(15.9, 19.4, t));
  const wingBeat = rise * (0.5 + 0.5 * Math.sin((t * TAU) / 1.25));
  const lift = 0.3 + p.scene.value.wingLift * 0.006;
  const reach = (23 + 0.68 * p.scene.value.shadowReach) * near;
  const f = p.pose(503, 315);
  for (const sign of [-1, 1]) {
    const glass = f.pose(0, 0, 0, 0, 0, sign, 1);
    glass.path(wingOutline, p.blend(3, 4, 0.32, 0.94), "glaze", 0.78);
    glass.trace(wingOutline, p.ink(0, 0.35));
  }
  const air = f.pose(
    -100 * rise,
    -109 * rise,
    -0.38 * rise,
    0,
    0,
    1 - 0.27 * rise,
  );
  const shadow = f.pose(
    reach - 56 * rise,
    reach * 0.41 - 42 * rise,
    -0.21 * rise,
    0,
    0,
    1 - 0.22 * rise,
  );
  if (near > 0) {
    const density = 0.63 - 0.48 * rise;
    castShadow(shadow.pose(0, 0, 0, 0, 0, 1 - 0.23 * near), near * density);
    if (far > 0)
      castShadow(shadow.pose(0, 0, 0, 0, 0, -1 + 0.29 * far), far * density);
  }
  const nearScale = 1 - near * lift * (0.68 + 0.28 * wingBeat);
  const farScale = 1 - far * lift * (0.52 + 0.4 * wingBeat);
  butterflyWing(air.pose(0, 0, 0.06 * far, 0, 0, -farScale, 1), false, far);
  butterflyWing(
    air.pose(0, -6 * near, -0.11 * near, 0, 0, nearScale, 1),
    true,
    near,
  );
  air.oval(0, 7, 7, 41, air.ink(0, 0.46), "fur", 0.66);
  air.trace(
    "M -3 -25 Q -7 -49 -30 -59 M 3 -26 Q 13 -50 27 -64",
    air.ink(0, 0.49),
  );
  air.trace("M -2 -19 L -2 27", air.ink(4, 0.76));
  air.oval(0, -30, 6, 8, air.ink(0, 0.52), "glaze");
}

export function renderGlasswing(s: Scene) {
  const n = narrowFrame(s),
    t = s.time % 20;
  const p = FigurePress.frame(s, 968 - 386 * n, 554, 505, 279);
  traceLeadwork(p);
  glazePetals(p, t);
  releaseGlasswing(p, t);
  const b = p.bounds();
  for (let i = 0; i < 24; i++) {
    const x = b.left + (b.right - b.left) * hash(i, 38, s.seed);
    const y = b.top + ((hash(i, 39, s.seed) + t / 20) % 1) * (b.bottom - b.top);
    if (x < 220 || x > 782)
      p.fleck(x + 6 * Math.sin((t * TAU) / 10 + i), y, ".", p.ink(4, 0.36));
  }
}
