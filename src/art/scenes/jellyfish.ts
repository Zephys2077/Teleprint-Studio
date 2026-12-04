import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";

export function bellPose(s: Scene, lag = 0) {
  const time = s.time - lag,
    phase = time * s.value.rate * TAU;
  const stroke = (0.5 + 0.5 * Math.cos(phase + 0.53 * Math.sin(phase))) ** 2;
  const thrust = (s.value.thrust ?? 60) / 100;
  const pulse = (0.37 - stroke) * (0.14 + 0.13 * thrust + 0.04 * s.sound);
  // Time advances most quickly at peak contraction and nearly rests as the bell refills.
  const travel =
    time * 0.29 +
    ((0.03 + 0.25 * thrust) * Math.sin(phase)) /
      (Math.max(0.36, s.value.rate) * TAU);
  return {
    x: 49 + 17.8 * Math.sin(travel - 0.8),
    y: 41 - 8 * Math.sin(travel - 0.8) + 2.8 * Math.cos(travel * 1.6),
    radius: 26.5 * (1 + pulse),
    height: 22.5 * (1 - pulse * 1.36),
    tilt: -4.4 * Math.cos(travel - 0.8) + 1.2 * Math.sin(phase),
    phase,
  };
}

type Bell = ReturnType<typeof bellPose>;

function rim(b: Bell, u: number) {
  const curve = Math.sqrt(Math.max(0, 1 - u * u));
  return (
    b.y +
    5.1 * curve +
    u * b.tilt +
    (0.39 + 1.23 * curve) * Math.cos(13.6 * u + 0.19 * Math.sin(b.phase))
  );
}

export function trailTentacles(s: Scene) {
  const { grid, colors, value, time } = s;
  const bell = bellPose(s);
  const reachScale = value.length / 72;
  const current = value.curl / 55;
  const trailing = Array.from({ length: 61 }, (_, j) =>
    bellPose(s, (j / 60) ** 1.38 * 2.8),
  );
  for (let k = 0; k < 14; k++) {
    const origin = Math.cos((Math.PI * (k + 0.37)) / 14);
    const spin = k * 2.39996;
    const far = k % 3 === 1;
    const hue = 0.5 + 0.45 * Math.cos(spin + 0.44 * Math.sin(time * 0.26));
    const height =
      (31 + 13 * Math.cos(spin) + 10 * (1 - Math.abs(origin))) * reachScale;
    const pigment = mix(colors[1], colors[3], hue);
    let px = bell.x + origin * bell.radius,
      py = rim(bell, origin);
    for (let j = 1; j <= 60; j++) {
      const v = j / 60,
        old = trailing[j];
      const spread = 1 - 0.47 * v + 0.08 * Math.sin(v * 5.9 + spin);
      const ribbon =
        7 * Math.sin(6.8 * v - time * 0.83 + 0.21 * k) +
        4.7 * Math.sin(12 * v + spin - time * 0.58);
      const wake = -13 * Math.cos(time * 0.36 - 1.1 * v) * v ** 1.34;
      const x =
        old.x + origin * old.radius * spread + current * v * ribbon + wake;
      const y =
        rim(old, origin) +
        v * height +
        current * v * 1.7 * Math.cos(12 * v + spin - time * 0.58);
      const dx = x - px,
        dy = y - py;
      const glyph =
        Math.abs(dx) > Math.abs(dy) * 1.7
          ? "~"
          : Math.abs(dx) < Math.abs(dy) * 0.27
            ? "|"
            : dx * dy > 0
              ? "\\"
              : "/";
      const bead =
        (0.5 + 0.5 * Math.cos(v * 11 - time * s.value.rate * 2 + spin)) ** 6;
      const shine = (far ? 0.46 : 0.83) * (1 - 0.38 * v) + 0.26 * bead;
      grid.stroke(
        px,
        py,
        x,
        y,
        glyph,
        light(mix(pigment, colors[4], bead * 0.21), shine),
      );
      px = x;
      py = y;
    }
  }
}

export function rippleVeil(s: Scene) {
  const { grid, colors, value, time, seed } = s;
  const bell = bellPose(s);
  const height = (48 * value.length) / 72;
  const trailing = Array.from({ length: 32 }, (_, n) =>
    bellPose(s, 2.2 * (n / 31) ** 1.4),
  );
  grid.region(
    bell.x - 45,
    bell.y,
    bell.x + 45,
    bell.y + height + 8,
    (x, y, col, row) => {
      const z = (y - bell.y - 2.0) / height;
      if (z < 0 || z > 1) return;
      for (let k = 0; k < 3; k++) {
        const u = k - 1,
          phase = 2.57 * k;
        const depth = 0.5 + 0.5 * Math.cos(z * 8.2 + phase - time * 0.68);
        const torsion =
          z *
          (5.9 * Math.sin(z * 4.1 - time * 0.54) +
            3.6 * Math.sin(z * 8.9 + phase - time * 0.72));
        const center =
          trailing[Math.round(31 * z)].x -
          10.4 * z ** 1.4 * Math.cos(time * 0.36 - z) +
          u * (6.3 - 1.4 * z) +
          (1.08 * torsion * value.curl) / 55;
        const taper = (1 - z) ** 0.61;
        const radius =
          (2.1 + 2.0 * depth) *
          taper *
          (1 + 0.25 * Math.sin(z * 39 + phase - time * 1.1));
        if (radius < 0.24) continue;
        const v = (x - center) / radius;
        if (Math.abs(v) > 1) continue;
        const fold =
          0.5 + 0.5 * Math.cos(z * 32 - 3.7 * v + phase - time * 1.02);
        const edge = Math.abs(v) > 0.69;
        const color = mix(colors[1], colors[2], 0.27 + 0.65 * (1 - depth));
        const gleam = edge ? 0.43 * fold : 0.1 * fold;
        const shine = (0.64 + 0.4 * depth) * (1 - 0.33 * z);
        const grain = hash(col, row, seed + k);
        grid.cell(
          col,
          row,
          mark(".,:!}{ivxo8", 0.1 + 0.45 * fold + 0.31 * grain + 0.12 * depth),
          light(mix(color, colors[4], gleam), shine),
        );
      }
    },
  );
}

export function shadeBell(s: Scene) {
  const b = bellPose(s);
  const { grid, colors, time, seed } = s;
  grid.region(
    b.x - b.radius,
    b.y - b.height - 3,
    b.x + b.radius,
    b.y + 11,
    (x, y, col, row) => {
      const u = (x - b.x) / b.radius;
      if (Math.abs(u) >= 1) return;
      const dome = Math.sqrt(1 - u * u);
      const crown = b.y - b.height * dome + u * b.tilt;
      const edge = rim(b, u);
      if (y < crown || y > edge) return;
      const v = clamp((y - crown) / (edge - crown));
      const vertical = clamp((b.y - y + u * b.tilt) / b.height, 0, 0.997);
      const breadth = Math.sqrt(1 - vertical * vertical);
      const longitude = Math.asin(clamp(u / breadth, -1, 1));
      const sector =
        longitude * 8.4 + 0.44 * Math.sin(v * 3 + b.phase * 0.13) + 0.39 * v;
      const facet = 0.5 + 0.5 * Math.cos(sector);
      const canal = facet ** 4;
      const shoulder = Math.max(0, 0.5 + 0.5 * Math.cos(sector - 1.3)) ** 3;
      const nerve = Math.exp(
        -((v - (0.45 + 0.36 * Math.sin(b.phase * 0.46 + longitude))) ** 2) /
          0.018,
      );
      const backRim = edge - 3.5 * dome - 0.5;
      const basal = Math.exp(-((y - backRim) ** 2) / 0.95);
      const front = Math.exp(-((y - edge) ** 2) / 0.85);
      const silhouette = Math.exp(-((y - crown) ** 2) / 1.55);
      const core = 0.5 + 0.5 * Math.sin(longitude * 2.3 + v * 3.5 - time * 0.4);
      const grain = hash(
        Math.floor((longitude + 1.6) * 17),
        Math.floor(v * 24),
        seed,
      );
      const hush = 0.28 + 0.12 * dome + 0.13 * (1 - v);
      const lit = clamp(
        0.34 * canal + 0.48 * front + 0.39 * silhouette + 0.25 * basal,
      );
      const passingLight = 0.5 + 0.5 * Math.sin(time * 0.5 + 2.3 * longitude);
      const pigment = mix(
        colors[0],
        colors[2],
        0.19 + 0.53 * core + 0.22 * passingLight,
      );
      const enamel = mix(pigment, colors[3], 0.67 * canal + 0.2 * (1 - v));
      const shade =
        (hush +
          0.61 * canal +
          0.28 * shoulder +
          0.46 * front +
          0.36 * basal +
          0.24 * silhouette +
          0.15 * nerve * facet) *
        (0.74 + 0.26 * (s.value.glow / 65));
      const glyph =
        front > 0.55
          ? Math.abs(u) < 0.5
            ? "="
            : "~"
          : canal > 0.68
            ? mark(
                "iuonO8%#",
                0.18 + 0.42 * canal + 0.22 * nerve + 0.14 * grain,
              )
            : mark(
                ".,:itjruoO",
                clamp(
                  0.06 +
                    0.31 * dome +
                    0.27 * shoulder +
                    0.19 * grain +
                    0.18 * silhouette,
                ),
              );
      grid.cell(
        col,
        row,
        glyph,
        light(mix(enamel, colors[4], lit), shade * 1.18),
      );
    },
  );
}

export function distantBells(s: Scene) {
  const { grid, time, colors } = s;
  const shoal = [
    [8, 63, 6.5],
    [74, 40, 7.2],
    [85, 86, 4.6],
    [-19, 37, 5.6],
    [122, 67, 5.6],
    [-53, 78, 4.8],
    [161, 24, 6.3],
  ];
  for (const [k, position] of shoal.entries()) {
    const [cx, cy, radius] = position;
    const phase = time * (0.82 + 0.061 * k) + k * 2.31;
    const r = radius * (1 + 0.089 * Math.sin(phase));
    const x = cx + 4.2 * Math.sin(time * 0.22 + k * 2.5);
    const y = cy + 3.4 * Math.cos(time * 0.32 + k);
    const ink = mix(
      colors[k % 3],
      colors[3],
      0.31 + 0.22 * Math.sin(phase * 0.46),
    );
    grid.region(x - r, y - r, x + r, y + 2, (xx, yy, i, j) => {
      const u = (xx - x) / r;
      if (Math.abs(u) >= 1) return;
      const arc = Math.sqrt(1 - u * u),
        crown = y - r * 0.78 * arc;
      const hem = y + r * 0.18 * arc + 0.39 * Math.sin(u * 5 + phase);
      if (yy < crown || yy > hem) return;
      const v = (yy - crown) / (hem - crown);
      const rib = (0.5 + 0.5 * Math.cos(Math.asin(u) * 11 + v * 1.7)) ** 2;
      const edge = v < 0.21 || v > 0.79;
      grid.ground(
        xx,
        yy,
        edge
          ? v < 0.21
            ? "."
            : "~"
          : mark(".:iru", rib * 0.67 + hash(i, j, s.seed) * 0.33),
        light(ink, 0.23 + rib * 0.28 + (edge ? 0.19 : 0)),
      );
    });
    for (let strand = 0; strand < 5; strand++) {
      const u = (strand / 4) * 2 - 1,
        reach = radius * (1.08 + 0.7 * hash(k, strand, s.seed));
      for (let z = 0; z <= 1; z += 0.07) {
        const bend =
          z *
          (1.37 * Math.sin(z * 5.4 - phase + strand * 0.85) +
            1.2 * Math.sin(z * 3.6 - phase * 0.52));
        const xx = x + u * r * (0.88 - 0.29 * z) + bend,
          yy = y + 0.4 + z * reach;
        grid.ground(
          xx,
          yy,
          Math.abs(bend) < 0.75 ? "|" : bend > 0 ? "\\" : "/",
          light(ink, 0.43 - 0.2 * z),
        );
      }
    }
  }
}

function surfaceLace(s: Scene) {
  const { grid, time, colors } = s;
  const right = grid.left + grid.cols * grid.dx;
  const tint = mix(colors[0], colors[3], 0.63);
  for (let lane = 0; lane < 6; lane++) {
    for (let x = grid.left; x < right; x += grid.dx * 0.78) {
      const wave = x * 0.112 + lane * 1.8 - 0.32 * time;
      const crest = Math.cos(wave + 0.65 * Math.cos(x * 0.067 + time * 0.26));
      const opening = Math.sin(x * 0.075 - time * 0.37 + lane * 0.8);
      if (opening < -0.5 || crest < -0.76 + lane * 0.14) continue;
      const depth =
        lane * 1.9 + 2.8 * Math.sin(wave * 0.73 + 0.4) + 1.3 * crest;
      const y = grid.top + 1 + depth + 2.2 * Math.sin(x * 0.052 + time * 0.19);
      grid.point(
        x,
        y,
        crest > 0.55 ? "~" : "-",
        light(tint, (0.4 + 0.26 * crest) * (1 - lane / 7)),
      );
    }
  }
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const silver = mix(colors[3], colors[4], 0.56);
  const cx = grid.left + width * (0.21 + 0.06 * Math.sin(time * 0.24));
  const cy = grid.top + height * 0.155 + 2.5 * Math.cos(time * 0.31);
  for (let n = 0; n < 9; n++) {
    const phase = hash(n, 29, s.seed) * TAU,
      depth = hash(n, 11, s.seed);
    const dart = time * 0.71 + phase;
    const x = cx + (n - 4) * 2.8 + 1.1 * Math.sin(dart);
    const y = cy + 4.3 * Math.sin(phase) + 0.28 * (x - cx);
    const body = 1.7 + 1.3 * depth;
    const speed =
      width * 0.06 * 0.24 * Math.cos(time * 0.24) + 1.1 * 0.71 * Math.cos(dart);
    const facing = Math.tanh(speed * 2.5);
    const ink = light(
      silver,
      0.38 + 0.28 * (0.5 + 0.5 * Math.cos(phase - time * 0.64)) ** 2,
    );
    grid.stroke(
      x - body * facing * 0.65,
      y,
      x + body * facing * 0.55,
      y,
      "-",
      ink,
    );
    grid.point(
      x - body * facing,
      y + 0.55 * Math.sin(time * 3 + phase) * Math.abs(facing),
      facing < 0 ? "<" : ">",
      light(tint, 0.64),
    );
    grid.point(x + body * facing * 0.5, y, "o", ink);
  }
}

function reefGarden(s: Scene) {
  const { grid, time, colors, seed } = s;
  const right = grid.left + grid.cols * grid.dx,
    bottom = grid.top + grid.rows * grid.dy;
  const fanInk = mix(colors[1], colors[2], 0.64);
  const branch = (
    x: number,
    y: number,
    reach: number,
    heading: number,
    level: number,
    key: number,
    depth: number,
  ) => {
    const tide =
      Math.sin(time * 0.55 - level * 0.31 + depth) * 0.09 * (1 - level / 5);
    const a = heading + tide;
    const mx = x + reach * 0.54 * Math.sin(a),
      my = y - reach * 0.54 * Math.cos(a);
    const tip = a + 0.19 * Math.sin(key);
    const xx = mx + reach * 0.46 * Math.sin(tip),
      yy = my - reach * 0.46 * Math.cos(tip);
    const pigment = light(fanInk, depth * (0.25 + 0.32 * (1 - level / 5)));
    const ch =
      Math.abs(a) < 0.36 ? "|" : Math.abs(a) > 1.15 ? "~" : a > 0 ? "/" : "\\";
    grid.stroke(x, y, mx, my, ch, pigment);
    grid.stroke(mx, my, xx, yy, ch, pigment);
    if (level < 2) {
      const glint = 0.5 + 0.5 * Math.sin(time * 0.6 + xx * 0.12 - yy * 0.16);
      grid.point(
        xx,
        yy,
        level === 0 ? "+" : "o",
        light(mix(fanInk, colors[4], 0.38), depth * (0.42 + 0.34 * glint)),
      );
    }
    if (level === 0) return;
    const fork = 0.3 + 0.28 * hash(key, level, seed);
    branch(xx, yy, reach * 0.73, 0.75 * a - fork, level - 1, key * 2, depth);
    branch(
      xx,
      yy,
      reach * 0.79,
      0.77 * a + fork,
      level - 1,
      key * 2 + 1,
      depth,
    );
  };
  for (const [x, y, reach, angle, depth] of [
    [grid.left + 13, bottom - 4, 10.6, 0.16, 0.92],
    [grid.left + 5, bottom - 7, 8, -0.84, 0.68],
    [right - 4, bottom - 3, 9, -0.52, 0.68],
  ]) {
    for (let arm = 0; arm < 5; arm++)
      branch(
        x,
        y,
        reach * (0.72 + 0.28 * Math.sin(arm * 0.83)),
        angle + (arm - 2) * 0.41,
        4,
        arm + 7,
        depth,
      );
  }
  const stone = mix(colors[0], colors[3], 0.33);
  grid.region(grid.left, bottom - 9, right, bottom, (x, y, i, j) => {
    const rx = Math.min(x - grid.left, right - x);
    const shelf =
      bottom -
      (2.4 + 3 * Math.cos(x * 0.17) + 3.4 * Math.cos(x * 0.057)) *
        Math.exp(-rx / 24) -
      0.6 * Math.sin(x * 0.36);
    if (y < shelf) return;
    const grain = hash(i, j, seed);
    grid.cell(
      i,
      j,
      mark(".,:vco", grain),
      light(stone, 0.21 + 0.27 * grain + 0.14 * Math.exp(-Math.abs(y - shelf))),
    );
  });
}

export function renderJellyfish(s: Scene) {
  surfaceLace(s);
  reefGarden(s);
  trailTentacles(s);
  rippleVeil(s);
  shadeBell(s);
}
