import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";

interface Point3 {
  x: number;
  y: number;
  z: number;
}
interface Instrument {
  scene: Scene;
  depth: Float32Array;
  sine: number;
  cosine: number;
  hand: number;
}
type Curve = (angle: number) => Point3;
const axle = { x: 0, y: 0, z: 0 };

function project(m: Instrument, p: Point3) {
  return {
    x: 50 + p.x,
    y: 48 + p.y * m.cosine + p.z * m.sine,
    z: p.z * m.cosine - p.y * m.sine,
  };
}

function deposit(
  m: Instrument,
  x: number,
  y: number,
  z: number,
  glyph: string,
  ink: number,
) {
  const g = m.scene.grid;
  const i = Math.floor((x - g.left) / g.dx),
    j = Math.floor((y - g.top) / g.dy);
  if (i < 0 || i >= g.cols || j < 0 || j >= g.rows) return;
  const at = j * g.cols + i;
  if (z < m.depth[at] - 0.001) return;
  m.depth[at] = z;
  g.cell(i, j, glyph, ink);
}

function brassLine(
  m: Instrument,
  a: Point3,
  b: Point3,
  ink: number,
  glyph?: string,
) {
  const p = project(m, a),
    q = project(m, b);
  const dx = q.x - p.x,
    dy = q.y - p.y;
  const steps = Math.max(
    1,
    Math.ceil((Math.hypot(dx, dy) / m.scene.grid.dx) * 1.55),
  );
  const stroke =
    glyph ??
    (Math.abs(dx) > Math.abs(dy) * 2.2
      ? "-"
      : Math.abs(dy) > Math.abs(dx) * 2.2
        ? "|"
        : dx * dy > 0
          ? "\\"
          : "/");
  for (let n = 0; n <= steps; n++) {
    const t = n / steps;
    deposit(m, p.x + dx * t, p.y + dy * t, p.z + (q.z - p.z) * t, stroke, ink);
  }
}

function circle(radius: number, height = 0): Curve {
  return (a) => ({
    x: radius * Math.cos(a),
    y: height,
    z: radius * Math.sin(a),
  });
}

function engravedBand(
  m: Instrument,
  path: Curve,
  edge: number,
  ticks: number,
  thickness: number,
) {
  const { grid, colors, value } = m.scene;
  const polish = value.polish / 100;
  const steps = Math.max(100, Math.ceil(330 / grid.dx));
  let p = path(0);
  for (let i = 1; i <= steps; i++) {
    const a = (i / steps) * TAU,
      q = path(a);
    const burnish =
      (0.5 + 0.5 * Math.cos(2 * a - 0.64 - 0.18 * Math.sin(m.hand))) ** 4;
    const front = clamp(0.55 + q.z * 0.02);
    const ink = light(
      mix(edge, colors[4], 0.04 + 0.58 * burnish * polish),
      0.46 + 0.44 * front + 0.21 * burnish,
    );
    brassLine(m, p, q, ink);
    if (thickness) {
      const lo = { x: q.x * 0.987, y: q.y + thickness, z: q.z * 0.987 };
      brassLine(m, q, lo, light(edge, 0.46 + 0.29 * front), ":");
      if (
        Math.floor((i * ticks) / steps) !==
        Math.floor(((i - 1) * ticks) / steps)
      )
        brassLine(
          m,
          q,
          { x: q.x * 1.025, y: q.y - 0.45, z: q.z * 1.025 },
          light(colors[4], 0.67 + front * 0.32),
          "+",
        );
    }
    p = q;
  }
}

export function turnArmillary(m: Instrument) {
  const colors = m.scene.colors;
  const yaw = -0.72 + 0.13 * Math.sin(m.hand * 0.47);
  const meridian: Curve = (a) => ({
    x: 29.5 * (Math.cos(a) * Math.cos(yaw) + 0.19 * Math.sin(a)),
    y: 30.5 * Math.sin(a),
    z: 29.5 * Math.cos(a) * Math.sin(yaw),
  });
  const zodiac: Curve = (a) => ({
    x: 39 * Math.cos(a),
    y: -12.2 * Math.cos(a) + 1.9 * Math.sin(a),
    z: 32 * Math.sin(a),
  });
  engravedBand(m, meridian, colors[1], 36, 0.95);
  engravedBand(m, zodiac, colors[2], 72, 1.45);
  for (const radius of [20.7, 30.4])
    engravedBand(m, circle(radius), light(colors[2], 0.75), 0, 0);
}

function globe(
  m: Instrument,
  center: Point3,
  radius: number,
  colour: number,
  kind: "sun" | "earth" | "banded" | "plain",
) {
  const { grid, colors, value, seed } = m.scene;
  const p = project(m, center);
  grid.region(
    p.x - radius,
    p.y - radius,
    p.x + radius,
    p.y + radius,
    (x, y, i, j) => {
      const u = (x - p.x) / radius,
        v = (y - p.y) / radius;
      const r = u * u + v * v;
      if (r >= 1) return;
      const normal = Math.sqrt(1 - r);
      const sunlight = clamp(-0.54 * u - 0.69 * v + 0.53 * normal);
      const longitude =
        Math.atan2(u, normal) + m.hand * (kind === "sun" ? 0.39 : 0.78);
      const latitude = Math.asin(v);
      const specular =
        (clamp(-0.36 * u - 0.48 * v + 0.8 * normal) ** 16 * value.polish) / 100;
      let metal = colour,
        ornament = 0;
      if (kind === "earth") {
        const coastline =
          Math.sin(longitude * 4.1 - 1.9 * latitude) +
          0.7 * Math.cos(5.8 * latitude + 2.4 * longitude) +
          0.46 * Math.sin(12 * latitude - 3 * longitude);
        if (coastline > 0.53) metal = mix(colors[2], colors[4], 0.47);
      } else if (kind === "banded") {
        ornament = 0.17 * Math.cos(4.3 * latitude + longitude * 0.39);
      } else if (kind === "sun") {
        const meridian = Math.abs(Math.sin(6 * longitude)) < 0.13;
        const parallel = Math.abs(Math.sin(6 * latitude + 0.22)) < 0.15;
        ornament = meridian || parallel ? -0.2 : 0.06 * Math.cos(2 * longitude);
      }
      const tone = clamp(0.28 + 0.57 * sunlight + 0.4 * specular + ornament);
      const patina = hash(i, j, seed) * 0.085;
      const ink = light(
        mix(metal, colors[4], specular * 0.95),
        0.45 + 0.62 * tone,
      );
      deposit(
        m,
        x,
        y,
        p.z + normal * radius,
        mark(":civxoO8%@", tone + patina),
        ink,
      );
    },
  );
}

export function carryPlanets(m: Instrument) {
  const colors = m.scene.colors;
  const bodies = [
    { radius: 12.3, size: 2.7, phase: 2.63 + m.hand * 1.81, level: -2.3 },
    { radius: 20.7, size: 5.0, phase: 5.38 + m.hand * 0.81, level: -4.1 },
    { radius: 30.4, size: 4.35, phase: 2.37 + m.hand * 0.39, level: -4.2 },
  ];
  for (const [index, body] of bodies.entries()) {
    const p = circle(body.radius, body.level)(body.phase);
    const pin = { ...p, y: 0.6 + index * 0.85 };
    brassLine(m, { ...axle, y: pin.y }, pin, light(colors[1], 0.81));
    brassLine(m, pin, p, colors[2]);
    globe(
      m,
      p,
      body.size,
      index === 1
        ? colors[3]
        : index === 0
          ? colors[1]
          : mix(colors[1], colors[4], 0.53),
      index === 1 ? "earth" : index === 2 ? "banded" : "plain",
    );
    if (index === 2) {
      const ring: Curve = (a) => ({
        x: p.x + 6.4 * Math.cos(a),
        y: p.y - 1.6 * Math.cos(a),
        z: p.z + 5.7 * Math.sin(a),
      });
      engravedBand(m, ring, mix(colors[2], colors[4], 0.35), 0, 0);
    }
    if (index === 1) {
      const moonAngle = body.phase * 3.7;
      const moon = {
        x: p.x + 6.8 * Math.cos(moonAngle),
        y: p.y - 0.9,
        z: p.z + 6.8 * Math.sin(moonAngle),
      };
      brassLine(m, p, moon, light(colors[1], 0.51));
      globe(m, moon, 1.25, colors[4], "plain");
    }
  }
  const sun = { ...axle, y: -1.4 };
  for (let ray = 0; ray < 16; ray++) {
    const a = (ray / 16) * TAU + m.hand * 0.31;
    const reach = ray % 2 ? 10.4 : 12.2;
    const point = (t: number, r: number) => ({
      x: Math.cos(t) * r,
      y: sun.y + (Math.sin(t) * r) / m.cosine,
      z: 0,
    });
    const ink = light(colors[2], ray % 2 ? 0.84 : 1.02);
    brassLine(m, point(a - 0.14, 7.8), point(a, reach), ink);
    brassLine(m, point(a, reach), point(a + 0.03, 7.6), light(ink, 0.72));
  }
  globe(m, sun, 8.55, colors[2], "sun");
}

export function engravePedestal(s: Scene, gear: number, beat: number) {
  const { grid, colors } = s;
  grid.region(26, 62, 74, 95, (x, y, i, j) => {
    const v = y - 62,
      dx = x - 50;
    let width: number,
      moulding = false;
    if (v < 6) {
      width = 2.4;
      moulding = true;
    } else if (v < 10) {
      width = 5.6 - 0.45 * (v - 6);
      moulding = true;
    } else if (v < 19) width = 3.3 + 0.06 * (v - 12) ** 2;
    else if (v < 21.5) {
      width = 8.1;
      moulding = true;
    } else if (v < 25) width = 8.1 + (v - 21.5) * 3.5;
    else if (v < 30) {
      width = 20.35 - (v - 25) * 0.13;
      moulding = v < 26.7;
    } else {
      width = 23.1;
      moulding = true;
    }
    if (Math.abs(dx) > width) return;
    const u = dx / width;
    const flute = 0.5 + 0.5 * Math.cos(17 * Math.asin(clamp(u, -1, 1)));
    const gleam = Math.exp(-(((u + 0.29) / 0.26) ** 2));
    const trim = moulding ? 0.76 + 0.24 * Math.cos(v * 2) : 0.52 + 0.31 * flute;
    const bead = v > 27 && v < 29 && Math.cos(dx * 1.24) > 0.6;
    const tone = clamp(
      0.24 +
        0.51 * trim * (0.42 + gleam) +
        0.13 * (1 - u) +
        0.22 * Number(bead),
    );
    const ink = mix(colors[1], colors[2], tone);
    grid.cell(
      i,
      j,
      moulding ? mark("-=coO", tone) : mark(":ircnO8", tone),
      light(mix(ink, colors[4], gleam * 0.52), 0.61 + 0.47 * tone),
    );
  });
  for (const side of [-1, 1]) {
    const hubX = 50 + side * 10.5,
      hubY = 77.7;
    const rot = side < 0 ? gear : -gear;
    grid.region(hubX - 6, hubY - 5.3, hubX + 6, hubY + 5.3, (x, y, i, j) => {
      const dx = x - hubX,
        dy = (y - hubY) * 1.24,
        r = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx);
      const rim = 4.6 + 0.75 * clamp((0.4 + Math.cos(14 * (a - rot))) * 4);
      if (
        r > rim ||
        (r > 1.3 && r < 3.45 && Math.abs(Math.sin(3 * (a - rot))) > 0.25)
      )
        return;
      grid.cell(
        i,
        j,
        r < 1.2 ? "o" : r > 4.45 ? "#" : "x",
        light(colors[r > 3.7 ? 2 : 1], 0.65 + 0.31 * Math.cos(a + 1.9)),
      );
    });
    grid.stroke(
      hubX,
      hubY + 1.15,
      50 + side * 4.1,
      85,
      "/",
      light(colors[1], 0.77),
    );
    const spoke = rot - 0.65;
    grid.stroke(
      hubX,
      hubY,
      hubX + 4.18 * Math.cos(spoke),
      hubY + 3.4 * Math.sin(spoke),
      "/",
      light(mix(colors[2], colors[4], 0.54), 0.95),
    );
  }
  const lift = Math.sin(beat);
  grid.stroke(
    38.1,
    69.8,
    41.3 + lift * 1.05,
    73.25 - lift * 0.56,
    "/",
    colors[2],
  );
  grid.point(41.3 + lift * 1.05, 73.25 - lift * 0.56, "L", colors[4]);
}

function enamelDial(s: Scene, hand: number) {
  const { grid, colors } = s;
  const cx = 50,
    cy = 46,
    halfWidth = 34,
    halfHeight = 32;
  grid.region(
    cx - halfWidth,
    cy - halfHeight,
    cx + halfWidth,
    cy + halfHeight,
    (x, y, i, j) => {
      const u = (x - cx) / halfWidth,
        v = (y - cy) / halfHeight;
      const radius = Math.hypot(u, v);
      if (radius > 1) return;
      const a = Math.atan2(v, u);
      const enamel = mix(colors[0], colors[3], 0.72);
      const catchLight = clamp(0.76 - 0.5 * u - 0.43 * v);
      if (radius > 0.969 || (radius > 0.88 && radius < 0.902)) {
        grid.cell(
          i,
          j,
          radius > 0.969 ? "=" : ":",
          light(mix(enamel, colors[2], 0.38), 0.49 + 0.24 * catchLight),
        );
      } else if (
        radius > 0.89 &&
        Math.abs(Math.sin(36 * a)) < (radius > 0.945 ? 0.37 : 0.16)
      ) {
        grid.cell(i, j, "i", light(colors[4], 0.72));
      } else {
        grid.cell(
          i,
          j,
          mark(
            ".,:;=ci",
            catchLight * 0.59 + 0.12 * Math.cos(a * 3 + radius * 7),
          ),
          light(enamel, 0.25 + 0.32 * catchLight),
        );
      }
    },
  );
  const swan: [number, number][] = [
    [31, 35],
    [37, 30],
    [44, 25.6],
    [38, 26],
    [40, 34.5],
  ];
  for (const tail of [0, 2, 3, 4]) {
    const [sx, sy] = swan[tail];
    grid.stroke(sx, sy, 37, 30, ".", light(colors[3], 0.67));
  }
  for (const [index, [x, y]] of swan.entries()) {
    grid.point(
      x,
      y,
      index === 2 ? "*" : "+",
      light(index === 2 ? colors[4] : colors[3], index === 2 ? 0.94 : 0.89),
    );
  }
  const moonAngle = hand * 0.33 - 0.34;
  const mx = cx + 17.4,
    my = cy - 16.85;
  grid.region(mx - 5.15, my - 5.15, mx + 5.15, my + 5.15, (x, y, i, j) => {
    const u = (x - mx) / 5.15,
      v = (y - my) / 5.15,
      r2 = u * u + v * v;
    if (r2 > 1) return;
    const illuminated = clamp(
      (-u * Math.cos(moonAngle) - 0.42 * Math.sqrt(1 - r2) + 0.17) * 3.5,
    );
    grid.cell(
      i,
      j,
      mark(".:;oO%", illuminated),
      light(
        mix(colors[0], colors[4], 0.18 + 0.82 * illuminated),
        0.5 + 0.53 * illuminated,
      ),
    );
  });
}

function swingPendulum(s: Scene, beat: number) {
  const pivotX = 50,
    pivotY = 66;
  const angle = 0.58 * Math.sin(beat);
  const bobX = pivotX + 22.6 * Math.sin(angle),
    bobY = pivotY + 22.6 * Math.cos(angle);
  const metal = mix(s.colors[2], s.colors[4], 0.41);
  s.grid.stroke(
    pivotX,
    pivotY,
    bobX,
    bobY,
    Math.abs(angle) < 0.2 ? "|" : angle > 0 ? "\\" : "/",
    light(metal, 0.88),
  );
  s.grid.region(
    bobX - 4.2,
    bobY - 4.2,
    bobX + 4.2,
    bobY + 4.2,
    (x, y, i, j) => {
      const u = (x - bobX) / 4.2,
        v = (y - bobY) / 4.2,
        r2 = u * u + v * v;
      if (r2 > 1) return;
      const shine = clamp(0.57 - 0.48 * u - 0.59 * v);
      s.grid.cell(
        i,
        j,
        mark(":coO8", shine),
        light(mix(s.colors[3], metal, shine), 0.65 + 0.46 * shine),
      );
    },
  );
}

function clockmakersBench(s: Scene, hand: number) {
  const { grid, colors } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const left = grid.left,
    right = left + width,
    top = grid.top;
  const wood = mix(colors[0], colors[1], 0.48);
  const chart = mix(colors[3], colors[4], 0.39);
  const brass = mix(colors[2], colors[4], 0.3);
  const poleX = left + 0.15 * width,
    poleY = top + 0.18 * height;
  const chartFloor = 87;
  for (const radius of [13, 24, 39, 58, 81, 109, 139]) {
    const count = Math.ceil((TAU * radius) / grid.dx);
    for (let k = 0; k < count; k++) {
      const a = (TAU * k) / count;
      const x = poleX + radius * Math.cos(a);
      const y = poleY + radius * 0.68 * Math.sin(a);
      if (y > chartFloor || y < top || x < left || x > right) continue;
      const notch =
        Math.floor((k * 48) / count) !== Math.floor(((k - 1) * 48) / count);
      if (!notch && radius !== 39 && Math.sin(13 * a + radius) < -0.45)
        continue;
      const character =
        notch && radius === 39 ? "+" : Math.abs(Math.cos(a)) < 0.43 ? "-" : ".";
      const gleam = Math.max(0, Math.cos(a - hand * 0.33 - 1.3)) ** 5;
      grid.point(
        x,
        y,
        character,
        light(chart, 0.22 + 0.12 * gleam + (radius === 39 ? 0.15 : 0)),
      );
      if (notch && radius === 39)
        grid.point(
          x + 1.8 * Math.cos(a),
          y + 1.2 * Math.sin(a),
          "'",
          light(brass, 0.57),
        );
    }
  }
  const constellations = [
    [
      [0.03, 0.24],
      [0.088, 0.16],
      [0.14, 0.21],
      [0.176, 0.11],
      [0.22, 0.15],
    ],
    [
      [0.73, 0.12],
      [0.79, 0.15],
      [0.84, 0.27],
      [0.89, 0.255],
      [0.845, 0.15],
      [0.79, 0.15],
    ],
  ];
  for (const stars of constellations) {
    for (let k = 0; k < stars.length; k++) {
      const [u, v] = stars[k],
        x = left + width * u,
        y = top + height * v;
      if (k)
        grid.stroke(
          left + width * stars[k - 1][0],
          top + height * stars[k - 1][1],
          x,
          y,
          ".",
          light(chart, 0.47),
        );
    }
    for (const [k, [u, v]] of stars.entries()) {
      const lum = 0.63 + (k % 3) * 0.08 + 0.06 * Math.cos(hand + k);
      grid.point(
        left + width * u,
        top + height * v,
        k === 2 ? "*" : "+",
        light(brass, lum),
      );
    }
  }
  const tableY = 96;
  const joint = left + Math.min(13, width * 0.098);
  grid.stroke(joint, 88.1, joint - 6.1, 94.4, "/", light(brass, 0.85));
  grid.stroke(joint, 88.1, joint + 9.7, 94.2, "\\", light(brass, 0.73));
  grid.point(joint, 88.1, "o", light(colors[4], 0.84));
  grid.stroke(joint - 3.2, 92.2, joint + 4.6, 90.8, "-", light(wood, 0.79));
  const foreEdge = right - Math.min(11, width * 0.1);
  for (const [lift, span, slope] of [
    [0, 8.8, 0.15],
    [2.6, 7.6, -0.12],
  ]) {
    const y = tableY - 1.3 - lift;
    grid.stroke(
      foreEdge - span,
      y,
      foreEdge + span,
      y + slope * span,
      "=",
      light(chart, 0.55),
    );
    grid.stroke(
      foreEdge - span - 1.0,
      y - 1.4,
      foreEdge + span + 1.0,
      y - 1.4 + slope * span,
      "-",
      light(wood, 0.88),
    );
  }
  grid.region(left, tableY + 3.4, right, top + height, (x, y, i, j) => {
    const knot = Math.exp(-((x - (left + width * 0.29)) ** 2) / 74);
    const grain = Math.sin(
      (y - tableY) * 1.65 - x * 0.05 + 2.5 * knot + 0.42 * Math.sin(x * 0.12),
    );
    if (grain > 0.89 && Math.cos(0.16 * x + 0.3 * y) > -0.18)
      grid.cell(i, j, "-", light(wood, 0.32 + 0.12 * knot));
  });
  for (const [offset, ratio] of [
    [0, 0.7],
    [1.8, 0.38],
    [5, 0.3],
  ]) {
    grid.stroke(
      left,
      tableY + offset,
      right,
      tableY + offset,
      "=",
      light(wood, ratio),
    );
  }
  const base = top + height - 3;
  const apronHeight = base - tableY - 6;
  if (apronHeight < 3) return;
  for (const [x, span] of [
    [50 - width * 0.25, width * 0.23],
    [50 + width * 0.25, width * 0.23],
  ]) {
    const y = tableY + 6;
    for (const edge of [-1, 1]) {
      grid.stroke(
        x + edge * span,
        y,
        x + edge * span,
        base,
        "|",
        light(wood, 0.54),
      );
      grid.stroke(
        x + edge * (span - 2),
        y + 2,
        x + edge * (span - 2),
        base - 2,
        ":",
        light(wood, 0.33),
      );
    }
    grid.stroke(x - span, base, x + span, base, "-", light(wood, 0.57));
    const cy = 0.54 * y + 0.46 * base;
    const handle = Math.min(4.4, apronHeight * 0.35);
    for (let k = 0; k <= 36; k++) {
      const a = (k * Math.PI) / 36;
      grid.point(
        x + handle * Math.cos(a),
        cy + handle * 0.63 * Math.sin(a),
        k < 5 || k > 31 ? "o" : "=",
        light(brass, 0.55 + (0.22 * k) / 36),
      );
    }
  }
}

export function renderOrrery(s: Scene) {
  const pitch = (s.value.tilt * Math.PI) / 180;
  const beat = s.time * (1.75 + s.value.period * 0.017);
  const teethAt = (phase: number) => {
    const count = phase / Math.PI,
      completed = Math.floor(count);
    const fraction = clamp((count - completed) / 0.38);
    return ((completed + fraction * fraction * (3 - 2 * fraction)) * TAU) / 14;
  };
  const gear = teethAt(beat);
  const hand = teethAt(beat - 0.17) * 0.35 + 0.18 * hash(7, 3, s.seed);
  const depth = new Float32Array(s.grid.cols * s.grid.rows);
  depth.fill(-Infinity);
  const m = {
    scene: s,
    depth,
    hand,
    sine: Math.sin(pitch),
    cosine: Math.cos(pitch),
  };
  const { grid, colors } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  for (let k = 0; k < (width * height) / 69; k++) {
    const x = grid.left + width * hash(k, 2, s.seed),
      y = grid.top + height * hash(k, 4, s.seed);
    if (y >= 95) continue;
    const star = hash(k, 7, s.seed);
    grid.point(
      x,
      y,
      star > 0.97 ? "+" : ".",
      light(
        colors[3],
        (0.13 + star ** 4 * 0.43) * (0.88 + 0.12 * Math.cos(hand + k)),
      ),
    );
  }
  clockmakersBench(s, hand);
  enamelDial(s, hand);
  engravePedestal(s, gear, beat);
  swingPendulum(s, beat);
  brassLine(m, { x: 0, y: 39, z: 0 }, axle, light(colors[2], 0.76), "|");
  turnArmillary(m);
  carryPlanets(m);
}
