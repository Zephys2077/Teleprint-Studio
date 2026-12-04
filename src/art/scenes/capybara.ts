import { clamp, ellipse, hash, light, mark, mix, type Scene } from "../grid";
import { contour, engrave } from "./etching";
import { easeBetween } from "./gesture";

const chinX = 77;
const chinContact = 7.6;
const bathCycle = 11.4;

function waveAge(s: Scene) {
  return (((s.time - chinContact) % bathCycle) + bathCycle) % bathCycle;
}

function pose(s: Scene) {
  const breath = Math.sin(s.time * 0.61);
  const sleepy = (s.time + 2.1) % 8.6;
  const yawn =
    sleepy > 4.1 && sleepy < 6.8
      ? Math.sin((Math.PI * (sleepy - 4.1)) / 2.7) ** 2
      : 0;
  const twitch =
    Math.max(0, Math.sin(s.time * 1.13)) ** 19 * Math.sin(s.time * 13);
  const clock = s.time % bathCycle;
  const dip =
    easeBetween(6.45, chinContact, clock) * (1 - easeBetween(7.7, 8.8, clock));
  const tilt = 0.017 * Math.sin(s.time * 0.5) + 0.14 * yawn - 0.1 * dip;
  const rest = 67 + breath * s.value.bob * 0.27 + s.sound * 0.8;
  const lip = 0.8 + 0.087 * (chinX - 65) - 0.0016 * (chinX - 73) ** 2;
  const chin =
    lip +
    0.55 +
    (chinX - 61) * yawn * 0.3 +
    9.2 * (1 - ((chinX - 65) / 18.9) ** 2) ** 0.51;
  const touching = waterHeight(s) - chin + (chinX - 38) * tilt + 0.45;
  return {
    height: rest + (touching - rest) * dip,
    tilt,
    gape: yawn,
    ear: 1.4 * twitch,
    breath,
  };
}

function waterHeight(s: Scene) {
  return 78 + (s.value.waterline - 65) * 0.32;
}

const crown: [number, number][] = [
  [16, 9],
  [18, 1.5],
  [25, -3.2],
  [32, -7],
  [35, -12.6],
  [40, -18.5],
  [46, -20.8],
  [52, -20.2],
  [58, -17.4],
  [63.5, -13.6],
  [69, -13.7],
  [74.6, -15.3],
  [79.8, -13.8],
  [82.7, -10.7],
  [84.7, -5.2],
  [85.1, -1.4],
];

function profile(x: number) {
  let i = 1;
  while (i + 1 < crown.length && crown[i][0] < x) i++;
  const [xa, ya] = crown[i - 1],
    [xb, yb] = crown[i];
  const t = clamp((x - xa) / (xb - xa));
  return ya + (yb - ya) * t;
}

export function shadeCoat(
  s: Scene,
  x: number,
  y: number,
  i: number,
  j: number,
  p = pose(s),
) {
  const { colors, seed, time } = s;
  const v = y - p.height + (x - 38) * p.tilt;
  if (x < 2 || x > 86 || v < -28 || v > 32) return;
  const grain = hash(Math.floor(x * 1.3), Math.floor(v * 1.3), seed);
  const backCenter = 11.8 + 0.4 * p.breath;
  const rear = ellipse(x, v, 30.8, backCenter, 27, 17.2);
  const nearEar = ellipse(
    x + (v + 20) * 0.31,
    v,
    38.1 + p.ear * 0.65,
    -19.5,
    4.2,
    6.2,
  );
  const farEar = ellipse(x - 0.2 * (v + 19), v, 46.5, -21.5, 2.9, 3.9);
  const backArc = Math.max(0, 1 - ((x - 30.8) / 27) ** 2);
  const backTop = backCenter - 17.2 * Math.sqrt(backArc);
  const top = x < 16 ? backTop : Math.min(profile(x), backTop);
  const lip = 0.8 + 0.087 * (x - 65) - 0.0016 * (x - 73) ** 2;
  const lowerLip = lip + 0.55 + Math.max(0, x - 61) * p.gape * 0.3;
  const chin = Math.max(0, 1 - ((x - 65) / 18.9) ** 2) ** 0.51;
  const head = x >= 16 && x <= 85.1 && v >= top && v < lip + (x < 59 ? 17 : 0);
  const jaw = x > 42 && x < 84 && v >= lowerLip && v < lowerLip + 9.2 * chin;
  const cocoa = mix(0x24181c, colors[0], 0.38);
  if ((nearEar < 1 && v < -13.2) || (farEar < 1 && v < top)) {
    const d = nearEar < 1 ? nearEar : farEar;
    const inside = d < 0.57 && v < -18;
    return {
      g: inside ? mark(".,:c", grain) : mark("vnuoO", grain),
      c: inside
        ? light(mix(cocoa, colors[2], 0.29), 0.73)
        : light(mix(colors[0], colors[4], 0.46), 1.14),
    };
  }
  if (!head && !jaw && rear > 1) {
    if (x > 62 && x < 80 && v > lip && v < lowerLip && p.gape > 0.12) {
      const tongue = ellipse(x, v, 73.5, lowerLip - 1, 7.7, 1.4);
      return {
        g: tongue < 1 ? "u" : ".",
        c: tongue < 1 ? mix(colors[2], 0xab6068, 0.62) : light(cocoa, 0.65),
      };
    }
    return;
  }
  const blink = Math.max(0, 1 - Math.abs(((time + 1.2) % 5.3) - 0.2) / 0.2);
  const lid = Math.max(0.17, 1 - 0.9 * blink - 0.73 * p.gape);
  const eye = ellipse(x, v, 55.8, -9.6, 2.7, 2.95 * lid);
  const socket = ellipse(x, v, 55.5, -10.4, 4.1, 3.5);
  if (eye < 1) {
    const glint = lid > 0.65 && ellipse(x, v, 56.5, -10.3, 1.05, 0.96) < 1;
    return {
      g: glint ? "*" : lid < 0.4 ? "-" : "@",
      c: glint ? light(colors[4], 1.38) : light(cocoa, 0.18),
    };
  }
  const nose = ellipse(x - 0.25 * (v + 8), v, 80.5, -8.2, 2.5, 1.65);
  if (nose < 1)
    return { g: nose > 0.62 ? "c" : "@", c: light(cocoa, 0.3 + 0.48 * nose) };
  if (x > 64 && Math.abs(v - lip) < 0.6)
    return { g: "_", c: light(cocoa, 0.55) };

  const cheek = clamp(1 - ellipse(x, v, 56, -0.3, 15, 12));
  const pad = clamp(1 - ellipse(x, v, 75, -2.8, 10, 7.4));
  const nape = clamp((45 - x) / 23);
  const direction =
    x * 0.54 + v * (0.18 - 0.55 * nape) + 0.9 * Math.sin(v * 0.29);
  const fur = Math.cos(direction);
  const upperLight = clamp(1 - (v - top) / 37);
  const highlight = Math.exp(-((v - top - 1.0) ** 2) / 6.5);
  const cheekCrease =
    Math.exp(-((v - (1.7 + 0.039 * (x - 59) ** 2)) ** 2) / 4.3) * cheek;
  let tone = clamp(
    0.32 +
      0.29 * upperLight +
      0.12 * cheek +
      0.15 * highlight -
      0.16 * nape -
      0.21 * cheekCrease +
      0.095 * fur +
      0.09 * grain,
  );
  if (jaw && x > 61) tone = tone * 0.78 + 0.18 * chin;
  if (socket < 1 && v < -9.6) tone += 0.14;
  const whisker = pad > 0.18 && (i + 2 * j) % 5 === 0;
  const muzzle = clamp((x - 65) / 14) * clamp((v + 11) / 10);
  const auburn = mix(cocoa, colors[0], 0.48 + 0.47 * cheek);
  const sunlit = mix(colors[1], colors[4], 0.42 + 0.31 * upperLight);
  const pigment = mix(
    auburn,
    sunlit,
    clamp((tone - 0.27) * 1.65 - 0.17 * muzzle),
  );
  return {
    g: whisker
      ? ":"
      : mark(
          nape > 0.55 ? ".,/ijfvwnO" : ".,:icurnoxO8",
          0.07 + tone * 0.72 + grain * 0.18,
        ),
    c: light(pigment, whisker ? 0.54 : 0.69 + 0.56 * tone),
  };
}

interface Fruit {
  x: number;
  y: number;
  r: number;
  rotation: number;
  floating: boolean;
  leaf: boolean;
}

function drawFruit(s: Scene, f: Fruit, index: number) {
  const { grid, colors, seed } = s;
  const amber = mix(colors[2], colors[1], f.floating ? 0.59 : 0.07);
  const shadow = mix(colors[0], colors[2], 0.27);
  const wetY = f.y + f.r * 0.6;
  if (f.floating) {
    for (let band = 0; band < 3; band++) {
      const t = (band + 0.7) / 3.7;
      const shimmer = Math.sin(s.time * 1.34 + index * 2.1 + band);
      const x = f.x + shimmer * (0.4 + t * 1.2);
      const y = wetY + (band + 1) * grid.dy;
      const halfWidth = f.r * (0.78 - 0.46 * t);
      grid.stroke(
        x - halfWidth,
        y,
        x + halfWidth,
        y,
        band === 1 ? "~" : "-",
        light(amber, (0.4 - 0.22 * t) * (0.82 + 0.18 * shimmer)),
      );
    }
    for (let n = 0; n < 30; n++) {
      const angle = (n / 29) * Math.PI;
      const x = f.x + (f.r + 2.2) * Math.cos(angle);
      const y = wetY + 1.1 * Math.sin(angle);
      grid.point(x, y, n % 4 ? "-" : "~", light(colors[3], 0.5));
    }
  }
  grid.region(
    f.x - f.r - 1,
    f.y - f.r - 5,
    f.x + f.r + 2,
    f.y + f.r + 1,
    (x, y, i, j) => {
      const u = (x - f.x) / f.r,
        v = (y - f.y) / (f.r * 0.86);
      const d = u * u + v * v;
      if (d <= 1 && (!f.floating || y <= wetY)) {
        const grain = hash(i, j, seed + index),
          z = Math.sqrt(1 - d);
        const sun = clamp(z * 0.58 - u * 0.44 - v * 0.7);
        const lobes =
          0.049 *
          Math.cos(10 * Math.atan2(u, z + 0.13) + f.rotation + 0.44 * v);
        const bloom = Math.exp(-((u + 0.37) ** 2 + (v + 0.44) ** 2) * 17);
        const tone = clamp(0.1 + 0.84 * sun + lobes + 0.06 * grain);
        const body = mix(shadow, amber, clamp(tone * 1.28));
        const pigment = mix(body, colors[4], bloom * 0.57 + sun * 0.09);
        const dimple = Math.exp(
          -((u + 0.07) ** 2 / 0.048 + (v + 0.75) ** 2 / 0.021),
        );
        const glyph =
          dimple > 0.5
            ? "+"
            : mark(".,:irounO8%", 0.09 + 0.61 * sun + 0.24 * grain);
        grid.cell(i, j, glyph, light(pigment, 0.6 + 0.52 * sun));
      } else if (f.leaf) {
        const lx = x - f.x,
          ly = y - (f.y - f.r * 0.8);
        const angle = f.rotation,
          co = Math.cos(angle),
          si = Math.sin(angle);
        const a = (lx * co + ly * si) / (f.r * 0.87);
        const b = (-lx * si + ly * co) / (f.r * 0.34);
        if (a > 0 && a < 1 && Math.abs(b) < Math.sin(Math.PI * a))
          grid.cell(
            i,
            j,
            Math.abs(b) < 0.22 ? "/" : "v",
            light(colors[3], 0.85 + 0.43 * (1 - Math.abs(b))),
          );
      }
    },
  );
}

export function floatOranges(s: Scene) {
  const { grid, value, time, seed } = s;
  const clock = s.formationTime ?? time;
  const count = Math.round(value.stack);
  const largest = count > 4 ? 5.45 : 6.55;
  const animal = pose(s);
  let level = animal.height - 20.6 - 9 * animal.tilt;
  for (let k = 0; k < count; k++) {
    const r = largest - 0.4 * k;
    const age = clock - (0.78 + 0.93 * k);
    if (age < 0) break;
    const drop =
      age < 0.6
        ? -11.2 * (1 - (age / 0.6) ** 2)
        : -1.3 *
          Math.exp(-5.1 * (age - 0.6)) *
          Math.abs(Math.sin((age - 0.6) * 12.4));
    const lean =
      0.86 * Math.sin(1.8 * k + 0.82) +
      k * 0.24 * Math.sin(time * 0.56 + k * 0.49);
    drawFruit(
      s,
      {
        x:
          46.8 +
          lean -
          k * 5.8 * animal.tilt +
          0.34 * k * Math.sin(time * 0.72 - k * 0.43),
        y: level - r * 0.79 + drop,
        r,
        rotation: k % 2 ? -0.68 : -2.51,
        floating: false,
        leaf: k === count - 1 || k === 1,
      },
      k,
    );
    level -= r * 1.48;
  }
  const span = grid.cols * grid.dx,
    n = Math.max(4, Math.ceil(span / 28));
  const water = waterHeight(s);
  const depthRange = Math.min(
    32,
    (grid.top + grid.rows * grid.dy - water - 8) * 0.77,
  );
  for (let k = 0; k < n; k++) {
    const jitter = hash(k, 31, seed);
    const depth = 0.08 + 0.81 * hash(k, 7, seed);
    const x =
      grid.left +
      ((k + 0.12 + 0.7 * hash(k, 17, seed)) * span) / n +
      1.9 * Math.sin(time * 0.43 + k);
    const radius = (2.45 + 0.85 * jitter) * (0.89 + 0.42 * depth);
    const restY =
      water +
      radius * 0.86 +
      1.4 +
      depthRange * depth +
      1.4 * Math.sin(k * 2.3 + time * 0.3);
    const distance = Math.hypot(
      x - chinX,
      (restY + radius * 0.6 - water) / 0.44,
    );
    const sinceArrival = waveAge(s) - distance / 14;
    const rock =
      sinceArrival > 0 && sinceArrival < 2
        ? Math.sin(5.8 * sinceArrival) *
          Math.exp(-1.7 * sinceArrival) *
          (1 - easeBetween(1.4, 2, sinceArrival)) *
          Math.sqrt(value.ripple / 100)
        : 0;
    drawFruit(
      s,
      {
        x,
        y: restY - rock * 3.2,
        r: radius,
        rotation: -0.62 + 0.72 * rock,
        floating: true,
        leaf: k % 3 === 0,
      },
      count + k,
    );
  }
}

function bambooGarden(s: Scene) {
  const { grid, colors, time, seed } = s;
  const span = grid.cols * grid.dx;
  const right = grid.left + span;
  const h = waterHeight(s);
  const jade = mix(colors[3], colors[4], 0.23);
  const bark = mix(colors[0], colors[3], 0.54);
  for (let cane = 0; cane < 6; cane++) {
    const anchor =
      cane < 4
        ? grid.left + [0, 6, 14, 22][cane]
        : right + (cane === 4 ? 4 : -5);
    const height = h - grid.top + 7 - hash(cane, 1, seed) * 19;
    const lean = [-8, 5, -7, -10, 8, 7][cane];
    const radius = cane % 3 === 0 ? 1.2 : 0.84;
    const breeze = 1.8 * Math.sin(time * 0.42 + cane * 0.73);
    const xAt = (t: number) => anchor + t * lean + t * t * breeze;
    const yAt = (t: number) => h - 2 - height * t;
    const count = Math.ceil(height / 10);
    const reflection = Math.min(
      height * 0.55,
      grid.top + grid.rows * grid.dy - h,
    );
    for (let k = 0; k < 26; k++) {
      const t = k / 25,
        y = h + reflection * t;
      const water = Math.sin(t * 17 + time * 0.83 + cane);
      if (water < -0.17) continue;
      const x = xAt(t * 0.47) + water * (0.75 + 3.1 * t);
      grid.stroke(
        x - 0.6 - 1.7 * t,
        y,
        x + 1.5 + 1.2 * t,
        y,
        "~",
        light(jade, (0.47 - 0.18 * t) * (0.77 + water * 0.23)),
      );
    }
    for (let k = 0; k < count; k++) {
      const a = k / count,
        b = (k + 1) / count,
        x = xAt(b),
        y = yAt(b);
      grid.stroke(xAt(a), yAt(a), x, y, "|", light(bark, 0.53));
      grid.stroke(
        xAt(a) + radius,
        yAt(a),
        x + radius,
        y,
        "i",
        light(jade, 0.69),
      );
      grid.stroke(x - 0.5, y, x + radius + 0.5, y, "=", light(jade, 0.89));
      if (k < 2 || (k + cane) % 3 !== 0) continue;
      const side = (k + 2 * cane) % 4 < 2 ? 1 : -1;
      const length = 9 + 7 * hash(cane, k + 9, seed);
      engrave(
        grid,
        contour(
          [x, y],
          [x + side * 3, y - 4, x + side * 7, y - 5, x + side * length, y - 6],
        ),
        light(jade, 0.65),
      );
      for (let leaf = 0; leaf < 5; leaf++) {
        const t = (leaf + 1) / 6,
          xx = x + side * length * t,
          yy = y - 6 * Math.sqrt(t);
        const dy = leaf % 2 ? -3.6 : 4.5;
        const dx = side * (3 + 4.7 * Math.sin(t * Math.PI));
        const flicker = Math.sin(time * 0.68 + k + t * 3) * 0.62;
        grid.polygon(
          [
            [xx, yy],
            [xx + dx * 0.41, yy + dy * 0.28 - 1.1],
            [xx + dx, yy + dy + flicker],
            [xx + dx * 0.36, yy + dy * 0.6 + 0.6],
          ],
          (_px, _py, i, j) => {
            grid.cell(
              i,
              j,
              dx * dy < 0 ? "/" : "\\",
              light(jade, 0.5 + 0.3 * t),
            );
          },
        );
      }
    }
  }
  const hook = right - Math.min(span * 0.17, 23),
    top = grid.top + 7;
  const sway = Math.sin(time * 0.55) * 1.1;
  const cx = hook + sway,
    cy = top + 13.8;
  const lamp = mix(colors[2], colors[4], 0.43);
  grid.stroke(right + 1, top - 3, hook, top, "-", light(bark, 1.16));
  grid.stroke(hook, top, cx, cy - 7.5, "|", light(jade, 0.72));
  grid.region(cx - 6, cy - 7.6, cx + 6, cy + 7.6, (x, y, i, j) => {
    const v = (y - cy) / 7.5;
    const width = 5.6 * (0.6 + 0.4 * Math.cos((v * Math.PI) / 2));
    const u = (x - cx) / width;
    if (Math.abs(u) > 1) return;
    const rib = 0.5 + 0.5 * Math.cos(v * 24);
    const sun = (1 - u * u) * (1 - v * v);
    grid.cell(
      i,
      j,
      Math.abs(v) > 0.83 ? "=" : rib > 0.7 ? "-" : "o",
      Math.abs(v) > 0.83
        ? light(bark, 0.92)
        : light(lamp, 0.25 + 0.36 * sun + 0.18 * rib),
    );
  });
  grid.stroke(
    cx,
    cy + 7.5,
    cx + sway * 0.5,
    cy + 11.1,
    ":",
    light(colors[2], 0.74),
  );
  const bottom = grid.top + grid.rows * grid.dy;
  for (let n = 0; n < 20; n++) {
    const t = n / 20,
      y = h + t * Math.max(15, bottom - h);
    const xx = cx + Math.sin(y * 0.42 - time * 0.76) * (1 + 2.8 * t);
    if (Math.cos(n * 1.3 - time) > -0.48)
      grid.stroke(
        xx - 0.6 - 3 * t,
        y,
        xx + 0.9 + t * 2,
        y,
        "~",
        light(lamp, (0.76 - 0.58 * t) * (0.85 + 0.15 * Math.sin(time + t * 8))),
      );
  }
}

function springStones(s: Scene, farBank: boolean) {
  const { grid, colors, seed } = s;
  const bottom = grid.top + grid.rows * grid.dy,
    right = grid.left + grid.cols * grid.dx;
  const wet = mix(colors[0], colors[3], 0.66);
  const water = waterHeight(s);
  const stones = farBank
    ? [
        [grid.left + 2, water - 1.2, 14.6, 6.9],
        [grid.left + 13.7, water - 0.2, 9.8, 4.6],
        [grid.left + 24.1, water + 0.2, 7, 3.1],
        [right - 1.3, water - 1.1, 13.5, 6.1],
        [right - 11.7, water - 0.4, 5.9, 2.9],
      ]
    : [
        [grid.left - 3, bottom + 2, 22, 10],
        [grid.left + 14, bottom + 2.4, 11, 6.6],
        [right + 5, bottom + 2, 18, 7.6],
      ];
  for (const [cx, cy, rx, ry] of stones) {
    grid.region(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, i, j) => {
      const u = (x - cx) / rx,
        v = (y - cy) / ry;
      if (farBank && y > water + 0.44 * Math.cos(x * 0.35 + s.time)) return;
      const r = u * u + (v + 0.08 * Math.sin(u * 7)) ** 2;
      if (r > 1) return;
      const face = clamp(0.53 - u * 0.26 - v * 0.54);
      const moss = v < -0.56 + 0.12 * Math.sin(u * 7) && face > 0.56;
      const n = hash(i, j, seed);
      grid.cell(
        i,
        j,
        mark(moss ? ".:rvxn" : ".,:/xo", 0.29 * face + 0.68 * n),
        light(
          moss ? mix(colors[3], colors[4], 0.18) : wet,
          0.23 + 0.55 * face + 0.1 * n,
        ),
      );
    });
  }
}

export function renderCapybara(s: Scene) {
  bambooGarden(s);
  springStones(s, true);
  const h = waterHeight(s),
    animal = pose(s);
  s.grid.each((x, y, i, j) => {
    const meniscus = h + 0.42 * Math.sin(x * 0.28 + s.time * 0.77);
    if (y < meniscus) {
      const pixel = shadeCoat(s, x, y, i, j, animal);
      if (pixel) {
        const wet = clamp((y - meniscus + 2.5) / 2.5);
        s.grid.cell(
          i,
          j,
          wet > 0.78 ? "~" : pixel.g,
          mix(pixel.c, light(s.colors[3], 0.81), wet * 0.55),
        );
      }
      return;
    }
    const stretch = y - meniscus,
      grain = hash(i, j, s.seed);
    const flow = Math.sin(x * 0.16 + s.time * 0.65 + stretch * 0.27);
    const wave = Math.cos(stretch * 1.62 + 0.73 * flow - s.time * 1.15);
    const image = shadeCoat(
      s,
      x + (flow * (1.4 + 0.15 * stretch) * s.value.ripple) / 45,
      meniscus - stretch * 1.43,
      i,
      j,
      animal,
    );
    if (image && wave > -0.24) {
      const color = mix(image.c, s.colors[3], 0.26);
      s.grid.cell(
        i,
        j,
        mark("_.-=~", grain),
        light(color, (0.18 + 0.24 * wave) * Math.exp(-stretch / 38)),
      );
    } else if (wave > 0.79 && grain > 0.37) {
      s.grid.cell(
        i,
        j,
        mark("_-.~", grain),
        light(s.colors[3], 0.17 + 0.18 * grain),
      );
    }
  });
  const face = animal.height - 40 * animal.tilt - 3.4;
  for (let k = 0; k < 3; k++) {
    const y = face + 0.1 + 1.7 * k;
    if (y + 1.4 >= h) continue;
    s.grid.stroke(
      77 + k * 0.3,
      y,
      84 + k * 0.75,
      y - 0.84 + 0.86 * k,
      k === 0 ? "'" : "-",
      light(s.colors[4], 0.39 + 0.08 * k),
    );
  }
  const passage = waveAge(s);
  for (let band = 0; band < 2; band++) {
    const age = passage - 0.44 * band;
    if (age < 0 || age >= 8 || s.value.ripple <= 0) continue;
    const radius = 14 * age;
    const fade = (1 - age / 8) * Math.sqrt(s.value.ripple / 100);
    const waterInk = mix(s.colors[3], s.colors[4], 0.55);
    for (let k = 0; k <= 90; k++) {
      const a = (Math.PI * k) / 90;
      const crest = 0.67 + 0.33 * Math.cos(a * 6.4 - age * 0.7);
      s.grid.point(
        chinX + radius * Math.cos(a),
        h + radius * 0.44 * Math.sin(a),
        crest > 0.58 ? "-" : ".",
        light(waterInk, fade * crest * (band ? 0.68 : 1.2)),
      );
    }
  }
  floatOranges(s);
  springStones(s, false);
}
