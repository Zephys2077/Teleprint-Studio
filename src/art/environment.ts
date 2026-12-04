import { distantBells } from "./scenes/jellyfish";
import { imageSurround } from "./scenes/image";
import { hash, light, mix, TAU, type Scene } from "./grid";

const wrap = (v: number) => v - Math.floor(v);

function pondCurrents(s: Scene) {
  const { grid, colors, time, seed } = s;
  const reach = Math.hypot(grid.cols * grid.dx, grid.rows * grid.dy) * 0.56;
  for (let band = 0; band * 11 + 14 < reach; band++) {
    const radius = 14 + 11 * band + 2.8 * hash(band, 6, seed);
    const phase = TAU * hash(band, 12, seed);
    const count = Math.ceil((TAU * radius) / (grid.dx * 1.35));
    for (let i = 0; i < count; i++) {
      const position = (i / count) * TAU;
      const wave =
        Math.cos(4 * position + phase) + 0.59 * Math.sin(7 * position - phase);
      if (wave < 0.6) continue;
      const angle = position + phase - time * (0.065 + 0.018 * Math.sin(band));
      const r = radius + 1.5 * Math.sin(angle * 3 + phase);
      const x = 50 + r * Math.cos(angle),
        y = 57.5 + 1.12 * r * Math.sin(angle);
      const pigment = light(
        colors[3],
        ((0.11 + wave * 0.17) * s.value.wake) / 77,
      );
      const ch =
        wave < 1.02
          ? "."
          : Math.abs(Math.sin(angle)) > 0.88
            ? "-"
            : Math.abs(Math.cos(angle)) > 0.87
              ? "'"
              : Math.sin(2 * angle) > 0
                ? "/"
                : "\\";
      grid.ground(x, y, ch, pigment);
    }
  }
}

function bathWater(s: Scene) {
  const { grid, colors, time } = s,
    width = grid.cols * grid.dx;
  const surface = 77 + (s.value.waterline - 65) * 0.32;
  const waves = Math.ceil((grid.top + grid.rows * grid.dy - surface) / 7.3);
  for (let row = 0; row <= waves; row++) {
    const y0 = surface + row * 7.3;
    for (let x = grid.left; x < grid.left + width; x += grid.dx * 1.15) {
      const phase = x * 0.105 - time * 0.51 + row * 2.1;
      const crest =
        Math.sin(x * 0.064 + row * 1.87 + time * 0.41) +
        0.62 * Math.sin(phase * 1.92 + row);
      if (crest < 0.32) continue;
      const y =
        y0 +
        1.1 * Math.sin(phase) +
        1.8 * Math.sin(x * 0.047 + time * 0.23 + row);
      const strength = 0.1 + s.value.ripple * 0.0027;
      grid.ground(
        x,
        y,
        crest > 1.27 ? "~" : crest > 0.96 ? "-" : ".",
        light(colors[3], strength * (1 + 0.42 * crest)),
      );
    }
  }
}
function suspendedSpecks(s: Scene) {
  const { grid, colors, time, seed } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const count = Math.ceil((width * height) / 148);
  const tint = mix(colors[0], colors[4], 0.55);
  for (let n = 0; n < count; n++) {
    const depth = hash(n, 11, seed);
    const u = hash(n, 23, seed),
      v = hash(n, 71, seed);
    const pulse = 0.53 + 0.47 * Math.sin(time * (0.29 + 0.32 * u) + TAU * v);
    const x =
      grid.left +
      wrap(u + (time * 0.27 + 1.5 * Math.sin(time * 0.24 + TAU * v)) / width) *
        width;
    const y =
      grid.top + wrap(v - (time * (0.21 + depth * 0.77)) / height) * height;
    grid.ground(
      x,
      y,
      depth > 0.956 ? "+" : depth > 0.81 ? "'" : ".",
      light(tint, (0.18 + 0.55 * depth * depth) * pulse),
    );
  }
}

function risingSteam(s: Scene) {
  const { grid, time, colors } = s;
  const w = grid.cols * grid.dx;
  const tint = mix(colors[3], colors[4], 0.64);
  const surface = 76 + (s.value.waterline - 65) * 0.32;
  for (let lane = 0; lane < Math.ceil(w / 35); lane++) {
    const root = grid.left + (lane + 0.43) * 35 + 3.5 * Math.sin(lane * 2.8);
    for (let n = 0; n < 30; n++) {
      const p = wrap(n / 30 + time * 0.068 + 0.36 * lane);
      const x = root + 3 * p + 4.2 * p * Math.sin(p * 7.4 - time * 0.39 + lane);
      const y = surface - 31 * p;
      const ink = 0.31 * Math.sin(Math.PI * p) ** 1.8;
      if (Math.sin(14 * p + lane) > 0.05)
        grid.ground(x, y, p > 0.65 ? "." : "'", light(tint, ink));
    }
  }
}

export function drawEnvironment(s: Scene) {
  switch (s.id) {
    case "image":
      imageSurround(s);
      break;
    case "jellyfish":
      distantBells(s);
      suspendedSpecks(s);
      break;
    case "capybara":
      bathWater(s);
      risingSteam(s);
      break;
    case "koi":
      pondCurrents(s);
      break;
    case "rose":
      suspendedSpecks(s);
      break;
  }
}
