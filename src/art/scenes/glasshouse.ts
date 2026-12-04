import { clamp, hash, light, mark, mix, rgb, type Scene } from "../grid";
import { contour, type Point } from "./etching";
import { curve, ellipseMark, field, phase, smooth } from "./printBench";

function house(s: Scene) {
  const f = field(s);
  const bay = Math.min(f.width * 0.72, f.height * 0.99);
  const cx = f.left + f.width * 0.47,
    sill = f.top + f.height * 0.79;
  const shoulder = sill - Math.min(bay * 0.49, f.height * 0.38);
  const crown = f.top + f.height * 0.08;
  const plant = Math.min(bay * 1.05, (sill - crown) * 1.1);
  return { f, bay, cx, sill, shoulder, crown, plant };
}
type House = ReturnType<typeof house>;

export function raiseArches(s: Scene, h: House) {
  const { grid, colors, seed } = s,
    { f, sill, bay, shoulder, crown } = h;
  grid.each((x, y, i, j) => {
    if (y > sill) {
      const brickRow = Math.floor((y - sill) / 5.4);
      const horizontal = phase(y - sill, 5.4) < grid.dy * 0.57;
      const join = phase(x + (brickRow % 2) * 6.9, 13.8) < grid.dx * 0.71;
      if (horizontal || join)
        grid.cell(i, j, horizontal ? "-" : "|", light(colors[1], 0.55));
      return;
    }
    const hill =
      shoulder +
      bay * (0.2 + 0.07 * Math.sin(x * 0.12) + 0.052 * Math.sin(x * 0.32));
    const forest = Math.sin(x * 0.73 + Math.sin(x * 0.2) * 0.7);
    const grain = hash(i, j, seed);
    if (y > hill && (forest > 0.62 || grain > 0.79))
      grid.cell(
        i,
        j,
        mark(".:,i", grain),
        light(colors[2], 0.23 + 0.12 * grain),
      );
    else if (grain > 0.987) grid.cell(i, j, ".", light(colors[3], 0.37));
  });
  const first = Math.floor((f.left - h.cx) / bay),
    last = Math.ceil((f.right - h.cx) / bay);
  for (let index = first; index <= last; index++) {
    const x = h.cx + index * bay,
      radius = bay * 0.49;
    const shade = index === 0 ? 1 : 0.73;
    for (let edge = 0; edge < 2; edge++) {
      const r = radius - edge * 1.9,
        top = crown + edge * 2;
      const rib = contour(
        [x - r, sill],
        [x - r, sill - 3, x - r, shoulder + 3, x - r, shoulder],
        [
          x - r,
          shoulder - (shoulder - top) * 0.56,
          x - r * 0.58,
          top + 0.6,
          x,
          top,
        ],
        [
          x + r * 0.58,
          top + 0.6,
          x + r,
          shoulder - (shoulder - top) * 0.56,
          x + r,
          shoulder,
        ],
        [x + r, shoulder + 3, x + r, sill - 3, x + r, sill],
      );
      curve(
        s,
        rib,
        light(colors[edge === 0 ? 3 : 1], shade * (edge === 0 ? 0.89 : 1.1)),
      );
    }
    for (let n = -2; n <= 2; n++) {
      const a = (n * Math.PI) / 6,
        xx = x + radius * Math.sin(a),
        yy = shoulder - (shoulder - crown) * Math.cos(a);
      curve(
        s,
        [
          [x, shoulder],
          [xx, yy],
        ],
        light(colors[2], shade * 0.56),
      );
      if (n % 2 === 0) grid.point(xx, yy, "o", light(colors[4], shade * 0.84));
    }
    for (let k = -1; k <= 1; k++) {
      const xx = x + k * radius * 0.5;
      curve(
        s,
        [
          [xx, shoulder],
          [xx, sill],
        ],
        light(colors[3], 0.62 * shade),
        "|",
      );
      for (const yy of [
        shoulder,
        shoulder + (sill - shoulder) * 0.5,
        sill - 1.3,
      ])
        grid.point(xx, yy, "+", light(colors[4], 0.8 * shade));
    }
    for (const u of [0, 0.5]) {
      const yy = shoulder + (sill - shoulder) * u;
      curve(
        s,
        [
          [x - radius, yy],
          [x + radius, yy],
        ],
        light(colors[2], shade * 0.64),
        "-",
      );
    }
  }
  grid.stroke(f.left, sill, f.right, sill, "=", light(colors[3], 0.82));
  grid.stroke(
    f.left,
    sill + 2.2,
    f.right,
    sill + 2.2,
    "-",
    light(colors[1], 0.96),
  );
  for (let i = first * 3 - 1; i <= last * 3 + 1; i++) {
    const x = h.cx + bay * (i / 3 + 0.115),
      w = 3.8 + hash(i, 8, seed) * 2.1;
    if (x < f.left - w || x > f.right + w) continue;
    const col = mix(colors[1], colors[3], 0.52);
    grid.polygon(
      [
        [x - w, sill - w],
        [x + w, sill - w],
        [x + w * 0.66, sill - 0.6],
        [x - w * 0.65, sill - 0.6],
      ],
      (_x, _y, colIndex, row) =>
        grid.cell(colIndex, row, "x", light(col, 0.61)),
    );
    grid.stroke(
      x - w - 0.4,
      sill - w,
      x + w + 0.4,
      sill - w,
      "=",
      light(col, 0.91),
    );
    for (let k = -1; k <= 1; k++) {
      const y = sill - w;
      curve(
        s,
        contour(
          [x, y],
          [
            x + k * 0.7,
            y - 2,
            x + k * 3.4,
            y - 5.7,
            x + k * 4.1,
            y - 5.5 + Math.abs(k) * 0.75,
          ],
        ),
        light(colors[2], 0.71),
      );
    }
  }
}

function fern(
  s: Scene,
  base: Point,
  size: number,
  dir: number,
  exposure: number,
) {
  const { grid, colors, time: clock } = s;
  const stem = (t: number): Point => [
    base[0] +
      dir *
        size *
        (0.7 * t +
          0.08 * t * t +
          0.009 * t * t * Math.sin(clock * 0.51 + t * 3)),
    base[1] - size * (0.92 * t - 0.22 * t * t),
  ];
  const tint = mix(colors[2], colors[4], 0.2);
  for (let n = 0; n < 16; n++) {
    const t = 0.1 + n * 0.055;
    const len = Math.sin((0.065 + t * 0.925) * Math.PI) ** 0.72 * size * 0.255;
    for (const side of [-1, 1]) {
      const [x, y] = stem(t + (side > 0 ? 0.015 : 0));
      const vx = dir * (side < 0 ? -0.42 : 1.07) * len,
        vy = (side < 0 ? -1.04 : 0.007) * len;
      const dx = side < 0 ? dir : dir * 0.1,
        dy = side < 0 ? -0.16 : -1;
      const w = Math.max(0.5, len * 0.19);
      const blade = contour(
        [x, y],
        [
          x + vx * 0.32 + dx * w,
          y + vy * 0.32 + dy * w,
          x + vx * 0.73 + dx * w * 0.48,
          y + vy * 0.73 + dy * w * 0.48,
          x + vx,
          y + vy,
        ],
        [
          x + vx * 0.71 - dx * w * 0.32,
          y + vy * 0.71 - dy * w * 0.32,
          x + vx * 0.28 - dx * w * 0.65,
          y + vy * 0.28 - dy * w * 0.65,
          x,
          y,
        ],
      );
      grid.polygon(blade, (xx, yy, i, j) => {
        const vein = Math.sin((xx * 0.5 + yy * 0.42 + side) * 2);
        grid.cell(
          i,
          j,
          mark("vxX%#", 0.52 + 0.31 * vein),
          light(tint, exposure * (0.66 + 0.19 * vein)),
        );
      });
      curve(
        s,
        contour(
          [x, y],
          [
            x + vx * 0.22 + dx * w * 0.18,
            y + vy * 0.22 + dy * w * 0.18,
            x + vx * 0.74,
            y + vy * 0.74,
            x + vx,
            y + vy,
          ],
        ),
        light(
          mix(colors[3], colors[4], 0.49),
          exposure * (side < 0 ? 0.94 : 0.8),
        ),
      );
    }
  }
  curve(
    s,
    Array.from({ length: 29 }, (_, i) => stem(i / 28)),
    light(colors[4], exposure),
  );
}

export function unfoldFern(s: Scene, h: House) {
  const { f, plant, sill } = h,
    baseX = h.cx - plant * 0.44;
  const bottom = Math.min(f.bottom - 3, sill + plant * 0.13);
  fern(s, [h.cx + plant * 0.8, sill], plant * 0.39, -1, 0.55);
  fern(s, [baseX, bottom], plant * 0.62, 1, 0.61);
  fern(s, [baseX, bottom], plant, 1, 1.04);
  fern(s, [baseX, bottom], plant * 0.46, -1, 0.64);
  const radius = plant * 0.104,
    potY = bottom + plant * 0.15;
  const clay = mix(s.colors[1], s.colors[3], 0.57);
  s.grid.polygon(
    [
      [baseX - radius, bottom],
      [baseX + radius, bottom],
      [baseX + radius * 0.61, potY],
      [baseX - radius * 0.61, potY],
    ],
    (x, _y, i, j) => {
      const side = (x - baseX) / radius,
        value = 0.63 + 0.26 * (1 - Math.abs(side + 0.3));
      s.grid.cell(
        i,
        j,
        mark("ixtX", value + 0.1 * Math.cos(x * 1.8)),
        light(clay, value),
      );
    },
  );
  ellipseMark(
    s,
    baseX,
    bottom,
    radius * 1.09,
    Math.max(0.8, radius * 0.14),
    light(s.colors[3], 0.76),
    "=",
  );
  curve(
    s,
    [
      [baseX - radius * 0.95, bottom + 2],
      [baseX + radius * 0.95, bottom + 2],
    ],
    light(clay, 0.83),
    "-",
  );
}

function drop(
  s: Scene,
  x: number,
  y: number,
  r: number,
  stretch: number,
  opacity: number,
) {
  const { grid, colors } = s,
    ry = r * stretch;
  const left = Math.max(0, Math.floor((x - r - grid.left) / grid.dx));
  const right = Math.min(
    grid.cols - 1,
    Math.floor((x + r - grid.left) / grid.dx),
  );
  const top = Math.max(0, Math.floor((y - ry - grid.top) / grid.dy));
  const bottom = Math.min(
    grid.rows - 1,
    Math.floor((y + ry - grid.top) / grid.dy),
  );
  // Read the fern marks before writing the lens to avoid feeding a pixel back into itself.
  const samples: { i: number; j: number; glyph: string; ink: number }[] = [];
  for (let j = top; j <= bottom; j++)
    for (let i = left; i <= right; i++) {
      const u = (grid.left + (i + 0.5) * grid.dx - x) / r,
        v = (grid.top + (j + 0.5) * grid.dy - y) / ry;
      const round = u * u + v * v;
      if (round > 1) continue;
      const sx = Math.round(i - (u * r * 0.49) / grid.dx + 0.7),
        sy = Math.round(j - (v * ry * 0.48) / grid.dy + 0.5);
      const k =
        (clamp(sy, 0, grid.rows - 1) * grid.cols +
          clamp(sx, 0, grid.cols - 1)) *
        4;
      let glyph = String.fromCharCode(grid.data[k + 3] || 46);
      let ink = mix(
        rgb(grid.data[k], grid.data[k + 1], grid.data[k + 2]),
        colors[2],
        0.17,
      );
      if (round > 0.58) {
        glyph = Math.abs(u) > 0.74 ? "|" : v > 0 ? "u" : ".";
        ink = light(colors[3], 0.71 + 0.22 * v);
      }
      if ((u + 0.33) ** 2 + (v + 0.46) ** 2 < 0.11) {
        glyph = "o";
        ink = colors[4];
      }
      const here = (j * grid.cols + i) * 4;
      if (opacity < 0.16) continue;
      samples.push({
        i,
        j,
        glyph,
        ink: mix(
          rgb(grid.data[here], grid.data[here + 1], grid.data[here + 2]),
          ink,
          opacity,
        ),
      });
    }
  for (const a of samples) grid.cell(a.i, a.j, a.glyph, a.ink);
}

export function gatherRain(s: Scene, h: House) {
  const { grid, colors, time } = s,
    { f, bay, sill } = h,
    rate = s.value.rain / 100;
  const r = 1.4 + s.value.droplet * 0.037,
    t = phase(time - 8.7, 11);
  const baseX = h.cx + h.plant * 0.12,
    baseY = sill - h.plant * 0.3;
  // The drops stay on the outer face of the pane and end at the gutter.
  for (let n = 0; n < Math.ceil(f.width * f.height * 0.0022); n++) {
    const x = f.left + f.width * hash(n, 15, s.seed),
      y = f.top + (sill - f.top) * hash(n, 26, s.seed);
    const intensity = hash(n, 32, s.seed);
    const pulse = phase(time * (0.058 + rate * 0.065) + intensity, 1);
    if (
      intensity > rate + 0.09 ||
      (Math.abs(x - baseX) < r * 2 && Math.abs(y - baseY) < r * 4)
    )
      continue;
    const yy = y + pulse ** 3 * 4;
    if (yy >= sill - 1) continue;
    const shade = Math.sin(Math.PI * pulse);
    grid.point(
      x,
      yy,
      intensity > 0.46 ? "'" : ".",
      light(colors[3], 0.26 + 0.48 * shade),
    );
    if (intensity < rate * 0.19 && shade > 0.45)
      grid.point(x, yy + grid.dy, ":", light(colors[2], 0.48));
  }
  if (t >= 5.8) {
    const age = t - 5.8,
      enter = smooth(0, 1.1, age);
    const approach = smooth(1.15, 5.2, age);
    drop(s, baseX, baseY, r * (0.48 + 0.2 * enter), 1, enter);
    drop(
      s,
      baseX - (1 - approach) * r * 1.85,
      baseY - (1 - approach) * r * 3.8,
      r * (0.41 + 0.15 * enter),
      1.13,
      enter,
    );
  } else {
    const running = smooth(0.4, 3.35, t),
      yy = baseY + (sill - baseY - 1.25) * running;
    const xx = baseX + 0.015 * bay * Math.sin(running * 4.1);
    const fade = 1 - smooth(3.29, 3.8, t);
    if (t > 0.55 && fade > 0.15)
      curve(
        s,
        [
          [xx, yy - r * 1.9],
          [xx + 0.33, yy - r * 0.62],
        ],
        light(colors[3], 0.46 * fade),
        "'",
      );
    drop(
      s,
      xx,
      yy,
      r * (0.81 + 0.19 * smooth(0, 0.28, t)),
      1 + 0.27 * Math.sin(running * Math.PI),
      fade,
    );
    const echo = smooth(3.15, 4.7, t) * (1 - smooth(4.7, 5.7, t));
    if (echo > 0)
      grid.stroke(
        xx,
        sill,
        xx + bay * 0.1 * echo,
        sill,
        "~",
        light(colors[4], 0.52 + 0.32 * echo),
      );
  }
}

export function renderGlasshouse(s: Scene) {
  const frame = house(s);
  raiseArches(s, frame);
  unfoldFern(s, frame);
  gatherRain(s, frame);
}
