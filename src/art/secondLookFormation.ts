import type { Scene } from "./grid";
import { thirdLookFormation } from "./thirdLookFormation";
import { fourthLookFormation, fourthPortraitField } from "./fourthLookFormation";
import { fifthLookFormation } from "./fifthLookFormation";
import { onPaintedPlate, scenePaintings } from "./plates/fifth/framing";

type StrokeField = (x: number, y: number, u: number, v: number) => number;
const engravings = { ...thirdLookFormation, ...fourthLookFormation, ...fifthLookFormation };

function engravedField(scene: Scene, pass: "contour" | "hatch"): StrokeField | undefined {
  const portrait = fourthPortraitField(scene, pass);
  if (portrait) return portrait;
  const field = engravings[scene.id]?.[pass];
  if (!field) return;
  const id = scenePaintings[scene.id];
  if (!id) return (_x, _y, u, v) => field(u, v);
  const { cols, rows, dx, dy } = scene.grid;
  return onPaintedPlate(id, 2 * cols, 2 * rows, (cols * dx) / (rows * dy), field);
}

export function firstStrokes(scene: Scene): StrokeField {
  const path = engravedField(scene, "contour");
  if (path) return path;
  switch (scene.id) {
    case "waterSteps":
      return (_x, _y, u, v) => 0.78 * v + 0.17 * u + 0.05 * Math.sin(8 * u + 4 * v);
    case "kitchenWaltz":
      return (_x, _y, u, v) => 0.6 * Math.abs(v - 0.83) + Math.min(0.65, 1.7 * Math.abs(u - 0.5));
    case "firstPull":
      return (_x, _y, u, v) => Math.hypot((u - 0.54) * 1.35, (v - 0.32) * 1.04);
    case "meteorOrchard":
      return (_x, _y, u, v) => 0.29 * Math.abs(u - 0.29) + 0.75 * (1 - v);
    case "indigoLoom":
      return (_x, _y, u, v) => v < 0.57
        ? 0.32 * (1 - 2 * Math.abs(u - 0.5)) + 0.25 * v
        : 0.45 + 0.72 * (v - 0.57) + 0.24 * Math.abs(u - 0.5);
    case "starlingFold":
      return (_x, _y, u, v) => v > 0.68 ? 0.24 * u + 0.2 * (1 - v) : 0.28 + 0.5 * u + 0.22 * Math.abs(v - 0.38);
    case "secondCup":
      return (_x, _y, u, v) => 0.79 * (1 - v) + 0.24 * Math.abs(u - 0.65);
    case "duneLace":
      return (_x, _y, u, v) => 0.17 * Math.abs(u - 0.57) + Math.abs(v - 0.2 - 0.56 * Math.abs(u - 0.57));
    case "foxTracks":
      return (_x, _y, u, v) => Math.min(0.27 + 0.48 * u + Math.abs(v - 0.76), 0.13 + 0.68 * Math.abs(v - 0.48) + 0.3 * (1 - u));
    case "rosin":
      return (_x, _y, u, v) => Math.abs(Math.abs(u - 0.5) - 0.19 - 0.04 * Math.cos(8 * v)) + 0.47 * v;
    case "glasshouse":
      return (_x, _y, u, v) => 0.63 * v + 0.29 * Math.abs(u - 0.47) + 0.08 * Math.cos(12 * u);
    case "silkKite":
      return (_x, _y, u, v) => 0.6 * (1 - v) + 0.24 * u + 0.26 * Math.abs(0.94 - v - 0.93 * u);
    default:
      return (_x, _y, u, v) => 0.46 * u + 0.54 * v;
  }
}

export function hatchDirection(scene: Scene): StrokeField {
  const path = engravedField(scene, "hatch");
  if (path) return path;
  switch (scene.id) {
    case "waterSteps":
      return (_x, _y, u, v) => 98 * v + 5 * Math.sin(u * 6 + v * 7);
    case "kitchenWaltz":
    case "rosin":
      return (_x, _y, u, v) => 84 * u + 11 * Math.cos(v * 8) + v * 18;
    case "firstPull":
      return (_x, _y, u, v) => 75 * (u - v * 0.55) + 2 * Math.sin(v * 12);
    case "meteorOrchard":
      return (_x, _y, u, v) => v < 0.55 ? 55 * (v - u * 0.49) : 80 * v + 7 * Math.sin(9 * u);
    case "indigoLoom":
      return (_x, _y, u, v) => v < 0.57 ? u * 156 : 120 * (v + 0.65 * Math.abs(u - 0.5));
    case "starlingFold":
      return (_x, _y, u, v) => 70 * (v - 0.19 * Math.sin(u * 7.1));
    case "secondCup":
      return (_x, _y, u, v) => v < 0.68 ? 85 * v - 5 * Math.cos(9 * u) : 84 * (v + u * 0.14);
    case "duneLace":
      return (_x, _y, u, v) => 87 * v - 28 * Math.cos(5 * u + 1.1 * v);
    case "foxTracks":
      return (_x, _y, u, v) => 72 * v + 21 * u + 3 * Math.sin(10 * u + 4 * v);
    case "glasshouse":
      return (_x, _y, u, v) => 75 * v - (u - 0.48) ** 2 * 80;
    case "silkKite":
      return (_x, _y, u, v) => 85 * (v - u * 0.35) + 2 * Math.sin(10 * u);
    default:
      return (x, y) => x * 0.72 + y * 0.54;
  }
}
