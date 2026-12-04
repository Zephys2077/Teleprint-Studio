import { clamp, mix, type Grid, type Scene } from "./grid";
import type { MythPlate } from "./mythTypes";
import { outline, type Point } from "./scenes/engraving";

interface Stroke {
  points: Point[];
  strength: number;
  glyph?: string;
}

function cut(strength: number, ...segments: number[][]): Stroke {
  return { points: outline(...segments), strength };
}

function fleck(x: number, y: number, strength: number, glyph = "."): Stroke {
  return { points: [[x, y]], strength, glyph };
}

// Coordinates share the portrait's physical space across aspect ratios.
// Each engraving belongs to a single corner, like a vignette in a book margin.
const settings: Record<string, Stroke[]> = {
  medusa: [
    // A mineral vein in the dark backing stone, interrupted by the bust.
    cut(0.43, [-8, 99], [-2, 96], [1, 95.4], [4.3, 92.4], [8.2, 91.1],
      [9.5, 88.7], [13.2, 87.4], [15, 84.9], [19, 82.8]),
    cut(0.28, [4.3, 92.4], [3.1, 89.4], [4.2, 86.5], [3.9, 83]),
    cut(0.34, [9.5, 88.7], [13.9, 89.8], [16.2, 89.1], [19.6, 90.1]),
  ],
  daphne: [
    // A single laurel shoot inclines toward the head.
    cut(0.55, [0, 48], [5, 41, 13, 29, 19, 18]),
    cut(0.56, [7, 37], [5, 35, 3, 31, 3, 27], [7, 29, 9, 33, 7, 37]),
    cut(0.51, [9, 34], [11, 29, 15, 27, 19, 26], [16, 30, 13, 32, 9, 34]),
    cut(0.42, [13, 27], [11, 24, 11, 20, 12, 17], [15, 20, 15, 23, 13, 27]),
    cut(0.51, [16, 23], [17, 19, 21, 15, 24, 14], [22, 19, 19, 22, 16, 23]),
  ],
  ariadne: [
    // A slack end of her thread with a soft turn in the loose fibres.
    cut(
      0.49,
      [-8, 39],
      [-1, 35, 7, 35.2, 11, 38],
      [18, 43, 24, 41.2, 21, 37.5],
      [19.8, 35.8, 17.5, 35.1, 15.7, 36.4],
    ),
    cut(0.25, [15.7,36.4], [15.2,36.5,14.5,37.1,14.1,37.3]),
  ],
  psyche: [
    // The two unequal wings of a moth at rest above the casket.
    cut(0.56, [18, 27.5], [14, 26.5, 10, 23.7, 6.8, 23.8], [8.6, 27.4, 12.6, 30, 17.8, 29.3]),
    cut(0.52, [18, 27.5], [21, 24.6, 24.9, 22.5, 29.5, 21.9], [27, 26, 23.5, 28.6, 18, 29.3]),
    cut(0.43, [11, 28], [11, 31.7, 15.4, 33.6, 17.8, 30.5]),
    cut(0.44, [24.8, 27], [25, 30, 21.7, 32.2, 18, 30.6]),
    cut(0.62, [17.5, 27], [18.4, 32.4]), fleck(16.7, 26, 0.47, "'"),
    fleck(13.6, 27.3, 0.4, ":"), fleck(23.5, 25.7, 0.42, ":"),
  ],
  eurydice: [
    // A trace of the lyre, its bridge and three receding strings.
    cut(0.5, [8, 26], [10, 24, 15, 24, 19, 22]),
    cut(0.47, [10, 25], [8, 39]),
    cut(0.42, [14, 24], [12.2, 39.6]),
    cut(0.36, [17.5, 23.5], [15.3, 38.5]),
    cut(0.36, [6.7,39.3], [9,40.4,13.8,39.4,15.3,38.5]),
    fleck(8.6, 24.3, 0.49, "o"),
    cut(
      0.44,
      [6.4, 21],
      [8.5, 26, 2, 34, 5.7, 39.7],
      [8.5, 44, 13.2, 42, 15.1, 39],
    ),
    cut(0.34, [15.1, 39], [19.5, 33, 16.8, 27, 20.5, 20.5]),
  ],
  penelope: [
    // The little boat shuttle is at rest with a length of unwound weft.
    cut(0.53, [3, 32], [5, 27.4, 11, 23.9, 17, 22], [15, 27, 9.5, 31.7, 3, 32]),
    cut(0.4, [7.2, 29.8], [9, 27.6], [13.3, 25.1], [11.3, 27.9], [7.2, 29.8]),
    cut(0.37, [3, 32], [0, 34, -1, 37, -4, 36], [-6, 35.2, -8, 34, -10, 35.4]),
  ],
  persephone: [
    // A fruiting twig, separate from the fruit in her hand.
    cut(0.48, [-2, 78], [7, 73, 8, 65, 13, 59]),
    cut(0.48, [8, 67], [7, 63, 5, 60, 3, 58], [2, 63, 5, 66, 8, 67]),
    cut(0.55, [12, 61], [14, 60, 16, 60, 16.5, 62.5]),
    cut(
      0.57,
      [16, 63],
      [12, 64, 13, 69, 16.8, 69],
      [21, 68.5, 21, 63.5, 18, 63],
    ),
    cut(0.51, [16, 63], [15, 61], [17, 62], [18.5, 60.9], [18, 63]),
  ],
  atalanta: [
    // A few bowed seed heads from the edge of the hunting ground.
    cut(0.55, [0, 48], [5, 38, 10, 27, 18, 18]),
    cut(0.46, [2, 46], [3, 37, 4, 31, 6, 26]),
    cut(0.46, [3, 46], [8, 39, 13, 35, 18, 32]),
    cut(0.49, [13, 25], [14, 21], [17, 18]),
    cut(0.38, [14, 23], [18, 21], [20, 18]),
    cut(0.41, [14, 34.6], [17.5, 31], [20.5, 30]),
  ],
  selene: [
    // Six stars of different magnitudes, with no diagram lines.
    fleck(76, 29, 0.48),
    fleck(81.6, 23, 0.73, "+"),
    fleck(85.2, 24.7, 0.52, "'"),
    fleck(87, 20.4, 0.44),
    fleck(89, 27.2, 0.61, "*"),
    fleck(97, 18, 0.37),
    cut(0.37, [80.5, 23], [82.7, 23]),
    cut(0.48, [81.6, 21.8], [81.6, 24.2]),
  ],
  iris: [
    // A drop and two broken ripples recall the cup that Hebe carries.
    cut(0.49, [15.4, 34.4], [15.3, 35.5, 13.5, 36.6, 13.7, 37.5],
      [14.2, 38.9, 16.9, 38.4, 16.2, 36.9], [15.7, 35.9, 15.5, 35.1, 15.4, 34.4]),
    cut(0.45, [12.2, 40], [8.1, 41, 11.4, 42.2, 16.1, 42.2],
      [19.3, 42.2, 21.4, 41.6, 21.3, 41.1]),
    cut(0.32, [6.4, 42.5], [6.8, 44.6, 14.7, 45.2, 21.4, 44.2]),
  ],
  hestia: [
    // The hearth is below the print. Only a handful of lifted embers are visible.
    cut(0.69, [10.4, 85.5], [10.8, 83.7], [12.4, 82.7], [11.6, 84.6], [10.4, 85.5]),
    fleck(9, 78, 0.44, "'"),
    cut(0.62, [14.7, 76.8], [15.4, 75], [16.3, 74.7], [15.9, 76.1]),
    fleck(14.6, 69, 0.56, "'"),
    fleck(19.2, 62.5, 0.38),
    fleck(5.3, 87, 0.43, ":"),
  ],
  amphitrite: [
    // A low swell returns along the far waterline.
    cut(
      0.52,
      [79, 87],
      [84, 87, 87, 83.7, 91, 84.3],
      [95, 85, 99, 86.5, 107, 84.7],
    ),
    cut(
      0.42,
      [84, 90],
      [88, 89.7, 90, 87.7, 94, 88],
      [97, 88.2, 100, 89, 102, 88.7],
    ),
    cut(0.32, [95.5, 92.1], [99, 91.5, 103, 90.5, 108, 91]),
  ],
};

const placement: Record<string, Point> = {
  medusa: [4, 2],
  daphne: [4, -3],
  ariadne: [10, -10],
  psyche: [2, -3],
  eurydice: [7, -12],
  penelope: [9, -1],
  persephone: [0, -49],
  atalanta: [-4, -9],
  selene: [-6, -1],
  iris: [1, 2],
  hestia: [-1, -28],
  amphitrite: [-5, 4],
};

interface MarginalMark {
  cell: number;
  glyph: string;
  strength: number;
}

const layouts = new Map<string, MarginalMark[]>();

function placeCuts(grid: Grid, plate: MythPlate) {
  const key = [
    plate.id,
    grid.cols,
    grid.rows,
    grid.dx,
    grid.dy,
    grid.left,
    grid.top,
  ].join("/");
  const saved = layouts.get(key);
  if (saved) return saved;
  const stamps = new Map<number, MarginalMark>();
  const [offsetX, offsetY] = placement[plate.id];
  const [eyeX, eyeY] = plate.focus;
  function stamp(x: number, y: number, glyph: string, strength: number) {
    if (plate.id === "atalanta" || plate.id === "persephone") {
      x = 100 - x;
      if (glyph === "/") glyph = "\\";
      else if (glyph === "\\") glyph = "/";
    }
    x += offsetX;
    y += offsetY;
    const col = Math.floor((x - grid.left) / grid.dx),
      row = Math.floor((y - grid.top) / grid.dy);
    if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return;
    const cell = row * grid.cols + col;
    if (((x - eyeX) / 23) ** 2 + ((y - eyeY) / 24) ** 2 < 1) return;
    if ((stamps.get(cell)?.strength ?? 0) < strength)
      stamps.set(cell, { cell, glyph, strength });
  }
  for (const stroke of settings[plate.id]) {
    const { points, strength } = stroke;
    if (stroke.glyph) {
      stamp(points[0][0], points[0][1], stroke.glyph, strength);
      continue;
    }
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i];
      const vx = bx - ax,
        vy = by - ay;
      const steps = Math.max(
        1,
        Math.ceil(
          1.3 * Math.max(Math.abs(vx / grid.dx), Math.abs(vy / grid.dy)),
        ),
      );
      const glyph =
        Math.abs(vy) < Math.abs(vx) * 0.36
          ? "-"
          : Math.abs(vx) < Math.abs(vy) * 0.36
            ? "|"
            : vx * vy > 0
              ? "\\"
              : "/";
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const along = (i - 1 + t) / (points.length - 1);
        const taper = 0.77 + 0.23 * Math.sin(Math.PI * along);
        stamp(ax + vx * t, ay + vy * t, glyph, strength * taper);
      }
    }
  }
  const marks = [...stamps.values()];
  if (layouts.size >= 48) layouts.delete(layouts.keys().next().value!);
  layouts.set(key, marks);
  return marks;
}

export function printMarbleGround(scene: Scene, plate: MythPlate) {
  const { grid } = scene;
  const ink = mix(scene.colors[2], scene.colors[4], 0.46);
  const paperRed = plate.paper >> 16,
    paperGreen = (plate.paper >> 8) & 255,
    paperBlue = plate.paper & 255;
  const gapX = Math.round(0.6 / grid.dx),
    gapY = Math.round(0.7 / grid.dy);
  // Judge clearance against the fully lit subject at this pose before adding any marks.
  const clear = placeCuts(grid, plate).filter(({ cell }) => {
    const col = cell % grid.cols,
      row = Math.floor(cell / grid.cols);
    for (
      let y = Math.max(0, row - gapY);
      y <= Math.min(grid.rows - 1, row + gapY);
      y++
    ) {
      for (
        let x = Math.max(0, col - gapX);
        x <= Math.min(grid.cols - 1, col + gapX);
        x++
      ) {
        const k = (y * grid.cols + x) * 4;
        if (!grid.data[k + 3]) continue;
        const char = String.fromCharCode(grid.data[k + 3]);
        if (
          !".,-:~;!=+rc".includes(char) ||
          Math.max(
            grid.data[k] - paperRed,
            grid.data[k + 1] - paperGreen,
            grid.data[k + 2] - paperBlue,
          ) > 28
        )
          return false;
      }
    }
    return true;
  });
  const placed: number[] = [];
  for (const { cell, glyph, strength } of clear) {
    grid.cell(
      cell % grid.cols,
      Math.floor(cell / grid.cols),
      glyph,
      mix(plate.paper, ink, strength),
    );
    placed.push(cell);
  }
  return placed;
}

export function developMarbleGround(
  scene: Scene,
  cells: number[],
  source: Uint8Array,
  paper: number,
  clock: number,
) {
  const stage = clamp((clock - 2.7) / 2.6);
  const opacity = stage * stage * (3 - 2 * stage);
  for (const cell of cells) {
    const k = cell * 4;
    if (!opacity) {
      scene.grid.data.fill(0, k, k + 4);
      continue;
    }
    const ink = (source[k] << 16) | (source[k + 1] << 8) | source[k + 2];
    scene.grid.cell(
      cell % scene.grid.cols,
      Math.floor(cell / scene.grid.cols),
      String.fromCharCode(source[k + 3]),
      mix(paper, ink, opacity),
    );
  }
}
