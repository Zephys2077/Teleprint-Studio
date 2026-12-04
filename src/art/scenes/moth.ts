import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";

const lampX = 55;
const lampY = 15;

interface WingPose {
  cx: number;
  cy: number;
  stretch: number;
  lift: number;
  bank: number;
  approach: number;
}

export function wingPose(s: Scene, side: number): WingPose {
  const flight = (TAU * s.time) / 14.6;
  const t = ((s.time % 14.6) + 14.6) % 14.6;
  const approach = (0.5 - 0.5 * Math.cos(flight)) ** 1.45;
  const brake = Math.exp(-(((t - 8.2) / 0.97) ** 2));
  const beat =
    s.time * s.value.rate * TAU +
    0.63 * Math.sin(flight) +
    side * (0.18 + 0.82 * brake);
  const cup = (0.5 + 0.5 * Math.cos(beat)) ** 1.4;
  const spread = (0.76 + (0.24 * s.value.spread) / 75) * (0.69 + 0.31 * cup);
  return {
    cx: 48.3 + 9.1 * Math.sin(flight - 0.86) + 5.1 * Math.sin(2 * flight),
    cy:
      62 -
      15.8 * approach +
      2.5 * Math.cos(flight) +
      0.9 * Math.cos(s.time * s.value.rate * TAU),
    stretch:
      (spread + 0.025 * s.sound) *
      (0.91 + side * (0.12 * Math.sin(flight) - 0.3 * brake)),
    lift: 6.1 * Math.sin(beat),
    bank: 0.08 + 0.36 * Math.cos(flight - 0.58) - 0.3 * brake,
    approach,
  };
}

function world(pose: WingPose, x: number, y: number) {
  const cos = Math.cos(pose.bank),
    sin = Math.sin(pose.bank);
  return [pose.cx + x * cos - y * sin, pose.cy + x * sin + y * cos] as const;
}

function eyespot(s: Scene, u: number, v: number, size: number) {
  const radius = Math.hypot(u / size, v / (size * 1.14));
  if (radius >= 1) return null;
  if (radius > 0.79) return { glyph: "o", colour: light(s.colors[4], 1.12) };
  if (radius > 0.49)
    return {
      glyph: "C",
      colour: light(mix(s.colors[1], s.colors[2], 0.45), 1.05),
    };
  const gleam = Math.hypot(u / size + 0.24, v / size + 0.17) < 0.27;
  return {
    glyph: gleam ? "*" : ".",
    colour: gleam ? s.colors[4] : light(s.colors[0], 0.24),
  };
}

export function fanWings(s: Scene, pose: WingPose, side: number) {
  const span = 40,
    cos = Math.cos(pose.bank),
    sin = Math.sin(pose.bank);
  const wingInk = mix(s.colors[3], s.colors[4], 0.16 + 0.34 * pose.approach);
  const exposure = 1 + 0.1 * side * Math.sin(pose.bank * 2 + 0.4);
  s.grid.region(
    pose.cx - 56,
    pose.cy - 47,
    pose.cx + 56,
    pose.cy + 48,
    (x, y, i, j) => {
      const across =
        (((x - pose.cx) * cos + (y - pose.cy) * sin) * side) / pose.stretch;
      if (across <= 1.05 || across >= span) return;
      const u = across / span,
        v = -(x - pose.cx) * sin + (y - pose.cy) * cos + pose.lift * u ** 1.45;
      const foreTop = -3.9 - 18.5 * u - 12.6 * Math.sin(Math.PI * u) ** 0.9;
      const foreBottom = 7.6 - 29.9 * u ** 3.6 + 5.7 * Math.sin(Math.PI * u);
      const fore = v >= foreTop && v <= foreBottom;
      const h = across / 31,
        hindTop = 2 - 10 * h;
      const hindBottom =
        9 +
        24 * Math.sin(Math.PI * Math.min(1, h)) ** 0.72 -
        17 * h +
        1.3 * Math.sin(h * 29);
      const hind = h < 1 && v >= hindTop && v <= hindBottom;
      const tailU = clamp((v - 17) / 22);
      const tailX =
        11.6 +
        3.4 * Math.sin(3.2 * tailU) -
        5.8 * tailU +
        1.5 * tailU * Math.sin(s.time * s.value.rate * TAU - 1.8 * tailU);
      const tail =
        v > 17 &&
        v < 39 &&
        Math.abs(across - tailX) < 2.5 * (1 - tailU) ** 0.55 + 0.33;
      if (!fore && !hind && !tail) return;
      const top = fore ? foreTop : hindTop,
        bottom = fore ? foreBottom : hindBottom;
      const grain = hash(Math.round(across * 1.1), Math.round(v * 1.1), s.seed);
      const depth = clamp((v - top) / Math.max(1, bottom - top));
      const nearEdge = Math.min(v - top, bottom - v);
      const angle = Math.atan2(v - (fore ? 0 : 5), across);
      const vein = Math.cos(angle * (fore ? 29 : 21) + 1.7 * u + 1.2 * u ** 2);
      const outerBand = Math.abs(
        across +
          (fore ? 0.37 : -0.25) * v -
          (fore ? 31.3 : 24.0) -
          1.25 * Math.sin(v * 0.34),
      );
      const patch = eyespot(
        s,
        across - (fore ? 22.0 : 13.0),
        v - (fore ? -7.9 : 14.5),
        fore ? 4.8 : 4.5,
      );
      let colour = fore
        ? mix(s.colors[0], wingInk, 0.45 + 0.54 * (1 - depth))
        : mix(s.colors[0], s.colors[1], 0.29 + 0.26 * depth);
      let tone =
        0.52 +
        0.25 * (1 - depth) +
        0.12 * grain +
        0.08 * Math.cos(across * 0.29 + v * 0.24);
      if (tail) tone = 0.46 + 0.32 * Math.cos(tailU * 6.3);
      if (outerBand < 2.25) {
        colour = mix(s.colors[1], s.colors[2], 0.2);
        tone = 0.86;
      }
      if (vein > 0.93 && across > 3) {
        colour = mix(s.colors[0], s.colors[3], 0.16);
        tone *= 0.49;
      }
      if (nearEdge < 1.45 && !tail) {
        colour = mix(s.colors[2], s.colors[4], 0.42);
        tone = 0.96;
      }
      const glyph = tail
        ? side > 0
          ? "/"
          : "\\"
        : mark(".,:ilvtxoO08%", tone * 0.69 + grain * 0.27);
      s.grid.cell(
        i,
        j,
        patch?.glyph ?? glyph,
        patch?.colour ??
          light(
            colour,
            Math.max(0.23, tone) *
              exposure *
              (1.08 +
                s.value.lamp * 0.004 +
                0.26 * pose.approach * (1 - depth)),
          ),
      );
    },
  );
}

export function lampLight(s: Scene) {
  const { grid, colors } = s,
    x = lampX,
    y = lampY;
  const intensity =
    ((0.9 + 0.07 * Math.sin(s.time * 1.82) + s.sound * 0.1) * s.value.lamp) /
    60;
  const enamel = mix(0x2a424b, colors[0], 0.42);
  const brass = mix(colors[2], 0xf8a55b, 0.4);
  grid.stroke(x, grid.top, x, y - 6.6, "|", light(brass, 0.73));
  grid.region(x - 10, y - 7, x + 10, y + 6, (xx, yy, i, j) => {
    const dx = xx - x,
      dy = yy - y;
    const width = 1.8 + 7.5 * clamp((dy + 6.5) / 6.5) ** 1.45;
    if (dy < 0.2 && dy >= -6.5 && Math.abs(dx) <= width) {
      const seam = Math.abs(dx) / width;
      grid.cell(
        i,
        j,
        dy > -0.9
          ? "="
          : seam > 0.79
            ? dx < 0
              ? "/"
              : "\\"
            : Math.cos(dx * 2) > 0.1
              ? "i"
              : ":",
        light(dy > -0.9 ? brass : enamel, 0.72 + 0.34 * (1 - seam)),
      );
    } else if (dy >= 0.2 && Math.hypot(dx / 2.4, (dy - 0.65) / 3.4) < 1) {
      grid.cell(
        i,
        j,
        dy < 2 ? "@" : "o",
        light(mix(brass, colors[4], 0.76), 1 + 0.19 * intensity),
      );
    }
  });
  const end = x - 7.3 + 0.65 * Math.sin(s.time * 0.84);
  grid.stroke(x - 7.3, y + 0.2, end, y + 5.7, ":", light(brass, 0.65));
  grid.point(end, y + 6, "o", light(brass, 0.91));
  for (let k = 0; k < Math.round(s.value.dust * 0.57); k++) {
    const a =
      hash(k, 3, s.seed) * TAU + s.time * (0.08 + hash(k, 6, s.seed) * 0.11);
    const radius = 4 + hash(k, 9, s.seed) ** 0.79 * 30;
    grid.point(
      x + Math.cos(a) * radius,
      y + Math.sin(a) * radius * 0.7 + radius * 0.38,
      k % 7 ? "." : "'",
      light(colors[2], (0.2 + 0.42 * (1 - radius / 34)) * intensity),
    );
  }
}

function conservatory(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const left = grid.left,
    top = grid.top,
    bottom = top + height;
  const iron = mix(0x526c79, colors[0], 0.48);
  const glass = mix(0x89abb2, colors[2], 0.22);
  const center = 48,
    radius = width * 0.64,
    rise = Math.min(51, height * 0.3);
  const arch = (x: number) =>
    top +
    1 +
    rise * (1 - Math.sqrt(Math.max(0, 1 - ((x - center) / radius) ** 2)));
  const sill = bottom - 8.5;
  for (let x = left; x < left + width; x += grid.dx) {
    const eave = arch(x);
    grid.point(x, eave, "_", light(iron, 0.89));
    grid.point(x, eave + 2.8, "-", light(iron, 0.5));
    grid.point(x, sill, "=", light(iron, 0.76));
    grid.point(x, sill + 2.6, "-", light(iron, 0.42));
  }
  const panel = Math.min(34, width * 0.29);
  const origin = center + 5;
  const first = Math.floor((left - origin) / panel);
  const last = Math.ceil((left + width - origin) / panel);
  for (let bay = first; bay <= last; bay++) {
    const x = origin + bay * panel,
      spring = arch(x);
    if (bay !== 0)
      grid.stroke(x, spring + 2.8, x, sill, "|", light(iron, 0.41));
    const ribTop = spring - Math.min(14, rise * 0.64);
    grid.stroke(
      x - 1.1,
      spring,
      x - panel * 0.46,
      ribTop,
      "/",
      light(iron, 0.72),
    );
    grid.stroke(
      x - panel * 0.46,
      ribTop,
      x - panel,
      arch(x - panel),
      "\\",
      light(iron, 0.64),
    );
    for (let run = 0; run < 9; run++) {
      const dx = x + 2 + (panel - 4) * hash(bay, run, s.seed);
      const high = arch(dx) + 4;
      const clock =
        time * (0.036 + 0.034 * hash(run, bay, 18)) +
        hash(run, bay + 10, s.seed);
      const v = clock - Math.floor(clock);
      const y = high + (sill - high - 3) * (0.55 * v + 0.45 * v ** 4);
      const glimpse =
        0.38 + 0.44 * Math.exp(-Math.hypot(dx - lampX, y - lampY) / 32);
      const lightLevel =
        (0.43 + s.value.lamp / 120) * glimpse * Math.sin(Math.PI * v) ** 0.6;
      grid.stroke(dx, y - 3, dx + 0.6, y, ":", light(glass, lightLevel * 0.6));
      grid.point(dx + 0.6, y, "'", light(glass, lightLevel));
    }
  }
}

function nightJasmine(s: Scene) {
  const { grid, colors, time, seed } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const floor = grid.top + height - 0.5;
  const leafInk = mix(colors[0], colors[3], 0.74);
  const cream = mix(colors[2], colors[4], 0.76);
  for (let stem = 0; stem < 4; stem++) {
    const side = stem === 1 || stem === 2 ? -1 : 1;
    const root =
      side === 1
        ? grid.left + width * (stem ? 0.13 : 0.02)
        : grid.left + width * (stem === 1 ? 0.97 : 0.85);
    const reach = [0.58, 0.4, 0.19, 0.27][stem] * height;
    let prevX = root,
      prevY = floor;
    for (let j = 1; j <= 19; j++) {
      const u = j / 19,
        sway = u * u * Math.sin(time * 0.76 + 4 * u + stem);
      const x =
        root +
        side * (13 * Math.sin(u * 4.2 + stem * 0.2) + 5.5 * u + 1.3 * sway);
      const y = floor - reach * u;
      grid.stroke(
        prevX,
        prevY,
        x,
        y,
        x > prevX ? "/" : "\\",
        light(leafInk, 0.7),
      );
      prevX = x;
      prevY = y;
      if (j < 3 || j % 2) continue;
      const handed = j % 4 ? 1 : -1;
      const length =
        (4.1 + 5.3 * Math.sin(u * 2.7)) * (0.78 + 0.42 * hash(j, stem, seed));
      const dx = handed * length,
        dy = -length * (0.32 + 0.32 * Math.cos(u * 5));
      const lit = 0.76 + 0.19 * Math.cos(u * 3.5 + stem) + 0.08 * sway;
      grid.polygon(
        [
          [x, y],
          [x + 0.33 * dx, y + dy / 2 - length * 0.26],
          [x + dx, y + dy],
          [x + 0.57 * dx, y + dy + length * 0.33],
        ],
        (xx, yy, i, row) => {
          const vein = Math.abs(yy - y - ((xx - x) * dy) / dx) < grid.dy * 0.39;
          grid.cell(
            i,
            row,
            vein ? "-" : handed < 0 ? "/" : "\\",
            light(leafInk, lit * (vein ? 1.04 : 0.68)),
          );
        },
      );
      if ((j === 16 || j === 12) && stem !== 2) {
        const bx = x + dx,
          by = y + dy - 1.4,
          turn = stem + j * 0.3 + sway * 0.14;
        const radius = j === 16 ? 4.4 : 3.1;
        for (let petal = 0; petal < 5; petal++) {
          const a = turn + (petal * TAU) / 5;
          const dx = Math.cos(a) * radius,
            dy = Math.sin(a) * radius;
          const ink = light(cream, 0.78 + 0.16 * Math.cos(a));
          grid.polygon(
            [
              [bx, by],
              [bx + dx * 0.55 - dy * 0.2, by + dy * 0.55 + dx * 0.2],
              [bx + dx - dy * 0.12, by + dy + dx * 0.12],
              [bx + dx * 0.75 + dy * 0.2, by + dy * 0.75 - dx * 0.2],
            ],
            (_x, _y, i, row) => grid.cell(i, row, petal % 2 ? "c" : "v", ink),
          );
          grid.point(bx + dx * 0.45, by + dy * 0.45, "'", ink);
        }
        grid.point(bx, by, "o", light(colors[2], 0.92));
      }
    }
  }
}

export function renderMoth(s: Scene) {
  conservatory(s);
  nightJasmine(s);
  lampLight(s);
  const left = wingPose(s, -1),
    right = wingPose(s, 1);
  fanWings(s, left, -1);
  fanWings(s, right, 1);
  const { cx, cy } = left;
  for (const side of [-1, 1]) {
    for (let k = 0; k <= 13; k++) {
      const t = k / 13;
      const x = cx + side * (0.7 + 10.4 * t - 2.8 * t * t);
      const y = cy - 6.5 - 13 * t + 3.7 * t * t;
      const tip = world(left, x - cx, y - cy);
      s.grid.point(...tip, side < 0 ? "\\" : "/", light(s.colors[3], 1.08));
      if (k >= 3 && k < 12) {
        const barb = 2.4 * Math.sin(Math.PI * t);
        const end = world(
          left,
          x - cx + side * barb * 1.55,
          y - cy - barb * 0.61,
        );
        s.grid.stroke(
          tip[0],
          tip[1],
          end[0],
          end[1],
          side < 0 ? "\\" : "/",
          light(s.colors[2], 0.91),
        );
      }
    }
  }
  const cos = Math.cos(left.bank),
    sin = Math.sin(left.bank);
  s.grid.region(cx - 15, cy - 12, cx + 15, cy + 25, (x, y, i, j) => {
    const v = -(x - cx) * sin + (y - cy) * cos,
      dx = (x - cx) * cos + (y - cy) * sin;
    const belly = Math.pow(Math.max(0, 1 - ((v - 10) / 11) ** 2), 0.65) * 2.25;
    const thorax = Math.pow(Math.max(0, 1 - ((v + 0.6) / 5.4) ** 2), 0.5) * 3.5;
    const head = Math.pow(Math.max(0, 1 - ((v + 5.6) / 2.5) ** 2), 0.5) * 2.1;
    if (Math.abs(dx) >= Math.max(belly, thorax, head)) return;
    const lightness =
      0.68 + 0.24 * Math.cos(dx * 0.8) + 0.18 * Math.cos(v * 1.77);
    s.grid.cell(
      i,
      j,
      mark(":txo08%", clamp(lightness)),
      light(mix(s.colors[1], s.colors[4], v < 4 ? 0.73 : 0.45), lightness),
    );
  });
}
