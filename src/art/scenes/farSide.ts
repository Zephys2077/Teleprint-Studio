import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";
import { LandscapePaper } from "./landscapePaper";

function orbitFrame(scene: Scene, paper: LandscapePaper) {
  const radius = Math.min(27.5, paper.width * 0.315);
  return {
    radius,
    cx: 0.53 * paper.width,
    cy: 52,
    slope: -0.095,
    opening: 0.055 + scene.value.diskTilt * 0.00165,
  };
}

export function seedSky(scene: Scene) {
  const { grid, colors, time, seed } = scene;
  grid.each((_x, _y, col, row) => {
    const depth = hash(col, row, seed);
    if (depth < 0.986) return;
    const flicker = 0.84 + 0.16 * Math.cos(time * 0.44 + depth * 810);
    const ink = (depth - 0.986) / 0.014;
    grid.cell(
      col,
      row,
      ink > 0.97 ? "+" : ink > 0.68 ? "'" : ".",
      light(colors[0], (0.33 + 0.65 * ink) * flicker),
    );
  });
}

export function lensDisk(scene: Scene, paper: LandscapePaper) {
  const { radius, cx, cy, opening, slope } = orbitFrame(scene, paper);
  const { grid, colors, time } = scene;
  const beltWidth = Math.min(paper.width * 0.57, radius * 3.9);
  grid.each((_wx, _wy, col, row) => {
    const x = ((col + 0.5) * paper.column - cx) / radius;
    const y = ((row + 0.5) * paper.row - cy) / radius - x * slope;
    const absX = Math.abs(x);
    if (absX > beltWidth / radius || Math.abs(y) > 1.4) return;

    const ring = Math.hypot(x, y * (y < 0 ? 1 : 1.4));
    const azimuth = Math.atan2(y, x);
    const near = Math.abs(y - 0.3 * opening * Math.sin(x * 2.4));
    const thickness = opening * (0.68 + 0.42 / (1 + absX));
    const weight = Math.max(0, 1 - ((absX * radius) / beltWidth) ** 1.6);
    const orbitalGrain =
      0.5 +
      0.5 *
        Math.cos(near * 177 + 2.3 * Math.sin(x * 5.1 - time * 0.53) + x * 3);
    const belt =
      Math.exp(-((near / thickness) ** 2) * 2) *
      weight *
      (0.48 + 0.67 * orbitalGrain);
    const filaments =
      0.62 +
      0.38 *
        Math.cos((ring - 0.92) * 116 + 2 * Math.sin(azimuth * 4 - time * 0.64));
    const arch =
      Math.exp(-(((ring - 0.99) / 0.11) ** 2)) *
      (y < 0 ? filaments * (0.97 - x * 0.12) : 0.22 + 0.32 * filaments);
    const intensity = clamp(belt + arch);
    if (intensity < 0.065) {
      if (ring < 0.96) grid.cell(col, row, " ", 0);
      return;
    }
    const ember = mix(colors[1], colors[2], intensity * 1.5);
    const hot = mix(colors[3], colors[4], clamp((intensity - 0.7) * 3));
    const ink = light(
      mix(ember, hot, clamp((intensity - 0.33) * 1.55)),
      0.55 + 0.54 * intensity,
    );
    const glyph = mark(
      near < thickness ? ".:-=+xX%#@" : ".,:;/rxX#@",
      intensity,
    );
    grid.cell(col, row, glyph, ink);
  });
}

export function orbitKnot(scene: Scene, paper: LandscapePaper) {
  const { radius, cx, cy, slope, opening } = orbitFrame(scene, paper);
  const phase = ((scene.time - 9) * TAU) / 14 - 0.3;
  const brightness = 0.36 + 0.007 * scene.value.knotLight;
  for (let i = 11; i >= 0; i--) {
    const angle = phase - i * 0.021;
    const x = radius * Math.cos(angle);
    const depth = Math.sin(angle);
    const y = radius * depth * (depth < 0 ? 1 : opening * 0.76);
    const ink = mix(scene.colors[2], scene.colors[4], 1 - i / 12);
    paper.mark(
      cx + x,
      cy + x * slope + y,
      i < 2 ? "@" : i < 7 ? "*" : "+",
      light(ink, brightness * (1 - i / 24)),
    );
  }
}

export function renderFarSide(scene: Scene) {
  const paper = new LandscapePaper(scene);
  seedSky(scene);
  lensDisk(scene, paper);
  orbitKnot(scene, paper);
}
