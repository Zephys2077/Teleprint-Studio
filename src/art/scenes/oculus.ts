import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";
import { LandscapePaper } from "./landscapePaper";

function rotunda(p: LandscapePaper) {
  const axis = p.width * 0.5 - Math.min(12, p.width * 0.11);
  const aperture = Math.min(10.6, p.width * 0.122);
  const inlay = axis + Math.min(39, p.width * 0.29);
  const radius = Math.min(24, p.width * 0.223);
  return { axis, aperture, inlay, radius, height: 14.5 };
}

export function setCoffers(scene: Scene, p: LandscapePaper) {
  const { axis, aperture, height } = rotunda(p);
  const { grid, colors } = scene;
  grid.each((_wx, _wy, i, j) => {
    const x = (i + 0.5) * p.column,
      y = (j + 0.5) * p.row;
    const dx = x - axis,
      dy = (y - height) * 2.05;
    const cornice = 64 - 2.8 * (dx / Math.max(p.width * 0.5, 54)) ** 2;
    const noise = hash(i, j, scene.seed);
    if (y < cornice) {
      const radius = Math.hypot(dx, dy),
        angle = Math.atan2(dy, dx);
      const ring = Math.log(Math.max(0.5, radius / aperture)) / Math.log(1.87);
      const ringPhase = ring - Math.floor(ring);
      const sector = (angle / TAU + 0.03) * 12;
      const face = sector - Math.floor(sector);
      const exposure = 0.33 + 0.45 * (0.5 + 0.5 * Math.cos(angle - 1.25));
      if (radius < aperture * 1.03) {
        const rim = radius / aperture;
        grid.cell(
          i,
          j,
          rim < 0.8
            ? mark("++oO#@", 0.51 + 0.43 * noise)
            : rim < 0.94
              ? "="
              : "-",
          light(rim < 0.8 ? colors[4] : colors[2], rim < 0.8 ? 1 : 0.83),
        );
      } else if (
        (ringPhase > 0.89 || ringPhase < 0.022) &&
        face > 0.07 &&
        face < 0.91
      ) {
        grid.cell(
          i,
          j,
          Math.abs(dx) > Math.abs(dy) ? "/" : "-",
          light(colors[1], exposure),
        );
      } else if (
        face > 0.06 &&
        face < 0.14 &&
        ringPhase > 0.13 &&
        ringPhase < 0.9
      ) {
        grid.cell(
          i,
          j,
          dx * dy > 0 ? "\\" : "/",
          light(colors[1], exposure * 0.74),
        );
      } else if (ringPhase < 0.17 || face < 0.09) {
        grid.cell(i, j, noise > 0.5 ? ":" : ".", light(colors[0], 0.37));
      } else if (noise > 0.76) grid.cell(i, j, ".", light(colors[0], 0.18));
      return;
    }
    if (y < 79) {
      const interval = p.width < 82 ? 24 : 34,
        u = dx / interval;
      const within = Math.abs(u - Math.round(u)) * interval;
      const niche =
        7.5 +
        5.7 * (1 - Math.sqrt(clamp(1 - (within / (interval * 0.27)) ** 2)));
      const head = y - cornice;
      if (head < 1.4) grid.cell(i, j, "=", light(colors[2], 0.77));
      else if (head < 2.7) grid.cell(i, j, "-", light(colors[0], 0.62));
      else if (Math.abs(within - interval * 0.37) < 0.83)
        grid.cell(i, j, "|", light(colors[2], 0.77));
      else if (within < interval * 0.27 && head > niche - 3.5) {
        if (head < niche - 2.5) grid.cell(i, j, "-", light(colors[1], 0.65));
      } else if (noise > 0.51)
        grid.cell(i, j, noise > 0.83 ? "-" : ".", light(colors[0], 0.28));
      return;
    }
    const depth = y - 79;
    const slab = (x - axis) / (15 + depth * 1.37);
    const joint = Math.abs(slab - Math.round(slab));
    if (
      joint < 0.025 ||
      Math.abs(depth - 3.5) < 0.53 ||
      Math.abs(depth - 13) < 0.7
    ) {
      grid.cell(
        i,
        j,
        joint < 0.025 ? (x < axis ? "/" : "\\") : "-",
        light(colors[1], 0.58),
      );
    } else if (noise > 0.79) grid.cell(i, j, ".", light(colors[0], 0.23));
  });
}

export function inlayFloor(scene: Scene, p: LandscapePaper) {
  const { inlay, radius } = rotunda(p);
  for (
    let j = Math.max(0, Math.floor(80 / p.row));
    j < Math.min(scene.grid.rows, Math.ceil(94 / p.row));
    j++
  ) {
    for (
      let i = Math.max(0, Math.floor((inlay - radius - 1) / p.column));
      i < Math.min(scene.grid.cols, Math.ceil((inlay + radius + 1) / p.column));
      i++
    ) {
      const dx = ((i + 0.5) * p.column - inlay) / radius,
        dy = ((j + 0.5) * p.row - 86.2) / 4.25;
      const r = Math.hypot(dx, dy);
      if (r > 1.05) continue;
      const border = r > 0.9 || (r > 0.73 && r < 0.8);
      scene.grid.cell(
        i,
        j,
        border ? "=" : ".",
        light(scene.colors[border ? 2 : 0], border ? 0.85 : 0.47),
      );
    }
  }
}

export function trackSun(scene: Scene, p: LandscapePaper) {
  const { axis, aperture, height, inlay, radius } = rotunda(p);
  const phase = ((scene.time - 13) * TAU) / 20;
  const breadth = radius * (0.39 + 0.0031 * scene.value.sunPath),
    range = 0.38 + 0.012 * scene.value.sunPath;
  const cx = inlay + breadth + Math.sin(phase) * radius * range;
  const unfolded = 100.18 + 12 * Math.sin(phase) - 14 * (1 - Math.cos(phase));
  const cy = unfolded < 79 ? unfolded : 79 + (unfolded - 79) * 0.34;
  const softness = 0.12 + scene.value.lightSoftness * 0.0046;
  const { grid, colors } = scene;
  grid.each((_wx, _wy, i, j) => {
    const x = (i + 0.5) * p.column,
      y = (j + 0.5) * p.row;
    if (y <= height + 0.6) return;
    const t = clamp((y - height) / (cy - height));
    const shaftX = axis + (cx - axis) * t,
      shaftWidth = aperture * 0.66 * (1 - t) + breadth * t;
    const shaftDist = Math.abs(x - shaftX) / shaftWidth;
    const air =
      y < cy ? clamp((1 - shaftDist) / softness) * 0.59 * t ** 0.15 : 0;
    const floorY = y < 79 ? y : 79 + (y - 79) / 0.34;
    const spot = Math.hypot((x - cx) / breadth, (floorY - unfolded) / 7.6);
    const shine = clamp((1 - spot) / softness);
    const strength = Math.max(air, shine);
    if (strength < 0.038) return;
    const k = (j * grid.cols + i) * 4;
    const old =
      (grid.data[k] << 16) | (grid.data[k + 1] << 8) | grid.data[k + 2];
    const glyph = grid.data[k + 3];
    const dust = hash(i, j, scene.seed + 9);
    const ink = mix(colors[2], colors[4], clamp(shine + 0.38 * t));
    const keep = glyph > 32 && glyph !== 46 && shine < 0.77;
    grid.cell(
      i,
      j,
      keep
        ? String.fromCharCode(glyph)
        : mark(".:;i=+xO%@", strength * (0.75 + 0.25 * dust)),
      mix(old, ink, clamp(strength * 1.15 + 0.12 * air)),
    );
  });
  const visitor = inlay - radius - 2.4;
  p.line(visitor - 0.32, 82.7, visitor - 2.3, 84, light(colors[0], 0.63));
  p.line(visitor, 78.2, visitor - 0.9, 82.7, colors[1]);
  p.line(visitor + 0.25, 78.7, visitor + 1.2, 82.5, light(colors[1], 0.71));
  p.line(visitor, 76.5, visitor + 0.2, 79.7, colors[2], "i");
  p.mark(visitor + 0.2, 75.25, "o", colors[3]);
}

export function renderOculus(scene: Scene) {
  const paper = new LandscapePaper(scene);
  setCoffers(scene, paper);
  inlayFloor(scene, paper);
  trackSun(scene, paper);
}
