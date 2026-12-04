import {
  clamp,
  ellipse,
  hash,
  light,
  mark,
  mix,
  TAU,
  type Scene,
} from "../grid";
import { contour, engrave } from "./etching";

interface Flower {
  x: number;
  y: number;
  r: number;
  phase: number;
  depth: number;
  variety: number;
}

const arrangement = [
  [-7, 5, 13.4],
  [11, -5, 10.7],
  [-22, -8, 8.8],
  [-9, -16, 7.4],
  [19, 10, 8.7],
  [5, 15, 9.5],
  [-30, 4, 6.4],
  [27, -2, 6.5],
  [-24, -16, 4.8],
  [17, -16, 6.3],
  [-19, 17, 6.3],
  [30, 12, 5.5],
  [1, -23, 6.1],
  [-12, 24, 5.1],
  [-29, 13, 5.4],
  [36, 4, 4.5],
  [-16, -24.5, 4.5],
  [9, -23, 4.4],
  [9, 24, 5.8],
  [0, -6, 5.3],
  [22, 2, 4.7],
  [-34, -5, 4.2],
  [29, -12, 3.9],
];

function placeBlooms(s: Scene): Flower[] {
  const count = Math.round(s.value.blooms),
    opening = s.value.stagger * 0.68;
  const clock =
    s.formationTime === undefined
      ? s.time
      : (s.formationTime * (0.9 + (count - 1) * 0.085 + opening)) / 6;
  return arrangement
    .slice(0, count)
    .map(([dx, dy, size], k) => {
      const phase = k * 2.39996;
      const variety = hash(k, 1, s.seed);
      const open = clamp((clock - 0.9 - k * 0.085) / opening);
      const wobble = 0.65 + Math.abs(dx) * 0.037;
      const sway = Math.sin(s.time * 0.64 + dx * 0.051) * wobble;
      const after = (s.time % 18) - 8.1;
      const recoil =
        k === 0 && after > 0
          ? (Math.sin(3.8 * after) * Math.exp(-1.3 * after) * s.value.drift) /
            43
          : 0;
      return {
        x: 50 + dx + sway + (variety - 0.5) * 1.3 - recoil,
        y: 45 + dy + 0.4 * Math.sin(s.time * 0.55 + phase),
        r:
          size *
          (0.96 + 0.09 * variety) *
          (0.14 + 0.86 * open) *
          (1 + 0.021 * Math.sin(s.time * 0.8 + phase)),
        phase,
        depth: size,
        variety,
      };
    })
    .sort((a, b) => a.depth - b.depth);
}

export function wrapStems(s: Scene, flowers: Flower[]) {
  const { grid, colors, seed } = s;
  const paper = mix(colors[4], colors[1], 0.16);
  grid.region(10, 19, 90, 92, (x, y, i, j) => {
    const u = x - 50,
      n = hash(i, j, seed);
    const width =
      y < 47 ? 36.5 + 0.075 * (y - 47) : 36.5 * clamp((89 - y) / 42) ** 0.9;
    const foldTop =
      u < -15
        ? 24.0 + Math.abs(u + 23) * 0.85
        : u < 6
          ? 31.5 + (u + 15) * 0.28
          : 19.8 + Math.abs(u - 17) * 0.93;
    if (Math.abs(u) > width || y < foldTop) return;
    const angle = Math.atan2(u, 90 - y);
    const fold = Math.cos(angle * 19 + 0.44);
    const hem = Math.min(width - Math.abs(u), y - foldTop);
    const front = y > 50 + Math.abs(u + 7) * 0.64;
    const tint = front
      ? mix(paper, colors[4], 0.4)
      : mix(paper, colors[3], 0.4);
    const shade =
      hem < 1.2
        ? 0.67
        : front
          ? 0.28 + 0.23 * Math.max(0, fold) ** 2
          : 0.16 + 0.14 * Math.max(0, fold);
    const glyph =
      hem < 1.2
        ? u < 0
          ? "/"
          : "\\"
        : mark(".,:i/|v", 0.29 + 0.32 * fold + 0.33 * n);
    grid.cell(i, j, glyph, light(tint, shade + 0.05 * n));
  });
  for (const f of flowers) {
    grid.stroke(
      50 + (f.x - 50) * 0.069,
      94 - f.variety * 2,
      f.x,
      f.y,
      f.x < 50 ? "\\" : "/",
      light(colors[3], 0.65 + 0.35 * f.variety),
    );
  }
  grid.polygon(
    [
      [22, 59],
      [33, 63],
      [63, 71],
      [73, 59],
      [68, 71],
      [52, 89],
      [45, 87],
      [33, 74],
    ],
    (x, y, i, j) => {
      const seam = x - (45.4 + (85 - y) * 0.82);
      const ridge = Math.abs(seam + 6 + (y - 73) * 0.12);
      const grain = hash(i, j, seed + 45);
      const fold = seam > 0 ? 0.48 : 0.32;
      const pearly =
        0.32 * Math.exp(-ridge * 0.35) + 0.09 * Math.cos(x * 0.32 + y * 0.22);
      const glyph =
        Math.abs(seam) < 1 ? "/" : mark(".,;i/vr", fold + 0.4 * grain);
      grid.cell(i, j, glyph, light(paper, fold + pearly + 0.06 * grain));
    },
  );
  const tie = mix(colors[0], colors[1], 0.34);
  const flutter = Math.sin(s.time * 0.83);
  for (let arm = -1; arm < 2; arm += 2) {
    const length = arm < 0 ? 13.5 : 10.7;
    let lastX = 50,
      lastY = 79.5;
    for (let k = 1; k <= 22; k++) {
      const t = k / 22;
      const x =
        50 +
        arm * t * (7.4 + 1.8 * Math.sin(5.6 * t + 0.64 * s.time)) +
        t * flutter * 1.7;
      const y = 79.5 + length * t;
      const ink = light(
        mix(tie, colors[2], 0.36 + 0.28 * Math.sin(t * 7 + arm)),
        0.8 + 0.12 * arm,
      );
      grid.stroke(lastX, lastY, x, y, arm < 0 ? "/" : "\\", ink);
      grid.point(x + arm * (1.5 - 0.6 * t), y, "'", light(ink, 0.6));
      lastX = x;
      lastY = y;
    }
    let prevX = 50,
      prevY = 80;
    for (let j = 1; j <= 36; j++) {
      const a = (j / 36) * TAU;
      const x = 50 + arm * (1 - Math.cos(a)) * 3.7;
      const y = 80 - Math.sin(a) * 2.1 - 0.32 * Math.abs(x - 50);
      grid.stroke(
        prevX,
        prevY,
        x,
        y,
        "o",
        light(mix(tie, colors[2], 0.36), 0.83 + 0.15 * Math.cos(a)),
      );
      prevX = x;
      prevY = y;
    }
  }
  grid.point(50, 79.5, "X", light(colors[4], 1.16));
}

function leaf(
  s: Scene,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
) {
  const { grid, colors } = s,
    co = Math.cos(angle),
    si = Math.sin(angle);
  grid.region(
    x - length,
    y - length,
    x + length,
    y + length,
    (xx, yy, i, j) => {
      const u = ((xx - x) * co + (yy - y) * si) / length;
      const v = (-(xx - x) * si + (yy - y) * co) / width;
      if (
        u < -1 ||
        u > 1 ||
        Math.abs(v) > (1 - u * u) * (1 - 0.13 * Math.cos(u * 21))
      )
        return;
      const vein = Math.abs(v) < 0.16,
        n = hash(i, j, s.seed);
      grid.cell(
        i,
        j,
        vein ? "-" : mark(".,/tvx", 0.3 + n * 0.7),
        light(
          colors[3],
          vein ? 1.27 : 0.61 + 0.42 * (1 - Math.abs(v)) + 0.15 * n,
        ),
      );
    },
  );
}

export function openPetals(s: Scene, flowers: Flower[]) {
  const { grid, colors, seed, time } = s;
  for (const f of flowers) {
    const rotation = f.phase + 0.09 * Math.sin(time * 0.61 + f.phase);
    const opening = clamp(f.r / 6.5);
    const base =
      f.variety > 0.69
        ? mix(colors[1], colors[2], 0.43 + 0.38 * f.variety)
        : mix(colors[0], colors[1], 0.13 + 0.3 * f.variety);
    const ink = mix(colors[0], 0x1a1018, 0.81);
    const pitch = 0.68 + 0.2 * f.variety + 0.09 * opening;
    grid.region(
      f.x - f.r * 1.14,
      f.y - f.r,
      f.x + f.r * 1.14,
      f.y + f.r * 1.08,
      (x, y, i, j) => {
        const dx = (x - f.x) / f.r;
        const dy =
          ((y - f.y) / f.r + dx * (0.06 + 0.1 * Math.sin(f.phase))) / pitch;
        const r = Math.hypot(dx, dy),
          a = Math.atan2(dy, dx) - rotation;
        const scallop =
          0.94 + 0.09 * Math.cos(5 * a) + 0.046 * Math.cos(3 * a + 0.5);
        if (r > scallop) return;
        const grain = hash(i, j, seed);
        const heartX = dx + 0.16 * Math.cos(rotation),
          heartY = dy + 0.19;
        const h = Math.hypot(heartX, heartY),
          turn = Math.atan2(heartY, heartX) - rotation;
        const spiral = 2.05 * h + 0.32 * Math.sqrt(h) - turn / TAU;
        const lip =
          spiral +
          0.18 * Math.cos(3 * turn + 1.4 * h) +
          0.078 * Math.sin(5 * turn - 0.6);
        const curl = lip - Math.floor(lip);
        const crease = Math.exp(-((curl - 0.1) ** 2) / 0.014);
        const rolled = Math.exp(-((curl - 0.79) ** 2) / 0.029);
        const side = clamp(0.62 - 0.45 * dx - 0.44 * dy);
        const petal = 0.5 + 0.5 * Math.cos(turn * 4 - 6.8 * h);
        const rim = clamp(1 - (scallop - r) / 0.15);
        const shade = clamp(
          0.31 + 0.24 * side + 0.27 * petal - 0.39 * crease + 0.27 * rolled,
        );
        const rose = mix(ink, base, clamp((shade - 0.08) * 1.26));
        const colour = mix(
          rose,
          colors[2],
          (0.05 + 0.85 * rolled + 0.22 * rim) * side,
        );
        const tangent = turn + rotation + 1.55;
        const edgeGlyph =
          Math.abs(Math.sin(tangent)) < 0.42
            ? "-"
            : Math.abs(Math.cos(tangent)) < 0.35
              ? ")"
              : Math.sin(2 * tangent) > 0
                ? "\\"
                : "/";
        const glyph =
          rolled > 0.66 && f.r > 7 && petal < 0.42
            ? edgeGlyph
            : mark(
                ".,:ijrsunO8%#",
                0.04 + 0.73 * shade + 0.15 * grain + 0.09 * rolled,
              );
        grid.cell(
          i,
          j,
          glyph,
          light(colour, 0.63 + 0.7 * shade + 0.16 * rolled),
        );
      },
    );
  }
}

function floristPrint(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const bottom = grid.top + height,
    right = grid.left + width;
  const bronze = mix(colors[4], colors[0], 0.28);
  const sage = mix(colors[3], colors[4], 0.19);
  const ivory = mix(colors[4], colors[2], 0.52);
  const medallion = grid.top + 5.5;
  const reach = Math.min(24, width * 0.21);
  for (let petal = 0; petal < 5; petal++) {
    const a = ((petal - 0.25) * TAU) / 5;
    const pt = (r: number, w: number): [number, number] => [
      50 + r * Math.cos(a) - w * Math.sin(a),
      medallion + r * Math.sin(a) + w * Math.cos(a),
    ];
    engrave(
      grid,
      [
        pt(0.6, 0),
        pt(2.4, -1.3),
        pt(3.6, -0.7),
        pt(3.6, 0.7),
        pt(2.4, 1.3),
        pt(0.6, 0),
      ],
      light(bronze, 0.76 + 0.12 * Math.cos(a + time * 0.31)),
    );
  }
  grid.point(50, medallion, "o", light(ivory, 0.92));
  for (const side of [-1, 1]) {
    engrave(
      grid,
      contour(
        [50 + side * 4.8, medallion],
        [
          50 + side * 8,
          medallion + 3,
          50 + side * 13,
          medallion + 0.5,
          50 + side * reach,
          medallion - 1.8,
        ],
      ),
      light(bronze, 0.6),
    );
    for (let leaf = 0; leaf < 3; leaf++) {
      const x = 50 + side * (6.7 + 3.4 * leaf);
      const y = medallion + 1.5 - 0.55 * leaf;
      engrave(
        grid,
        contour(
          [x, y],
          [
            x + side * 1.2,
            y - 1.5,
            x + side * 2.1,
            y - 2,
            x + side * 3,
            y - 2.5,
          ],
        ),
        light(sage, 0.68),
      );
    }
    const end = side < 0 ? grid.left + 3.2 : right - 3.2;
    const at = (distance: number) => end - side * distance;
    const top = grid.top + 3.2;
    const shoulder = Math.min(23.5, width * 0.22);
    engrave(
      grid,
      contour(
        [end, top + height * 0.67],
        [end + side, top + 40, end + side, top + 20, at(3), top + 13],
        [at(6.3), top + 10.5, at(10), top + 11.6, at(11), top + 5.9],
        [at(12), top + 2, at(17), top, at(shoulder), top],
      ),
      light(bronze, 0.5),
    );
    engrave(
      grid,
      contour(
        [at(1.4), top + 31],
        [at(3), top + 18, at(9), top + 16, at(15.4), top + 11],
        [at(21), top + 3.5, at(26), top + 3.2, at(shoulder + 10), top + 2],
      ),
      light(bronze, 0.67),
    );
    for (let j = 0; j < 5; j++) {
      const angle = 0.34 + j * 0.29,
        r = 8.5 - 1.4 * Math.abs(j - 2);
      const cx = at(3),
        cy = top + 3.1;
      engrave(
        grid,
        contour(
          [cx, cy],
          [
            at(4.9),
            cy + 0.8,
            at(4 + r * Math.cos(angle)),
            cy + 1.8 + r * Math.sin(angle),
            at(2 + r * Math.cos(angle)),
            cy + r * Math.sin(angle),
          ],
          [
            at(2.3 + r * Math.cos(angle)),
            cy + (r - 2) * Math.sin(angle),
            at(3),
            cy + 1.6,
            cx,
            cy,
          ],
        ),
        light(bronze, 0.62 + 0.12 * Math.cos(j + time * 0.42)),
      );
    }
    const start = bottom - (side < 0 ? 5.8 : 9.8);
    const stemHeight = Math.min(
      height * (side < 0 ? 0.41 : 0.29),
      side < 0 ? 50 : 38,
    );
    const tipX = side < 0 ? 15.4 : 12;
    const stem = (v: number) =>
      at(
        3 +
          tipX * v -
          5 * Math.sin(v * Math.PI) +
          0.9 * v * Math.sin(time * 0.5 + v),
      );
    const spine = Array.from({ length: 23 }, (_, k): [number, number] => {
      const v = k / 22;
      return [stem(v), start - stemHeight * v];
    });
    engrave(grid, spine, light(sage, 0.78));
    for (let j = 0; j < 6; j++) {
      const v = 0.24 + j * 0.135,
        x = stem(v),
        y = start - stemHeight * v;
      const dx = -side * (4.9 - 1.6 * v + 0.48 * Math.cos(time * 0.54 - v * 2));
      const xx = x + dx,
        yy = y - 1.5;
      engrave(
        grid,
        contour([x, y], [x + dx * 0.45, y - 3.3, xx, y - 4.3, xx, yy]),
        light(sage, 0.79),
      );
      grid.region(xx - 2.6, yy - 0.9, xx + 2.6, yy + 3.3, (px, py, i, k) => {
        const h = (py - yy) / 3.2;
        const spread =
          (1.25 + h * 0.86) * Math.sqrt(clamp(1.1 - (h - 0.67) ** 2));
        if (
          h < 0 ||
          h > 0.84 + 0.15 * Math.cos((px - xx) * 3.5) ||
          Math.abs(px - xx) > spread
        )
          return;
        grid.cell(
          i,
          k,
          h > 0.62 ? "u" : "o",
          light(ivory, 0.47 + 0.32 * (1 - Math.abs(px - xx) / 2.5)),
        );
      });
    }
    for (let j = 0; j < 2; j++) {
      const dx = -side * (j ? 11 : 7),
        rise = j ? 14.6 : 21.5;
      grid.polygon(
        contour(
          [stem(0), start],
          [
            stem(0) + dx * 0.7,
            start - 6,
            stem(0) + dx * 1.35,
            start - rise + 4,
            stem(0) + dx,
            start - rise,
          ],
          [
            stem(0) + dx * 0.22,
            start - rise + 7,
            stem(0) + dx * 0.29,
            start - 5,
            stem(0),
            start,
          ],
        ),
        (x, y, i, k) => {
          const midrib =
            Math.abs(x - stem(0) - (dx * (start - y)) / rise) < 0.7;
          grid.cell(i, k, midrib ? "/" : "v", light(sage, midrib ? 0.77 : 0.4));
        },
      );
    }
  }
  const cx = right - Math.min(23, width * 0.23),
    cy = bottom - 8;
  const transform = (x: number, y: number): [number, number] => [
    cx + x * 0.97 + y * 0.24,
    cy - x * 0.24 + y * 0.97,
  ];
  const corners = [
    transform(-7.6, -4.8),
    transform(7.6, -4.8),
    transform(7.6, 4.8),
    transform(-7.6, 4.8),
  ];
  grid.polygon(corners, (_x, _y, i, j) =>
    grid.cell(i, j, ".", light(ivory, 0.36)),
  );
  engrave(grid, [...corners, corners[0]], light(bronze, 0.78));
  engrave(
    grid,
    [corners[0], transform(0, 1.45), corners[1]],
    light(ivory, 0.83),
  );
  grid.point(...transform(0, 1.25), "O", light(colors[1], 1.12));
}

function shedOuterPetal(s: Scene, flower: Flower) {
  const time = s.time % 18;
  const drift = s.value.drift / 100;
  const flight = clamp((time - 8.1) / 3.8);
  const lift = Math.sin(Math.PI * flight);
  const fold = clamp((time - 15.2) / 2.6);
  const anchorX = flower.x + flower.r * 0.81;
  const anchorY = flower.y + flower.r * 0.33;
  const x =
    anchorX * (1 - flight) +
    (55.8 - 3.2 * fold) * flight +
    lift * Math.sin(flight * 5) * (1.4 + 6.5 * drift);
  const y = anchorY * (1 - flight ** 1.3) + (73.8 + 2.1 * fold) * flight ** 1.3;
  const twist = flight * Math.PI * 1.12;
  const radius =
    Math.min(3.4, flower.r * 0.32) *
    (1 - fold) *
    clamp(time * 1.5) *
    clamp(drift * 10);
  if (radius < 0.09) return;
  const width = Math.max(
    0.31,
    radius * (0.13 + 0.87 * Math.abs(Math.cos(twist))),
  );
  const tilt = 0.44 + 0.6 * lift - 0.78 * flight;
  const cs = Math.cos(tilt),
    sn = Math.sin(tilt);
  const span = radius * 1.36;
  s.grid.region(x - span, y - span, x + span, y + span, (xx, yy, i, j) => {
    const u = ((xx - x) * cs + (yy - y) * sn) / width;
    const v =
      (-(xx - x) * sn + (yy - y) * cs) / (radius * (0.94 - 0.39 * flight));
    const curl = u * u + v * v;
    if (curl > 1 || v > 0.76 - 0.36 * Math.abs(u)) return;
    const rim = clamp((curl - 0.42) * 1.8);
    const pigment = mix(
      s.colors[0],
      s.colors[2],
      0.26 + 0.6 * rim + 0.14 * Math.cos(twist),
    );
    s.grid.cell(
      i,
      j,
      rim > 0.58 ? "v" : Math.abs(u) < 0.21 ? "/" : "c",
      light(pigment, 0.86 + 0.2 * rim),
    );
  });
}

export function renderRose(s: Scene) {
  floristPrint(s);
  const blooms = placeBlooms(s);
  wrapStems(s, blooms);
  for (let i = 0; i < 31; i++) {
    const a = i * 2.39996,
      edge = 0.7 + 0.25 * hash(i, 0, s.seed);
    const sway = Math.sin(s.time * 0.66 + a) * 0.48;
    leaf(
      s,
      50 + 34 * edge * Math.cos(a) + sway,
      50 + 22 * edge * Math.sin(a),
      a + 0.34 * sway,
      4.4 + 2.6 * hash(i, 2, s.seed),
      1.9,
    );
  }
  openPetals(s, blooms);
  if (blooms.length) shedOuterPetal(s, blooms[blooms.length - 1]);
  const dedication =
    s.formationTime === undefined
      ? (s.time - 11) * 1.3
      : (s.formationTime - 4.85) / 0.95;
  if (dedication > 0) {
    const lines = (s.message ?? "FOR YOU").split(/\r?\n/).slice(0, 2);
    lines.forEach((line, i) =>
      s.grid.caption(
        line,
        Math.min(101, s.grid.top + s.grid.rows * s.grid.dy - 2.5 * s.grid.dy) +
          i * Math.max(3.5, s.grid.dy),
        light(s.colors[4], clamp(dedication)),
      ),
    );
  }
}
