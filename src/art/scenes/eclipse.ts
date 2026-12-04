import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";

const centerX = 46;
const centerY = 44;
const solarRadius = 22;

export function contactPhase(s: Scene) {
  const traverse = Math.sin(((s.time - 8.8) / 19.2) * TAU);
  const offset = traverse * (2.6 + (100 - s.value.coverage) * 0.105);
  return {
    angle: (s.value.bead * Math.PI) / 180 + (offset < 0 ? Math.PI : 0),
    offset: Math.abs(offset),
    opening: clamp((Math.abs(offset) - 1.65) / 2.2),
  };
}

export function traceCorona(s: Scene, x: number, y: number) {
  const dx = x - centerX,
    dy = y - centerY;
  const angle = Math.atan2(dy, dx),
    height = Math.hypot(dx, dy) - solarRadius;
  const reach = (s.value.corona / 70) * (1 + 0.13 * s.sound);
  const h = Math.max(0, height) / reach;
  const lean = angle + 0.27 * Math.log1p(h / 14) * Math.sin(angle * 2 + 0.68);
  const equator = 0.5 + 0.5 * Math.cos(2 * lean + 0.95);
  const stream =
    0.5 +
    0.5 *
      Math.cos(
        25 * lean +
          3.2 * Math.sin(lean * 7) +
          0.27 * Math.sin(s.time * 0.42 + h * 0.12),
      );
  const plume = Math.exp(-h / (3.4 + 24 * equator ** 3));
  const lightfall =
    0.58 * Math.exp(-h / 4.1) + plume * (0.09 + 0.82 * stream ** 3);
  return { angle, height, lightfall };
}

export function contactBead(
  angle: number,
  edge: number,
  ray: ReturnType<typeof contactPhase>,
) {
  const distance =
    solarRadius *
    Math.abs(
      Math.atan2(Math.sin(angle - ray.angle), Math.cos(angle - ray.angle)),
    );
  const pin = Math.exp((-distance * distance) / 3.9 - (edge * edge) / 2.8);
  const valleys = (0.5 + 0.5 * Math.cos(distance * 1.5)) ** 3;
  const chain = Math.exp(-distance / 9 - Math.abs(edge) / 0.95) * valleys;
  return clamp(ray.opening * (pin + 0.7 * chain), 0, 1.4);
}

function ridgeAt(x: number) {
  return (
    89 +
    2.7 * Math.sin(x * 0.072) +
    1.2 * Math.cos(x * 0.21) +
    1.7 * Math.abs(Math.sin(x * 0.17)) -
    4 * Math.cos(x * 0.031 + 0.6)
  );
}

function observatory(s: Scene, open: number) {
  const { grid, colors } = s,
    cx = 77,
    deck = ridgeAt(cx) - 1.8;
  const slate = mix(0x476078, colors[3], 0.22),
    warm = mix(colors[1], colors[4], 0.4);
  grid.each((x, y, i, j) => {
    const ridge = ridgeAt(x);
    const behind = ridge - 5.3 + 2.4 * Math.sin(x * 0.089 - 0.8);
    const r = y - behind;
    if (r < 0) return;
    const crease = Math.cos(x * 0.34 + r * 0.39 + Math.sin(x * 0.16));
    const grain = hash(i, j, s.seed);
    if (y < ridge) {
      grid.cell(
        i,
        j,
        r < grid.dy ? "_" : mark(" .,:i", 0.49 + 0.32 * crease),
        light(slate, 0.36 + 0.17 * crease + 0.16 * open),
      );
    } else {
      const depth = y - ridge;
      const flank = 0.58 + 0.42 * Math.sin(x * 0.13 + depth * 0.22);
      const value = Math.exp(-depth / 15) * flank;
      const glyph =
        depth < grid.dy
          ? "-"
          : value + 0.25 * grain > 0.45
            ? mark(".,:/i", value)
            : " ";
      grid.cell(
        i,
        j,
        glyph,
        light(mix(slate, warm, 0.18), 0.25 + 0.52 * value),
      );
    }
  });
  grid.region(cx - 7.8, deck - 15, cx + 7.8, deck + 3, (x, y, i, j) => {
    const u = x - cx,
      v = y - deck;
    const dome = (u * u) / 52 + (v + 6.2) ** 2 / 46;
    if (v < -6.2 && dome <= 1) {
      const seam = Math.abs(u + 1.3 + (v + 8) * 0.24);
      const ch =
        dome > 0.74
          ? u < -1
            ? "/"
            : u > 1
              ? "\\"
              : "_"
          : seam < 1.1
            ? "|"
            : ":";
      grid.cell(
        i,
        j,
        ch,
        light(slate, dome > 0.74 ? 1.15 : seam < 1.1 ? 0.94 : 0.33),
      );
    } else if (v >= -6.2 && v < 1.7 && Math.abs(u) < 7.5) {
      const window = v > -3.7 && v < -0.5 && Math.abs(u - 2.6) < 1.1;
      grid.cell(
        i,
        j,
        window ? "#" : v < -4.9 ? "=" : Math.abs(u) > 6.4 ? "|" : " ",
        window ? warm : light(slate, 0.69),
      );
    }
  });
}

function highCirrus(s: Scene, open: number) {
  const { grid, colors, time, seed } = s;
  const width = grid.cols * grid.dx;
  const east = grid.left + width;
  const sky = mix(0x627e9f, colors[3], 0.34);
  for (let plume = 0; plume < 6; plume++) {
    const side = plume % 2 ? -1 : 1;
    const x0 = side > 0 ? grid.left - 4 : east + 2;
    const y0 = grid.top + [11, 4, 24, 17, 32, 28][plume];
    const span = width * (0.31 + 0.18 * hash(plume, 14, seed));
    for (let strand = 0; strand < 7; strand++) {
      const phase = hash(strand, plume, seed);
      const length = span * (0.38 + 0.62 * phase);
      for (let step = 0; step < length; step += grid.dx) {
        const u = step / length;
        const x = x0 + side * step;
        const curl = Math.sin(x * 0.075 - time * 0.12 + plume);
        const y =
          y0 +
          strand * 0.65 +
          3.5 * u -
          8.5 * u ** 2 +
          2.1 * curl +
          1.4 * Math.sin(4 * u + phase * 3);
        const fibre =
          (1 - u) *
          (0.58 + 0.33 * Math.cos(x * 0.41 + strand * 0.76 + time * 0.2));
        if (fibre > 0.13)
          grid.point(
            x,
            y,
            fibre > 0.5 ? "~" : ".",
            light(sky, (0.33 + 0.48 * fibre) * (0.87 + 0.1 * open)),
          );
      }
    }
  }
}

function alpineHorizon(s: Scene, open: number) {
  const { grid, colors } = s;
  const sky = mix(0x6988a8, colors[3], 0.21);
  const snow = mix(sky, colors[4], 0.53);
  for (let col = 0; col < grid.cols; col++) {
    const x = grid.left + (col + 0.5) * grid.dx;
    const fold =
      0.52 * Math.sin(x * 0.15) +
      0.32 * Math.sin(x * 0.31 + 1.2) +
      0.16 * Math.cos(x * 0.57);
    const peaks = Math.abs(Math.sin(x * 0.052 + 0.65));
    const skyline = 68.5 + 12.5 * peaks + 4.6 * fold;
    const glint =
      0.5 + 0.5 * Math.cos(x * 0.064 + 0.34 * Math.sin(s.time * 0.36));
    const first = Math.max(0, Math.floor((skyline - grid.top) / grid.dy));
    const last = Math.min(
      grid.rows,
      Math.ceil((ridgeAt(x) - grid.top) / grid.dy),
    );
    for (let row = first; row < last; row++) {
      const depth = grid.top + (row + 0.5) * grid.dy - skyline;
      const gully = Math.sin(x * 0.41 + depth * 0.27 + fold * 1.9);
      const ice = depth < 0.95 || (depth < 7 * (1 - peaks) && gully > 0.31);
      grid.cell(
        col,
        row,
        ice ? (depth < 0.95 ? "^" : "/") : gully < -0.35 ? "\\" : ".",
        light(
          ice ? snow : sky,
          (ice ? 0.73 + open * 0.18 : 0.26 + glint * 0.18) *
            Math.exp(-Math.max(0, depth) / 22),
        ),
      );
    }
  }
}

function surveyRoad(s: Scene, open: number) {
  const { grid, colors, seed } = s;
  const width = grid.cols * grid.dx,
    bottom = grid.top + grid.rows * grid.dy;
  const roadTop = 91,
    depth = Math.max(8, bottom - roadTop);
  const trace = (t: number) =>
    48 -
    (7 + 0.26 * width * t) * Math.sin(t * 6.1 + 0.31) +
    3 * Math.sin(t * 13.2);
  const shale = mix(0x526879, colors[3], 0.29);
  const houseLight = mix(colors[1], colors[4], 0.47);
  const sections = Math.ceil(
    Math.max(depth / grid.dy, (1.7 * width) / grid.dx),
  );
  for (let j = 0; j <= sections; j++) {
    const u = j / sections,
      x = trace(u),
      y = roadTop + depth * u;
    const slope = (trace(u + 0.001) - x) / (0.001 * depth);
    const glyph =
      Math.abs(slope) > 2.3
        ? "-"
        : Math.abs(slope) < 0.53
          ? ":"
          : slope > 0
            ? "\\"
            : "/";
    const lightFace = Math.min(1, Math.abs(slope) / 3);
    grid.point(x, y, glyph, light(shale, 0.38 + 0.21 * u + 0.16 * lightFace));
    if (slope < -0.45)
      grid.point(x + 0.7 + 2.3 * u, y, ".", light(shale, 0.49));
  }
  const progress = (s.time / 33 + 0.28) % 1;
  const headlight = Math.sin(progress * Math.PI) ** 0.45;
  grid.point(
    trace(progress) + 0.8,
    roadTop + depth * progress,
    ":",
    light(houseLight, headlight * 0.95),
  );
  for (let n = 0; n < 16; n++) {
    const u = 0.19 + 0.44 * hash(n, 4, seed),
      bank = n % 3 ? 1 : -1;
    const x = trace(u) + bank * (3.3 + hash(n, 6, seed) * 8.5),
      y = roadTop + depth * u;
    grid.stroke(x - 1.3, y - 0.9, x + 1.3, y - 0.9, "^", light(shale, 0.81));
    grid.point(
      x,
      y,
      "'",
      light(houseLight, 0.38 + hash(n, 9, seed) * (0.4 - open * 0.12)),
    );
  }
  const shelf = (x: number) => {
    const left = clamp(1 - (x - grid.left) / (0.32 * width));
    const right = clamp(1 - (grid.left + width - x) / (0.16 * width));
    return (
      bottom +
      1.2 -
      7 * (left * left + right * right) +
      Math.sin(x * 0.27) * (left + right)
    );
  };
  grid.region(
    grid.left,
    bottom - 8,
    grid.left + width,
    bottom,
    (x, y, col, row) => {
      const soil = y - shelf(x);
      if (soil < 0) return;
      const lip = soil < grid.dy;
      grid.cell(col, row, lip ? "-" : ".", light(shale, lip ? 0.58 : 0.23));
    },
  );
  for (let n = 0; n < 22; n++) {
    const side = n < 13 ? 1 : -1,
      u = hash(n, 21, seed);
    const x =
      (side > 0 ? grid.left : grid.left + width) +
      side * u * width * (side > 0 ? 0.31 : 0.14);
    const y = shelf(x) + grid.dy * 0.5;
    const h =
      (0.44 + 0.56 * hash(n, 5, seed)) * (7 + (1 - u) * 14 + depth * 0.13);
    grid.stroke(x, y - h, x, y, "|", light(shale, 0.5));
    for (let tier = 1; tier < 7; tier++) {
      const v = tier / 7,
        yy = y - h * (1 - v);
      const spread = h * (0.04 + 0.18 * v) * (0.8 + 0.18 * Math.cos(n + tier));
      const ink = light(shale, 0.43 + 0.18 * (1 - v) + 0.14 * open);
      grid.stroke(x, yy - h * 0.11, x - spread, yy + h * 0.07, "/", ink);
      grid.stroke(
        x,
        yy - h * 0.11,
        x + spread * 0.88,
        yy + h * 0.05,
        "\\",
        light(ink, 0.8),
      );
    }
  }
}

export function renderEclipse(s: Scene) {
  const { grid, colors } = s,
    ray = contactPhase(s);
  const shadowRadius = solarRadius + 1.65;
  const offset = ray.offset;
  const moonX = centerX - Math.cos(ray.angle) * offset,
    moonY = centerY - Math.sin(ray.angle) * offset;
  highCirrus(s, clamp(ray.opening));
  grid.each((x, y, i, j) => {
    const shadow = Math.hypot(x - moonX, y - moonY) - shadowRadius;
    if (shadow < -0.36) {
      grid.cell(i, j, " ", 0);
      return;
    }
    const { angle, height, lightfall } = traceCorona(s, x, y);
    const grain = hash(i, j, s.seed);
    if (height <= 0 && shadow >= -0.36) {
      const bead = contactBead(angle, shadow, ray);
      const depth = clamp(-height / Math.max(0.5, offset));
      const ink = mix(colors[1], colors[4], clamp(0.2 + 0.62 * depth + bead));
      grid.cell(
        i,
        j,
        mark("+oxO8#@", clamp(0.24 + 0.62 * depth + bead)),
        light(
          ink,
          (0.63 + 0.46 * depth + bead * 0.24) * clamp((shadow + 0.36) / 0.72),
        ),
      );
      return;
    }
    if (lightfall + 0.07 * grain < 0.11) {
      if (grain > 0.993)
        grid.cell(
          i,
          j,
          grain > 0.9996 ? "+" : ".",
          light(
            mix(colors[4], 0xb9dcff, 0.65),
            0.34 +
              0.35 *
                hash(j, i, s.seed) *
                (0.76 + 0.24 * Math.sin(s.time * 0.55 + i)),
          ),
        );
      return;
    }
    const stroke =
      Math.abs(Math.cos(angle)) > 0.89
        ? "-"
        : Math.abs(Math.sin(angle)) > 0.9
          ? "|"
          : Math.sin(2 * angle) > 0
            ? "\\"
            : "/";
    const ink = mix(
      mix(colors[3], 0xb8cbdc, 0.36),
      colors[4],
      clamp(lightfall * 0.86),
    );
    const glyph =
      height < 1.2
        ? "o"
        : lightfall > 0.68
          ? mark("itvxoO", lightfall - 0.25 * grain)
          : lightfall > 0.26
            ? stroke
            : grain > 0.62
              ? "'"
              : ".";
    grid.cell(i, j, glyph, light(ink, Math.min(1.1, 0.19 + lightfall * 0.98)));
  });
  const beadX = centerX + solarRadius * Math.cos(ray.angle),
    beadY = centerY + solarRadius * Math.sin(ray.angle);
  const flash = clamp((ray.opening - 0.24) * 1.1);
  for (let k = 1; k < 12 * flash; k++) {
    const intensity = flash * (1 - k / 12);
    for (const sign of [-1, 1]) {
      grid.point(
        beadX + sign * k,
        beadY - sign * 0.21 * k,
        "-",
        light(colors[4], intensity),
      );
      if (k < 7 * flash)
        grid.point(
          beadX + sign * k * 0.24,
          beadY + sign * k,
          "|",
          light(colors[4], intensity * 0.84),
        );
    }
  }
  const open = clamp(ray.opening);
  alpineHorizon(s, open);
  observatory(s, open);
  surveyRoad(s, open);
}
