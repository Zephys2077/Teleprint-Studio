import { clamp, hash, light, mix, type Scene } from "../grid";
import { incise, type Point } from "./engraving";

export type Surface =
  | "linen"
  | "wood"
  | "glaze"
  | "fur"
  | "snow"
  | "skin"
  | "cloth";
type Matrix = readonly [number, number, number, number, number, number];
const paths = new Map<string, Point[][]>();

function contours(drawing: string) {
  const cached = paths.get(drawing);
  if (cached) return cached;
  const tokens = drawing.match(/[MLQCZ]|-?[\d.]+/g) ?? [];
  const result: Point[][] = [];
  let points: Point[] = [],
    index = 0;
  const point = (): Point => [Number(tokens[index++]), Number(tokens[index++])];
  while (index < tokens.length) {
    const command = tokens[index++];
    if (command === "M") {
      points = [point()];
      result.push(points);
    } else if (command === "L") {
      points.push(point());
    } else if (command === "Z") {
      points.push(points[0]);
    } else if (command === "Q" || command === "C") {
      const a = points[points.length - 1],
        b = point(),
        c = point();
      const d = command === "C" ? point() : undefined;
      for (let n = 1; n <= 10; n++) {
        const t = n / 10,
          u = 1 - t;
        points.push(
          d
            ? [
                u * u * u * a[0] +
                  3 * u * u * t * b[0] +
                  3 * u * t * t * c[0] +
                  t * t * t * d[0],
                u * u * u * a[1] +
                  3 * u * u * t * b[1] +
                  3 * u * t * t * c[1] +
                  t * t * t * d[1],
              ]
            : [
                u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
                u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
              ],
        );
      }
    } else {
      throw new Error("Unrecognised figure contour");
    }
  }
  paths.set(drawing, result);
  return result;
}

const hatching: Record<Surface, string> = {
  linen: ".:;i+ttxHH",
  wood: ":;i/txznO@",
  glaze: ".:iooucOH@",
  fur: ":;i/rvxn%#",
  snow: ".,-~:=ivox",
  skin: ":;icooxuO@",
  cloth: ":;i/vtnx%#",
};

// The pose transform acts on the contour and its hatching together.
export class FigurePress {
  constructor(
    readonly scene: Scene,
    private readonly matrix: Matrix,
  ) {}

  static frame(
    s: Scene,
    keepWidth: number,
    keepHeight: number,
    cx: number,
    cy: number,
  ) {
    const g = s.grid,
      w = g.cols * g.dx,
      h = g.rows * g.dy;
    const k = Math.min(w / keepWidth, h / keepHeight);
    return new FigurePress(s, [
      k,
      0,
      0,
      k,
      g.left + w / 2 - cx * k,
      g.top + h / 2 - cy * k,
    ]);
  }

  point(x: number, y: number): Point {
    const [a, b, c, d, e, f] = this.matrix;
    return [a * x + c * y + e, b * x + d * y + f];
  }

  local(x: number, y: number): Point {
    const [a, b, c, d, e, f] = this.matrix;
    const det = a * d - b * c;
    return [
      (d * (x - e) - c * (y - f)) / det,
      (a * (y - f) - b * (x - e)) / det,
    ];
  }

  bounds() {
    const g = this.scene.grid;
    const [left, top] = this.local(g.left, g.top);
    const [right, bottom] = this.local(
      g.left + g.cols * g.dx,
      g.top + g.rows * g.dy,
    );
    return { left, top, right, bottom };
  }

  pose(x = 0, y = 0, angle = 0, pivotX = 0, pivotY = 0, sx = 1, sy = sx) {
    const co = Math.cos(angle),
      si = Math.sin(angle);
    const [a, b, c, d] = this.matrix;
    const na = (a * co + c * si) * sx,
      nb = (b * co + d * si) * sx;
    const nc = (c * co - a * si) * sy,
      nd = (d * co - b * si) * sy;
    const [px, py] = this.point(x + pivotX, y + pivotY);
    return new FigurePress(this.scene, [
      na,
      nb,
      nc,
      nd,
      px - na * pivotX - nc * pivotY,
      py - nb * pivotX - nd * pivotY,
    ]);
  }

  ink(slot: number, intensity = 1) {
    return light(this.scene.colors[slot], intensity);
  }
  blend(a: number, b: number, t: number, intensity = 1) {
    return light(mix(this.scene.colors[a], this.scene.colors[b], t), intensity);
  }

  polygon(
    points: readonly Point[],
    pigment: number,
    material: Surface = "cloth",
    relief = 0.55,
  ) {
    const g = this.scene.grid;
    const mapped = points.map(([x, y]) => this.point(x, y));
    const [a, b, c, d, e, f] = this.matrix,
      det = a * d - b * c;
    const xx = d / det,
      xy = -c / det,
      yx = -b / det,
      yy = a / det;
    const ramp = hatching[material];
    const shades = Array.from({ length: 16 }, (_, k) =>
      light(pigment, 0.66 + k * 0.036),
    );
    g.polygon(mapped, (x, y, i, j) => {
      const u = xx * (x - e) + xy * (y - f),
        v = yx * (x - e) + yy * (y - f);
      const grain = hash(Math.floor(u / 5), Math.floor(v / 6), this.scene.seed);
      let wave: number;
      switch (material) {
        case "wood":
          wave = Math.sin(
            u * 0.13 + 1.9 * Math.sin(v * 0.031) + 0.7 * Math.sin(v * 0.091),
          );
          break;
        case "fur":
          wave =
            0.27 * Math.sin(v * 0.1 + u * 0.054) +
            0.39 * Math.sin(v * 0.027 - u * 0.008) +
            0.24 * Math.cos(u * 0.044 + v * 0.016);
          break;
        case "linen":
          wave = Math.cos(u * 0.31) * 0.54 + Math.sin(v * 0.29) * 0.42;
          break;
        case "snow":
          wave =
            0.2 * Math.sin(v * 0.023 + u * 0.006) +
            0.23 * Math.cos(v * 0.017 - u * 0.011);
          break;
        case "glaze":
          wave = Math.sin(u * 0.038 + v * 0.007);
          break;
        case "skin":
          wave =
            0.37 * Math.cos(u * 0.033 + v * 0.016) + 0.17 * Math.sin(v * 0.055);
          break;
        default:
          wave = Math.sin(u * 0.1 + 0.85 * Math.sin(v * 0.033));
      }
      const tone = clamp(relief + 0.21 * wave + 0.21 * (grain - 0.5));
      g.cell(
        i,
        j,
        ramp[Math.min(ramp.length - 1, Math.floor(tone * ramp.length))],
        shades[Math.round(tone * 15)],
      );
    });
  }

  path(
    drawing: string,
    pigment: number,
    surface: Surface = "cloth",
    relief = 0.57,
  ) {
    for (const contour of contours(drawing))
      this.polygon(contour, pigment, surface, relief);
  }

  stroke(points: readonly Point[], pigment: number) {
    incise(
      this.scene,
      points.map(([x, y]) => this.point(x, y)),
      pigment,
    );
  }

  trace(drawing: string, pigment: number) {
    for (const contour of contours(drawing)) this.stroke(contour, pigment);
  }

  oval(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    pigment: number,
    surface: Surface = "glaze",
    relief = 0.6,
  ) {
    const rim: Point[] = [];
    for (let n = 0; n < 36; n++) {
      const a = (n * Math.PI) / 18;
      rim.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    this.polygon(rim, pigment, surface, relief);
  }

  fleck(x: number, y: number, glyph: string, pigment: number) {
    const [xx, yy] = this.point(x, y);
    this.scene.grid.point(xx, yy, glyph, pigment);
  }
}
