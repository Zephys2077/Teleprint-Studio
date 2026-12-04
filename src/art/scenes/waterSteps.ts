import { clamp, hash, light, mix, type Scene } from "../grid";
import { LandscapePaper, cycleSince, smooth } from "./landscapePaper";

function contour(u: number, tier: number, spacing: number) {
  const bend =
    7.2 * Math.sin(u * 6.3 + tier * 0.36) +
    3.9 * Math.sin(u * 10.6 - tier * 0.27);
  const rise = 5.15 * tier + 0.81 * tier * tier;
  return 51 + (rise - 33.56) * spacing + bend * (0.54 + 0.13 * tier) - 6.4 * u;
}

export function traceBanks(scene: Scene, sheet: LandscapePaper) {
  const { grid, colors, time, seed } = scene;
  const spacing = scene.value.spacing / 100;
  const height = grid.rows;
  const notch = sheet.width * 0.64;
  for (let i = 0; i < grid.cols; i++) {
    const x = (i + 0.5) * sheet.column,
      u = x / sheet.width;
    const field = Array.from({ length: 11 }, (_, tier) =>
      contour(u, tier, spacing),
    );
    const oldHill =
      field[0] - 5.5 - 3.2 * Math.sin(u * 9 + 0.6) - 1.7 * Math.cos(u * 21);
    let tier = 0;
    for (let j = 0; j < height; j++) {
      const y = (j + 0.5) * sheet.row,
        grain = hash(i, j, seed);
      while (tier < field.length - 1 && y > field[tier] + 1.2 + tier * 0.26)
        tier++;
      if (y < field[0] - 1.7) {
        const hedge = y - oldHill;
        if (hedge > 0 && grain < 0.43)
          grid.cell(
            i,
            j,
            hedge < 1.5 ? "^" : grain < 0.2 ? ":" : "/",
            light(colors[0], 0.31 + 0.28 * Math.exp(-hedge * 0.27)),
          );
        continue;
      }
      const dist = y - field[tier],
        near = 0.51 + 0.049 * tier;
      const gap = tier === 4 && Math.abs(x - notch) < 2.5;
      if (!gap && dist > -sheet.row * 0.47 && dist < 1.1 + tier * 0.26) {
        const rim = dist < 0.63 + sheet.row * 0.33;
        const worn =
          (Math.sin(x * 0.26 + tier * 2) + Math.sin(x * 0.85)) * 0.11;
        grid.cell(
          i,
          j,
          rim
            ? grain < 0.55
              ? "="
              : grain > 0.84
                ? "+"
                : "~"
            : grain < 0.45
              ? "/"
              : "j",
          light(
            rim ? (worn > 0.08 ? colors[4] : colors[2]) : colors[0],
            near + worn - (rim ? 0 : 0.17),
          ),
        );
        continue;
      }
      const reflection =
        Math.sin(x * 0.21 + tier + 0.76 * Math.sin(x * 0.16 + 0.32 * time)) +
        0.65 *
          Math.sin(
            y * 1.68 + x * 0.035 + 0.78 * Math.cos(x * 0.09 - time * 0.31),
          );
      if (reflection > 0.37 && grain < 0.23 + 0.38 * clamp(reflection - 0.29)) {
        grid.cell(
          i,
          j,
          reflection > 1.18 ? "~" : grain < 0.17 ? "-" : ".",
          light(colors[3], near * (0.46 + 0.25 * reflection)),
        );
      } else if (grain > 0.945) {
        grid.cell(i, j, ",", light(colors[1], near * 0.48));
      }
    }
  }
}

export function plantRice(scene: Scene, sheet: LandscapePaper) {
  const { colors, seed, time } = scene,
    spacing = scene.value.spacing / 100;
  for (let tier = 1; tier < 10; tier++) {
    const step = 2.6 + tier * 0.39;
    for (let sprig = -1; sprig * step < sheet.width; sprig++) {
      const n = hash(sprig, tier + 20, seed);
      const x = (sprig + 0.33 + tier * 0.32 + n * 0.45) * step;
      if (tier === 4 && Math.abs(x - 0.64 * sheet.width) < 4) continue;
      const y = contour(x / sheet.width, tier, spacing) - 0.9 - n * 1.05;
      const breeze = Math.sin(time * 0.95 + x * 0.14 + tier * 0.7);
      const ink = light(colors[1], 0.54 + tier * 0.031 + n * 0.16);
      sheet.mark(x, y, "v", ink);
      if (tier >= 3 && n > 0.26) {
        sheet.mark(
          x + sheet.column * (1.05 + 0.32 * breeze),
          y - sheet.row * 0.62,
          breeze > 0.38 ? "'" : "/",
          light(colors[2], 0.55 + 0.22 * n),
        );
      }
    }
  }
  for (let foot = 0; foot < 2; foot++) {
    const x = sheet.width * 0.32 + foot * 3.3;
    const y = contour(x / sheet.width, 6, spacing) + 0.4;
    sheet.line(x, y, x + 0.7, y + 0.8, light(colors[0], 0.3), "o");
  }
}

export function releaseSluice(scene: Scene, sheet: LandscapePaper) {
  const { colors, time } = scene;
  const opening = scene.value.sluice / 100,
    spacing = scene.value.spacing / 100;
  const elapsed = cycleSince(time, 6.75, 10);
  const gateX = sheet.width * 0.21,
    lipX = sheet.width * 0.64;
  const upperEdge = (x: number) => contour(x / sheet.width, 4, spacing);
  const gateY = upperEdge(gateX) - 1.1,
    lipY = upperEdge(lipX);
  const rise =
    smooth(elapsed / 0.55) *
    (1 - smooth((elapsed - 3.55) / 0.8)) *
    (0.4 + 0.6 * opening);
  const timber = mix(colors[0], colors[4], 0.36);
  for (const dx of [-2, 2])
    sheet.line(gateX + dx, gateY - 5, gateX + dx, gateY + 1, timber, "|");
  sheet.line(gateX - 2.5, gateY - 5, gateX + 2.5, gateY - 5, colors[2], "=");
  sheet.line(
    gateX - 1.8,
    gateY - 0.7 - rise * 3,
    gateX + 1.8,
    gateY - 0.7 - rise * 3,
    colors[4],
    "=",
  );
  const travel = elapsed / 1.9;
  for (let x = gateX; x < lipX; x += sheet.column * 0.84) {
    const q = (x - gateX) / (lipX - gateX);
    const front =
      smooth((travel - q) / 0.065) * (1 - smooth((travel - q - 1.6) / 0.55));
    if (front < 0.02) continue;
    const glint = 0.58 + 0.2 * Math.cos(x * 0.42 - time * 4.2);
    sheet.mark(
      x,
      upperEdge(x) - 0.67,
      "~",
      light(mix(colors[3], colors[4], opening * 0.46), front * glint),
    );
  }
  const fallTime = elapsed - 1.9,
    drop = 5 + opening * 2.8;
  const flow = smooth(fallTime / 0.27) * (1 - smooth((fallTime - 2.55) / 0.85));
  if (flow > 0.01) {
    const lanes = Math.round(2 + 3 * opening);
    for (let lane = 0; lane < lanes; lane++) {
      const side = lane / (lanes - 1) - 0.5;
      for (let z = 0; z <= smooth(fallTime / 0.57); z += 0.073) {
        const x =
          lipX + side * (1.8 + 2.1 * opening) + (1.25 + side) * Math.sqrt(z);
        const k = 0.69 + 0.2 * Math.sin(z * 16 - time * 8 + side);
        sheet.mark(
          x,
          lipY + z * drop,
          z < 0.16 ? "=" : z > 0.85 ? ":" : "|",
          light(lane === 1 ? colors[4] : colors[3], k * flow),
        );
      }
    }
  }
  for (let ring = 0; ring < 4; ring++) {
    const age = (fallTime - 0.45 - ring * 0.64) / 2.1;
    if (age <= 0 || age >= 1) continue;
    const radius = 1.8 + age * (8 + 3 * opening);
    for (let x = -radius; x <= radius; x += sheet.column) {
      const curve = Math.sqrt(Math.max(0, 1 - (x / radius) ** 2));
      sheet.mark(
        lipX + 1.8 + x,
        lipY + drop + 1.35 * age * curve,
        "~",
        light(colors[3], 0.93 * Math.sin(Math.PI * age) * (0.7 + 0.3 * curve)),
      );
    }
  }
}

export function renderWaterSteps(scene: Scene) {
  const paper = new LandscapePaper(scene);
  traceBanks(scene, paper);
  plantRice(scene, paper);
  releaseSluice(scene, paper);
}
