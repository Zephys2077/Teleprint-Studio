import { clamp, hash, light, mark, mix, rgb, TAU, type Scene } from "../grid";
import { contour, engrave, type Point } from "./etching";

const profile: Point[] = [
  [24, 9.6],
  [26.1, 9.4],
  [28, 10.8],
  [31, 17.8],
  [36, 23.4],
  [43, 27.6],
  [50, 29.6],
  [57, 30.2],
  [64, 28.8],
  [71, 25.7],
  [77, 20.4],
  [81.5, 15.6],
  [84.3, 11.6],
  [86.7, 10.6],
];

function bellyRadius(y: number) {
  let k = 0;
  while (k < profile.length - 2 && profile[k + 1][0] < y) k++;
  const a = profile[k],
    b = profile[k + 1];
  const left = profile[Math.max(0, k - 1)],
    right = profile[Math.min(profile.length - 1, k + 2)];
  const d = b[0] - a[0],
    t = clamp((y - a[0]) / d),
    u = 1 - t;
  const da = (b[1] - left[1]) / (b[0] - left[0]);
  const db = (right[1] - a[1]) / (right[0] - a[0]);
  return (
    u * u * (1 + 2 * t) * a[1] +
    u * u * t * d * da +
    t * t * (3 - 2 * t) * b[1] -
    t * t * u * d * db
  );
}

function kilnBreath(time: number) {
  const draft = Math.max(0, Math.sin(time * 0.71 - 1.0)) ** 4;
  return (
    0.6 +
    0.32 * draft +
    0.08 * Math.sin(time * 2.61 + 0.28 * Math.sin(time * 4.81))
  );
}

export function kindleFurnace(s: Scene) {
  const { grid, colors, time, seed } = s;
  const fire = s.value.fire / 100;
  const left = grid.left,
    right = left + grid.cols * grid.dx;
  const bottom = grid.top + grid.rows * grid.dy;
  const firelight = kilnBreath(time);
  const center = 2,
    spring = 58;
  grid.each((x, y, i, j) => {
    const dx = x - center,
      dy = Math.min(0, y - spring);
    const arch = Math.hypot(dx, dy);
    const grain = hash(i, j, seed);
    const pulse = firelight;
    if (x < 27 && y > 33 && y < 87 && arch < 23.5) {
      if (arch > 16.1) {
        const course =
          y > spring ? y * 0.24 : (Math.atan2(dy, dx) + Math.PI) * 3.05;
        const mortar = course % 1 < 0.16 || arch > 22.5 || arch < 17.25;
        const radiance = clamp((23.5 - arch) / 7);
        grid.cell(
          i,
          j,
          mortar ? "." : mark(".,:;tz", 0.18 + 0.36 * radiance + grain * 0.37),
          light(
            mix(colors[0], colors[2], 0.28 + 0.4 * radiance),
            mortar ? 0.26 : 0.48 + 0.26 * fire * radiance,
          ),
        );
      } else {
        const tongue =
          64 -
          12 * firelight ** 3 +
          9 * Math.sin(dx * 0.47 + 0.72 * Math.sin(time * 1.88 + dx * 0.23)) +
          2 * Math.sin(dx * 1.28 - time * 2.3);
        const fuel = clamp((y - tongue + 1) / 12);
        const ash =
          0.35 + 0.4 * Math.cos(y * 0.69 + Math.sin(x * 0.57)) + grain * 0.23;
        const heat = fuel * (0.8 + 0.2 * ash) * Math.sqrt(fire) * pulse;
        if (heat > 0.04)
          grid.cell(
            i,
            j,
            mark(".,:;irxsO%#", heat * 0.94 + ash * 0.14),
            light(
              mix(
                mix(colors[2], colors[3], clamp(heat * 1.57)),
                colors[4],
                clamp((heat - 0.44) * 1.8),
              ),
              0.38 + heat * 1.23,
            ),
          );
      }
    } else if (y > 88) {
      const seam = Math.abs(
        Math.sin((y - 89) * 0.41 + x * 0.027 + 0.23 * Math.sin(x * 0.12)),
      );
      const glow = Math.exp(-Math.abs(x - center) / 28 - Math.abs(y - 93) / 19);
      if (seam < 0.15 || (grain > 0.94 && glow > 0.1))
        grid.cell(
          i,
          j,
          seam < 0.1 ? "-" : ".",
          light(
            mix(colors[0], colors[3], glow),
            0.26 + fire * pulse * glow * 0.37,
          ),
        );
    } else if (x > 83 && y < 67 && y > 64.5) {
      grid.cell(i, j, "-", light(colors[1], 0.26 + grain * 0.12));
    }
  });
  for (
    let slot = Math.max(0, Math.floor((left - 87) / 23));
    84 + slot * 23 < right;
    slot++
  ) {
    const x = 88 + slot * 23,
      tall = 4 + hash(slot, 31, seed) * 8;
    grid.region(x, 59 - tall, x + 10, 64.5, (xx, y, i, j) => {
      const u = (xx - x - 4.5) / 4.5,
        v = (64.5 - y) / (5 + tall);
      const rad = v > 0.74 ? 0.43 : 0.77 + 0.2 * Math.sin(v * 4);
      if (Math.abs(u) > rad || v > 1) return;
      grid.cell(
        i,
        j,
        mark(".,:;i", 0.54 - 0.24 * u),
        light(colors[1], 0.21 + 0.13 * (1 - Math.abs(u + 0.43))),
      );
    });
  }
  for (let n = 0; n < 22; n++) {
    const rise =
      (hash(n, 23, seed) + time * (0.052 + 0.024 * hash(n, 27, seed))) % 1;
    const x =
      -8 + 18 * hash(n, 25, seed) + 3.7 * Math.sin(rise * 8 + n) + rise * 7;
    const y = 67 - 39 * rise;
    if (y < bottom)
      grid.point(
        x,
        y,
        n % 5 ? "." : "'",
        light(colors[3], fire * Math.sin(Math.PI * rise) * 0.81),
      );
  }
}

function wheelAngle(s: Scene) {
  const revolution =
    Math.PI + TAU * ((s.time - 8.8) / 17.6) * (s.value.wheel / 46);
  return revolution - 0.627 * TAU + 0.68 * Math.sin(revolution);
}

export function turnFoot(s: Scene) {
  const { grid, colors } = s;
  const angle = wheelAngle(s);
  const surfaces = [
    { cy: 100.5, rx: 29, ry: 3.7, side: 2.3, rim: 0.42 },
    { cy: 91.6, rx: 36.5, ry: 4.5, side: 2.8, rim: 0.87 },
  ];
  grid.region(43.5, 92, 56.5, 100.1, (x, _y, i, j) => {
    const lathe = 0.38 + 0.3 * Math.cos((x - 49) * 0.22);
    grid.cell(i, j, "|", light(colors[0], lathe + 0.28));
  });
  for (const { cy, rx, ry, side, rim } of surfaces) {
    grid.region(50 - rx, cy - ry, 50 + rx, cy + ry + side, (x, y, i, j) => {
      const u = (x - 50) / rx;
      if (Math.abs(u) > 1) return;
      const edge = Math.sqrt(1 - u * u) * ry;
      const v = y - cy;
      if (v < -edge || v > edge + side) return;
      const wood = 0.44 + 0.42 * Math.cos((Math.asin(u) - angle) * 5);
      const top = v < edge;
      const patina = 0.2 + 0.8 * clamp(1 - Math.abs(u + 0.66) / 0.82);
      const lip = Math.abs(v - edge) < 0.8;
      grid.cell(
        i,
        j,
        lip ? "=" : top ? mark("-~::==", wood) : "|",
        light(
          mix(
            colors[0],
            lip ? colors[4] : colors[3],
            lip ? 0.72 : 0.38 * patina,
          ),
          rim * (0.38 + 0.34 * patina + wood * 0.22),
        ),
      );
    });
  }
}

const cracks = Array.from({ length: 32 * 24 }, (_, n) => [
  0.18 + 0.64 * hash(n % 32, n >> 5, 67),
  0.18 + 0.64 * hash(n % 32, n >> 5, 83),
]);
function crazing(a: number, b: number) {
  const i = Math.floor(a),
    j = Math.floor(b);
  let near = 16,
    next = 16;
  for (let y = j - 1; y <= j + 1; y++)
    for (let x = i - 1; x <= i + 1; x++) {
      const seed = cracks[(((y % 24) + 24) % 24) * 32 + (((x % 32) + 32) % 32)];
      const d = (a - x - seed[0]) ** 2 + (b - y - seed[1]) ** 2;
      if (d < near) {
        next = near;
        near = d;
      } else if (d < next) next = d;
    }
  return next - near;
}

function paintPlum() {
  const width = 160,
    height = 168;
  const pigment = new Uint8Array(width * height);
  const brush = (path: Point[], thickness: number, leaf = false) => {
    for (let n = 1; n < path.length; n++) {
      const [ax, ay] = path[n - 1],
        [bx, by] = path[n];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
      for (let k = 0; k <= steps; k++) {
        const t = k / Math.max(1, steps),
          along = (n - 1 + t) / (path.length - 1);
        const cx = 80 + (ax + (bx - ax) * t) * 2,
          cy = (ay + (by - ay) * t - 21) * 2.4;
        const radius =
          0.42 +
          thickness *
            3.25 *
            (leaf ? Math.sin(Math.PI * along) ** 0.72 : 1 - along * 0.78);
        for (
          let row = Math.max(0, Math.floor(cy - radius - 1));
          row < Math.min(height, cy + radius + 1);
          row++
        )
          for (
            let col = Math.max(0, Math.floor(cx - radius - 1));
            col < Math.min(width, cx + radius + 1);
            col++
          ) {
            const ink = clamp(radius + 0.5 - Math.hypot(col - cx, row - cy));
            const offset = row * width + col;
            pigment[offset] = Math.max(pigment[offset], Math.round(ink * 255));
          }
      }
    }
  };
  brush(
    contour([15, 76], [10, 67, 1, 66, -2, 56], [-5, 48, -9, 48, -14, 37]),
    1.12,
  );
  brush(contour([6, 66], [0, 63, -9, 65, -16, 57]), 0.82);
  brush(contour([-2, 55.8], [0, 51, 5, 47, 5, 41]), 0.71);
  brush(contour([-7.5, 47.5], [-12, 46, -15.5, 45, -18.3, 40.2]), 0.65);
  for (const [x, y, dx, dy, bend] of [
    [-13, 40, -7, -2.2, -2.5],
    [-12, 42.2, 1.8, -6.8, 2.8],
    [-8.3, 48, 2.3, -6.4, 2.5],
    [3, 46, 5.7, -4.8, 0.3],
    [4.5, 43, -2.7, -6.8, -2.2],
    [1, 50.2, 5.8, -2.0, 1.3],
    [-7, 62.5, -4.7, -6.8, -2.2],
    [-13.3, 60, -7.5, -1.6, -1.4],
    [-2.4, 64.3, -3.8, 3.5, 1.2],
  ])
    brush(
      contour(
        [x, y],
        [
          x + dx * 0.35 + bend,
          y + dy * 0.22,
          x + dx * 0.66 + bend,
          y + dy * 0.64,
          x + dx,
          y + dy,
        ],
      ),
      1.15,
      true,
    );
  for (const [x, y, span] of [
    [13.6, 43.6, 1],
    [22.4, 38.9, 0.64],
  ]) {
    brush(
      contour(
        [x - 8.2 * span, y - 3.6 * span],
        [
          x - 3.8 * span,
          y - 4.2 * span,
          x - 1.2 * span,
          y - 1.1 * span,
          x,
          y + 0.8 * span,
        ],
        [
          x + 1.2 * span,
          y - 3.6 * span,
          x + 4.1 * span,
          y - 4.8 * span,
          x + 6.2 * span,
          y - 5.1 * span,
        ],
      ),
      0.71 * span,
    );
    brush(
      contour(
        [x - 1.15 * span, y + 1.8 * span],
        [
          x,
          y + 0.4 * span,
          x + 0.7 * span,
          y - 0.4 * span,
          x + 1.6 * span,
          y - 0.4 * span,
        ],
      ),
      0.62 * span,
    );
  }
  const blossoms = new Uint8Array(width * height);
  for (const [x, y, size, turn] of [
    [-14.1, 37.0, 2.65, 0.2],
    [-18.3, 40.3, 2.12, 1.1],
    [-7.1, 46.8, 2.7, 2.2],
    [4.9, 41.3, 4.55, 0.1],
    [8.7, 44.7, 1.85, 0.77],
    [2.7, 51.2, 2.3, 1.77],
    [-14.0, 59.4, 2.85, 2.31],
    [-8.7, 63.4, 2.07, 0.5],
    [10.4, 69.6, 2.41, 0.82],
    [14.2, 72.7, 1.5, 0.22],
  ]) {
    const cx = 80 + x * 2,
      cy = (y - 21) * 2.4;
    const span = Math.ceil(size * 3.8);
    for (
      let row = Math.max(0, Math.floor(cy - span));
      row <= Math.min(height - 1, Math.ceil(cy + span));
      row++
    ) {
      for (
        let col = Math.max(0, Math.floor(cx - span));
        col <= Math.min(width - 1, Math.ceil(cx + span));
        col++
      ) {
        const dx = (col - cx) / (size * 3.45),
          dy = (row - cy) / (size * 3.35);
        const radius = Math.hypot(dx, dy);
        const fold = Math.cos(5 * Math.atan2(dy, dx) + turn);
        if (radius > 0.74 + 0.26 * fold) continue;
        blossoms[row * width + col] =
          radius < 0.22 ? 255 : Math.round(100 + 92 * radius + 21 * fold);
      }
    }
  }
  return { stems: pigment, blossoms };
}

const plum = paintPlum();

export function throwPorcelain(s: Scene) {
  const { grid, colors, time, seed } = s;
  const glaze = s.value.glaze / 100,
    fire = s.value.fire / 100;
  const phase = wheelAngle(s);
  const breath = kilnBreath(time);
  const mineral = colors[1];
  const concentrated = rgb(
    (mineral >> 16) * 0.53,
    ((mineral >> 8) & 255) * 0.92,
    (mineral & 255) * 0.96,
  );
  const profile = Array.from({ length: grid.rows }, (_, j) => {
    const y = grid.top + (j + 0.5) * grid.dy;
    const radius = bellyRadius(y);
    const slope = (bellyRadius(y + 0.45) - bellyRadius(y - 0.45)) / 0.9;
    const center =
      50 + 1.12 * Math.sin((y - 26) * 0.049) * Math.cos(phase - 0.47);
    return { radius, slope, center, normal: Math.sqrt(1 + slope * slope) };
  });
  grid.region(18, 24.2, 82, 87, (x, y, i, j) => {
    const { radius, slope, center, normal } = profile[j];
    const u = (x - center) / radius;
    if (Math.abs(u) > 1) return;
    const phi = Math.asin(u),
      depth = Math.sqrt(1 - u * u);
    const throwLine =
      y + 2.6 * (1 - depth) + 0.5 * Math.sin(phi - phase - y * 0.06);
    const ring = 0.5 + 0.5 * Math.sin(throwLine * 2.3);
    const thrown = 0.5 + 0.5 * Math.sin(throwLine * 0.7);
    const joined = Math.exp(-((throwLine - 56.5) ** 2) / 0.8);
    const wheelAngle = phi - phase;
    const crackX = (32 * wheelAngle) / TAU + 0.16 * Math.sin(y * 0.28);
    const crackY = y * 0.18 + 0.27 * Math.sin(wheelAngle * 4 + y * 0.09);
    const fracture = crazing(crackX, crackY);
    const crazed = clamp((0.13 - fracture) / 0.13) * glaze;
    const pool =
      0.48 +
      0.31 * Math.cos(wheelAngle * 3.0 - y * 0.07) +
      0.16 * Math.sin(wheelAngle * 7.0 + y * 0.09);
    const wash = clamp(pool * (0.34 + (y - 24) / 80));
    const diffuse = clamp((-0.47 * u + 0.72 * depth + 0.45 * slope) / normal);
    const lamp = Math.exp(-((u + 0.62) ** 2) / 0.049 - (y - 51) ** 2 / 530);
    const glazeGlint =
      Math.exp(
        -(((u + 0.61 - 0.002 * (y - 45)) / 0.073) ** 2) - ((y - 45) / 13) ** 2,
      ) *
      (0.35 + 0.65 * glaze);
    const coolRim = Math.exp(-((u - 0.84) ** 2) / 0.021) * 0.34;
    const warmth =
      fire * breath * (lamp * 0.68 + 0.14 * clamp(-u)) + 0.05 * s.sound;
    const longitude = Math.atan2(Math.sin(wheelAngle), Math.cos(wheelAngle));
    // One brush painting wraps the front shoulder. The potter left the reverse unpainted.
    const motif = 0.5 + longitude / 2.55;
    const design =
      Math.min(167, Math.max(0, Math.round((y - 21) * 2.4))) * 160 +
      Math.max(0, Math.min(159, Math.floor(motif * 160)));
    const painted = motif > 0 && motif < 1;
    const leaf = painted ? plum.stems[design] / 255 : 0;
    const petal = painted ? plum.blossoms[design] : 0;
    const slip = mix(
      mix(colors[1], concentrated, 0.42 + 0.55 * wash),
      colors[4],
      clamp(0.1 + 0.58 * diffuse - 0.49 * wash + 0.09 * glaze),
    );
    const cobalt = light(mix(colors[0], colors[1], 0.17), 0.57);
    let porcelain = mix(slip, cobalt, leaf * (0.83 + 0.16 * glaze));
    if (petal)
      porcelain =
        petal === 255
          ? colors[3]
          : mix(colors[4], mix(colors[2], colors[4], 0.31), 1.18 - petal / 200);
    const glazeBand =
      Math.abs(throwLine - 32) < 0.58 ||
      Math.abs(throwLine - 33.7) < 0.49 ||
      (throwLine > 77 &&
        throwLine < 81.4 &&
        Math.cos(wheelAngle * 25 + (throwLine - 77) * 0.9) > 0.66);
    if (glazeBand) porcelain = mix(porcelain, cobalt, 0.79);
    const pigment = mix(
      mix(porcelain, colors[4], glazeGlint * 0.44),
      colors[3],
      clamp(warmth * (petal ? 0.45 : 1)),
    );
    const tone = clamp(
      0.13 +
        0.64 * diffuse +
        0.1 * ring +
        coolRim +
        0.06 * hash(i, j, seed) -
        0.16 * joined -
        0.31 * crazed -
        0.24 * leaf,
    );
    const glyph =
      crazed > 0.48
        ? Math.sin(wheelAngle * 4.0) > 0
          ? "/"
          : "\\"
        : mark(".,:;i!+trxnoaOS8Q@", tone + 0.11 * thrown);
    grid.cell(
      i,
      j,
      petal
        ? petal === 255
          ? "*"
          : mark("coO8", petal / 255)
        : glazeBand
          ? "="
          : glyph,
      light(
        pigment,
        (petal ? 0.86 : 0.32) + 0.84 * tone + lamp * fire * 0.22 + coolRim,
      ),
    );
  });
  const rimColor = mix(colors[1], colors[4], 0.83);
  grid.region(38.4, 20.65, 61.6, 26.7, (x, y, i, j) => {
    const u = (x - 50) / 11.6,
      v = (y - 23.7) / 2.95;
    if (u * u + v * v > 1) return;
    const inner = (u / 0.85) ** 2 + ((v + 0.08) / 0.56) ** 2 < 1;
    const spark = fire * breath * Math.exp(-((u + 0.6) ** 2) / 0.075);
    const rim = mix(rimColor, colors[3], 0.64 * spark);
    grid.cell(
      i,
      j,
      inner ? "." : v > 0.1 ? "O" : "=",
      light(
        inner ? colors[0] : rim,
        inner ? 0.21 : 0.82 + (0.22 * (1 - u)) / 2 + 0.27 * spark,
      ),
    );
  });
  const footGlaze = mix(mineral, concentrated, 0.4);
  grid.region(38, 85.4, 68, 95, (x, y, i, j) => {
    const u = (x - 50) / 10.7;
    const curve = Math.sqrt(Math.max(0, 1 - u * u));
    const band = y - 86.1 - 1.1 * curve;
    if (Math.abs(u) < 1 && band > -0.7 && band < 3.5) {
      const lip = band < 0.46;
      const lamp = Math.exp(-((u + 0.59) ** 2) / 0.09);
      const gilt = light(
        mix(footGlaze, colors[3], lamp * fire * breath * 0.62),
        0.48 + 0.22 * curve + 0.27 * lamp,
      );
      grid.cell(
        i,
        j,
        lip ? "=" : band > 2.5 ? "_" : "i",
        lip ? light(rimColor, 0.7) : gilt,
      );
      return;
    }
    const shadow = ((x - 53) / 14.3) ** 2 + ((y - 91.5) / 2.1) ** 2;
    if (shadow >= 1) return;
    const offset = (j * grid.cols + i) * 4;
    const ink =
      (grid.data[offset] << 16) |
      (grid.data[offset + 1] << 8) |
      grid.data[offset + 2];
    grid.cell(i, j, ".", light(ink, 0.46 + 0.54 * shadow));
  });
}

function dryingRoom(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const left = grid.left,
    right = left + width;
  const fire = (kilnBreath(time) * s.value.fire) / 100;
  const timber = mix(colors[0], colors[3], 0.31);
  const iron = mix(colors[0], colors[1], 0.59);
  const clay = mix(colors[0], colors[4], 0.52);
  const masonry = mix(timber, colors[2], 0.31);
  grid.region(left, grid.top, Math.min(right, 35), 84, (x, y, i, j) => {
    const chimney = 8 + Math.max(0, y - 22) * 0.48;
    if (x > chimney || x < -26) return;
    const course = Math.floor((y + 108) / 4.4);
    const u = x + 130 + (course % 2) * 5.8 + 0.34 * Math.sin(course * 1.21);
    const joint = (y + 108) % 4.4 < 0.65 || u % 12 < 0.94;
    const edge = chimney - x < grid.dx;
    if (!edge && !joint) return;
    const wear = 0.14 * Math.sin(x * 0.19 + course * 0.84);
    const glow = Math.max(0, 1 - Math.abs(54 - y) / 68);
    grid.cell(
      i,
      j,
      edge ? "/" : u % 12 < 1 ? ":" : "-",
      light(masonry, (edge ? 0.76 : 0.47) + wear + glow * fire * 0.15),
    );
  });
  const rail = grid.top + 4.8;
  const peg = left + Math.min(29, width * 0.29);
  grid.stroke(left, rail, peg, rail + 0.6, "=", light(timber, 0.75));
  grid.stroke(left, rail + 1.7, peg, rail + 2.1, "-", light(timber, 0.47));
  for (const [offset, length, radius] of [
    [3, 14.5, 1.15],
    [8.4, 19, 1.8],
    [15, 11.5, 1.05],
    [21, 16.8, 1.52],
  ]) {
    const x = left + offset;
    const lean = 0.45 * Math.sin(time * 0.59 + offset * 0.17) * fire;
    grid.point(x, rail + 0.4, "o", light(iron, 0.97));
    grid.stroke(x, rail + 0.9, x - 0.4, rail + 3.2, "|", light(iron, 0.54));
    grid.stroke(
      x - 0.4,
      rail + 3.3,
      x + lean,
      rail + length,
      "|",
      light(clay, 0.75),
    );
    const tipY = rail + length;
    grid.region(x - 3, tipY - 1, x + 3, tipY + 6, (xx, y, i, j) => {
      const v = (y - tipY) / 6,
        local = (xx - x - lean) / radius;
      const shape =
        v < 0.1 ? 0.8 : (1 - v) ** 0.72 + 0.22 * Math.sin(v * Math.PI);
      if (Math.abs(local) > shape) return;
      grid.cell(
        i,
        j,
        v < 0.13 ? "=" : v > 0.74 ? "v" : "i",
        light(
          mix(colors[1], colors[3], 0.41 + fire * 0.28),
          0.63 + 0.24 * (1 - Math.abs(local)),
        ),
      );
    });
  }

  const shelfY = grid.top + Math.min(33, height * 0.205);
  const end = right - Math.min(39, width * 0.37);
  grid.stroke(end, shelfY, right, shelfY, "=", light(timber, 0.89));
  grid.stroke(
    end + 1,
    shelfY + 1.6,
    right,
    shelfY + 1.6,
    "-",
    light(timber, 0.53),
  );
  for (const wallX of [end + 1.5, right - 3]) {
    grid.stroke(wallX, grid.top, wallX, shelfY + 2, "|", light(iron, 0.43));
    grid.point(wallX, shelfY + 1.4, "o", light(clay, 0.61));
  }
  for (const [x, count, radius] of [
    [end + 8, 3, 5.5],
    [end + 19.5, 1, 4.15],
    [end + 30.6, 2, 5.1],
  ]) {
    for (let k = 0; k < count; k++) {
      const y = shelfY - 0.5 - k * 2.35;
      const bowl = contour(
        [x - radius, y - 2.85],
        [
          x - radius * 0.92,
          y - 1.58,
          x - radius * 0.6,
          y - 0.2,
          x - radius * 0.31,
          y,
        ],
        [
          x - radius * 0.05,
          y + 0.3,
          x + radius * 0.18,
          y + 0.19,
          x + radius * 0.3,
          y,
        ],
        [
          x + radius * 0.62,
          y - 0.5,
          x + radius * 0.9,
          y - 1.61,
          x + radius,
          y - 2.85,
        ],
      );
      const glaze = mix(
        iron,
        clay,
        0.44 + fire * (0.3 - (0.18 * (x - end)) / 36),
      );
      engrave(grid, bowl, light(glaze, 0.72));
      grid.stroke(
        x - radius,
        y - 2.85,
        x + radius,
        y - 2.85,
        "=",
        light(glaze, 0.86),
      );
    }
  }
  const floor = grid.top + height;
  for (const side of [-1, 1]) {
    const shoulder = 50 + 20.1 * side;
    const heel = shoulder + 4.5 * side;
    const depth = Math.min(142, floor - 2);
    grid.stroke(shoulder, 100, heel, depth, "|", light(timber, 0.6));
    grid.stroke(
      shoulder + 1.15,
      100,
      heel + 1.15,
      depth,
      ":",
      light(iron, 0.48),
    );
  }
  if (floor > 116) {
    grid.stroke(50.2, 103, 50.2, 131, "i", light(iron, 0.54));
    engrave(
      grid,
      [
        [26, 127],
        [37, 128],
        [61, 122.5],
        [66, 122],
      ],
      light(timber, 0.8),
    );
    grid.point(50, 125, "o", light(clay, 0.87));
  }
  const pileY = Math.min(floor - 2, 137);
  const center = left + width * 0.09;
  for (const [dx, dy, radius, reach] of [
    [-3, 0, 2.9, 12],
    [4, 0, 3.1, 10.5],
    [10, 0, 2.6, 13],
    [0, -4.4, 2.65, 12],
    [6.1, -4.6, 2.5, 12],
  ]) {
    const cx = center + dx,
      cy = pileY + dy;
    grid.stroke(
      cx,
      cy - radius,
      cx + reach,
      cy - radius - 3.8,
      "-",
      light(timber, 0.43 + 0.14 * fire),
    );
    grid.region(
      cx - radius,
      cy - radius,
      cx + radius,
      cy + radius,
      (x, y, i, j) => {
        const r = Math.hypot((x - cx) / radius, (y - cy) / (radius * 0.78));
        if (r > 1) return;
        grid.cell(
          i,
          j,
          r > 0.69 ? "o" : r < 0.34 ? "*" : ":",
          light(mix(timber, clay, 0.35), 0.57 + 0.24 * r + 0.13 * fire),
        );
      },
    );
  }
}

export function renderKiln(s: Scene) {
  dryingRoom(s);
  kindleFurnace(s);
  turnFoot(s);
  throwPorcelain(s);
}
