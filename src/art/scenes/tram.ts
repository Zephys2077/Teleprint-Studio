import { clamp, hash, light, mark, mix, type Scene } from "../grid";
import { incise } from "./engraving";

function ease(t: number) {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
}

export function service(s: Scene) {
  const clock = (s.time * s.value.speed) / 55,
    phase = clock % 18;
  const arrive = ease(phase / 5.5),
    depart = ease((phase - 12) / 6);
  const door = ease((phase - 5.6) / 1.3) * (1 - ease((phase - 10.7) / 1.3));
  const approach = Math.max(101, s.grid.cols * s.grid.dx * 0.5 + 58);
  const x = approach * (depart ** 1.8 - (1 - arrive) ** 3);
  const rolling = 1 - arrive + depart;
  return {
    door,
    phase,
    x,
    y: x * 0.19 + 0.3 * Math.sin(x * 0.55) * rolling,
    warm: 0.61 + 0.006 * s.value.warmth + s.sound * 0.07,
  };
}
export { service as tramService };
type Service = ReturnType<typeof service>;

function railHeight(x: number, far: boolean) {
  return 63.7 + (x + 45.5) * (far ? 0.153 : 0.223);
}

function blockAt(x: number, seed: number) {
  const tower = Math.floor(x / 11.5),
    block = Math.floor(x / 21);
  return {
    tower,
    block,
    farX: x - tower * 11.5,
    nearX: x - block * 21,
    farRoof: 34 - 15 * hash(tower, 1, seed),
    nearRoof: 46 - 15 * hash(block, 8, seed),
  };
}

function street(
  s: Scene,
  column: ReturnType<typeof blockAt>,
  y: number,
  i: number,
  j: number,
) {
  const { tower, block, farRoof, nearRoof } = column;
  if (y < farRoof || y > 83) return;
  const front = y > nearRoof;
  const local = front ? column.nearX : column.farX;
  const roof = front ? nearRoof : farRoof;
  const floor = Math.floor((y - roof) / 6.5);
  const window = local % 4.2 < 2 && (y - roof) % 6.5 < 2.4 && floor > 0;
  if (
    window &&
    hash(
      (front ? block : tower) * 6 + Math.floor(local / 4.2),
      floor,
      s.seed + 11,
    ) > (front ? 0.48 : 0.69)
  )
    s.grid.cell(
      i,
      j,
      front ? "o" : ":",
      light(mix(s.colors[1], s.colors[0], 0.48), front ? 0.72 : 0.41),
    );
  else if (Math.abs(y - roof) < s.grid.dy || local < 0.85)
    s.grid.cell(
      i,
      j,
      local < 0.85 ? "|" : "_",
      light(s.colors[0], front ? 0.53 : 0.35),
    );
}

export function wetRails(
  s: Scene,
  x: number,
  y: number,
  i: number,
  j: number,
  run: Service,
) {
  if (y < 70) return;
  const depth = y - 70;
  const track = Math.min(
    Math.abs(y - railHeight(x, false)),
    Math.abs(y - railHeight(x, true)),
  );
  if (track < s.grid.dy * 0.42 + depth * 0.007)
    s.grid.cell(
      i,
      j,
      "-",
      light(s.colors[3], 0.64 + 0.23 * Math.sin(i * 0.083)),
    );
  if (depth < 12 || s.value.wet <= 0) return;
  const d = depth - 12,
    wave =
      0.5 +
      0.5 *
        Math.sin(
          y * 1.66 - s.time * 0.92 + 2.1 * Math.sin(x * 0.21 + y * 0.41),
        );
  const offset = x - run.x - 0.18 * d,
    width = 1.8 + d * 0.17;
  const glow =
    Math.exp(-(((offset - 72) / width) ** 2) / 2) +
    0.76 * Math.exp(-(((offset - 86) / width) ** 2) / 2);
  const reflection = glow * Math.exp(-d / 18) * wave * (s.value.wet / 65);
  if (reflection > 0.09)
    s.grid.cell(
      i,
      j,
      wave > 0.65 ? "=" : "~",
      light(mix(s.colors[1], s.colors[4], 0.43), reflection * run.warm),
    );
}

function passenger(pane: number, u: number, v: number, time: number) {
  if (pane === 1 || pane === 4) return false;
  const center = 0.44 + 0.1 * Math.cos(pane * 3.2 + time * 0.47),
    h = 0.43 + 0.08 * Math.sin(pane * 2);
  return (
    ((u - center) / 0.14) ** 2 + ((v - h) / 0.16) ** 2 < 1 ||
    (v > h + 0.15 && Math.abs(u - center + 0.03) < 0.15 + 0.34 * (v - h))
  );
}

export function moveCar(
  s: Scene,
  run: Service,
  worldX: number,
  worldY: number,
  i: number,
  j: number,
) {
  const x = worldX - run.x,
    y = worldY - run.y;
  if (x < 7 || x > 91) return;
  const front = x >= 64,
    u = front ? (x - 64) / 27 : (x - 7) / 57;
  const top = front ? 34.5 + 3.5 * u + 1.3 * u * u : 48.5 - 14 * u;
  const bottom = front ? 85.8 - 4.2 * u : 73.1 + 12.7 * u;
  const v = (y - top) / (bottom - top);
  const rounding = front ? 0.082 * (2 * u - 1) ** 6 : 0.036 * (1 - u) ** 12;
  if (v < -0.055 + rounding || v > 1 - rounding) return;
  const { colors, grid } = s;
  const enamel = mix(
    colors[0],
    colors[3],
    front ? 0.44 + 0.22 * Math.cos(3 * u) : 0.16 + 0.18 * u,
  );
  let ink = enamel,
    glyph = "i";
  if (v < 0.045) {
    const ridge = clamp(1 - Math.abs(v + 0.006) / 0.045);
    ink = light(mix(colors[0], colors[3], ridge), 0.68 + ridge * 0.4);
    glyph = ridge > 0.71 ? "=" : "-";
  } else if (!front && u > 0.713 && u < 0.952 && v > 0.11 && v < 0.92) {
    const doorX = (u - 0.713) / 0.239,
      gap = Math.abs(doorX - 0.5);
    if (gap < 0.43 * run.door) {
      const jamb = Math.abs(doorX - 0.82) < 0.048;
      glyph = jamb
        ? "|"
        : v > 0.79
          ? v > 0.875
            ? "="
            : "_"
          : mark(".,:itxon", 0.65 + 0.22 * Math.cos(doorX * 5 - v));
      if (jamb) {
        grid.cell(i, j, glyph, colors[4]);
        return;
      }
      ink = light(
        mix(colors[1], colors[2], 0.38),
        (0.47 + 0.63 * (1 - v)) * run.warm,
      );
    } else {
      const glass = v < 0.55 && gap < 0.36 && gap > 0.065;
      glyph = glass ? "n" : v > 0.84 ? "=" : "|";
      ink = glass ? light(colors[2], 0.84 * run.warm) : light(enamel, 0.9);
    }
  } else if (
    (front && v > 0.18 && v < 0.535) ||
    (!front && v > 0.12 && v < 0.55)
  ) {
    const panes = front ? 2 : 7,
      span = u * panes,
      pane = Math.floor(span),
      horizontal = span - pane;
    const height = front ? (v - 0.18) / 0.355 : (v - 0.12) / 0.43;
    if (
      horizontal < 0.085 ||
      horizontal > 0.9 ||
      height < 0.07 ||
      height > 0.94
    ) {
      glyph = height < 0.07 || height > 0.94 ? "=" : "|";
      ink = light(colors[3], 0.75);
    } else {
      const rider = front
        ? pane === 0 && passenger(2, horizontal, height, 0)
        : passenger(pane, horizontal, height, s.time);
      const gleam = clamp(
        0.54 +
          0.38 * Math.sin(Math.PI * horizontal) +
          0.22 * (1 - height) ** 2 +
          0.09 * Math.cos(9 * u - height),
      );
      ink = rider
        ? light(enamel, 0.57)
        : light(mix(colors[1], colors[4], gleam), gleam * run.warm);
      glyph = rider ? "i" : mark(",:ioO8#", gleam);
    }
  } else if (front && v > 0.055 && v < 0.15 && u > 0.17 && u < 0.83) {
    glyph = " ";
    ink = 0;
  } else if (v > 0.57 && v < 0.636) {
    glyph = "=";
    ink = light(mix(colors[1], colors[2], 0.6), front ? 1 : 0.86);
  } else if (v > 0.87) {
    glyph = v > 0.96 ? "=" : front ? "I" : "-";
    ink = light(enamel, v > 0.96 ? 0.74 : 0.46);
  } else {
    const bead = Math.abs(v - 0.79) < 0.013 && !front;
    glyph = bead
      ? "o"
      : front
        ? "u"
        : mark(":icun", 0.52 + 0.24 * Math.cos(v * 12 + u * 2));
    const face = front ? 0.81 + 0.37 * Math.sin(Math.PI * u) : 0.71 + 0.27 * u;
    const sheen = Math.exp(
      -((u - (front ? 0.18 : 0.44) + 0.15 * v) ** 2) / 0.0063,
    );
    ink = light(mix(enamel, colors[4], 0.17 * sheen), face + sheen * 0.21);
  }
  if (front && v > 0.64 && v < 0.84) {
    const lens =
      Math.min(((u - 0.23) / 0.075) ** 2, ((u - 0.8) / 0.075) ** 2) +
      ((v - 0.73) / 0.054) ** 2;
    if (lens < 1.65) {
      glyph = lens < 0.62 ? "@" : "o";
      ink = lens < 1 ? colors[4] : colors[2];
    }
  }
  grid.cell(i, j, glyph, ink);
}

function platformClock(s: Scene) {
  const { grid, colors } = s;
  const span = 108;
  const first = Math.floor((grid.left + 6) / span);
  const last = Math.ceil((grid.left + grid.cols * grid.dx + 6) / span);
  for (let stop = first; stop <= last; stop++) {
    const cx = stop * span + 27;
    if (cx < grid.left - 8 || cx > grid.left + grid.cols * grid.dx + 8)
      continue;
    const cy = 38;
    grid.stroke(cx, cy + 3.7, cx, 78, "|", light(colors[3], 0.65));
    grid.region(cx - 5, cy - 5, cx + 5, cy + 5, (x, y, i, j) => {
      const r = Math.hypot(x - cx, y - cy);
      if (r > 4.4) return;
      grid.cell(
        i,
        j,
        r > 3.65 ? "o" : ".",
        r > 3.65 ? colors[2] : light(colors[4], 0.64),
      );
    });
    const hand = -Math.PI * 0.5 + s.time * 0.09;
    grid.stroke(
      cx,
      cy,
      cx + 2.4 * Math.cos(hand),
      cy + 2.4 * Math.sin(hand),
      "/",
      colors[4],
    );
    grid.stroke(cx, cy, cx - 1.6, cy + 0.3, "-", colors[1]);
  }
}

function rainPaving(s: Scene, x: number, y: number, i: number, j: number) {
  if (y < 81) return;
  const depth = y - 73;
  const perspective = 1 + depth / 34;
  const course = 13 * Math.log1p(depth / 20);
  const courseIndex = Math.floor(course);
  const stone =
    (x + depth * 0.63) / (4.8 * perspective) + (courseIndex & 1) * 0.5;
  const block = Math.floor(stone);
  const edge = course - courseIndex;
  const seam = Math.min(stone - block, 1 - (stone - block));
  const wet = s.value.wet / 100;
  const angle = y * 0.49 + x * 0.095 + 0.42 * Math.sin(s.time * 0.77 + y);
  const shimmer = 0.5 + 0.5 * Math.sin(angle);
  const grit = hash(block, courseIndex, s.seed);
  const hue = mix(s.colors[0], s.colors[3], 0.2 + (0.3 + wet * 0.31) * shimmer);
  if (edge < 0.14 || seam < 0.083) {
    s.grid.cell(
      i,
      j,
      edge < 0.14 ? "_" : "/",
      light(hue, 0.32 + wet * (0.21 + 0.34 * shimmer) * grit),
    );
  } else if (grit > 0.74 && edge < 0.45 && shimmer > 0.6) {
    s.grid.cell(i, j, "-", light(s.colors[1], 0.2 + 0.32 * wet * shimmer));
  }
}

function stationCanopy(s: Scene) {
  const { grid, colors } = s;
  const top = grid.top + 2.2,
    left = grid.left,
    right = left + grid.cols * grid.dx;
  const spacing = 46;
  const iron = light(colors[0], 0.86),
    rim = light(colors[3], 0.69);
  grid.stroke(left, top, right, top, "=", iron);
  grid.stroke(left, top + 4.8, right, top + 4.8, "-", rim);
  for (
    let bay = Math.floor(left / spacing) - 1;
    bay <= Math.ceil(right / spacing);
    bay++
  ) {
    const x = bay * spacing + 6;
    for (let n = 0; n < 4; n++) {
      const start = x + (n * spacing) / 4;
      incise(
        s,
        [
          [start, top + 4.3],
          [start + spacing / 8, top + 0.4],
          [start + spacing / 4, top + 4.3],
        ],
        iron,
      );
      grid.point(start, top + 4.3, "o", rim);
    }
    const hanger = x + 9.4,
      lamp = top + 12.6 + 0.8 * (bay & 1);
    grid.stroke(hanger, top + 4.8, hanger, lamp - 2.3, "|", rim);
    const warm = light(mix(colors[1], colors[2], 0.51), 0.85);
    grid.polygon(
      [
        [hanger - 3.8, lamp],
        [hanger - 1.3, lamp - 2.6],
        [hanger + 1, lamp - 2.6],
        [hanger + 3.8, lamp],
      ],
      (_x, yy, i, j) =>
        grid.cell(
          i,
          j,
          yy > lamp - 0.9 ? "=" : "n",
          yy > lamp - 0.9 ? warm : rim,
        ),
    );
    grid.point(hanger, lamp + 0.7, "o", colors[4]);
    const column = x + spacing - 5;
    incise(
      s,
      [
        [column - 8, top + 4.8],
        [column - 4.5, top + 6.7],
        [column - 1.8, top + 11.3],
        [column, top + 15],
      ],
      iron,
    );
    incise(
      s,
      [
        [column + 7, top + 4.8],
        [column + 3, top + 7],
        [column, top + 13],
      ],
      iron,
    );
    grid.stroke(column, top + 4.8, column, 78.6, "|", iron);
    grid.stroke(
      column - 1,
      top + 8.5,
      column - 1,
      77.5,
      ":",
      light(colors[3], 0.36),
    );
    grid.stroke(column - 1.8, top + 11.9, column + 1.8, top + 11.9, "=", rim);
    const end = grid.top + grid.rows * grid.dy;
    const gutter = x + 24.5;
    const puddle = 83 + (end - 83) * 0.65;
    const rain = s.value.rain / 100,
      wet = s.value.wet / 100;
    const drop = (s.time * (0.52 + rain * 0.31) + hash(bay, 8, s.seed)) % 1;
    if (rain > 0.06 && drop < 0.43) {
      const fall = (drop / 0.43) ** 1.8;
      const yy = top + 5 + (puddle - top - 5) * fall;
      grid.point(
        gutter - fall * 2.7,
        yy,
        "'",
        light(colors[3], 0.41 + 0.28 * rain),
      );
    } else if (rain > 0.06 && wet > 0.07) {
      const age = (drop - 0.43) / 0.57;
      for (let k = 0; k < 48; k++) {
        const theta = (k * Math.PI) / 24;
        const spread = 1.1 + 5.1 * age;
        const xx = gutter - 2.7 + spread * Math.cos(theta);
        const yy = puddle + spread * 0.26 * Math.sin(theta);
        grid.point(
          xx,
          yy,
          age < 0.13 ? "'" : "~",
          light(colors[3], (0.4 + 0.55 * wet) * (1 - age ** 1.8)),
        );
      }
    }
    for (let y = 86; y < end; y += 2 * grid.dy) {
      const depth = y - 86;
      const angle = 0.54 * y + s.time * 0.77 + 0.24 * hanger;
      const reflected =
        hanger + 0.12 * depth + (1 + depth * 0.07) * Math.sin(angle);
      const brightness =
        (0.25 + 0.48 * Math.max(0, Math.cos(angle * 1.07))) *
        (s.value.wet / 100) *
        Math.exp(-depth / 52);
      if (brightness < 0.11) continue;
      const breadth = 0.82 + 0.038 * depth;
      grid.stroke(
        reflected - breadth,
        y,
        reflected + breadth,
        y,
        "-",
        light(colors[2], brightness),
      );
    }
  }
}

function boardPassenger(s: Scene, run: Service) {
  const { grid, colors } = s;
  const enter = ease(run.phase / 3.4);
  const step = ease((run.phase - 6.45) / 2.05);
  const seated = ease((run.phase - 8.55) / 1.95);
  const x =
    64 +
    (1 - enter) * (grid.left + grid.dx * grid.cols - 56) -
    9.5 * step -
    10.75 * seated +
    run.x * seated;
  const y = 86 - 14.1 * step - 8.3 * seated + run.y * seated;
  const height = 15.2 - 3.6 * seated;
  const stride =
    (1 - enter + Math.sin(Math.PI * step)) * Math.sin(run.phase * 6.4);
  const coat = mix(colors[0], 0x192632, 0.74);
  const scarf = mix(colors[2], 0xf5ae6d, 0.53);
  grid.region(x - 3.5, y - height - 0.9, x + 3.8, y + 0.5, (wx, wy, i, j) => {
    if (run.phase > 8.55) {
      const u = (wx - run.x - 7) / 57;
      const roof = 48.5 - 14 * u;
      const v = (wy - run.y - roof) / (73.1 + 12.7 * u - roof);
      const pane = (u * 7) % 1;
      const door =
        Math.abs((u - 0.713) / 0.239 - 0.5) < 0.43 * run.door &&
        v > 0.11 &&
        v < 0.92;
      const glass =
        u <= 0.713 && pane > 0.085 && pane < 0.9 && v > 0.15 && v < 0.505;
      if (!door && !glass) return;
    }
    const px = wx - x,
      py = (wy - y + height) / height;
    const cap = ((px + 0.28) / 1.45) ** 2 + ((py - 0.12) / 0.112) ** 2;
    if (cap < 1) {
      grid.cell(i, j, py < 0.1 ? "-" : "o", py < 0.1 ? scarf : colors[3]);
      return;
    }
    if (py < 0.215 || py > 1) return;
    if (py < 0.72) {
      if (Math.abs(px) > 1.25 + 1.45 * py) return;
      const neck = py < 0.34 || (px > 0.5 && px < 1.35 && py < 0.5);
      grid.cell(i, j, neck ? "=" : "i", neck ? scarf : coat);
    } else {
      const lean = (py - 0.72) * stride * 4;
      if (
        Math.min(Math.abs(px - 0.91 - lean), Math.abs(px + 0.88 + lean)) < 0.78
      )
        grid.cell(i, j, "|", coat);
    }
  });
}

export function renderTram(s: Scene) {
  const { grid, colors } = s,
    run = service(s);
  const blocks = Array.from({ length: grid.cols }, (_, i) =>
    blockAt(grid.left + (i + 0.5) * grid.dx, s.seed),
  );
  grid.each((x, y, i, j) => {
    street(s, blocks[i], y, i, j);
    rainPaving(s, x, y, i, j);
    wetRails(s, x, y, i, j, run);
  });
  stationCanopy(s);
  platformClock(s);
  const left = grid.left,
    right = left + grid.cols * grid.dx;
  const wire = (x: number) => 19.4 + 1.4 * Math.sin(x * 0.055);
  for (let x = left; x < right; x += grid.dx)
    grid.point(x, wire(x), "_", light(colors[3], 0.65));
  const dx = run.x,
    dy = run.y,
    contact = wire(48 + dx);
  grid.stroke(36 + dx, 42 + dy, 53 + dx, 31, "/", light(colors[3], 0.98));
  grid.stroke(53 + dx, 31, 48 + dx, contact, "\\", light(colors[3], 0.94));
  grid.stroke(44 + dx, contact, 52 + dx, contact, "=", colors[2]);
  for (const [wheel, far] of [
    [77, true],
    [18, false],
    [49, false],
  ] as const) {
    const radius = far ? 1.85 : 2.65;
    const low = railHeight(wheel + dx, far) - radius;
    grid.region(
      dx + wheel - 3,
      low - radius,
      dx + wheel + 3,
      low + radius,
      (x, y, i, j) => {
        const r = Math.hypot(
          (x - dx - wheel) / (radius * 1.14),
          (y - low) / radius,
        );
        if (r < 1)
          grid.cell(
            i,
            j,
            r > 0.65 ? "o" : "i",
            light(colors[3], r > 0.65 ? 0.74 : 0.34),
          );
      },
    );
  }
  grid.region(6 + dx, 30 + dy, 92 + dx, 87 + dy, (x, y, i, j) =>
    moveCar(s, run, x, y, i, j),
  );
  grid.stroke(
    67 + dx,
    39.5 + dy,
    85 + dx,
    41.1 + dy,
    "-",
    light(colors[2], 0.73),
  );
  const letters = "07";
  const labelX = 77 + dx,
    labelY = 40.8 + dy;
  for (let n = 0; n < letters.length; n++)
    grid.point(labelX + (n - 0.5) * grid.dx, labelY, letters[n], colors[4]);
  boardPassenger(s, run);
  const rain = Math.round(s.value.rain * 0.78);
  for (let n = 0; n < rain; n++) {
    const depth = hash(n, 1, s.seed),
      phase = (hash(n, 3, s.seed) + s.time * (0.28 + depth * 0.25)) % 1;
    const x =
      left + ((hash(n, 5, s.seed) - phase * 0.07 + 1) % 1) * (right - left);
    const y = grid.top + phase * grid.rows * grid.dy;
    grid.point(x, y, "/", light(colors[3], 0.22 + 0.35 * depth));
  }
}
