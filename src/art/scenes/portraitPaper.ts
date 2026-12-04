import { clamp, hash, light, mix, rgb, TAU, type Scene } from "../grid";
import type { Point } from "./engraving";

export type InkPath = readonly [
  path: string,
  fill: number,
  stroke?: number,
  width?: number,
];
type Layer = readonly InkPath[];
type Pose = {
  x?: number;
  y?: number;
  pivotX?: number;
  pivotY?: number;
  degrees?: number;
  scaleX?: number;
  scaleY?: number;
  shade?: number;
};
type Stamp = {
  x: number;
  y: number;
  w: number;
  h: number;
  pixels: Uint8Array;
  inks: number[];
};

const atlasScale = 0.7;
const stamps = new WeakMap<Layer, Stamp>();
const ramp = " .,:;-~+=ixvzoaOS8%#@";

function flatten(path: string): Point[] {
  const values = path.match(/[MLCQZ]|-?[\d.]+/g) ?? [];
  const points: Point[] = [];
  let i = 0;
  const pair = (): Point => [+values[i++], +values[i++]];
  while (i < values.length) {
    const command = values[i++];
    if (command === "M" || command === "L") points.push(pair());
    else if (command === "Z") points.push(points[0]);
    else {
      const a = points[points.length - 1],
        b = pair(),
        c = pair();
      const d = command === "C" ? pair() : undefined;
      const span =
        Math.hypot(b[0] - a[0], b[1] - a[1]) +
        Math.hypot(c[0] - b[0], c[1] - b[1]) +
        (d ? Math.hypot(d[0] - c[0], d[1] - c[1]) : 0);
      const count = Math.max(3, Math.min(28, Math.ceil(span / 9)));
      for (let j = 1; j <= count; j++) {
        const t = j / count,
          u = 1 - t;
        points.push(
          d
            ? [
                u ** 3 * a[0] +
                  3 * u * u * t * b[0] +
                  3 * u * t * t * c[0] +
                  t ** 3 * d[0],
                u ** 3 * a[1] +
                  3 * u * u * t * b[1] +
                  3 * u * t * t * c[1] +
                  t ** 3 * d[1],
              ]
            : [
                u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
                u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
              ],
        );
      }
    }
  }
  return points;
}

// Each articulated part keeps its own little indexed plate. Rotating a wrist
// or a hat samples the original curves instead of re-quantizing a prior frame.
function engrave(layer: Layer): Stamp {
  const cached = stamps.get(layer);
  if (cached) return cached;
  const shapes = layer.map(([path, fill, stroke = 0, width = 3]) => ({
    points: flatten(path),
    fill,
    stroke,
    width,
  }));
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const { points, width } of shapes)
    for (const [x, y] of points) {
      left = Math.min(left, x - width);
      right = Math.max(right, x + width);
      top = Math.min(top, y - width);
      bottom = Math.max(bottom, y + width);
    }
  left = Math.floor(left);
  top = Math.floor(top);
  const w = Math.ceil((right - left) * atlasScale) + 2,
    h = Math.ceil((bottom - top) * atlasScale) + 2;
  const pixels = new Uint8Array(w * h),
    inks = [0];
  const slot = (value: number) => {
    if (!inks.includes(value)) inks.push(value);
    return inks.indexOf(value);
  };
  for (const shape of shapes) {
    const ring = shape.points.map(
      ([x, y]) => [(x - left) * atlasScale, (y - top) * atlasScale] as Point,
    );
    const ymin = Math.max(0, Math.floor(Math.min(...ring.map((p) => p[1]))));
    const ymax = Math.min(h, Math.ceil(Math.max(...ring.map((p) => p[1]))));
    if (shape.fill) {
      const fill = slot(shape.fill),
        xs: number[] = [];
      for (let row = ymin; row < ymax; row++) {
        const y = row + 0.5;
        xs.length = 0;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const a = ring[j],
            b = ring[i];
          if (a[1] > y !== b[1] > y)
            xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2)
          pixels.fill(
            fill,
            row * w + Math.ceil(xs[k] - 0.5),
            row * w + Math.ceil(xs[k + 1] - 0.5),
          );
      }
    }
    if (shape.stroke) {
      const ink = slot(shape.stroke),
        radius = Math.max(0.55, (shape.width * atlasScale) / 2);
      for (let i = 1; i < ring.length; i++) {
        const [x, y] = ring[i - 1],
          dx = ring[i][0] - x,
          dy = ring[i][1] - y;
        const count = Math.max(
          1,
          Math.ceil(Math.hypot(dx, dy) / (radius * 0.6 + 0.42)),
        );
        for (let k = 0; k <= count; k++) {
          const cx = x + (dx * k) / count,
            cy = y + (dy * k) / count;
          for (
            let row = Math.max(0, Math.ceil(cy - radius - 0.5));
            row < Math.min(h, Math.ceil(cy + radius - 0.5));
            row++
          ) {
            const reach = Math.sqrt(
              Math.max(0, radius * radius - (row + 0.5 - cy) ** 2),
            );
            pixels.fill(
              ink,
              row * w + Math.max(0, Math.ceil(cx - reach - 0.5)),
              row * w + Math.min(w, Math.ceil(cx + reach - 0.5)),
            );
          }
        }
      }
    }
  }
  const stamp = { x: left, y: top, w, h, pixels, inks };
  stamps.set(layer, stamp);
  return stamp;
}

const lum = (ink: number) =>
  0.25 * (ink >> 16) + 0.61 * ((ink >> 8) & 255) + 0.14 * (ink & 255);
const tonal = (c: number) =>
  [c >> 16, (c >> 8) & 255, c & 255].map((v) => v / (lum(c) + 26));
export const ease = (a: number, b: number, t: number) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const between = (
  t: number,
  a: number,
  b: number,
  c: number,
  d: number,
) => ease(a, b, t) * (1 - ease(c, d, t));

const portraitFrames: Partial<Record<string, readonly [number, number]>> = {
  openLantern: [795, 431],
  rainkeeper: [848, 480],
  tideStair: [684, 500],
  herOwnHat: [847, 501],
};

export function portraitView(scene: Scene) {
  const layout = portraitFrames[scene.id];
  if (!layout) return;
  const [narrow, center] = layout,
    { cols, rows, dx, dy } = scene.grid;
  const aspect = (cols * dx) / (rows * dy);
  const compact = clamp((1.57 - aspect) / 0.91);
  const width = Math.max(1000 + (narrow - 1000) * compact, aspect * 570);
  const height = width / aspect;
  return {
    compact,
    width,
    height,
    left: 500 + (center - 500) * compact - width / 2,
    top: 280 - height / 2,
  };
}

export class PortraitPaper {
  readonly t: number;
  readonly compact: number;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  private readonly unit: number;
  private readonly vunit: number;
  private readonly w: number;
  private readonly h: number;
  private readonly wash: Uint32Array;
  private readonly paintbox = new Map<number, number>();
  private readonly baseTone: number[][];
  constructor(
    readonly scene: Scene,
    private readonly base: readonly number[],
  ) {
    const g = scene.grid,
      view = portraitView(scene);
    if (!view) throw new Error("This scene has no portrait framing.");
    this.compact = view.compact;
    this.left = view.left;
    this.right = this.left + view.width;
    this.top = view.top;
    this.bottom = this.top + view.height;
    this.w = g.cols * 2;
    this.h = g.rows * 2;
    this.unit = view.width / this.w;
    this.vunit = view.height / this.h;
    this.wash = new Uint32Array(this.w * this.h);
    this.baseTone = base.map(tonal);
    this.t = ((scene.time % 20) + 20) % 20;
  }

  ink(original: number) {
    const cached = this.paintbox.get(original);
    if (cached !== undefined) return cached;
    const value = lum(original),
      channels = tonal(original);
    let best = 0,
      distance = Infinity;
    for (let i = 0; i < this.base.length; i++) {
      const a = this.baseTone[i];
      const d =
        (channels[0] - a[0]) ** 2 +
        (channels[1] - a[1]) ** 2 +
        (channels[2] - a[2]) ** 2 +
        0.2 * ((lum(this.base[i]) - value) / 200) ** 2;
      if (d < distance) {
        distance = d;
        best = i;
      }
    }
    const ref = this.base[best],
      target = this.scene.colors[best];
    const coefficient = Math.min(1.4, (value + 24) / (lum(ref) + 24));
    const channel = (shift: number) =>
      ((original >> shift) & 255) +
      coefficient * (((target >> shift) & 255) - ((ref >> shift) & 255));
    const ink = rgb(channel(16), channel(8), channel(0));
    this.paintbox.set(original, ink);
    return ink;
  }

  paint(layer: Layer, pose: Pose = {}) {
    const src = engrave(layer);
    const px = pose.pivotX ?? 0,
      py = pose.pivotY ?? 0,
      sx = pose.scaleX ?? 1,
      sy = pose.scaleY ?? 1;
    if (Math.abs(sx) < 0.008 || Math.abs(sy) < 0.008 || pose.shade === 0)
      return;
    const r = ((pose.degrees ?? 0) * Math.PI) / 180,
      co = Math.cos(r),
      si = Math.sin(r);
    const tx = px + (pose.x ?? 0),
      ty = py + (pose.y ?? 0);
    const cx = src.x + src.w / atlasScale / 2,
      cy = src.y + src.h / atlasScale / 2;
    const xm = tx + (cx - px) * sx * co - (cy - py) * sy * si;
    const ym = ty + (cx - px) * sx * si + (cy - py) * sy * co;
    const wx =
      (Math.abs(co * sx) * src.w + Math.abs(si * sy) * src.h) / atlasScale / 2;
    const hy =
      (Math.abs(si * sx) * src.w + Math.abs(co * sy) * src.h) / atlasScale / 2;
    const x0 = Math.max(0, Math.floor((xm - wx - this.left) / this.unit)),
      x1 = Math.min(this.w, Math.ceil((xm + wx - this.left) / this.unit));
    const y0 = Math.max(0, Math.floor((ym - hy - this.top) / this.vunit)),
      y1 = Math.min(this.h, Math.ceil((ym + hy - this.top) / this.vunit));
    const kx = (this.unit * co * atlasScale) / sx,
      ky = (-this.unit * si * atlasScale) / sy;
    const shades = src.inks.map((v) => light(this.ink(v), pose.shade ?? 1));
    const dx = this.left + (x0 + 0.5) * this.unit - tx;
    for (let iy = y0; iy < y1; iy++) {
      const dy = this.top + (iy + 0.5) * this.vunit - ty;
      let x = (px - src.x + (dx * co + dy * si) / sx) * atlasScale;
      let y = (py - src.y + (-dx * si + dy * co) / sy) * atlasScale;
      let idx = iy * this.w + x0;
      for (let ix = x0; ix < x1; ix++, idx++, x += kx, y += ky) {
        if (x < 0 || x >= src.w || y < 0 || y >= src.h) continue;
        const value = src.pixels[(y | 0) * src.w + (x | 0)];
        if (value) this.wash[idx] = shades[value] || 1;
      }
    }
  }

  dot(x: number, y: number, rx: number, ry: number, ink: number) {
    const x0 = Math.max(0, Math.floor((x - rx - this.left) / this.unit)),
      x1 = Math.min(this.w, Math.ceil((x + rx - this.left) / this.unit));
    const y0 = Math.max(0, Math.floor((y - ry - this.top) / this.vunit)),
      y1 = Math.min(this.h, Math.ceil((y + ry - this.top) / this.vunit));
    for (let j = y0; j < y1; j++) {
      const yy = (this.top + (j + 0.5) * this.vunit - y) / ry;
      for (let i = x0; i < x1; i++) {
        const xx = (this.left + (i + 0.5) * this.unit - x) / rx;
        if (xx * xx + yy * yy < 1) this.wash[j * this.w + i] = ink || 1;
      }
    }
  }

  line(
    x: number,
    y: number,
    xx: number,
    yy: number,
    width: number,
    ink: number,
  ) {
    const count = Math.max(
      1,
      Math.ceil(Math.hypot(xx - x, yy - y) / Math.max(0.7, width * 0.6)),
    );
    for (let k = 0; k <= count; k++)
      this.dot(
        x + ((xx - x) * k) / count,
        y + ((yy - y) * k) / count,
        width,
        width,
        ink,
      );
  }

  night(upper: number, lower: number) {
    const seed = this.scene.seed;
    for (
      let i = 0;
      i <
      Math.min(
        230,
        Math.ceil(
          ((this.right - this.left) * (this.bottom - this.top)) / 10500,
        ),
      );
      i++
    ) {
      const x = this.left + hash(i, 19, seed) * (this.right - this.left);
      const y = this.top + hash(i, 21, seed) * (this.bottom - this.top);
      const pulse = 0.55 + 0.2 * Math.sin((TAU * this.t) / 20 + i);
      const r = 1.1 + 2.9 * hash(i, 24, seed);
      this.dot(
        x,
        y,
        r,
        r,
        light(this.scene.colors[y < 270 ? upper : lower], pulse),
      );
    }
  }

  hems() {
    if (this.bottom < 577) return;
    const begin = 482,
      end = 553,
      span = this.bottom - begin;
    // Project the original drapery below the seated figures into the longer crop.
    // Walking upward through the buffer leaves every source row intact until sampled.
    for (let j = this.h - 1; j >= 0; j--) {
      const y = this.top + (j + 0.5) * this.vunit;
      if (y < begin) break;
      const u = (y - begin) / span;
      const from =
        begin +
        (end - begin) *
          (1 - Math.pow(1 - u, Math.min(8, span / (end - begin))));
      const source = Math.min(j, Math.floor((from - this.top) / this.vunit));
      const fade = 1 - 0.53 * ease(0, 1, u),
        spread = ease(0, 1, u) * 0.085;
      for (let i = 0; i < this.w; i++) {
        const ix = Math.round((i - this.w * 0.5) / (1 + spread) + this.w * 0.5);
        const ink = this.wash[source * this.w + ix];
        if (ink) this.wash[j * this.w + i] = light(ink, fade);
      }
    }
  }

  horizon(near: number, far: number, sea: boolean = false, shift = 0) {
    const base = this.ink(near),
      bank = this.ink(far);
    const shades = Array.from({ length: 32 }, (_, n) =>
      mix(bank, base, 0.32 + (0.56 * n) / 31),
    );
    for (let i = 0; i < this.w; i++) {
      const x = this.left + (i + 0.5) * this.unit;
      const high =
        (sea ? 280 : 366) +
        shift +
        24 * Math.sin(0.004 * x) +
        11 * Math.cos(0.011 * x + 0.4);
      const start = Math.max(
        0,
        Math.ceil((high - this.top) / this.vunit - 0.5),
      );
      let shade = ((this.top + (start + 0.5) * this.vunit - high) * 31) / 230;
      for (let j = start; j < this.h; j++, shade += (this.vunit * 31) / 230)
        this.wash[j * this.w + i] = shades[Math.min(31, shade | 0)];
    }
  }

  finish() {
    const g = this.scene.grid,
      w = this.w,
      a = this.wash;
    for (let j = 0; j < g.rows; j++)
      for (let i = 0; i < g.cols; i++) {
        const k = j * 2 * w + i * 2;
        const aa = a[k],
          bb = a[k + 1],
          cc = a[k + w],
          dd = a[k + w + 1];
        if (!(aa || bb || cc || dd)) continue;
        const ink = mix(mix(aa, bb, 0.5), mix(cc, dd, 0.5), 0.5);
        const val = lum(ink),
          grain = hash(i >> 1, j >> 1, this.scene.seed);
        const tone = clamp((val - 9) / 205);
        let glyph =
          ramp[
            Math.min(
              ramp.length - 1,
              Math.floor(tone ** 0.68 * (ramp.length - 1) + grain * 0.72),
            )
          ];
        if (val > 34 && val < 170) {
          const gx = lum(bb) + lum(dd) - lum(aa) - lum(cc),
            gy = lum(cc) + lum(dd) - lum(aa) - lum(bb);
          if (Math.abs(gx) + Math.abs(gy) > 75)
            glyph =
              Math.abs(gy) > Math.abs(gx) * 2
                ? "-"
                : Math.abs(gx) > Math.abs(gy) * 2
                  ? "|"
                  : gx * gy > 0
                    ? "/"
                    : "\\";
        }
        g.cell(i, j, glyph, light(ink, 1.2));
      }
  }
}
