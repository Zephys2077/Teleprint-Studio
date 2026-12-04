import { clamp, mix, rgb, type Scene } from "./grid";
import { imageDrawing } from "./scenes/image";
import { blankHold, drawingSeconds } from "./timing";
import type { PrintStyle } from "./reveal";

const softEdge: Record<PrintStyle, number> = {
  bloom: 0.37,
  roller: 0.16,
  darkroom: 0.58,
};

function registration(scene: Scene, style: PrintStyle) {
  const { grid } = scene;
  if (style === "roller")
    return (u: number, v: number) =>
      0.04 +
      0.92 * u +
      0.024 * Math.sin(4.2 * v - 0.7) +
      0.005 * Math.sin(17 * v);
  if (style === "darkroom")
    return (u: number, v: number, tone: number) =>
      0.92 * (1 - tone) + 0.08 * (0.62 * v + 0.38 * u);
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const radius = Math.hypot(width, height) / 2;
  const image =
    scene.id === "image" && scene.motionVersion !== 1
      ? imageDrawing(scene)
      : undefined;
  return (u: number, v: number) => {
    const distance = image
      ? image.contour(grid.left + u * width, grid.top + v * height)
      : Math.hypot((u - 0.5) * width, (v - 0.5) * height) / radius;
    return (
      distance +
      0.018 * Math.sin(12 * u + 8 * v) +
      0.012 * Math.cos(11 * v - 5 * u)
    );
  };
}

function percentile(bins: Float64Array, amount: number) {
  let mass = 0;
  for (let i = 0; i < bins.length; i++) {
    const weight = bins[i];
    if (weight && mass + weight >= amount)
      return (i + (amount - mass) / weight) / bins.length;
    mass += weight;
  }
  return 1;
}

export function developPrint(scene: Scene, paper: number, style: PrintStyle) {
  const { grid } = scene;
  const progress = clamp(
    ((scene.formationTime ?? scene.time) - blankHold) /
      (drawingSeconds - blankHold),
  );
  if (progress === 1) return;
  const order = registration(scene, style);
  const fields = new Float32Array(grid.cols * grid.rows);
  const bins = new Float64Array(64);
  const air = grid.atmosphere;
  const paperTone =
    0.24 * (paper >> 16) + 0.56 * ((paper >> 8) & 255) + 0.2 * (paper & 255);
  let mass = 0;
  for (let row = 0; row < grid.rows; row++) {
    const v = (row + 0.5) / grid.rows;
    for (let col = 0; col < grid.cols; col++) {
      const u = (col + 0.5) / grid.cols,
        n = row * grid.cols + col,
        k = 4 * n;
      const hasInk = grid.data[k + 3] > 32;
      if (!hasInk && !air) continue;
      const pixels = hasInk ? grid.data : air!.pixels;
      const i = hasInk
        ? k
        : 4 *
          (Math.floor(v * air!.height) * air!.width +
            Math.floor(u * air!.width));
      const tone =
        0.24 * pixels[i] + 0.56 * pixels[i + 1] + 0.2 * pixels[i + 2];
      const at = clamp(order(u, v, tone / 255));
      fields[n] = at;
      const weight = Math.max(0.0001, ((tone - paperTone) / 255) ** 2);
      bins[Math.min(bins.length - 1, Math.floor(at * bins.length))] += weight;
      mass += weight;
    }
  }
  // Register the pass against the printed subject. A small object on a wide
  // sheet takes ink as promptly as a full-bleed image.
  const low = percentile(bins, mass * 0.025);
  const span = Math.max(1 / bins.length, percentile(bins, mass * 0.975) - low);
  const width = softEdge[style];
  function expose(pixels: Uint8Array, i: number, at: number) {
    let start = clamp((at - low) / span);
    if (scene.revealReverse) start = 1 - start;
    const t = clamp((progress - start * (1 - width)) / width);
    if (t >= 1) return;
    let ink = rgb(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (style === "darkroom") {
      const value =
        pixels[i] * 0.24 + pixels[i + 1] * 0.56 + pixels[i + 2] * 0.2;
      const contrast = Math.abs(value - paperTone);
      const exposure =
        value + Math.sqrt(255 * contrast) * 0.55 * (1 - value / 255);
      const silver = rgb(exposure * 1.03, exposure * 1.02, exposure * 0.98);
      const color = clamp((t - 0.26) / 0.74);
      ink = mix(silver, ink, color * color);
    }
    let density = t * t * (3 - 2 * t);
    if (style === "bloom") density = t * (1.65 - 0.65 * t);
    if (style === "darkroom") density = t * (2 - t);
    const print = mix(paper, ink, density);
    pixels[i] = print >> 16;
    pixels[i + 1] = print >> 8;
    pixels[i + 2] = print;
  }
  for (let n = 0; n < fields.length; n++) {
    if (grid.data[n * 4 + 3] > 32) expose(grid.data, n * 4, fields[n]);
  }
  if (!air) return;
  for (let y = 0; y < air.height; y++) {
    const v = (y + 0.5) / air.height;
    for (let x = 0; x < air.width; x++) {
      const u = (x + 0.5) / air.width,
        k = 4 * (y * air.width + x);
      const tone =
        (0.24 * air.pixels[k] +
          0.56 * air.pixels[k + 1] +
          0.2 * air.pixels[k + 2]) /
        255;
      expose(air.pixels, k, order(u, v, tone));
    }
  }
}
