import { hash, light, mark, mix, type Scene } from "../grid";
import { contour, type Point } from "./etching";
import { curve, field, phase, smooth } from "./printBench";

const hare = contour(
  [8, 66],
  [9, 52, 13, 46, 22, 40],
  [28, 36, 38, 36, 45, 35],
  [50, 34, 54, 32, 58, 30],
  [49, 26, 36, 18, 31, 9],
  [42, 10, 56, 18, 65, 26],
  [60, 17, 57, 8, 57, 2],
  [66, 5, 74, 17, 75, 25],
  [82, 25, 90, 30, 96, 36],
  [98, 39, 92, 42, 86, 42],
  [82, 47, 75, 50, 69, 51],
  [65, 56, 61, 61, 57, 65],
  [64, 63, 71, 63, 74, 66],
  [74, 69, 67, 71, 57, 71],
  [51, 74, 46, 75, 40, 76],
  [33, 82, 21, 82, 13, 77],
  [4, 81, 0, 75, 3, 70],
  [5, 67, 7, 68, 8, 70],
  [8, 68, 8, 67, 8, 66],
);
const cuts = [
  contour([15, 66], [16, 49, 30, 39, 42, 41], [50, 42, 52, 51, 46, 60]),
  contour([23, 73], [36, 74, 48, 64, 50, 54]),
  contour([35, 14], [43, 17, 53, 23, 61, 28]),
  contour([61, 8], [65, 13, 70, 21, 71, 26]),
  contour([77, 31], [81, 29, 86, 30, 89, 32]),
  contour([82, 43], [76, 44, 69, 51, 65, 58]),
  contour([57, 68], [63, 67, 68, 66, 71, 66]),
  ...Array.from({ length: 6 }, (_, i) =>
    contour(
      [17 + i * 3.9, 64 - i * 0.8],
      [21 + i * 3.8, 60 - i, 23 + i * 3.8, 53 - i, 26 + i * 3.7, 51 - i],
    ),
  ),
  ...Array.from({ length: 4 }, (_, i) =>
    contour(
      [28 + i * 3.4, 75 - i * 0.4],
      [35 + i * 3.2, 71 - i, 38 + i * 3, 69 - i, 40 + i * 3, 65 - i * 0.7],
    ),
  ),
  ...Array.from({ length: 3 }, (_, i) =>
    contour([59 + i * 3, 34], [59 + i * 3, 39, 55 + i * 3, 45, 54 + i * 3, 49]),
  ),
];

// The same matrix supplies the raised wood and its mirrored paper impression.
function carveMatrix() {
  const w = 180,
    h = 150,
    plate = new Uint8Array(w * h);
  const put = (x: number, y: number, tone: number) => {
    const i = Math.round((x * w) / 100),
      j = Math.round((y * h) / 84);
    if (i >= 0 && i < w && j >= 0 && j < h) plate[j * w + i] = tone;
  };
  for (let j = 0; j < h; j++) {
    const y = ((j + 0.5) * 84) / h,
      crossings: number[] = [];
    for (let a = 0, b = hare.length - 1; a < hare.length; b = a++) {
      const p = hare[a],
        q = hare[b];
      if (p[1] > y !== q[1] > y)
        crossings.push(p[0] + ((y - p[1]) * (q[0] - p[0])) / (q[1] - p[1]));
    }
    crossings.sort((a, b) => a - b);
    for (let n = 0; n + 1 < crossings.length; n += 2)
      for (
        let i = Math.ceil((crossings[n] * w) / 100);
        i < (crossings[n + 1] * w) / 100;
        i++
      )
        plate[j * w + i] = 1;
  }
  for (const stroke of [hare, ...cuts]) {
    for (let k = 1; k < stroke.length; k++) {
      const [a, b] = stroke[k - 1],
        [x, y] = stroke[k];
      const steps = Math.ceil(Math.hypot(x - a, y - b) * 4);
      for (let n = 0; n <= steps; n++) {
        const xx = a + ((x - a) * n) / steps,
          yy = b + ((y - b) * n) / steps;
        put(xx, yy, 2);
        put(xx, yy + 0.43, 2);
      }
    }
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const pupil =
        (((i * 100) / w - 83.7) / 1.7) ** 2 +
        (((j * 84) / h - 34.3) / 1.3) ** 2;
      if (pupil < 1) plate[j * w + i] = pupil < 0.2 ? 1 : 3;
    }
  return (u: number, v: number) =>
    u < 0 || v < 0 || u >= 1 || v >= 1
      ? 0
      : plate[Math.floor(v * h) * w + Math.floor(u * w)];
}
const impression = carveMatrix();

function press(s: Scene) {
  const f = field(s);
  const upright = f.width / f.height < 0.84;
  const width = upright
    ? Math.min(f.width * 0.72, f.height * 0.44)
    : Math.min(f.width * 0.449, f.height * 0.79);
  const cx = f.left + f.width * (upright ? 0.57 : 0.672),
    cy = f.top + f.height * (upright ? 0.68 : 0.57);
  const crease: Point = upright ? [0.085, 1] : [1, -0.14];
  const cross: Point = upright ? [0.89, 0.074] : [0.14, 0.9];
  const det = crease[0] * cross[1] - crease[1] * cross[0];
  const unit = (u: number, v: number): Point => [
    cx + width * ((u - 0.5) * crease[0] + (v - 0.5) * cross[0]),
    cy + width * ((u - 0.5) * crease[1] + (v - 0.5) * cross[1]),
  ];
  const local = (x: number, y: number): Point => {
    const a = (x - cx) / width,
      b = (y - cy) / width;
    return [
      0.5 + (a * cross[1] - b * cross[0]) / det,
      0.5 + (b * crease[0] - a * crease[1]) / det,
    ];
  };
  const sample = (u: number, v: number) =>
    upright
      ? impression((v - 0.055) / 0.89, (1 - u - 0.105) / 0.76)
      : impression((u - 0.055) / 0.89, (v - 0.105) / 0.76);
  return { f, width, upright, unit, local, sample };
}
type Press = ReturnType<typeof press>;

function layTools(s: Scene, p: Press) {
  const { grid, colors, seed } = s,
    { f, width } = p;
  grid.each((x, y, i, j) => {
    const seam = y * 0.092 + 0.17 * Math.sin(x * 0.026) + x * 0.008;
    const grain = Math.sin(x * 0.07 + 1.7 * Math.sin(y * 0.49));
    const knot = hash(Math.floor(x * 0.23), Math.floor(y * 0.15), seed);
    if (
      Math.abs(Math.sin(seam * Math.PI)) < 0.047 ||
      (grain > 0.75 && knot > 0.66)
    )
      grid.cell(
        i,
        j,
        grain > 0.8 ? "~" : "-",
        light(colors[2], 0.29 + 0.1 * knot),
      );
  });
  const bx = f.left + f.width * (p.upright ? 0.8 : 0.25),
    by = f.top + f.height * (p.upright ? 0.084 : 0.2),
    z = width * 0.015;
  const body: Point[] = [
    [bx - 9 * z, by - 2 * z],
    [bx + 7 * z, by - 5 * z],
    [bx + 9 * z, by + 1 * z],
    [bx - 7 * z, by + 4 * z],
  ];
  grid.polygon(body, (x, y, i, j) =>
    grid.cell(
      i,
      j,
      "O",
      light(colors[1], 0.62 + 0.24 * hash(Math.floor(x), Math.floor(y), seed)),
    ),
  );
  curve(s, body, colors[3]);
  const sheen = 0.5 + 0.5 * Math.sin((s.time * Math.PI) / 6);
  const edgeX = bx + (-5.5 + 4 * sheen) * z;
  grid.stroke(
    edgeX,
    by - z,
    edgeX + 4 * z,
    by - 1.8 * z,
    "=",
    light(colors[3], 0.54 + 0.22 * sheen),
  );
  curve(
    s,
    [
      [bx - 7 * z, by + 4 * z],
      [bx - 6 * z, by + 7 * z],
      [bx + 10 * z, by + 4 * z],
      [bx + 9 * z, by + 1 * z],
    ],
    light(colors[4], 0.68),
  );
  curve(
    s,
    [
      [bx + 2 * z, by + 6 * z],
      [bx + 5 * z, by + 11 * z],
      [bx + 11 * z, by + 12 * z],
    ],
    colors[2],
  );
  for (let i = 0; i < 2; i++) {
    const x = f.left + f.width * (0.15 + i * 0.07),
      y = f.top + f.height * ((p.upright ? 0.9 : 0.83) + i * 0.025);
    curve(
      s,
      [
        [x - 7 * z, y + 7 * z],
        [x + 2 * z, y - z],
      ],
      colors[2],
      "#",
    );
    curve(
      s,
      [
        [x + 2 * z, y - z],
        [x + 9 * z, y - 7 * z],
        [x + 10 * z, y - 9 * z],
      ],
      colors[3],
    );
  }
}

export function cutRelief(s: Scene, p: Press) {
  const { grid, colors, seed } = s;
  const corners = [
    p.unit(0, 0),
    p.unit(1, 0),
    p.unit(1, 1),
    p.unit(0, 1),
  ] as const;
  const lip = corners.map(([x, y]): Point => [x, y + p.width * 0.035]);
  grid.polygon(lip, (_x, _y, i, j) =>
    grid.cell(i, j, "=", light(colors[2], 0.6)),
  );
  grid.polygon(corners, (x, y, i, j) => {
    const [u, v] = p.local(x, y);
    const n = hash(Math.floor(u * 132), Math.floor(v * 130), seed);
    const cut = p.sample(u, v);
    const grain =
      0.5 + 0.5 * Math.sin((v * 70 + 2.4 * Math.sin(u * 9)) * Math.PI);
    const ink =
      cut === 1
        ? mix(colors[0], colors[2], 0.28)
        : cut === 2
          ? colors[3]
          : cut === 3
            ? colors[4]
            : mix(colors[2], colors[3], 0.48);
    grid.cell(
      i,
      j,
      cut === 1
        ? mark("xX%#", n)
        : cut === 2
          ? "/"
          : cut === 3
            ? "o"
            : mark("-.=xzX", 0.67 * grain + n * 0.32),
      light(ink, 0.79 + 0.17 * grain + 0.11 * n),
    );
  });
  curve(s, [...corners, corners[0]], light(colors[3], 0.68));
}

export function liftProof(s: Scene, p: Press) {
  const { grid, colors } = s;
  const t = phase(s.time - 6.5, 12);
  const lift = smooth(0.2, 4.7, t) * (1 - smooth(7.1, 11.2, t));
  const fold = 0.94 - 0.91 * lift;
  const spread = 0.7 + s.value.peel * 0.0022;
  const settling = Math.sin((t * Math.PI) / 3 - 0.6) * 0.025;
  const upright = 0.1 + 0.0023 * s.value.peel + settling;
  const sheet = (u: number, v: number, flap: boolean): Point => {
    const distance = flap ? u - fold : 0,
      curl = Math.sin(Math.PI * distance) * 0.053;
    return p.unit(
      flap ? fold - distance * spread : u,
      v - (upright * distance + curl) * (p.upright ? 0.46 : 1),
    );
  };
  const back = [
    sheet(-0.03, -0.04, false),
    sheet(fold, -0.04, false),
    sheet(fold, 1.04, false),
    sheet(-0.03, 1.04, false),
  ];
  grid.polygon(back, (_x, _y, i, j) => {
    const grain = hash(i, j, s.seed);
    grid.cell(
      i,
      j,
      mark(".,:;=x", 0.55 + 0.35 * grain),
      light(colors[3], 0.63 + 0.22 * grain),
    );
  });
  const stripCount = 16;
  for (let k = stripCount - 1; k >= 0; k--) {
    const u0 = fold + ((1.03 - fold) * k) / stripCount,
      u1 = fold + ((1.03 - fold) * (k + 1)) / stripCount;
    const a = sheet(u0, -0.04, true),
      b = sheet(u1, -0.04, true),
      d = sheet(u0, 1.04, true),
      end = sheet(u1, 1.04, true);
    const ax = b[0] - a[0],
      ay = b[1] - a[1],
      bx = d[0] - a[0],
      by = d[1] - a[1],
      det = ax * by - ay * bx;
    grid.polygon([a, b, end, d], (x, y, i, j) => {
      const dx = x - a[0],
        dy = y - a[1];
      const u = u0 + ((u1 - u0) * (dx * by - dy * bx)) / det,
        v = -0.04 + (1.08 * (ax * dy - ay * dx)) / det;
      const n = hash(i, j, s.seed);
      const cut = p.sample(u, v);
      const curlGlow =
        0.8 + (0.16 + settling * 1.4) * Math.exp(-(u - fold) * 9);
      const woodFibre =
        Math.sin(v * 81 + 3 * Math.sin(u * 8)) * 0.61 +
        0.39 * Math.sin(u * 37 - v * 19);
      const dry = cut === 1 && woodFibre > 0.41 + s.value.coverage * 0.0065;
      let ink =
        cut === 1 && !dry
          ? mix(colors[0], colors[1], 0.35)
          : cut === 2
            ? colors[2]
            : colors[4];
      let glyph =
        cut === 1 && !dry
          ? "#"
          : cut === 2
            ? "/"
            : cut === 3
              ? "o"
              : mark(":-+xX%", 0.37 + n * 0.46);
      const thumb = ((u - 0.91) / 0.035) ** 2 + ((v - 0.92) / 0.052) ** 2;
      if (thumb < 1 && Math.cos(thumb * 18) > 0.1) {
        ink = colors[2];
        glyph = "~";
      }
      grid.cell(i, j, glyph, light(ink, curlGlow * (0.8 + 0.2 * n)));
    });
    curve(s, [a, b], light(colors[4], 0.82));
    curve(s, [d, end], light(colors[3], 0.8));
  }
  curve(s, [sheet(1.03, -0.04, true), sheet(1.03, 1.04, true)], colors[4]);
  curve(
    s,
    [sheet(fold, -0.04, true), sheet(fold, 1.04, true)],
    mix(colors[2], colors[3], 0.65),
  );
}

export function renderFirstPull(s: Scene) {
  const bench = press(s);
  layTools(s, bench);
  cutRelief(s, bench);
  liftProof(s, bench);
}
