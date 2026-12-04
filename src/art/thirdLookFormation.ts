type Path = (u: number, v: number) => number;
export interface Engraving {
  contour: Path;
  hatch: Path;
}

// Positions are measured on the visible page so the pencil crosses the entire
// composition even when the code panel changes its proportions.
export const thirdLookFormation: Partial<Record<string, Engraving>> = {
  farSide: {
    contour: (u, v) =>
      0.17 +
      0.5 * Math.abs(v - 0.55 + (u - 0.5) * 0.13) +
      0.25 * (1 - Math.abs(2 * u - 1)),
    hatch: (u, v) => 102 * Math.hypot(u - 0.51, (v - 0.54) * 1.6),
  },
  towerClear: {
    contour: (u, v) => 0.48 * Math.abs(u - 0.37) + 0.51 * (1 - v),
    hatch: (u, v) =>
      v < 0.72 ? 86 * (u + 0.22 * v) : 90 * v + 3 * Math.sin(11 * u),
  },
  trojanHorse: {
    contour: (u, v) => 0.75 * Math.abs(0.84 - v) + 0.18 * Math.abs(u - 0.46),
    hatch: (u, v) => 85 * v + 8 * Math.cos(5 * u + v),
  },
  oculus: {
    contour: (u, v) => 0.74 * v + 0.25 * Math.abs(u - 0.47),
    hatch: (u, v) =>
      v < 0.56 ? 84 * Math.hypot(u - 0.45, (v - 0.16) * 1.45) : 82 * v + 6 * u,
  },
  firstFerry: {
    contour: (u, v) => 0.25 * u + Math.abs(v - 0.72 + u * 0.16),
    hatch: (u, v) => 107 * v + 3 * Math.sin(u * 8),
  },
  sharedShelter: {
    contour: (u, v) => 0.7 * (1 - v) + 0.4 * Math.abs(u - 0.48),
    hatch: (u, v) =>
      v < 0.43 ? 80 * Math.hypot(u - 0.5, (v - 0.39) * 1.6) : 82 * u + 11 * v,
  },
  summitCairn: {
    contour: (u, v) =>
      Math.min(0.78, Math.abs(v - 0.4 - 0.09 * Math.cos(u * 5))) + 0.21 * u,
    hatch: (u, v) => v * 78 - 13 * u + 4 * Math.sin(u * 9),
  },
  birthdayWish: {
    contour: (u, v) => 0.76 * (1 - v) + 0.28 * Math.abs(u - 0.5),
    hatch: (u, v) => v * 111 + 3 * Math.sin(u * 6),
  },
  bronzeNoon: {
    contour: (u, v) => 0.67 * v + 0.31 * Math.abs(u - 0.48),
    hatch: (u, v) => 91 * v - 21 * (u - 0.5) ** 2,
  },
  curtainCall: {
    contour: (u, v) => 0.56 * (1 - v) + 0.33 * (1 - Math.abs(2 * u - 1)),
    hatch: (u, v) =>
      v < 0.72 ? 98 * u + 4 * Math.cos(5 * v) : 84 * v + 12 * u,
  },
  keepsake: {
    contour: (u, v) => 0.95 * Math.abs(u - 0.5) + 0.25 * Math.abs(v - 0.68),
    hatch: (u, v) => 96 * (v + 0.16 * Math.abs(2 * u - 1)),
  },
  velodrome: {
    contour: (u, v) => 0.15 * u + 0.93 * Math.abs(v - 0.81 + 0.41 * u),
    hatch: (u, v) => 90 * (v + 0.42 * u) + 2 * Math.cos(u * 5),
  },
};
