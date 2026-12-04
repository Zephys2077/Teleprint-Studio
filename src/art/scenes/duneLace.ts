import { clamp, hash, light, mix, type Scene } from "../grid";
import { LandscapePaper, cycleSince, smooth } from "./landscapePaper";

const summit = 0.595;

function ridge(u: number) {
  if (u < summit) {
    const t = (summit - u) / summit;
    return 22 + 39 * t + 4.6 * Math.sin(t * Math.PI * 1.8) * t;
  }
  const d = (u - summit) / (0.998 - summit);
  return (
    22 + 44 * (1 - Math.exp(-d * 2.95)) + 3.4 * d + 2.1 * Math.sin(d * 8) * d
  );
}

function leeDivider(y: number) {
  const descent = clamp((y - 22) / 76);
  return summit - 0.175 * descent ** 1.65;
}

export function engraveRibs(scene: Scene, sheet: LandscapePaper) {
  const { grid, colors, seed } = scene;
  const spacing = scene.value.ribs / 100;
  for (let i = 0; i < grid.cols; i++) {
    const x = (i + 0.5) * sheet.column,
      u = x / sheet.width;
    const lip = ridge(u);
    const far =
      46 - 8 * u + 4.4 * Math.sin(7.7 * u + 0.4) - 1.85 * Math.cos(17 * u);
    for (let j = 0; j < grid.rows; j++) {
      const y = (j + 0.5) * sheet.row,
        z = y - lip,
        grain = hash(i, j, seed);
      if (z < -0.48 * sheet.row) {
        if (y > far) {
          const sediment = Math.sin((y - far) * 0.84 + x * 0.039);
          if (y - far < sheet.row * 0.65 || (sediment > 0.09 && grain < 0.33))
            grid.cell(
              i,
              j,
              sediment > 0.69 ? ":" : ".",
              light(colors[1], 0.35 + 0.16 * grain),
            );
        } else {
          const wisps = 11.5 - 3.5 * Math.sin(5 * u) + 2.1 * Math.cos(10 * u);
          if (
            Math.abs(y - wisps) < 1.2 &&
            Math.sin(u * 16 + 0.7) > 0.36 &&
            grain > 0.39
          )
            grid.cell(i, j, ".", light(colors[0], 0.29));
        }
        continue;
      }
      if (Math.abs(z) < sheet.row * 0.54) {
        const edge = Math.exp(-(((u - summit) / 0.175) ** 2));
        grid.cell(
          i,
          j,
          u < summit ? "/" : "\\",
          light(mix(colors[2], colors[4], edge), 0.8 + 0.25 * edge),
        );
        continue;
      }
      const lowerLip = 94 - 14 * Math.cos((u - 0.74) * 6) + 6 * u;
      const lee = u > leeDivider(y) && y < lowerLip;
      if (lee) {
        const channel =
          Math.sin((x - u * 8) * 0.63 - 1.25 * z ** 0.57) +
          0.5 * Math.sin(x * 0.25 - z * 0.22);
        if (grain < 0.23 + 0.19 * clamp(channel)) {
          grid.cell(
            i,
            j,
            channel > 0.6 ? "\\" : grain < 0.09 ? ":" : ".",
            light(channel > 0.63 ? colors[1] : colors[0], 0.53 + 0.24 * grain),
          );
        }
        continue;
      }
      const bend =
        1.4 * Math.sin(x * 0.095 + 0.044 * z) +
        0.85 * Math.sin(u * 10 - z * 0.028);
      const phase =
        (z * (1.22 - 0.0032 * Math.min(z, 82)) + 0.055 * x + bend) / spacing;
      const rib = Math.cos(phase);
      const pocket = clamp(
        0.62 + 0.29 * Math.cos(x * 0.12 + z * 0.09) + 0.18 * Math.sin(z * 0.22),
      );
      if (rib > -0.16 && grain < 0.46 + 0.49 * pocket) {
        const sheen = clamp((rib + 0.16) / 1.16) * pocket;
        const color = mix(colors[1], colors[3], clamp(0.91 * sheen + 0.06));
        grid.cell(
          i,
          j,
          rib > 0.78 ? "=" : rib > 0.38 ? "-" : grain < 0.28 ? ":" : ".",
          light(color, 0.62 + 0.34 * sheen),
        );
      } else if (grain < 0.08) grid.cell(i, j, ",", light(colors[1], 0.4));
    }
  }
}

export function liftCrestGrains(scene: Scene, sheet: LandscapePaper) {
  const { time, seed, colors } = scene;
  const gust = scene.value.gust / 100;
  const phase = cycleSince(time, 8.3, 11);
  const gustLift =
    phase > 8.8 ? smooth((phase - 8.8) / 2.2) : 1 - smooth(phase / 1.9);
  const count = 43;
  for (let n = 0; n < count; n++) {
    const r = hash(n, 13, seed),
      cycle = (time * (0.2 + r * 0.18) + hash(n, 47, seed)) % 1;
    const base = summit - 0.08 + 0.15 * r;
    const stride = (1.25 + 3.4 * r) * (1 + gust * gustLift);
    const u = base + (stride * cycle) / sheet.width;
    const arc = Math.sin(Math.PI * cycle);
    const y = ridge(u) - (0.37 + gust * (1.7 + 3 * gustLift)) * arc;
    const shine = (0.39 + 0.44 * gustLift) * arc;
    if (shine > 0.19)
      sheet.mark(
        u * sheet.width,
        y,
        cycle < 0.52 ? "'" : ".",
        light(r > 0.72 ? colors[4] : colors[2], shine),
      );
  }
}

export function releaseSlip(scene: Scene, sheet: LandscapePaper) {
  const { grid, time, seed, colors } = scene,
    gust = scene.value.gust / 100;
  const elapsed = cycleSince(time, 8.3, 11);
  const front = smooth(elapsed / (1.65 - 0.45 * gust));
  const fade = 1 - smooth((elapsed - 5.7) / 3.7);
  if (!front || fade < 0.018) return;
  const source = (summit + 0.027) * sheet.width,
    start = ridge(summit + 0.027) + 0.35;
  const length = 19 + 15 * gust,
    depth = front * length;
  const span = Math.min(1, sheet.width / 103);
  const west = source - 3,
    east = source + (21 + 5 * gust) * span;
  for (let j = Math.max(0, Math.floor(start / sheet.row)); j < grid.rows; j++) {
    const y = (j + 0.5) * sheet.row,
      z = y - start;
    if (z < 0) continue;
    if (z > depth) break;
    const q = z / length;
    const centre = source + (4 * q + 6 * q * q) * span;
    const fan = (0.47 + (2.7 + 8.2 * gust) * q ** 1.3) * span;
    for (
      let i = Math.max(0, Math.floor(west / sheet.column));
      i < Math.min(grid.cols, Math.ceil(east / sheet.column));
      i++
    ) {
      const x = (i + 0.5) * sheet.column,
        side = (x - centre) / Math.max(fan, 0.01);
      const tongue =
        length * (1 - 0.19 * side * side + 0.05 * Math.sin(side * 8.1));
      if (
        Math.abs(side) > 1 ||
        z > front * tongue ||
        y < ridge(x / sheet.width)
      )
        continue;
      const r = hash(i, j, seed + 23);
      const flute = 0.5 + 0.5 * Math.cos(side * (7 + q * 5) + q * 2);
      const active = clamp(1 - (elapsed - q * 1.25) / 1.35);
      const streak = 0.35 + 0.25 * flute + 0.16 * active;
      if (r < streak * fade) {
        const moving =
          active > 0.08 && Math.sin(z * 1.24 - time * 8 + side * 2) > 0.68;
        const tint = mix(
          colors[1],
          colors[3],
          0.29 + 0.38 * flute + 0.24 * active,
        );
        grid.cell(
          i,
          j,
          moving ? "'" : flute > 0.76 ? "\\" : ".",
          light(tint, (0.62 + 0.31 * flute) * fade),
        );
      } else if (r < 0.78 * fade) grid.cell(i, j, " ", 0);
    }
  }
}

export function renderDuneLace(scene: Scene) {
  const paper = new LandscapePaper(scene);
  engraveRibs(scene, paper);
  liftCrestGrains(scene, paper);
  releaseSlip(scene, paper);
}
