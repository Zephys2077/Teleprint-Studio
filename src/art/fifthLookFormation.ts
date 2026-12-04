import type { Point } from "./plates/fifth/palette";
import type { Engraving } from "./thirdLookFormation";

// A stroke can turn a corner or change direction as the pen reaches a wrist,
// a fold or a reflection. Its width is measured on the original drawing.
function trace(...points: Point[]) {
  let length = 0;
  const segments = points.slice(1).map(([endX, endY], i) => {
    const [x, y] = points[i],
      dx = endX - x,
      dy = endY - y,
      distance = Math.hypot(dx, dy),
      start = length;
    length += distance;
    return { x, y, dx, dy, distance, start };
  });
  return (u: number, v: number) => {
    const x = u * 960,
      y = v * 540;
    let first = 1;
    for (const s of segments) {
      const t = Math.max(
        0,
        Math.min(
          1,
          ((x - s.x) * s.dx + (y - s.y) * s.dy) / (s.distance * s.distance),
        ),
      );
      const away = Math.hypot(x - s.x - t * s.dx, y - s.y - t * s.dy);
      first = Math.min(
        first,
        away / 349 + (0.39 * (s.start + t * s.distance)) / length,
      );
    }
    return first;
  };
}
const drawingLeft = trace(
  [315, 371],
  [254, 362],
  [209, 344],
  [195, 215],
  [208, 150],
);
const drawingRight = trace(
  [645, 369],
  [712, 347],
  [750, 307],
  [767, 199],
  [756, 147],
);
const glassToHands = trace(
  [225, 384],
  [220, 107],
  [571, 107],
  [572, 370],
  [475, 321],
);
const seam = trace([511, 386], [468, 404], [388, 429], [276, 449]);
const sleeve = trace(
  [467, 344],
  [420, 343],
  [311, 364],
  [191, 370],
  [110, 304],
);
const patch = trace([803, 27], [743, 198], [675, 380], [556, 369], [508, 293]);
const crease = trace(
  [438, 215],
  [492, 188],
  [536, 232],
  [576, 280],
  [703, 273],
);
const thread = trace(
  [788, 350],
  [748, 395],
  [676, 404],
  [567, 382],
  [497, 357],
  [412, 347],
);
const orange = trace(
  [832, 411],
  [759, 417],
  [679, 427],
  [629, 375],
  [628, 307],
);
const snow = trace([597, 91], [558, 150], [525, 213], [502, 250], [490, 305]);
const water = trace([655, 310], [590, 314], [526, 302], [484, 294], [453, 235]);

export const fifthLookFormation: Record<string, Engraving> = {
  sideB: {
    contour: (u, v) =>
      Math.min(
        1,
        0.89 * Math.hypot((u - 0.275) * 1.15, (v - 0.773) * 1.8) +
          0.12 * Math.abs(u - 0.275),
      ),
    hatch: (u, v) => 110 * Math.hypot(u - 0.275, (v - 0.773) * 2.7),
  },
  twoPortraits: {
    contour: (u, v) => Math.min(drawingLeft(u, v), 0.08 + drawingRight(u, v)),
    hatch: (u, v) => 92 * (v + 0.18 * Math.abs(2 * u - 1)),
  },
  alongside: {
    contour: trace([450, 252], [384, 252], [320, 267], [250, 248], [250, 177]),
    hatch: (u, v) => (v < 0.59 ? 83 * u : 103 * v + 4 * u),
  },
  signalDelay: {
    contour: (u, v) =>
      Math.min(
        glassToHands(u, v),
        0.29 + 0.96 * Math.hypot(u - 0.48, (v - 0.48) * 0.8),
      ),
    hatch: (u, v) => 95 * (v - 0.1 * u),
  },
  blueHem: {
    contour: (u, v) =>
      Math.min(seam(u, v), 0.26 + 1.4 * Math.hypot(u - 0.7, (v - 0.45) * 0.65)),
    hatch: (u, v) => 92 * v + 12 * Math.sin(4 * u + v),
  },
  pearlButton: {
    contour: sleeve,
    hatch: (u, v) => 74 * (u + Math.abs(((v * 4) % 2) - 1) * 0.25),
  },
  sunPatch: {
    contour: patch,
    hatch: (u, v) => 87 * (u + v * 0.31),
  },
  paperHouse: {
    contour: crease,
    hatch: (u, v) => 81 * (u + 0.2 * v),
  },
  blueSpool: {
    contour: thread,
    hatch: (u, v) => 96 * Math.hypot(u - 0.78, (v - 0.61) * 1.3),
  },
  orangeCourt: {
    contour: orange,
    hatch: (u, v) => 82 * (v + 0.1 * Math.sin(5 * u)),
  },
  snowLace: {
    contour: (u, v) =>
      Math.min(snow(u, v), 0.23 + 2 * Math.hypot(u - 0.49, (v - 0.46) * 0.76)),
    hatch: (u, v) => 85 * Math.hypot(u - 0.51, (v - 0.565) * 0.78),
  },
  moonBasin: {
    contour: water,
    hatch: (u, v) => 91 * Math.hypot(u - 0.68, (v - 0.574) * 2.1),
  },
};
