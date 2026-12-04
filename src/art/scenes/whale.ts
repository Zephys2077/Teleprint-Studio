import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";
import { contour, engrave } from "./etching";
import { actorSpace, easeBetween } from "./gesture";

type Point = readonly [number, number];

const back: Point[] = [
  [8, 62],
  [10, 58.8],
  [15, 55.5],
  [23, 51.9],
  [31, 48.2],
  [41, 44.5],
  [49, 43.9],
  [57, 44.8],
  [62, 45.3],
  [65, 44.4],
  [68.1, 40.7],
  [69.8, 40.1],
  [69.9, 43.0],
  [71.1, 45.1],
  [76, 44.9],
  [82, 42.5],
  [85, 40.8],
];
const belly: Point[] = [
  [8, 62],
  [10, 64.8],
  [16, 68.9],
  [23, 71.8],
  [30, 72.1],
  [37, 70.9],
  [45, 68.5],
  [53, 64.6],
  [61, 59.1],
  [70, 52.1],
  [78, 47.8],
  [85, 43.5],
];

function profile(points: Point[], x: number) {
  let end = 1;
  while (end < points.length - 1 && x > points[end][0]) end++;
  const a = points[end - 1],
    b = points[end];
  const before = points[Math.max(0, end - 2)],
    after = points[Math.min(points.length - 1, end + 1)];
  const span = b[0] - a[0],
    t = clamp((x - a[0]) / span);
  const dy = b[1] - a[1];
  const slope = (p: Point, q: Point) => {
    const tangent = ((q[1] - p[1]) / (q[0] - p[0])) * span;
    return Math.sign(tangent) === Math.sign(dy)
      ? Math.sign(dy) * Math.min(2 * Math.abs(dy), Math.abs(tangent))
      : 0;
  };
  return (
    a[1] +
    t * t * (3 - 2 * t) * dy +
    t * (1 - t) * ((1 - t) * slope(before, b) - t * slope(a, after))
  );
}

export function bendSpine(x: number, phase: number) {
  const tail = clamp((x - 32) / 53);
  return (
    1.6 * Math.sin(phase * 0.49) -
    1.35 * Math.cos(phase * 0.28) +
    7.8 * tail ** 1.75 * Math.sin(phase - 1.46 * tail)
  );
}

export function whaleTravel(s: Scene) {
  const phase =
    s.time * (0.13 + s.value.glide * 0.0052) + hash(2, 7, s.seed) * 1.2;
  const beat = phase % TAU;
  const recover = easeBetween(0.15, 2.95, beat);
  const push = easeBetween(3.05, 4.15, beat);
  const travel = recover - push;
  return { x: -5.5 + 12 * travel, y: 2.3 - 4.8 * travel, phase };
}

export function pleatThroat(
  x: number,
  y: number,
  lip: number,
  underside: number,
) {
  const depth = clamp((y - lip) / Math.max(0.4, underside - lip));
  const direction = x * 0.14 + depth * 5.6 + 1.2 * Math.sin(x * 0.061) * depth;
  const ridge = 0.5 + 0.5 * Math.cos(direction * TAU);
  return { depth, ridge };
}

export function castSunshafts(s: Scene) {
  const { grid, time, colors } = s;
  const intensity = s.value.rays / 100;
  grid.each((x, y, i, j) => {
    const sunward = clamp((119 - y) / 104);
    const plane =
      (x - 0.45 * y) / (1 + 0.0017 * clamp(y + 16, 0, 150)) +
      2.8 * Math.sin(time * 0.16 + y * 0.016);
    const veil =
      0.5 +
      0.5 *
        Math.cos(plane * 0.106 + 0.78 * Math.sin(plane * 0.15 + time * 0.12));
    const filament =
      0.5 +
      0.5 * Math.cos(plane * 1.41 + 0.84 * Math.sin(y * 0.06 + time * 0.22));
    const grain = hash(i, j, s.seed);
    const beam =
      veil ** 5 * (0.3 + 0.7 * filament ** 2) * sunward ** 1.18 * intensity;
    const density = clamp(beam * 2.03 - grain * 0.31);
    if (density > 0.055)
      grid.cell(
        i,
        j,
        density > 0.54 ? "|" : density > 0.25 ? ":" : ".",
        light(
          mix(colors[1], colors[2], 0.46 + 0.35 * filament),
          0.21 + 0.68 * density,
        ),
      );
    if (y < 20 && intensity > 0.02) {
      const distance = 19.2 - y + 2.1 * Math.sin(x * 0.083 + time * 0.27);
      const shoal = clamp(distance / 9);
      const latitude = Math.log1p(Math.max(0, distance) * 0.19) * 10.7;
      const swell = Math.sin(
        latitude +
          x * 0.035 -
          time * 0.95 +
          0.92 * Math.sin(x * 0.102 - time * 0.41),
      );
      const cross = Math.sin(0.154 * x + latitude * 0.38 + time * 0.67);
      const lip = clamp(1 - Math.abs(swell + 0.63 * cross - 0.14) * 2.85);
      const opening = 0.55 + 0.45 * Math.cos((x - 25) * 0.056 + 0.5 * cross);
      const water = intensity * shoal * (0.14 + opening * 0.54 + lip * 0.72);
      if (water > 0.055)
        grid.cell(
          i,
          j,
          lip > 0.43 ? mark("~coO", lip) : mark(".,:xcn", water),
          light(mix(colors[1], colors[4], 0.29 + 0.64 * lip), water),
        );
    }
  });
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  for (let n = 0; n < Math.ceil((width * height) / 62); n++) {
    const depth = hash(n, 1, s.seed);
    const x =
      grid.left +
      ((hash(n, 2, s.seed) + time * (0.0017 + depth * 0.0011)) % 1) * width;
    const y =
      grid.top +
      ((hash(n, 3, s.seed) + time * (0.0019 + depth * 0.0024)) % 1) * height;
    grid.point(
      x,
      y,
      depth > 0.94 ? "'" : ".",
      light(colors[2], 0.14 + depth ** 3 * 0.42),
    );
  }
}

const calfBody = contour(
  [0, 0],
  [1.5, -2.8, 7.2, -6.7, 13.5, -6.4],
  [17.7, -6.3, 21.1, -5.3, 24.6, -4.9],
  [26.8, -5.4, 28, -7.1, 28.6, -6.8],
  [28.9, -5.4, 28.5, -4.4, 29.3, -4.3],
  [32, -3.6, 36.2, -3.5, 38, -4.0],
  [38.9, -3.5, 38.2, -2.5, 37.8, -2.4],
  [30.5, -0.4, 22.4, 3.5, 15.5, 4.6],
  [8.3, 6.1, 1.4, 4.5, 0, 0],
);

export function shelterCalf(s: Scene, phase: number) {
  const { grid, colors } = s;
  const clock = phase % TAU;
  const gather = easeBetween(0.15, 3.25, clock);
  const first = easeBetween(3.52, 4.05, clock);
  const second = easeBetween(4.08, 4.7, clock);
  const shelter = 0.46 * first + 0.54 * second;
  const x = 15.6 + 14 * (gather - shelter);
  const y = 34 + 4.5 * (shelter - gather) + 1.6 * Math.cos(phase);
  const stroke = Math.sin(Math.PI * first) + Math.sin(Math.PI * second);
  const pitch = -0.1 + 0.16 * stroke - 0.06 * Math.sin(phase);
  const tail = Math.sin(phase - 0.9) * 0.5 + 1.15 * stroke;
  const cos = Math.cos(pitch),
    sin = Math.sin(pitch);
  function pose([u, v]: Point): Point {
    const bend = 2.65 * clamp((u - 19) / 19) ** 1.3 * tail;
    return [x + u * cos - (v + bend) * sin, y + u * sin + (v + bend) * cos];
  }
  function inkShape(shape: readonly Point[], ink: number, glyph: string) {
    grid.polygon(shape.map(pose), (_x, _y, i, j) =>
      grid.cell(i, j, glyph, ink),
    );
  }
  const far = light(colors[1], 0.73);
  inkShape(
    [
      [37, -3],
      [34, -4.5],
      [32.5, -9 + tail],
      [35, -7.3],
      [38.2, -4.1],
      [42.7, -4.7],
      [44.2, -5.6 + tail],
      [41.8, -2.4],
      [38, -2.25],
    ],
    far,
    "n",
  );
  grid.polygon(calfBody.map(pose), (xx, yy, i, j) => {
    const dx = xx - x,
      dy = yy - y;
    const u = dx * cos + dy * sin;
    const v = -dx * sin + dy * cos - 2.65 * clamp((u - 19) / 19) ** 1.3 * tail;
    const ripple = 0.5 + 0.5 * Math.cos(u * 0.42 + v * 0.63 - phase * 0.35);
    const throat = v > 0.28 + 0.063 * u && u < 19.8;
    const lightSide =
      0.4 + 0.29 * Math.exp(-((v + 3.0) ** 2) / 5.6) + 0.13 * ripple;
    const tone = throat
      ? 0.56 + 0.24 * Math.cos(v * 3.1 + u * 0.38)
      : lightSide;
    grid.cell(
      i,
      j,
      throat ? mark(":/onO", tone) : mark(":ixnuOQ", tone),
      light(
        throat
          ? mix(colors[2], colors[4], 0.54)
          : mix(colors[1], colors[2], lightSide),
        tone * 1.28,
      ),
    );
  });
  const finTip = 12.5 + 2.4 * Math.sin(phase * 1.25);
  inkShape(
    [
      [13, 1.5],
      [16.1, 3.9],
      [19.4, finTip],
      [17.5, finTip - 1.1],
      [13.8, 7.8],
      [12.2, 3.3],
    ],
    light(colors[3], 0.93),
    "/",
  );
  grid.stroke(
    ...pose([1.8, 0.3]),
    ...pose([7.2, 0.15]),
    "-",
    light(colors[0], 0.56),
  );
  grid.point(...pose([10.4, -0.82]), "o", colors[4]);
}

function finBlade(
  s: Scene,
  root: Point,
  turn: Point,
  tip: Point,
  breadth: number,
  phase: number,
  near: boolean,
  fluke = false,
) {
  const { grid, colors } = s;
  const count = Math.ceil(
    ((Math.hypot(tip[0] - root[0], tip[1] - root[1]) + breadth) / grid.dx) *
      2.2,
  );
  const hinge = bendSpine(root[0], phase);
  for (let n = 0; n <= count; n++) {
    const t = n / count,
      a = 1 - t;
    const x = a * a * root[0] + 2 * a * t * turn[0] + t * t * tip[0];
    const y = a * a * root[1] + 2 * a * t * turn[1] + t * t * tip[1];
    const vx = a * (turn[0] - root[0]) + t * (tip[0] - turn[0]);
    const vy = a * (turn[1] - root[1]) + t * (tip[1] - turn[1]);
    const length = Math.hypot(vx, vy) || 1;
    const blade = breadth * (0.46 * a + 0.8 * Math.sin(Math.PI * t) ** 0.68);
    const bend = fluke ? hinge : bendSpine(x, phase);
    const steps = Math.max(1, Math.ceil((blade * 3) / grid.dx));
    for (let k = 0; k <= steps; k++) {
      const v = (2 * k) / steps - 1;
      const dx = x - (vy / length) * blade * v;
      const dy = y + (vx / length) * blade * v;
      const edge = v > 0.7;
      const dapple =
        0.5 + 0.5 * Math.sin(28 * t + 3 * v + 2 * Math.sin(t * 14));
      const ink = fluke
        ? mix(
            colors[1],
            colors[2],
            0.25 + 0.46 * (1 - v * v) + (edge ? 0.27 : 0),
          )
        : near
          ? mix(colors[2], colors[4], edge ? 0.92 : 0.28 + 0.41 * dapple)
          : mix(colors[0], colors[2], 0.3 + 0.33 * dapple);
      grid.point(
        dx,
        dy + bend,
        edge ? "/" : mark(":itxoO%", 0.28 + 0.49 * dapple),
        light(
          ink,
          (edge ? 0.98 : 0.65 + 0.24 * dapple) * (near || fluke ? 1 : 0.83),
        ),
      );
    }
  }
}

function kelpBank(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.dx * grid.cols,
    right = grid.left + width;
  const bottom = grid.top + grid.dy * grid.rows;
  const floorAt = (x: number) =>
    bottom -
    5.8 -
    5.6 * Math.cos(0.057 * (x - grid.left)) -
    3.1 * Math.sin(x * 0.16 + 0.74) -
    1.8 * Math.cos(x * 0.29);
  grid.region(grid.left, bottom - 17, right, bottom, (x, y, i, j) => {
    const depth = y - floorAt(x);
    if (depth < 0) return;
    const facet =
      0.5 + 0.5 * Math.sin(x * 0.48 + depth * 0.31 + Math.cos(x * 0.11));
    const ridge = depth < grid.dy ? 1 : Math.exp(-depth / 6) * facet;
    grid.cell(
      i,
      j,
      depth < grid.dy
        ? "~"
        : mark(".,:ison", ridge * 0.65 + 0.19 * hash(i, j, s.seed)),
      light(
        mix(colors[0], colors[2], 0.37 + 0.24 * facet),
        0.34 + 0.43 * ridge,
      ),
    );
  });
  const verdigris = mix(colors[1], colors[3], 0.24);
  for (const [edge, offset, height] of [
    [1, 23.5 - grid.left, Math.max(20, floorAt(23.5) - 63)],
    [1, 5, 39],
    [1, 12.5, 24],
    [1, 18, 17],
    [-1, 3.8, 32],
    [-1, 8.5, 38],
    [-1, 16, 21],
  ]) {
    const root = edge > 0 ? grid.left + offset : right - offset;
    const foot = floorAt(root) + 1.0;
    const spine = (u: number): Point => [
      root +
        u *
          (3.1 * Math.sin(u * 5 - time * 0.59 + root * 0.24) +
            4.1 * Math.sin(time * 0.33 + u * 2) +
            edge * 2),
      foot - height * u,
    ];
    const path = Array.from({ length: 14 }, (_, k) => spine(k / 13));
    engrave(grid, path, light(verdigris, 0.76));
    for (let node = 0; node < 7; node++) {
      const u = 0.18 + node * 0.11;
      const [x, y] = spine(u);
      const side = (node % 2 ? 1 : -1) * edge;
      const len = (1 - 0.69 * u) * (5 + 0.14 * height);
      const tip = y - len * (1 + 0.17 * Math.sin(time * 0.48 + node));
      const bend = x + side * len;
      const left: Point[] = [],
        rightEdge: Point[] = [];
      for (let z = 0; z <= 10; z++) {
        const t = z / 10;
        const belly = Math.sin(Math.PI * t) ** 0.8;
        const curl = 1.5 * Math.sin(time * 0.5 + u * 5) * belly;
        const ax = x + (bend - x) * (1 - (1 - t) ** 2) + curl;
        const ay = y + (tip - y) * t + 2.1 * belly;
        const thickness = (0.75 + 0.18 * len) * belly;
        left.push([ax - thickness * 0.76, ay - side * thickness * 0.47]);
        rightEdge.push([ax + thickness * 0.76, ay + side * thickness * 0.47]);
      }
      const blade = [...left, ...rightEdge.reverse()];
      grid.polygon(blade, (xx, yy, i, j) => {
        const curl =
          0.5 + 0.5 * Math.sin((xx - bend) * 1.25 + (yy - tip) * 0.41);
        grid.cell(
          i,
          j,
          mark(",:iux", 0.25 + curl * 0.64),
          light(verdigris, 0.56 + 0.41 * curl + (0.07 * s.value.rays) / 100),
        );
      });
      grid.point(x, y - 0.5, "o", light(colors[2], 0.75));
    }
  }
}

function herringSchool(s: Scene) {
  const { grid, colors, time, seed } = s;
  const right = grid.left + grid.dx * grid.cols;
  const lower = grid.top + grid.dy * grid.rows;
  const shoalX = right - 16.5 + 5 * Math.sin(time * 0.26);
  const shoalY = lower - 32.5 + 2.3 * Math.cos(time * 0.38);
  for (let n = 0; n < 32; n++) {
    const u = hash(n, 19, seed);
    const spread = Math.sin(Math.PI * u) * (hash(n, 22, seed) - 0.5);
    const x = shoalX - u * 32 + spread * 5;
    const y = shoalY + 5.8 * Math.sin(u * 3.9 + time * 0.27) + 12.5 * spread;
    const glint = 0.5 + 0.5 * Math.cos(u * 5.3 - time * 0.92);
    const body = light(
      mix(colors[2], colors[4], 0.18 + glint * 0.4),
      0.47 + 0.43 * glint,
    );
    grid.stroke(x, y, x + 1.4 + u, y - 0.27, "c", body);
    grid.point(
      x + 1.95 + u,
      y - 0.36,
      ">",
      light(colors[1], 0.68 + 0.31 * glint),
    );
  }
}

export function renderWhale(s: Scene) {
  castSunshafts(s);
  herringSchool(s);
  kelpBank(s);
  const travel = whaleTravel(s);
  const phase = travel.phase;
  shelterCalf(s, phase);
  s = actorSpace(s, travel.x, travel.y);
  const { grid, colors } = s;
  const beat = (s.value.fins / 100) * Math.sin(phase - 0.9);
  finBlade(
    s,
    [34, 63],
    [30, 72],
    [27 + beat * 2, 82 + beat * 3],
    2.8,
    phase,
    false,
  );
  finBlade(
    s,
    [84, 42],
    [77, 37.4],
    [73, 24 + beat * 3],
    4.15,
    phase,
    false,
    true,
  );
  finBlade(
    s,
    [84, 42],
    [90.5, 40.3],
    [97.3, 43.2 - beat * 3.5],
    3.4,
    phase,
    false,
    true,
  );
  const bodies = new Map<
    number,
    { top: number; bottom: number; bend: number }
  >();
  grid.region(8, 31, 85, 79, (x, y, i, j) => {
    if (x < 8 || x > 85) return;
    let section = bodies.get(i);
    if (!section) {
      section = {
        top: profile(back, x),
        bottom: profile(belly, x),
        bend: bendSpine(x, phase),
      };
      bodies.set(i, section);
    }
    const { top, bottom, bend } = section;
    const v = y - bend;
    if (v < top || v > bottom) return;
    const z = (v - top) / Math.max(0.2, bottom - top);
    const grain = hash(Math.floor(x * 1.16), Math.floor(v * 1.16), s.seed);
    const lip =
      62.0 - 0.052 * (x - 8) - 2.6 * Math.sin(Math.PI * clamp((x - 8) / 31));
    const pleated = x < 56 && v > lip && (x < 39 || v > lip + (x - 39) * 0.26);
    let ink: number, glyph: string;
    if (pleated) {
      const { depth, ridge } = pleatThroat(x, v, lip, bottom);
      const relief = 0.44 + 0.48 * ridge + 0.17 * Math.sin(Math.PI * depth);
      ink = light(mix(colors[2], colors[4], 0.26 + 0.54 * depth), relief);
      glyph =
        ridge > 0.7 ? "O" : mark(".,:icxno", relief * 0.86 + grain * 0.13);
    } else {
      const caustic =
        0.5 +
        0.5 *
          Math.cos(
            x * 0.26 + v * 0.35 + 1.6 * Math.sin(x * 0.12 - phase * 0.23),
          );
      const shoulder = Math.exp(
        -(((x - 38) / 20) ** 2) - ((z - 0.41) / 0.24) ** 2,
      );
      const flank =
        0.26 +
        0.41 * (1 - z) +
        0.22 * caustic ** 2 +
        0.25 * shoulder +
        0.07 * grain;
      ink = light(
        mix(colors[1], colors[2], 0.18 + 0.7 * (1 - z) ** 3),
        flank + 0.06 * s.sound,
      );
      glyph = mark(".,:;icnuoOQ8%", flank + 0.11 * grain);
    }
    if (x < 32 && Math.abs(v - lip) < grid.dy * 0.48) {
      ink = light(colors[0], 0.7);
      glyph = "=";
    }
    if (x < 28 && z < 0.22 && grain > 0.56) {
      ink = light(colors[3], 0.73);
      glyph = "o";
    }
    const skim = Math.exp(
      -(((z - 0.18 - 0.047 * Math.sin(x * 0.125)) / 0.15) ** 2),
    );
    const crest =
      skim *
      (0.5 + 0.5 * Math.cos(0.16 * x - 0.31 * phase)) *
      clamp((x - 14) / 17) *
      (s.value.rays / 100);
    if (crest > 0.03) {
      ink = mix(ink, colors[4], crest * 0.87);
      if (crest > 0.27) glyph = mark("rnoO8", clamp(crest + grain * 0.21));
    }
    if (pleated) {
      const reflect =
        (Math.exp(-(((z - 0.82) / 0.14) ** 2)) *
          (0.58 + 0.42 * Math.cos((x - 19) * 0.19)) *
          s.value.rays) /
        100;
      ink = mix(ink, colors[4], reflect * 0.82);
    }
    if (v - top < 0.65 && x > 27) {
      ink = light(colors[2], 0.96);
      glyph = "~";
    }
    grid.cell(i, j, glyph, ink);
  });
  const eyeY = 57.7 + bendSpine(33, phase);
  grid.region(30.4, eyeY - 1.8, 36.1, eyeY + 1.9, (x, y, i, j) => {
    const radius = Math.hypot((x - 33.2) / 2.65, (y - eyeY) / 1.45);
    if (radius > 1) return;
    const ridge = radius > 0.7;
    grid.cell(
      i,
      j,
      ridge ? "~" : "o",
      ridge ? light(colors[2], 0.82) : light(colors[0], 0.53),
    );
  });
  grid.point(32.7, eyeY - 0.29, "'", colors[4]);
  finBlade(
    s,
    [41, 61.5],
    [44 + beat * 3.1, 76.9],
    [61 + beat * 9, 86.2 - beat * 6.5],
    3.65,
    phase,
    true,
  );
}
