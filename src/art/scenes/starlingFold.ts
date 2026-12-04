import { clamp, hash, light, mix, TAU, type Scene } from "../grid";
import { LandscapePaper, cycleSince, smooth } from "./landscapePaper";

export function foldWing(
  paper: LandscapePaper,
  x: number,
  y: number,
  turn: number,
  beat: number,
  near: number,
  ink: number,
) {
  const feather = Math.sin(beat);
  if (near < 0.66) {
    paper.mark(
      x,
      y,
      near < 0.24 ? "," : turn > 0.48 ? "/" : feather > 0.2 ? "v" : "^",
      ink,
    );
    return;
  }
  const banked = Math.abs(turn);
  const wing = (0.72 + 0.68 * near) * (1 - 0.41 * banked);
  const dy = (0.35 + 0.85 * near) * feather;
  const leftGlyph = dy > 0.25 ? "\\" : dy < -0.25 ? "/" : "-";
  const rightGlyph = dy > 0.25 ? "/" : dy < -0.25 ? "\\" : "-";
  paper.mark(x - wing, y - dy + turn * 0.8, leftGlyph, ink);
  paper.mark(x, y, banked > 0.65 ? ">" : "v", ink);
  if (banked < 0.78)
    paper.mark(x + wing, y - dy - turn * 0.8, rightGlyph, light(ink, 0.85));
}

export function turnFlock(scene: Scene, paper: LandscapePaper) {
  const { colors, time, seed } = scene;
  const spread = scene.value.spread / 72,
    delay = scene.value.delay;
  const members = Math.round(clamp(paper.width * 5.3, 340, 1350));
  const span = paper.width * 1.09,
    sway = (time * TAU) / 24;
  for (let bird = 0; bird < members; bird++) {
    const rank = hash(bird, 14, seed),
      across = 2 * hash(bird, 56, seed) - 1;
    const position =
      bird % 4 === 0 ? 0.16 + 0.56 * (rank + hash(bird, 28, seed)) * 0.5 : rank;
    const depth = hash(bird, 31, seed),
      phase = hash(bird, 9, seed) * TAU;
    const local = cycleSince(time, 8.8 + (0.77 - position) * delay, 12);
    const roll = smooth(local / 0.63) * (1 - smooth((local - 1.07) / 1.02));
    const outer = Math.sin(Math.PI * position) ** 0.6;
    const core = Math.exp(-(((position - 0.43) / 0.23) ** 2));
    const body = (3.6 + 8.1 * core) * spread * outer;
    const crest =
      37 -
      11 * Math.sin(position * 7.2 - 0.57 + 0.35 * Math.sin(sway)) -
      5.5 * Math.sin(position * 12.1 + 0.8 + 0.64 * Math.cos(sway));
    const drift =
      3.7 * Math.sin(sway + position * 3.5) +
      0.78 * Math.sin(phase + time * 0.87);
    const x =
      span * position -
      0.055 * paper.width +
      drift +
      1.12 * Math.cos(phase + time * 0.62);
    const wingBeat = time * (3.4 + depth * 1.35) + phase;
    const side = across < 0 ? -1 : 1;
    const seam = side * roll * (2.35 + 2.7 * outer) * spread;
    const y =
      crest +
      body * across +
      0.98 * Math.sin(phase + time * 0.74) +
      depth * 1.9 +
      seam;
    const tint = mix(
      colors[1],
      colors[3],
      clamp(0.5 + 0.48 * Math.cos(position * 9 + across + time * 0.25)),
    );
    const exposed = roll * (0.29 + 0.5 * depth);
    const ink = light(
      mix(tint, colors[4], exposed),
      0.74 + 0.29 * depth + 0.13 * roll,
    );
    foldWing(paper, x, y, side * roll, wingBeat, depth, ink);
  }
}

function forkedFlue(
  paper: LandscapePaper,
  x: number,
  y: number,
  masonry: number,
  lightEdge: number,
) {
  for (let dx = 0; dx < 3.2; dx += paper.column * 0.75) {
    paper.line(x + dx, y + 0.4, x + dx, y - 5, masonry, dx < 0.9 ? "|" : ":");
  }
  paper.line(x - 0.45, y - 5, x + 3.5, y - 5, lightEdge, "=");
  for (const pot of [0, 2]) {
    paper.line(x + pot, y - 5.25, x + pot, y - 7.75, masonry, "|");
    paper.mark(x + pot, y - 7.74, "T", lightEdge);
  }
}

export function slateRoofs(scene: Scene, paper: LandscapePaper) {
  const { grid, colors, seed } = scene;
  const width = paper.width,
    step = clamp(width * 0.35, 28, 47);
  const dark = light(colors[0], 0.48),
    mortar = light(colors[0], 0.72);
  const origin = width * 0.47;
  const first = Math.floor(-origin / step) - 1,
    last = Math.ceil((width - origin) / step);
  for (let house = first; house <= last; house++) {
    const age = hash(house, 4, seed),
      old = hash(house, 8, seed);
    const left = origin + house * step,
      right = left + step;
    const peak = left + step * (0.33 + 0.19 * age);
    const top = 64.5 + old * 9.3,
      eave = 84.4 + old * 6.2;
    const roofAt = (x: number) =>
      x < peak
        ? eave + ((top - eave) * (x - left)) / (peak - left)
        : top + ((eave - top) * (x - peak)) / (right - peak);
    const start = Math.max(0, Math.floor(left / paper.column)),
      end = Math.min(grid.cols, Math.ceil(right / paper.column));
    for (let i = start; i < end; i++) {
      const x = (i + 0.5) * paper.column,
        roof = roofAt(x);
      for (
        let j = Math.max(0, Math.floor(roof / paper.row));
        j < grid.rows;
        j++
      ) {
        const y = (j + 0.5) * paper.row;
        if (y < roof) continue;
        const grain = hash(i, j, seed),
          z = y - roof;
        grid.cell(i, j, " ", 0);
        if (y < eave) {
          const slates = Math.cos((z + 0.1 * (x - peak)) * 2.2);
          if (slates > 0.32 && grain > 0.16)
            grid.cell(i, j, grain > 0.76 ? "_" : "-", x < peak ? mortar : dark);
          else if (grain < 0.17) grid.cell(i, j, ".", dark);
        } else if (y > eave + 1.3) {
          const frame = (x - left + step * 0.35) % (step * 0.26);
          const topPane = (y - eave - 2) % 8.2;
          if (frame > 0.8 && frame < 3.7 && topPane > 0.4 && topPane < 4.2)
            grid.cell(
              i,
              j,
              frame < 1.7 ? "|" : topPane < 1.5 ? "-" : ":",
              old > 0.48 && grain > 0.48 ? light(colors[3], 0.76) : mortar,
            );
          else if (grain < 0.1) grid.cell(i, j, ".", dark);
        }
      }
    }
    paper.line(left, eave, peak, top, light(colors[2], 0.83), "/");
    paper.line(peak, top, right, eave, light(colors[1], 0.72), "\\");
    paper.line(
      left,
      eave + 0.4,
      right,
      eave + 0.4,
      light(colors[0], 0.84),
      "_",
    );
    const chimney = left + step * (0.55 + 0.16 * age);
    forkedFlue(paper, chimney, roofAt(chimney), mortar, light(colors[2], 0.73));
    if (old > 0.2) {
      const dx = peak - 1.8,
        dormer = eave - 3.8;
      paper.line(dx - 3.1, dormer, dx, dormer - 3.9, light(colors[1], 0.8));
      paper.line(dx, dormer - 3.9, dx + 3, dormer, light(colors[1], 0.64));
      paper.mark(dx, dormer, "H", light(colors[3], 0.8));
    }
  }
}

export function renderStarlingFold(scene: Scene) {
  const paper = new LandscapePaper(scene);
  const { grid, colors, seed } = scene;
  grid.each((_x, _y, i, j) => {
    const x = (i + 0.5) / grid.cols,
      y = (j + 0.5) / grid.rows;
    const wisp = 0.51 + 0.06 * Math.sin(6.3 * x) + 0.018 * Math.sin(16.3 * x);
    const haze = Math.abs(y - wisp);
    if (haze < 0.022 && hash(i, j, seed) < 0.28 && Math.sin(x * 11) > 0.02)
      grid.cell(i, j, haze < 0.005 ? "-" : ".", light(colors[0], 0.28));
  });
  turnFlock(scene, paper);
  slateRoofs(scene, paper);
}
