import { clamp, hash, hex, rgb, type Scene } from "../grid";
import { fifthPresets } from "../fifthLook";
import { Ink } from "../plates/fifth/ink";
import { paintings, type PaintingId } from "../plates/fifth/paintings";

import { platePanels } from "../plates/fifth/framing";

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  });
  if (!ctx) throw new Error("A drawing surface could not be created.");
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  return ctx;
}

// Synchronous, shared scratch surfaces. Live previews and exported frames
// finish reading a painted plate before the next scene borrows the surface.
let drawing: CanvasRenderingContext2D | undefined;
let opening: CanvasRenderingContext2D | undefined;
let sample: CanvasRenderingContext2D | undefined;
function impression(
  ctx: CanvasRenderingContext2D,
  key: PaintingId,
  t: number,
  options: Record<string, number>,
) {
  const sx = ctx.canvas.width / 960,
    sy = ctx.canvas.height / 540;
  paintings[key](new Ink(ctx, [sx, 0, 0, sy, 0, 0]), t, options);
}

function compose(
  ctx: CanvasRenderingContext2D,
  plate: HTMLCanvasElement,
  key: PaintingId,
  aspect: number,
) {
  const { width, height } = ctx.canvas;
  const panels = platePanels(key, width, height, aspect);
  if (panels.length > 1) {
    ctx.fillStyle = "#282630";
    ctx.fillRect(0, 0, width, height);
  }
  for (const { source, destination } of panels)
    ctx.drawImage(plate, ...source, ...destination);
}

const originalInks = Object.fromEntries(
  fifthPresets.map((p) => [p.id, p.palettes[0].colors.map(hex)]),
);
const grades = new Map<string, Map<number, number>>();
function colorGrade(scene: Scene) {
  const source = originalInks[scene.id];
  if (!scene.palette && !scene.factoryColors) return undefined;
  const key = scene.id + "/" + scene.colors.join(",");
  let cache = grades.get(key);
  if (!cache) {
    if (grades.size >= 24) grades.delete(grades.keys().next().value!);
    cache = new Map();
    grades.set(key, cache);
  }
  return (r: number, g: number, b: number) => {
    const bin = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const hit = cache.get(bin);
    if (hit !== undefined) return hit;
    // Evaluate the centre of the quantization cell so palette changes and
    // backwards seeks never depend on which frame populated the cache first.
    r = (r & 248) + 4;
    g = (g & 248) + 4;
    b = (b & 248) + 4;
    let sum = 0,
      dr = 0,
      dg = 0,
      db = 0;
    for (let i = 0; i < source.length; i++) {
      const old = source[i],
        next = scene.colors[i],
        rr = old >> 16,
        gg = (old >> 8) & 255,
        bb = old & 255;
      const weight =
        1 / (450 + (rr - r) ** 2 + (gg - g) ** 2 + (bb - b) ** 2) ** 2;
      sum += weight;
      dr += weight * ((next >> 16) - rr);
      dg += weight * (((next >> 8) & 255) - gg);
      db += weight * ((next & 255) - bb);
    }
    const mapped = rgb(r + dr / sum, g + dg / sum, b + db / sum);
    cache.set(bin, mapped);
    return mapped;
  };
}

const marks = " .,:;-~=+ivtoxOX8%#@";
export function renderFifthPlate(
  scene: Scene,
  key: PaintingId,
  pose: number,
  light: number,
  options: Record<string, number> = {},
) {
  const { grid } = scene;
  drawing ??= surface(960, 540);
  impression(drawing, key, clamp(pose), options);
  const reset = clamp(options.resetMix ?? 0);
  if (reset > 0) {
    opening ??= surface(960, 540);
    impression(opening, key, options.resetPose ?? 0.16, options);
    drawing.setTransform(1, 0, 0, 1, 0, 0);
    if (key === "along" && reset < 1) {
      // A passing platform pillar masks the cut between the two train windows.
      const edge = (1 - reset) * 1008 - 24;
      const start = clamp(edge, 0, 960);
      if (start < 960)
        drawing.drawImage(
          opening.canvas,
          start,
          0,
          960 - start,
          540,
          start,
          0,
          960 - start,
          540,
        );
      drawing.fillStyle = "#374c52";
      drawing.fillRect(edge - 9, 0, 18, 540);
      drawing.fillStyle = "#a79479";
      drawing.fillRect(edge + 6, 0, 2, 540);
    } else {
      drawing.globalAlpha = reset;
      drawing.drawImage(opening.canvas, 0, 0);
      drawing.globalAlpha = 1;
    }
  }
  const w = grid.cols * 2,
    h = grid.rows * 2;
  if (!sample) sample = surface(w, h);
  if (sample.canvas.width !== w) sample.canvas.width = w;
  if (sample.canvas.height !== h) sample.canvas.height = h;
  compose(
    sample,
    drawing.canvas,
    key,
    (grid.cols * grid.dx) / (grid.rows * grid.dy),
  );
  const data = sample.getImageData(0, 0, w, h).data;
  const grade = colorGrade(scene);
  const luminance = (p: number) =>
    data[p] * 0.25 + data[p + 1] * 0.6 + data[p + 2] * 0.15;
  const brightness = 0.89 + 0.23 * clamp(light);
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const p = (y * w * 2 + x * 2) * 4,
        a = p + 4,
        b = p + w * 4,
        c = b + 4;
      const l0 = luminance(p),
        l1 = luminance(a),
        l2 = luminance(b),
        l3 = luminance(c);
      const value = (l0 + l1 + l2 + l3) * 0.25;
      const grain = hash(x, y, scene.seed) - 0.5;
      const tone = clamp((value - 23) / 204);
      let glyph = scene.glyphRamp || marks;
      let ch =
        glyph[Math.round(clamp(tone + 0.024 * grain) * (glyph.length - 1))];
      const gx = l1 + l3 - l0 - l2,
        gy = l2 + l3 - l0 - l1;
      if (
        !scene.glyphRamp &&
        Math.abs(gx) + Math.abs(gy) > 54 &&
        tone > 0.09 &&
        tone < 0.85
      ) {
        ch =
          Math.abs(gy) > Math.abs(gx) * 2.1
            ? "-"
            : Math.abs(gx) > Math.abs(gy) * 2.1
              ? "|"
              : gx * gy > 0
                ? "/"
                : "\\";
      }
      let r = (data[p] + data[a] + data[b] + data[c]) >> 2;
      let g = (data[p + 1] + data[a + 1] + data[b + 1] + data[c + 1]) >> 2;
      let blue = (data[p + 2] + data[a + 2] + data[b + 2] + data[c + 2]) >> 2;
      if (grade) {
        const mapped = grade(r, g, blue);
        r = mapped >> 16;
        g = (mapped >> 8) & 255;
        blue = mapped & 255;
      }
      const lift = 13 + tone * 17;
      grid.cell(
        x,
        y,
        ch,
        rgb(
          r * brightness + lift,
          g * brightness + lift,
          blue * brightness + lift,
        ),
      );
    }
  }
}
