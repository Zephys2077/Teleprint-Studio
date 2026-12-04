import { clamp, hash, light, mark, mix, type Scene } from "../grid";
import { incise, ridge, type Point } from "./engraving";

const wing: Point[] = [
  [29, 50],
  [39, 41],
  [57, 44],
  [63, 54],
  [60, 74],
  [29, 74],
];
const chapelRoof: Point[] = [
  [33, 53],
  [39, 40],
  [54, 37],
  [60, 49],
  [47, 56],
];
const fractional = (n: number) => n - Math.floor(n);

function highValley(s: Scene) {
  const { grid, colors, time, seed } = s;
  const moonlight = s.value.moon / 100;
  const moonX = 84.1,
    moonY = 20.2;
  const skyline = Array.from({ length: grid.cols }, (_, i) => {
    const x = grid.left + (i + 0.5) * grid.dx;
    return [
      66 +
        5.8 * Math.sin(x * 0.063) -
        13 * Math.abs(Math.sin(x * 0.093 + 1.3)) -
        4 * Math.abs(Math.sin(x * 0.23)),
      77 - 12 * Math.abs(Math.cos(x * 0.056 - 0.65)) - 3 * Math.sin(x * 0.157),
    ];
  });
  grid.each((x, y, i, j) => {
    const grain = hash(i, j, seed);
    const [far, near] = skyline[i];
    if (y > far && y < 102) {
      const crest = y < near ? far : near;
      const face = 0.52 + 0.34 * Math.sin(x * 0.28 + (y - crest) * 0.21);
      if (grain < (y < near ? 0.63 : 0.46) || y - crest < 1.3)
        grid.cell(
          i,
          j,
          y - crest < 1.1 ? "/" : mark("..,:i", face),
          light(
            colors[3],
            (y < near ? 0.3 : 0.19) *
              (0.55 + 0.65 * face) *
              (0.65 + moonlight * 0.5),
          ),
        );
      return;
    }
    const lunar = Math.hypot(x - moonX, y - moonY);
    const cloud =
      Math.sin(x * 0.078 + y * 0.31 - time * 0.24) +
      0.78 * Math.sin(x * 0.105 + y * 0.72 - time * 0.33);
    const crater = Math.sin(x * 0.71 + y * 0.42) * Math.sin(y * 0.62);
    if (lunar <= 10.8) {
      const veil = 0.99 - 0.3 * clamp((cloud - 0.4) * 1.05);
      const terminator = clamp(0.48 + (moonX - x) / 14 + (moonY - y) / 25);
      const value =
        (0.52 + 0.35 * terminator + 0.11 * crater + 0.035 * grain) * veil;
      grid.cell(
        i,
        j,
        mark("cnoamO0Q%@W", value + 0.1 * grain),
        light(
          mix(colors[1], colors[4], (1 - lunar / 39) * veil),
          (0.59 + moonlight * 0.5) * value,
        ),
      );
    } else if (y < far && cloud > 0.71 && grain > 0.16) {
      const glow = Math.exp(-Math.max(0, lunar - 11) / 24);
      grid.cell(
        i,
        j,
        mark("..:_=~", (cloud - 0.6) * (0.32 + glow * 0.58)),
        light(
          mix(colors[3], colors[4], glow * 0.39),
          (cloud - 0.55) * (0.21 + 0.59 * glow) * moonlight,
        ),
      );
    } else if (y < 52 && grain > 0.99) {
      grid.cell(
        i,
        j,
        grain > 0.999 ? "+" : ".",
        light(colors[4], 0.42 + 0.19 * Math.sin(time * 0.52 + x)),
      );
    }
  });
}

function crestHeight(x: number) {
  return (
    72.5 +
    0.064 * (x - 48) +
    2 * Math.sin(x * 0.19) +
    0.8 * Math.sin(x * 0.75) +
    Math.max(0, 14 - x) * 0.68
  );
}

function fracture(x: number, y: number, seed: number) {
  const u =
    x / 9.4 + 0.19 * Math.sin(y * 0.23) + 0.26 * Math.sin(y * 0.061 + x * 0.16);
  const v = y / 8.8 - 0.17 * Math.sin(x * 0.33);
  const i = Math.floor(u),
    j = Math.floor(v);
  const a = hash(i, j, seed),
    b = hash(i + 1, j, seed);
  const c = hash(i, j + 1, seed),
    d = hash(i + 1, j + 1, seed);
  const px = fractional(u),
    py = fractional(v);
  const left = hash(i, j, seed + 14) > 0.43;
  const across = left ? px + py < 1 : px < py;
  const slope = left ? (across ? a - b : c - d) : across ? c - d : a - b;
  const tilt = left ? (across ? a - c : b - d) : across ? a - c : b - d;
  const seam = left ? px + py - 1 : px - py;
  const face = clamp(0.43 + slope * 0.8 + tilt * 0.31);
  return { face, slip: ridge(seam, 0.11) * Math.abs(slope + 0.32 * tilt) };
}

export function wreatheCliff(s: Scene) {
  const { grid, colors, time } = s;
  const crest = Float32Array.from({ length: grid.cols }, (_, i) =>
    crestHeight(grid.left + (i + 0.5) * grid.dx),
  );
  grid.each((x, y, i, j) => {
    const lip = crest[i];
    const farSide =
      76 -
      0.52 * (y - 75) +
      2.5 * Math.sin(y * 0.24) +
      1.6 * Math.sin(y * 0.51);
    const talus = 108 + 0.18 * (x - 42) + 3.4 * Math.sin(x * 0.12);
    const cliffs = y >= lip && (x < farSide || y > talus);
    const grain = hash(i, j, s.seed);
    if (cliffs) {
      const depth = y - lip;
      const { face, slip } = fracture(x + 0.13 * depth, y, s.seed);
      const shelf =
        ridge(y - 93.0 - 0.19 * (x - 32) + 1.85 * Math.sin(x * 0.14), 2.1) *
        clamp(1 - Math.abs(x - 32) / 32);
      const butt = clamp(1 - Math.abs(x - 54 + 0.34 * depth) / 24);
      const decay =
        Math.exp(-Math.max(0, depth) / 35) *
        Math.exp(-Math.max(0, y - talus) / 12);
      const crag =
        0.72 * face + 0.31 * slip + 0.56 * shelf + 0.28 * butt + 0.19 * grain;
      const tone = clamp(crag * decay + 0.21 * ridge(depth, 3));
      const ch =
        slip > 0.34 ? "/" : shelf > 0.51 ? "_" : mark(" .,:;ilxnvH%W", tone);
      grid.cell(
        i,
        j,
        ch,
        light(
          mix(colors[0], colors[1], 0.24 + face * 0.65),
          0.23 + tone * 1.01,
        ),
      );
    } else if (y > 62) {
      const band =
        0.54 * Math.sin(y * 0.34 + 2.0 * Math.sin(x * 0.038 - time * 0.18)) +
        0.36 * Math.sin(y * 0.52 + x * 0.051 - time * 0.22) +
        0.3 * Math.cos(x * 0.08 - time * 0.12);
      const fog =
        clamp((band - 0.08) * 0.83) *
        (s.value.mist / 100) *
        Math.exp(-Math.abs(y - 87) / 29);
      if (fog > 0.035 && grain < 0.2 + fog)
        grid.cell(
          i,
          j,
          mark(" .._,~-", clamp(fog + 0.25 * grain)),
          light(colors[3], 0.38 + 0.44 * fog),
        );
    }
  });
}

function masonry(
  s: Scene,
  x: number,
  y: number,
  i: number,
  j: number,
  turn: number,
  age: number,
) {
  const course = Math.floor(y / 2.75);
  const height = fractional(y / 2.75);
  const stones = x / 3.85 + (course % 2 ? 0.53 : 0);
  const block = hash(Math.floor(stones), course, s.seed);
  const grain = hash(i, j, s.seed);
  const mortar = height < 0.16 || fractional(stones) < 0.13;
  const level = clamp(
    (0.24 + 0.53 * turn + 0.11 * block + 0.12 * grain - (mortar ? 0.23 : 0)) *
      age,
  );
  const granite = mix(
    s.colors[0],
    s.colors[1],
    clamp(turn * 0.8 + 0.12 * block),
  );
  const silver = clamp((turn - 0.54) * 1.7) * (s.value.moon / 100);
  const pigment = mix(granite, s.colors[4], silver * 0.39);
  s.grid.cell(
    i,
    j,
    mortar ? (height < 0.16 ? "-" : ":") : mark(".:ituxnOH#MW", level + 0.06),
    light(pigment, 0.5 + 0.58 * level + (0.22 * s.value.moon) / 100),
  );
}

export function kindleWindows(
  s: Scene,
  cx: number,
  sill: number,
  width: number,
  height: number,
  lit: number,
) {
  const spring = sill - height * 0.6;
  const energy =
    (s.value.windows / 100) *
    (1 + 0.08 * Math.sin(s.time * 1.82 + cx * 2.6) + 0.06 * s.sound);
  s.grid.region(
    cx - width - 1.4,
    sill - height - 1.3,
    cx + width + 1.4,
    sill + 1,
    (x, y, i, j) => {
      const nx = Math.abs(x - cx) / width;
      const crown = sill - height + height * 0.4 * nx ** 1.5;
      if (nx > 1.55 || y < crown - 1.2 || y > sill + 0.5) return;
      if (nx > 1 || y < crown || y > sill) {
        s.grid.cell(
          i,
          j,
          y < spring ? (x < cx ? "/" : "\\") : "|",
          light(s.colors[1], 0.69),
        );
        return;
      }
      const lead =
        width > 1.8 &&
        (Math.abs(x - cx) < 0.35 || Math.abs(y - (spring + 0.9)) < 0.38);
      const depth = clamp((y - crown) / height);
      const pigment = mix(s.colors[2], s.colors[4], 0.18 + depth * 0.45);
      s.grid.cell(
        i,
        j,
        lead ? "+" : lit > 0.3 ? mark("i1tH8@", depth * 0.75 + 0.2) : ":",
        lead || lit < 0.3
          ? light(s.colors[0], 0.27)
          : light(pigment, (0.68 + energy * 0.8) * lit),
      );
    },
  );
}

function standard(s: Scene, x: number, y: number, length: number) {
  const { grid } = s;
  grid.stroke(x, y - 5, x, y + 1.5, "|", light(s.colors[4], 0.69));
  grid.region(x - 0.4, y - 5.8, x + length + 0.6, y + 1.9, (xx, yy, i, j) => {
    const u = (xx - x) / length;
    if (u < 0 || u > 1) return;
    const wave =
      u *
      (0.28 + (1.15 * s.value.wind) / 100) *
      Math.sin(u * 7.4 - s.time * (0.7 + s.value.wind / 95));
    const above = y - 4.3 + wave + 0.45 * u;
    if (yy >= above && yy <= above + 2.9 * (1 - u ** 1.5))
      grid.cell(
        i,
        j,
        u > 0.72 ? "~" : "=",
        light(
          mix(s.colors[2], s.colors[0], 0.34),
          0.56 + 0.28 * Math.cos(u * 6.5 - s.time),
        ),
      );
  });
}

function turret(
  s: Scene,
  cx: number,
  peak: number,
  eave: number,
  heel: number,
  radius: number,
  age: number,
  pennon = false,
) {
  const { grid, colors } = s;
  const bottom = eave + 0.8;
  grid.region(
    cx - radius - 1.5,
    peak,
    cx + radius + 1.5,
    heel,
    (x, y, i, j) => {
      const u = (x - cx) / radius;
      const rel = (y - peak) / (eave - peak);
      if (y < bottom) {
        const width = radius * (0.05 + 1.06 * Math.max(0, rel) ** 1.18);
        if (Math.abs(x - cx) > width) return;
        const face = (x - cx) / Math.max(width, 0.1);
        const facet = 0.52 + 0.38 * Math.cos((face - 0.4) * 2.7);
        const hip = Math.min(Math.abs(face - 0.36), Math.abs(face + 0.56));
        const band = Math.abs(fractional((y - peak) / 2.6) - 0.47);
        const lit = (0.19 + 0.58 * facet + 0.28 * ridge(hip, 0.15)) * age;
        grid.cell(
          i,
          j,
          hip < 0.12
            ? face > 0
              ? "\\"
              : "/"
            : band > 0.37
              ? "-"
              : mark(":i/xHA", lit),
          light(mix(colors[0], colors[4], facet * 0.64), lit + 0.29),
        );
      } else {
        if (Math.abs(u) > 0.9 + 0.075 * clamp((y - eave) / 25)) return;
        const turn = clamp(0.24 + 0.73 * Math.cos((u - 0.42) * 2.07));
        if (y < bottom + 1.8 || Math.abs(y - (bottom + 5.2)) < 0.65)
          grid.cell(i, j, "=", light(colors[1], age * (0.49 + turn * 0.43)));
        else masonry(s, x, y, i, j, turn, age);
      }
    },
  );
  if (heel - eave > 12)
    kindleWindows(
      s,
      cx + radius * 0.12,
      eave + 11.6,
      radius * 0.18,
      5.0,
      age * 0.92,
    );
  if (heel - eave > 24)
    kindleWindows(
      s,
      cx - radius * 0.23,
      eave + 23.0,
      radius * 0.14,
      4.8,
      age * 0.66,
    );
  if (pennon) standard(s, cx, peak, 6.8);
}

function curtain(
  s: Scene,
  x0: number,
  x1: number,
  crown: number,
  heel: number,
) {
  s.grid.region(x0, crown - 2.2, x1, heel, (x, y, i, j) => {
    const u = (x - x0) / (x1 - x0);
    const lip = crown + 2.6 * u;
    if (y < lip - (fractional((x - x0) / 4.35) < 0.57 ? 2.15 : 0)) return;
    if (Math.abs(y - lip - 1.5) < 0.6)
      s.grid.cell(i, j, "=", light(s.colors[1], 0.8));
    else masonry(s, x, y, i, j, 0.48 + 0.28 * u, 0.91);
  });
}

function buttress(s: Scene, x: number, crown: number, heel: number) {
  const face: Point[] = [
    [x - 0.7, crown + 1],
    [x + 0.3, crown - 0.9],
    [x + 1.5, crown + 0.4],
    [x + 1.6, heel - 5.8],
    [x + 2.8, heel - 4.5],
    [x + 2.8, heel],
    [x - 1, heel],
  ];
  s.grid.polygon(face, (xx, y, i, j) => {
    const lit = xx > x + 0.5 ? 0.77 : 0.17;
    const step =
      Math.abs(y - heel + 4.9) < 0.64 || Math.abs(y - crown - 1.8) < 0.6;
    if (step) s.grid.cell(i, j, "-", light(s.colors[1], 0.88));
    else masonry(s, xx, y, i, j, lit, 0.98);
  });
}

function roseWindow(s: Scene, cx: number, cy: number) {
  const { grid, colors } = s;
  grid.region(cx - 3.25, cy - 3.2, cx + 3.25, cy + 3.2, (x, y, i, j) => {
    const dx = x - cx,
      dy = y - cy,
      radius = Math.hypot(dx, dy);
    if (radius > 3.05) return;
    const angle = Math.atan2(dy, dx);
    const spoke = Math.abs(Math.sin(4 * angle)) * radius;
    if (radius > 2.51) grid.cell(i, j, "o", light(colors[1], 0.97));
    else if (radius < 0.7 || spoke > 0.51)
      grid.cell(
        i,
        j,
        radius < 0.7 ? "*" : "o",
        light(mix(colors[2], colors[4], 0.28), 0.66 + s.value.windows / 200),
      );
    else grid.cell(i, j, ":", light(colors[0], 0.4));
  });
}

export function traceRamparts(s: Scene) {
  const arrival = (s.time + 1.5) % 20;
  const thresholdSpill = Math.exp(-(((arrival - 11.25) / 1.22) ** 2));
  turret(s, 25, 35, 49, 72, 4.2, 0.72);
  turret(s, 66, 32.5, 48, 74, 4.6, 0.76);
  turret(s, 48.5, 13.4, 34.0, 72, 7.1, 1, true);
  turret(s, 38.2, 23.2, 39.6, 67, 4.3, 0.91);
  s.grid.polygon(wing, (x, y, i, j) =>
    masonry(s, x, y, i, j, x < 46 ? 0.44 : 0.85, 0.96),
  );
  s.grid.polygon(chapelRoof, (x, y, i, j) => {
    const seam = x - 39 - (y - 40) * 0.62;
    const shade = seam > 0 ? 0.75 : 0.36;
    const tile = fractional((y + x * 0.24) / 2.4);
    s.grid.cell(
      i,
      j,
      tile < 0.31 ? "-" : seam > 0 ? "/" : "|",
      light(s.colors[1], shade * (0.77 + hash(i, j, s.seed) * 0.26)),
    );
  });
  incise(
    s,
    [
      [33, 53],
      [39, 40],
      [54, 37],
      [60, 49],
    ],
    light(s.colors[4], 0.76),
  );
  incise(
    s,
    [
      [50.0, 49.1],
      [51.1, 44.8],
      [53.8, 47.6],
    ],
    light(s.colors[1], 0.9),
  );
  kindleWindows(s, 52, 49.4, 0.74, 2.75, 0.78);
  for (const x of [36, 42, 48])
    kindleWindows(s, x, 63.5 - (x - 40) * 0.1, 1.73, 8.1, 0.9);
  curtain(s, 16, 49, 62, 76);
  for (const x of [24.3, 34.5, 43.5])
    buttress(s, x, 65.1 + (x - 24) * 0.08, 75.5);
  for (const x of [23, 31, 39, 46]) kindleWindows(s, x, 72.5, 0.57, 3.2, 0.13);
  turret(s, 17.5, 39.9, 56.0, 75, 5.5, 0.91, true);
  turret(s, 73.8, 29.7, 49.3, 77.3, 5.4, 1);
  curtain(s, 47.2, 72, 53.4, 76.2);
  buttress(s, 53.2, 57.9, 76.1);
  buttress(s, 63.5, 57.8, 76.6);
  roseWindow(s, 58.6, 58.75);
  const gate = 58.6,
    width = 4.0;
  s.grid.region(gate - width - 2, 61.7, gate + width + 2, 77, (x, y, i, j) => {
    const dx = Math.abs(x - gate);
    const top = 62.4 + 3.7 * (dx / width) ** 1.52;
    if (y < top - 1.35 || dx > width + 1.4) return;
    if (y < top || dx > width) {
      s.grid.cell(
        i,
        j,
        y < 68.2 ? (x < gate ? "/" : "\\") : "|",
        light(s.colors[4], 0.64),
      );
    } else {
      const bars = y < 69 && fractional((x - gate) / 1.65) < 0.48;
      const cross = y > 66.4 && y < 67.2;
      const inward = clamp(1 - dx / width);
      const fire =
        0.81 + 0.08 * Math.sin(s.time * 1.7) + 0.04 * Math.cos(s.time * 4.4);
      const lamplight =
        (0.1 + 0.41 * inward ** 0.8 + 0.65 * thresholdSpill) *
        fire *
        (s.value.windows / 100);
      const torch = ridge(x - gate + 3.2, 0.95) * ridge(y - 70.5, 2.3);
      const threshold = clamp((y - 72.3) / 4.7);
      const ch = bars
        ? "|"
        : cross
          ? "-"
          : torch > 0.15
            ? "*"
            : threshold > 0.18
              ? "_"
              : mark(".,:icnOH", lamplight + 0.06);
      const pigment =
        torch > 0.15
          ? light(s.colors[2], 0.71 + torch * 0.51)
          : bars || cross
            ? light(s.colors[0], 0.62)
            : light(
                mix(s.colors[2], s.colors[4], 0.28 * threshold),
                lamplight + 0.11 + 0.35 * threshold,
              );
      s.grid.cell(i, j, ch, pigment);
    }
  });
  turret(s, 49.2, 39.5, 54.8, 76.4, 4.9, 0.96);
  turret(s, 67.4, 39.0, 55.6, 77.8, 4.5, 1.03, true);
  for (const [cx, sill, peak] of [
    [50.4, 71.6, 13.45],
    [47.7, 64.9, 15.3],
  ]) {
    const lightInSlit = Math.exp(-(((arrival - peak) / 1.16) ** 2));
    const width = 1.25;
    if (lightInSlit > 0.025) {
      s.grid.region(
        cx - 3.2,
        sill - 4.6,
        cx + 3.2,
        sill + 2.2,
        (x, y, i, j) => {
          const offset = (j * s.grid.cols + i) * 4;
          const stone = s.grid.data;
          if (stone[offset + 3] <= 32) return;
          const distance =
            ((x - cx) / 2.32) ** 2 + ((y - sill + 0.55) / 1.63) ** 2;
          const wash =
            lightInSlit *
            Math.exp(-distance) *
            (0.38 + s.value.windows * 0.003);
          const pigment =
            (stone[offset] << 16) |
            (stone[offset + 1] << 8) |
            stone[offset + 2];
          s.grid.cell(
            i,
            j,
            String.fromCharCode(stone[offset + 3]),
            mix(pigment, s.colors[2], wash),
          );
        },
      );
    }
    s.grid.region(cx - width, sill - 3.25, cx + width, sill, (x, y, i, j) => {
      if (y < sill - 3.25 + 0.72 * Math.abs(x - cx)) return;
      const flame = lightInSlit * (0.39 + 0.008 * s.value.windows);
      s.grid.cell(
        i,
        j,
        flame > 0.56 ? "o" : ":",
        mix(light(s.colors[0], 0.28), s.colors[2], clamp(flame)),
      );
    });
  }
}

function aqueduct(s: Scene) {
  const { grid, colors } = s;
  const right = grid.left + grid.cols * grid.dx;
  grid.region(60.8, 73, right, 106, (x, y, i, j) => {
    const span = x - 60.8;
    const deck = 73.7 + span * 0.182;
    const depth = y - deck;
    if (depth < -1.1 || depth > 42 + span * 0.12) return;
    const spacing = 12.8;
    const u = fractional(span / spacing) * 2 - 1;
    const arch = 3.2 + 5.2 * Math.abs(u) ** 1.65;
    if (depth > arch && Math.abs(u) < 0.74) return;
    if (depth < 0.05) {
      if (fractional(span / 2.7) < 0.38 || depth > -0.35)
        grid.cell(i, j, "-", light(colors[1], 0.9));
    } else if (depth < 1.2 || Math.abs(depth - arch) < 0.72) {
      grid.cell(
        i,
        j,
        depth < 1.2 ? "=" : u > 0 ? "\\" : "/",
        light(colors[1], 0.79),
      );
    } else
      masonry(
        s,
        x,
        y,
        i,
        j,
        0.23 + 0.35 * ridge(u + 0.85, 0.25),
        0.79 * Math.exp(-Math.max(0, depth - 12) / 10),
      );
  });
}

function ravineMist(s: Scene) {
  const { grid, colors, time } = s;
  const amount = s.value.mist / 100;
  if (amount < 0.01) return;
  grid.region(
    grid.left,
    77,
    grid.left + grid.cols * grid.dx,
    122,
    (x, y, i, j) => {
      const shelf = 97.8 - 0.09 * (x - 68);
      const fold =
        3.1 * Math.sin(x * 0.049 - time * 0.26) +
        1.86 * Math.sin(x * 0.107 + time * 0.17);
      const upper = y - shelf - fold;
      const lace = 0.65 + 0.35 * Math.sin(0.74 * y + 0.2 * fold + 0.075 * x);
      const root = clamp((x - 26) / 39);
      const opacity =
        Math.exp(-((upper / (upper < 0 ? 3.1 : 7.3)) ** 2)) *
        root *
        lace *
        amount;
      if (opacity < 0.045) return;
      const index = (j * grid.cols + i) * 4;
      const pigment =
        (grid.data[index] << 16) |
        (grid.data[index + 1] << 8) |
        grid.data[index + 2];
      const pearl = mix(colors[3], colors[4], 0.41 + 0.25 * lace);
      const body = grid.data[index + 3];
      const glyph =
        body && opacity < 0.29
          ? String.fromCharCode(body)
          : mark(".,:c=~", opacity + 0.12 * lace);
      grid.cell(i, j, glyph, mix(pigment, pearl, opacity * 1.42));
    },
  );
}

export function crossCauseway(s: Scene) {
  const { grid, time, colors } = s;
  for (const delay of [4.1, 2.25, 0]) {
    const progress = (fractional((time + 1.5 - delay) / 20) * 20) / 12;
    if (progress >= 1) continue;
    const fade = clamp(progress / 0.065);
    const x = 106 - 53 * progress;
    const road = 73.65 + (x - 60.8) * (x < 60.8 ? 0.38 : 0.182);
    const height = 5.1 - 1.45 * progress;
    const gait = time * 3.2 - delay * 1.92;
    const hand = x - height * 0.67;
    const lantern = road - height * 0.54 + 0.22 * Math.cos(gait);
    const glow =
      fade *
      (0.27 + 0.0073 * s.value.windows) *
      (0.91 + 0.09 * Math.cos(3.8 * time + delay * 21));
    const pier = 55.25;
    grid.region(
      Math.max(pier, hand - 5),
      road - height - 1.2,
      x + 2.1,
      road + 3.7,
      (xx, yy, i, j) => {
        if (xx < pier) return;
        const distance = ((xx - hand) / 3.7) ** 2 + ((yy - lantern) / 2.9) ** 2;
        const stone = yy > road - 0.5;
        const edge = Math.exp(-distance * (stone ? 1.3 : 3.1)) * glow;
        if (edge > (stone ? 0.14 : 0.23))
          grid.cell(
            i,
            j,
            stone ? mark("._:=-", edge) : mark(".:;o", edge),
            light(
              mix(colors[2], colors[4], edge * 0.48),
              edge * (stone ? 1.02 : 0.77),
            ),
          );
      },
    );
    const cloak = light(colors[0], 0.27 * fade);
    grid.polygon(
      [
        [x, road - height],
        [x + 1.45, road - 0.5],
        [x - 0.9, road],
      ],
      (xx, _y, i, j) => {
        if (xx >= pier) grid.cell(i, j, "m", cloak);
      },
    );
    if (x >= pier)
      grid.point(
        x,
        road - height + Math.sin(gait) * 0.13,
        "o",
        light(colors[3], 0.61 * fade),
      );
    if (x >= pier)
      grid.stroke(
        Math.max(pier, hand + 0.2),
        lantern - 0.7,
        x,
        road - height * 0.66,
        "-",
        light(colors[2], 0.62 * glow),
      );
    if (hand >= pier)
      grid.point(
        hand,
        lantern,
        "@",
        light(mix(colors[2], colors[4], 0.74), glow * 1.5),
      );
  }
}

function thornBough(s: Scene, root: Point, size: number, facing: number) {
  const { grid, colors, time } = s;
  const [ox, oy] = root;
  const sway = (0.23 + s.value.wind / 78) * Math.sin(time * 0.78 + oy * 0.13);
  const bark = light(mix(colors[0], colors[3], 0.35), 0.68);
  const rim = light(mix(colors[1], colors[4], 0.25), 0.52 + s.value.moon / 220);
  function at(u: number, v: number): Point {
    return [ox + facing * u * size, oy + size * (v + sway * (u / 36) ** 2)];
  }
  const stem = [
    [-3, 2],
    [3, 0],
    [9, -5],
    [14, -5.4],
    [20, -10.5],
    [27, -12],
    [36, -18],
  ];
  const line = (points: number[][], color: number) =>
    incise(
      s,
      points.map(([u, v]) => at(u, v)),
      color,
    );
  line(stem, bark);
  line(
    [
      [-3, 3.5],
      [3.5, 1],
      [9, -4.2],
      [14, -5.4],
    ],
    rim,
  );
  for (const [u, v, du, dv] of [
    [3, 0, 1, -11],
    [8, -4.6, 7.5, 3.3],
    [13, -5.4, 5, -9.4],
    [19, -10.2, 3.2, -11],
    [22.5, -11, 8, 3.4],
    [27, -12, 0.8, -9],
    [30, -14, 6.8, 0.2],
  ]) {
    line(
      [
        [u, v],
        [u + du * 0.48, v + dv * 0.6],
        [u + du, v + dv],
      ],
      rim,
    );
    line(
      [
        [u + du * 0.48, v + dv * 0.6],
        [u + du * 0.48 + 1.7, v + dv * 0.6 - 2.4],
      ],
      bark,
    );
    const [x, y] = at(u + du * 0.67, v + dv * 0.78 + 1.6);
    const radius = size * 1.25;
    grid.region(
      x - radius,
      y - radius,
      x + radius,
      y + radius,
      (xx, yy, i, j) => {
        if (Math.hypot(x - xx, y - yy) <= radius)
          grid.cell(i, j, "o", light(colors[3], yy > y ? 0.5 : 0.91));
      },
    );
    if (dv < 1) {
      const ax = u + du * 0.61,
        ay = v + dv * 0.68;
      const leaf: Point[] = [
        at(ax, ay),
        at(ax + 0.9, ay - 1.9),
        at(ax + 4.4, ay - 3.4),
        at(ax + 3.4, ay - 0.95),
        at(ax + 1.7, ay - 0.1),
      ];
      grid.polygon(leaf, (_xx, yy, i, j) =>
        grid.cell(
          i,
          j,
          "c",
          light(
            mix(colors[0], colors[3], 0.66),
            yy < at(ax, ay - 1.5)[1] ? 0.87 : 0.49,
          ),
        ),
      );
    }
  }
}

function rooks(s: Scene) {
  const { grid, colors, time } = s;
  const right = grid.left + grid.dx * grid.cols;
  const y0 = grid.top + Math.min(15, (14 - grid.top) * 0.7);
  for (let n = 0; n < 5; n++) {
    const x = right - 10 - n * 5.5 + 5 * Math.sin(time * 0.11 + n * 0.42);
    const y = y0 + 1.2 * n + 2.3 * Math.cos(time * 0.2 + n * 0.69);
    const reach = 1.6 + 0.42 * Math.sin(n * 2.2);
    const wing = 1.5 * Math.sin(time * 2.7 + n * 1.6);
    incise(
      s,
      [
        [x - reach, y + wing],
        [x, y + 0.7],
        [x + reach, y + wing * 0.66],
      ],
      light(colors[1], 0.72 - n * 0.045),
    );
  }
}

export function renderCastle(s: Scene) {
  highValley(s);
  rooks(s);
  wreatheCliff(s);
  traceRamparts(s);
  aqueduct(s);
  ravineMist(s);
  crossCauseway(s);
  const { grid } = s;
  thornBough(s, [grid.left - 1.5, grid.top + 26], 1, 1);
  thornBough(
    s,
    [grid.left + grid.cols * grid.dx + 1, grid.top + grid.rows * grid.dy + 1],
    0.91,
    -1,
  );
}
