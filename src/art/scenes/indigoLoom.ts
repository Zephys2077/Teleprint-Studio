import { hash, light, mark, mix, type Scene } from "../grid";
import { contour, type Point } from "./etching";
import { curve, ellipseMark, field, phase, smooth } from "./printBench";

function loom(s: Scene) {
  const f = field(s),
    width = Math.min(f.width * 0.87, f.height * 1.32),
    height = Math.min(f.height * 0.85, width * 1.24);
  const cx = f.left + f.width * 0.5,
    top = f.top + (f.height - height) * 0.5;
  const left = cx - width * 0.5,
    right = cx + width * 0.5;
  const clock = (s.time * s.value.pace) / 100 + 2.2;
  const half = Math.floor(clock / 4),
    t = phase(clock, 4),
    forward = half % 2 === 0;
  const travel = smooth(0.48, 2.45, t),
    shuttle = forward ? travel : 1 - travel;
  const beat = smooth(2.52, 3, t) * (1 - smooth(3.05, 3.69, t));
  const takeup = half + smooth(2.85, 3.14, t);
  const at = (u: number, v: number): Point => [
    left + u * width,
    top + v * height,
  ];
  return {
    f,
    at,
    left,
    right,
    width,
    height,
    top,
    shuttle,
    beat,
    takeup,
    t,
    forward,
  };
}
type Loom = ReturnType<typeof loom>;

function timber(s: Scene, p: Point[], ink: number, vertical = false) {
  s.grid.polygon(p, (x, y, i, j) => {
    const grain =
      0.5 +
      0.5 *
        Math.sin(
          (vertical ? x : y) * 4 + 0.63 * Math.sin((vertical ? y : x) * 0.12),
        );
    s.grid.cell(
      i,
      j,
      mark(vertical ? "i|txH" : "-:+=X", grain),
      light(ink, 0.54 + 0.36 * grain),
    );
  });
  curve(s, [...p, p[0]], light(ink, 1.09));
}

export function dressWarp(s: Scene, l: Loom) {
  const { colors, grid } = s,
    { f, at } = l;
  grid.each((x, y, i, j) => {
    const seam = x * 0.075 - y * 0.018;
    if (
      Math.abs(Math.sin(seam * Math.PI)) < 0.039 ||
      (hash(i >> 2, j, s.seed) > 0.973 && Math.sin(x * 0.1 + y * 0.51) > 0.7)
    )
      grid.cell(i, j, ":", light(colors[2], 0.3));
  });
  for (const u of [-0.023, 0.979]) {
    timber(
      s,
      [at(u, -0.045), at(u + 0.042, -0.045), at(u + 0.042, 1.05), at(u, 1.05)],
      colors[3],
      true,
    );
    for (const v of [0.045, 0.185, 0.8, 0.97]) {
      const [x, y] = at(u + 0.02, v);
      ellipseMark(s, x, y, 1.12, 1.12, colors[2], "o");
    }
  }
  timber(
    s,
    [
      at(-0.024, -0.025),
      at(1.023, -0.025),
      at(1.023, 0.082),
      at(-0.024, 0.082),
    ],
    colors[3],
  );
  timber(
    s,
    [at(0.01, 0.906), at(0.99, 0.906), at(0.99, 0.931), at(0.01, 0.931)],
    mix(colors[1], colors[3], 0.48),
  );
  for (const v of [0.025, 0.064, 0.952]) {
    curve(
      s,
      [at(0.019, v), at(0.98, v)],
      light(colors[v === 0.064 ? 4 : 1], 0.57),
      "-",
    );
  }
  const count = 35,
    open = Math.sin(Math.PI * smooth(0.1, 2.72, l.t)) * (l.forward ? 1 : -1);
  for (let n = 0; n < count; n++) {
    const u = 0.05 + (n * 0.9) / (count - 1),
      v = 0.567 + 0.045 * (n % 2 === 0 ? 1 : -1) * open;
    const pigment =
      n % 5 === 0
        ? mix(colors[2], colors[4], 0.38)
        : n % 2
          ? colors[2]
          : mix(colors[1], colors[2], 0.65);
    const path = [
      at(u, 0.082),
      at(0.5 + (u - 0.5) * 0.975, l.t < 2.8 ? 0.335 : 0.34),
      at(0.5 + (u - 0.5) * 0.962, v),
    ];
    curve(s, path, light(pigment, 0.58 + (0.22 * (n % 3)) / 2), "|");
  }
  // The outboard yarn reels also anchor the composition on a deep or wide frame.
  const overhang = (f.width - l.width) * 0.5;
  for (const side of [-1, 1]) {
    const outboard = overhang > 22;
    const x = outboard
      ? side < 0
        ? l.left - overhang * 0.48
        : l.right + overhang * 0.48
      : l.left + l.width * (side < 0 ? 0.2 : 0.8);
    const y = outboard
      ? l.top + l.height * 0.72
      : Math.min(f.bottom - 2, l.top + l.height + 4);
    const size = outboard ? Math.min(8, overhang * 0.23) : 3;
    ellipseMark(s, x, y, size, size * 0.75, light(colors[2], 0.7), "=");
    for (let n = -2; n <= 2; n++)
      grid.stroke(
        x - size * 0.69,
        y + n * 0.22 * size,
        x + size * 0.69,
        y + n * 0.22 * size,
        "-",
        light(colors[4], 0.49),
      );
    ellipseMark(
      s,
      x,
      y - size * 0.78,
      size * 0.85,
      0.55,
      light(colors[3], 0.94),
      "=",
    );
    ellipseMark(
      s,
      x,
      y + size * 0.78,
      size * 0.85,
      0.55,
      light(colors[3], 0.86),
      "=",
    );
    curve(
      s,
      [
        [x - size * 1.3, y + size * 0.92],
        [x + size * 1.3, y + size * 0.92],
      ],
      light(colors[3], 0.61),
      "-",
    );
    if (outboard)
      curve(
        s,
        [
          [x, y + size],
          [x, y + size * 1.8],
          [side < 0 ? l.left : l.right, y + size * 2.1],
        ],
        light(colors[1], 0.86),
      );
  }
}

export function beatPick(s: Scene, l: Loom) {
  const { colors, grid } = s,
    { at } = l;
  const start = 0.573,
    end = 0.91,
    x0 = l.left + 0.045 * l.width,
    x1 = l.right - 0.045 * l.width;
  const pick = Math.max(1.45, l.height * 0.02);
  const rowShift = l.takeup * pick;
  const spacing = 6 + s.value.spacing * 0.12;
  const cloth = (u: number, v: number): Point => at(0.5 + (u - 0.5) * 0.905, v);
  grid.polygon(
    [cloth(0, start), cloth(1, start), cloth(1, end), cloth(0, end)],
    (x, y, i, j) => {
      const a = x - x0,
        b = y - l.top - l.height * start - rowShift;
      const stripe = phase(a, spacing * 2);
      const chevron = Math.abs(stripe - spacing);
      const row = Math.floor(b / pick),
        offset = phase(chevron * 0.73 + row * 1.28, 10);
      const over = (Math.floor(a / 1.65) + row) % 2 === 0;
      const c =
        offset < 2.3
          ? mix(colors[2], colors[4], 0.84)
          : offset < 5.3
            ? colors[2]
            : colors[1];
      const selvage = x - x0 < l.width * 0.027 || x1 - x < l.width * 0.027;
      const shade =
        0.74 + 0.17 * Math.cos(a * 0.25) + 0.08 * Math.sin((y - l.top) * 0.18);
      grid.cell(
        i,
        j,
        selvage
          ? "|"
          : over
            ? offset < 2.3
              ? "X"
              : "%"
            : offset < 2.3
              ? "x"
              : "+",
        light(selvage ? colors[2] : c, shade * (over ? 1 : 0.76)),
      );
    },
  );
  for (let n = 0; n < 44; n++) {
    const u = n / 43;
    const fringe = contour(cloth(u, end), [
      ...cloth(u, end + 0.03),
      ...cloth(u + 0.003, end + 0.048),
      ...cloth(
        u + 0.002 * Math.sin(n),
        end + 0.052 + (0.017 * ((n * 11) % 5)) / 4,
      ),
    ]);
    curve(s, fringe, light(n % 5 === 0 ? colors[4] : colors[2], 0.67), "i");
  }
  const y = 0.46 + l.beat * 0.11;
  for (let k = 0; k < 51; k++) {
    const u = 0.049 + (k * 0.902) / 50;
    curve(s, [at(u, y - 0.047), at(u, y + 0.01)], light(colors[2], 0.66), "|");
  }
  curve(
    s,
    [at(0.044, y - 0.047), at(0.956, y - 0.047)],
    light(colors[3], 0.79),
    "=",
  );
  const atStart = l.forward ? 0.048 : 0.952;
  const laid = smooth(2.43, 3.01, l.t);
  const shuttleEye = 0.184 + 0.63 * l.shuttle + (l.forward ? -0.08 : 0.08);
  const endSelvage = l.forward ? 0.952 : 0.048;
  const threadEnd = shuttleEye + (endSelvage - shuttleEye) * laid;
  const threadY = 0.38 + 0.187 * laid;
  const tailY = 0.564;
  const midpoint = (atStart + threadEnd) * 0.5;
  curve(
    s,
    contour(at(atStart, tailY), [
      ...at(midpoint, tailY + 0.008 * (1 - laid)),
      ...at(midpoint, threadY + 0.02),
      ...at(threadEnd, threadY),
    ]),
    colors[4],
  );
  curve(
    s,
    [cloth(0, start), cloth(1, start)],
    light(colors[4], 0.71 + 0.23 * l.beat),
    "=",
  );
}

const boat = contour(
  [-1, 0.1],
  [-0.84, -0.34, -0.5, -0.62, -0.2, -0.66],
  [0.12, -0.7, 0.56, -0.5, 1, -0.88],
  [0.92, -0.32, 0.68, 0.26, 0.44, 0.41],
  [-0.1, 0.72, -0.75, 0.77, -1, 0.1],
);
export function throwShuttle(s: Scene, l: Loom) {
  const { colors, grid } = s;
  const [cx, cy] = l.at(
    0.184 + 0.63 * l.shuttle,
    0.357 + 0.025 * Math.sin(l.shuttle * Math.PI),
  );
  const unit = (x: number, y: number): Point => [
    cx + x * l.width * 0.157,
    cy + y * l.height * 0.062 - x * l.height * 0.018,
  ];
  const outside = boat.map(([x, y]) => unit(x, y));
  grid.polygon(outside, (x, y, i, j) => {
    const grain = 0.5 + 0.5 * Math.sin(y * 1.9 + x * 0.31);
    grid.cell(
      i,
      j,
      mark("+xX##", grain),
      light(mix(colors[3], colors[4], 0.12), 0.78 + 0.21 * grain),
    );
  });
  curve(s, outside, colors[3]);
  const hole = contour(
    unit(-0.59, -0.07),
    [...unit(-0.44, -0.38), ...unit(0.13, -0.53), ...unit(0.53, -0.27)],
    [...unit(0.48, 0.08), ...unit(-0.18, 0.31), ...unit(-0.59, -0.07)],
  );
  grid.polygon(hole, (_x, _y, i, j) =>
    grid.cell(i, j, ".", light(colors[0], 0.84)),
  );
  curve(s, [unit(-0.49, 0.035), unit(0.43, -0.19)], light(colors[4], 0.88));
  for (let i = 0; i < 9; i++) {
    const u = -0.35 + i * 0.078,
      y = -0.04 - 0.19 * (u + 0.35);
    curve(
      s,
      [unit(u, y - 0.14), unit(u + 0.04, y + 0.13)],
      i % 3 === 0 ? colors[4] : colors[2],
      "/",
    );
  }
  curve(
    s,
    contour(unit(-0.89, -0.02), [
      ...unit(-0.6, -0.55),
      ...unit(0.22, -0.71),
      ...unit(0.57, -0.52),
    ]),
    colors[4],
  );
}

export function renderIndigoLoom(s: Scene) {
  const frame = loom(s);
  dressWarp(s, frame);
  beatPick(s, frame);
  throwShuttle(s, frame);
}
