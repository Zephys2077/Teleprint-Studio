import { clamp, hash, light, mix, type Scene } from "../grid";
import { LandscapePaper, cycleSince, smooth } from "./landscapePaper";

function winterField(scene: Scene, paper: LandscapePaper) {
  const { grid, time, colors, seed } = scene;
  grid.each((_x, _y, i, j) => {
    const x = (i + 0.5) * paper.column,
      y = (j + 0.5) * paper.row;
    const u = x / paper.width,
      noise = hash(i, j, seed);
    const horizon = 59 + 1.8 * Math.cos(u * 8) - 1.5 * Math.sin(u * 17);
    if (y < horizon) {
      if (noise > 0.988) {
        const depth = hash(i + 1, j + 2, seed);
        const twinkle = 0.87 + 0.13 * Math.sin(time * 0.53 + depth * 16);
        grid.cell(
          i,
          j,
          depth > 0.91 ? "+" : depth > 0.58 ? "'" : ".",
          light(
            depth > 0.91 ? colors[4] : colors[1],
            (0.32 + 0.47 * depth) * twinkle,
          ),
        );
      }
      return;
    }
    const fromRidge = y - horizon,
      dark = light(colors[0], 0.26 + noise * 0.13);
    if (fromRidge < 2.9 && noise > 0.26)
      grid.cell(i, j, fromRidge < 0.9 ? "^" : ":", dark);
    else if (y >= 89) {
      const rows = Math.sin(
        ((x - paper.width * 0.67) / (y - 70)) * 8.2 + 0.5 * Math.sin(x * 0.13),
      );
      if (rows > 0.31 && noise > 0.49)
        grid.cell(
          i,
          j,
          rows > 0.86 ? "/" : ",",
          light(colors[0], 0.32 + 0.2 * rows),
        );
    } else if (noise > 0.95) grid.cell(i, j, ".", dark);
  });
}

export function trainBranches(scene: Scene, paper: LandscapePaper) {
  const { colors, seed, time } = scene;
  const width = paper.width,
    sway = scene.value.sway / 100;
  const size = clamp(width / 92, 0.77, 1.06);
  const spacing = 30 * size,
    wood = mix(colors[0], colors[3], 0.23);
  const origin = width * 0.37;
  for (let tier = 0; tier < 3; tier++) {
    for (let x = 0; x < width; x += paper.column) {
      const span = (x - origin) / spacing;
      const y =
        69 +
        tier * 7.8 +
        1.45 * Math.sin(Math.PI * span) ** 2 -
        (x / width) * 1.9;
      paper.mark(
        x,
        y,
        tier === 2 ? "-" : ".",
        light(colors[0], tier === 2 ? 0.63 : 0.6),
      );
    }
  }
  const first = Math.floor(-origin / spacing) - 1,
    last = Math.ceil((width - origin) / spacing) + 1;
  for (let tree = first; tree <= last; tree++) {
    const variation = hash(tree, 11, seed);
    const x0 = origin + tree * spacing,
      floor = 92.5 - (2.2 * x0) / width + variation * 1.5;
    const crownHeight = 0.87 + 0.23 * variation;
    const lean = (variation - 0.45) * 2.2;
    paper.line(x0 - 1.6 * size, floor, x0 + 0.3, floor - 7, wood, "/");
    paper.line(
      x0 + 0.3,
      floor - 7,
      x0 + lean,
      floor - 24,
      light(colors[1], 0.83),
      "|",
    );
    paper.line(
      x0 + lean,
      floor - 24,
      x0 + lean + 1.3,
      floor - 34,
      light(colors[1], 0.72),
      "/",
    );
    paper.line(
      x0 + lean + 1.3,
      floor - 34,
      x0 + lean + 0.3,
      floor - 37.6,
      light(colors[1], 0.77),
    );
    for (let tier = 0; tier < 3; tier++) {
      const y = floor - 7 - tier * 7.9 * crownHeight;
      for (const side of [-1, 1]) {
        const arm =
          (13.9 - tier * 1.9 + hash(tree, tier + side + 5, seed) * 3.1) * size;
        const elbow = x0 + side * 3 * size;
        paper.line(x0 + lean * 0.5, y, elbow, y - 2.5, wood);
        paper.line(
          elbow,
          y - 2.5,
          x0 + side * (arm - 1.5),
          y - 3.4,
          light(colors[1], 0.73),
          "_",
        );
        paper.line(
          x0 + side * (arm - 1.5),
          y - 3.4,
          x0 + side * arm,
          y - 5.3,
          colors[1],
        );
        for (let bud = 0; bud < 3; bud++) {
          const node = hash(tree * 5 + tier, bud + side + 44, seed);
          const bx = x0 + side * arm * (0.36 + bud * 0.26);
          const by = y - 3.1 - bud * 0.39;
          const movement =
            0.9 *
            sway *
            Math.sin(time * 1.13 + tree * 0.97 + tier + bud + side);
          const length = 2.7 + node * 3.7;
          const tip = bx + side * (1 + node * 1.7);
          paper.line(bx, by, tip, by - length, light(colors[1], 0.86));
          paper.mark(
            tip + movement,
            by - length - 0.3,
            movement > 0.14 ? "/" : "v",
            colors[2],
          );
          if (node > 0.33)
            paper.mark(
              tip - side * 0.95 + movement * 0.53,
              by - length + 1.12,
              side > 0 ? "\\" : "/",
              light(colors[2], 0.79),
            );
          if (node < 0.48) continue;
          paper.mark(bx + side * 0.4, by + 0.45, "'", wood);
          paper.mark(
            bx + side * 0.66 + movement * 0.2,
            by + 1.35,
            "o",
            colors[3],
          );
          if (tier === 1 && bud <= 1) {
            paper.mark(
              bx + side * 0.66 + movement * 0.2,
              by + 1.35 + paper.row * 0.87,
              "U",
              light(colors[3], 0.88),
            );
            if (node > 0.77)
              paper.mark(
                bx + side * 0.66 + movement * 0.2 - paper.column,
                by + 1.5,
                "'",
                colors[4],
              );
          }
        }
      }
    }
  }
}

export function leanLadder(scene: Scene, paper: LandscapePaper) {
  const { colors } = scene;
  const w = paper.width,
    x = w * (w < 78 ? 0.22 : 0.28);
  const base = 95,
    h = 34,
    scale = clamp(w / 92, 0.76, 1.08);
  const rail = (q: number, far: boolean) =>
    x + (7.8 * q + (far ? 7.7 - 3.7 * q : 0)) * scale;
  const ground = light(colors[0], 0.29);
  for (let q = 0; q < 1; q += (paper.row / h) * 0.6) {
    for (
      let px = rail(q, false) - paper.column * 0.42;
      px <= rail(q, true) + paper.column * 0.42;
      px += paper.column * 0.73
    )
      paper.mark(px, base - q * h, " ", ground);
  }
  paper.line(
    rail(1, true) - 1,
    base - h,
    x + 13.4 * scale,
    base - 1,
    light(colors[0], 0.92),
  );
  for (let rung = 1; rung <= 8; rung++) {
    const q = rung / 9.7;
    paper.line(
      rail(q, false),
      base - q * h,
      rail(q, true),
      base - q * h + 0.1,
      colors[3],
      "=",
    );
  }
  for (const far of [false, true])
    paper.line(
      rail(0, far),
      base,
      rail(1, far),
      base - h,
      far ? light(colors[4], 0.84) : colors[4],
      "/",
    );
  paper.mark(rail(1, true), base - h, "+", colors[3]);
}

export function crossNightSky(scene: Scene, paper: LandscapePaper) {
  const { time, colors, seed } = scene;
  const elapsed = cycleSince(time, 7.3, 10),
    length = 1.25;
  const afterglow = scene.value.persistence;
  if (elapsed > length + afterglow) return;
  const x0 = 0.075 * paper.width,
    x1 = 0.83 * paper.width;
  const y0 = 9,
    y1 = paper.width < 77 ? 47 : 43;
  const samples = Math.ceil(((x1 - x0) / paper.column) * 1.2);
  for (let i = 0; i <= samples; i++) {
    const q = i / samples,
      age = elapsed - q * length;
    if (age < 0 || age > afterglow) continue;
    const wake = clamp(1 - age / afterglow);
    const cooling = wake * wake * (0.61 + 0.38 * q);
    const drift =
      smooth(age / afterglow) * (0.9 + 1.8 * Math.sin(4 * q)) + 0.65 * age;
    const x = x0 + (x1 - x0) * q + drift,
      y = y0 + (y1 - y0) * q - drift * 0.55;
    if (hash(i, 6, seed) > 0.32 + 0.78 * wake) continue;
    paper.mark(
      x,
      y,
      age < 0.24 ? "+" : wake > 0.72 ? "=" : wake > 0.42 ? "-" : ".",
      light(mix(colors[1], colors[4], wake), cooling),
    );
    if (i % 5 === 1 && age > 0.2 && wake > 0.25)
      paper.mark(x, y - paper.row, "'", light(colors[3], cooling * 0.56));
  }
  if (elapsed <= length) {
    const head = elapsed / length,
      k = smooth(head / 0.09) * smooth((1 - head) / 0.1);
    if (k > 0.05) {
      const x = x0 + (x1 - x0) * head,
        y = y0 + (y1 - y0) * head;
      paper.mark(x - paper.column, y, "+", light(colors[3], k));
      paper.mark(x, y, "@", light(colors[4], 1.13 * k));
    }
  }
}

export function renderMeteorOrchard(scene: Scene) {
  const paper = new LandscapePaper(scene);
  winterField(scene, paper);
  trainBranches(scene, paper);
  leanLadder(scene, paper);
  crossNightSky(scene, paper);
}
