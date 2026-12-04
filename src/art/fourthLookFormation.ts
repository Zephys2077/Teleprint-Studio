import type { Engraving } from "./thirdLookFormation";
import { clamp, TAU, type Scene } from "./grid";
import { between, portraitView } from "./scenes/portraitPaper";
import { lanternReach } from "./scenes/openLantern";
import { flaskTilt } from "./scenes/rainkeeper";
import { hatPlacement } from "./scenes/herOwnHat";
import { shore } from "./scenes/tideStair";

type Point = readonly [number, number];

const portraitHatching: Record<string, Engraving["hatch"]> = {
  openLantern: (u, v) => 93 * (u + 0.11 * Math.cos(v * 8)) + 18 * v,
  rainkeeper: (u, v) => 83 * (u - 0.21 * v) + 3 * Math.sin(v * 21),
  tideStair: (u, v) => 88 * v + 4 * Math.sin(u * 11 + v * 6),
  herOwnHat: (u, v) =>
    89 * (u + 0.1 * Math.sin(6 * v)) + (u < 0.5 ? 14 : -14) * v,
};

function rotated(
  x: number,
  y: number,
  cx: number,
  cy: number,
  degrees: number,
): Point {
  const angle = (degrees * Math.PI) / 180,
    co = Math.cos(angle),
    si = Math.sin(angle);
  return [
    cx + (x - cx) * co - (y - cy) * si,
    cy + (x - cx) * si + (y - cy) * co,
  ];
}

function stroke(start: Point, end: Point, delay: number, travel: number) {
  const dx = end[0] - start[0],
    dy = end[1] - start[1];
  const length2 = Math.max(1, dx * dx + dy * dy);
  return (x: number, y: number) => {
    const u = clamp(((x - start[0]) * dx + (y - start[1]) * dy) / length2);
    return (
      delay +
      travel * u +
      Math.hypot(x - start[0] - u * dx, y - start[1] - u * dy) / 590
    );
  };
}

export function fourthPortraitField(scene: Scene, pass: keyof Engraving) {
  const view = portraitView(scene);
  if (!view) return;
  const { left, top, width, height, compact } = view;
  const time = ((scene.time % 20) + 20) % 20;
  let field: (x: number, y: number) => number;
  if (pass === "hatch") {
    const hatch = portraitHatching[scene.id];
    field = (x, y) => hatch(x / 1000, y / 560);
  } else {
    const lines: ReturnType<typeof stroke>[] = [];
    if (scene.id === "openLantern") {
      const tip = lanternReach(time, compact);
      const angle = 0.35 * Math.sin((TAU * time) / 5);
      lines.push(
        stroke(
          rotated(60, 244, 314, 211, angle),
          rotated(458, 212, 314, 211, angle),
          0,
          0.17,
        ),
        stroke([386, 234], [422, 277], 0.13, 0.12),
        stroke(
          [tip.wristX, tip.wristY],
          [tip.fingerX, tip.fingerY],
          0.24,
          0.14,
        ),
      );
    } else if (scene.id === "rainkeeper") {
      const sway = 0.7 * Math.sin((TAU * time) / 5);
      lines.push(
        stroke(
          rotated(225, 226, 227, 214, sway),
          rotated(150, 428, 227, 214, sway),
          0,
          0.22,
        ),
        stroke([303, 259], [338, 284], 0.14, 0.1),
        stroke(
          [518, 264],
          rotated(610, 202, 543, 238, flaskTilt(time)),
          0.26,
          0.12,
        ),
      );
    } else if (scene.id === "tideStair") {
      const { leftX, leftY, rightX, rightY } = shore(view);
      const raw = rotated(
        253,
        206,
        184,
        224,
        25 - 31 * between(time, 2, 5, 15.5, 17.9),
      );
      const scale = 1 + 1.23 * compact;
      const hand: Point = [
        166 + (raw[0] - 166) * scale + 83 * compact,
        300 + (raw[1] - 300) * scale + 143 * compact,
      ];
      lines.push(
        stroke(hand, [leftX, leftY], 0, 0.15),
        stroke([rightX, rightY], [leftX, leftY], 0.13, 0.3),
      );
    } else {
      const hat = hatPlacement(time, scene.value.brimTilt / 100);
      const brim = (x: number, y: number): Point => {
        const [a, b] = rotated(x, y, 711, 245, hat.degrees);
        return [a, b + hat.y];
      };
      const breath = Math.sin((TAU * time) / 5);
      lines.push(
        stroke(
          rotated(298, 290, 251, 420, 0.6 * breath),
          rotated(323, 320, 251, 420, 0.6 * breath),
          0,
          0.11,
        ),
        stroke(
          rotated(675, 323, 716, 441, -0.5 * breath),
          rotated(643, 348, 716, 441, -0.5 * breath),
          0.07,
          0.11,
        ),
        stroke(brim(573, 208), brim(844, 233), 0.18, 0.2),
      );
    }
    field = (x, y) => {
      let first = 1;
      for (const line of lines) first = Math.min(first, line(x, y));
      return first;
    };
  }
  return (_x: number, _y: number, u: number, v: number) =>
    field(left + u * width, top + v * height);
}

// Object studies use sheet coordinates. Portrait hatching follows the physical plate.
export const fourthLookFormation: Partial<Record<string, Engraving>> = {
  inkSwallow: {
    contour: (u, v) => 0.64 * (1 - v) + 0.24 * u,
    hatch: (u, v) => 86 * (v + Math.abs(u - 0.53) * 0.51),
  },
  acornEaves: {
    contour: (u, v) => 0.72 * Math.abs(v - 0.22 - 0.17 * u) + 0.26 * u,
    hatch: (u, v) => 86 * v + 15 * Math.cos((u - 0.5) * 5),
  },
  homeNeedle: {
    contour: (u, v) => Math.abs(v - 0.78 + u * 0.32) * 0.7 + 0.21 * u,
    hatch: (u, v) => 102 * Math.hypot(u - 0.43, (v - 0.56) * 0.78),
  },
  pocketDuet: {
    contour: (u, v) => 0.48 * v + 0.42 * Math.abs(u - 0.5),
    hatch: (u, v) =>
      v < 0.51 ? 87 * v + 4 * Math.sin(9 * u) : 97 * (u - 0.23 * v),
  },
  twoWindows: {
    contour: (u, v) =>
      0.81 * Math.min(Math.abs(u - 0.19), Math.abs(u - 0.81)) + 0.48 * v,
    hatch: (u, v) => (v < 0.7 ? 95 * u + 9 * v : 94 * v),
  },
  glasswing: {
    contour: (u, v) =>
      0.77 * Math.abs(v - 0.1 - 1.05 * Math.abs(u - 0.5)) + 0.19 * v,
    hatch: (u, v) =>
      73 * Math.hypot(1.35 * (u - 0.5), v - 0.57) + 8 * Math.abs(2 * u - 1),
  },
  oneMoreSlice: {
    contour: (u, v) =>
      0.76 * Math.abs(Math.hypot(u - 0.4, v - 0.54) - 0.36) + 0.18 * u,
    hatch: (u, v) => 80 * v + 12 * Math.sin((u - 0.43) * 6),
  },
  borrowedHour: {
    contour: (u, v) => 0.65 * Math.abs(v - 0.64 + 0.43 * u) + 0.19 * (1 - u),
    hatch: (u, v) =>
      u < 0.49 ? 88 * Math.hypot(u - 0.28, v - 0.42) : 87 * (v + 0.33 * u),
  },
};
