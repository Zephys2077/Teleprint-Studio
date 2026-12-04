import { clamp, light, mark, mix, rgb, type Scene } from "../grid";

interface ImageLevel {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}
interface ImageStudy {
  levels: ImageLevel[];
  middle: number;
  gain: number;
  lift: number;
  inkFloor: number;
}

const cache = new WeakMap<HTMLImageElement, ImageStudy>();
const defaultRamp = " .-,:~;=+rcvJstnoaSXdmO#%W&Q@";
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function percentile(histogram: Float64Array, target: number) {
  let weight = 0;
  for (let bin = 0; bin < histogram.length; bin++) {
    weight += histogram[bin];
    if (weight >= target) return bin / 255;
  }
  return 1;
}

function pixels(image: HTMLImageElement) {
  const saved = cache.get(image);
  if (saved) return saved;
  const scale = Math.min(
    1,
    1600 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const histogram = new Float64Array(256);
  let mass = 0;
  for (let k = 0; k < rgba.length; k += 4) {
    const alpha = rgba[k + 3] / 255;
    const luma = 0.2126 * rgba[k] + 0.7152 * rgba[k + 1] + 0.0722 * rgba[k + 2];
    histogram[Math.round(luma)] += alpha;
    mass += alpha;
    for (let c = 0; c < 3; c++) rgba[k + c] *= alpha;
  }
  let base: ImageLevel = { width: canvas.width, height: canvas.height, rgba };
  const levels = [base];
  while (base.width > 1 || base.height > 1) {
    const width = Math.ceil(base.width / 2),
      height = Math.ceil(base.height / 2);
    const next = new Uint8ClampedArray(width * height * 4);
    for (let j = 0; j < height; j++) {
      const y = j * 2,
        y1 = Math.min(y + 1, base.height - 1);
      for (let i = 0; i < width; i++) {
        const x = i * 2,
          x1 = Math.min(x + 1, base.width - 1);
        const a = (y * base.width + x) * 4,
          b = (y * base.width + x1) * 4;
        const c = (y1 * base.width + x) * 4,
          d = (y1 * base.width + x1) * 4;
        const k = (j * width + i) * 4;
        for (let n = 0; n < 4; n++)
          next[k + n] =
            (base.rgba[a + n] +
              base.rgba[b + n] +
              base.rgba[c + n] +
              base.rgba[d + n]) /
            4;
      }
    }
    base = { width, height, rgba: next };
    levels.push(base);
  }
  const low = percentile(histogram, mass * 0.015);
  const high = percentile(histogram, mass * 0.985);
  const middle = (low + high) / 2;
  const span = high - low;
  const clear = 1 - mass / (canvas.width * canvas.height);
  const study = {
    levels,
    middle,
    gain: 1 + 0.78 * clamp(0.88 / Math.max(span, 0.16) - 1, 0, 2),
    lift:
      (0.5 - middle) *
      (middle < 0.5 ? 0.43 : 0.28) *
      clamp(1 - span) *
      clamp(span / 0.12),
    inkFloor:
      clamp(clear / 0.06) *
      (0.14 + 0.45 * clamp((0.3 - high) / 0.26) * clamp((0.3 - span) / 0.22)),
  };
  cache.set(image, study);
  return study;
}

function sample(level: ImageLevel, u: number, v: number, result: Float32Array) {
  const x = clamp(u * level.width - 0.5, 0, level.width - 1);
  const y = clamp(v * level.height - 0.5, 0, level.height - 1);
  const left = Math.floor(x),
    top = Math.floor(y);
  const right = Math.min(left + 1, level.width - 1),
    bottom = Math.min(top + 1, level.height - 1);
  const a = (top * level.width + left) * 4,
    b = (top * level.width + right) * 4;
  const c = (bottom * level.width + left) * 4,
    d = (bottom * level.width + right) * 4;
  const fx = x - left,
    fy = y - top;
  for (let n = 0; n < 4; n++) {
    const first = level.rgba[a + n] * (1 - fx) + level.rgba[b + n] * fx;
    const last = level.rgba[c + n] * (1 - fx) + level.rgba[d + n] * fx;
    result[n] = first * (1 - fy) + last * fy;
  }
}

export function mapBrightness(
  luma: number,
  contrast: number,
  exposure: number,
) {
  return clamp((luma - 0.5) * (contrast / 60) + 0.5 + (exposure - 50) / 100);
}

function originalInk(
  r: number,
  g: number,
  b: number,
  luma: number,
  tone: number,
  saturation: number,
) {
  const target = 0.68 * Math.sqrt(tone) + 0.32 * tone;
  const scale = Math.min(
    target / Math.max(luma, 0.0001),
    255 / Math.max(r, g, b, 1),
  );
  const pigment = rgb(r * scale, g * scale, b * scale);
  const lifted = luma * scale;
  return mix(
    pigment,
    0xffffff,
    ((1 - 0.97 * Math.sqrt(saturation)) * (target - lifted)) /
      Math.max(0.0001, 1 - lifted),
  );
}

function imageFrame(s: Scene, image: HTMLImageElement) {
  const { grid } = s;
  const frameWidth = grid.cols * grid.dx;
  const frameHeight = grid.rows * grid.dy;
  const ratio = image.naturalWidth / image.naturalHeight;
  const fittedWidth =
    Math.min(frameWidth, frameHeight * ratio) * (s.value.zoom / 100);
  const width = Math.max(grid.dx, fittedWidth);
  const height = Math.max(grid.dy, fittedWidth / ratio);
  const drift = s.value.drift / 100;
  const travelX = Math.min(
    Math.abs(frameWidth - width) / 2,
    frameWidth * 0.018,
  );
  const travelY = Math.min(
    Math.abs(frameHeight - height) / 2,
    frameHeight * 0.018,
  );
  let cx =
    grid.left + frameWidth / 2 + travelX * drift * Math.sin(s.time * 0.36);
  let cy =
    grid.top + frameHeight / 2 + travelY * drift * Math.sin(s.time * 0.29);
  if (width === grid.dx)
    cx = grid.left + (Math.floor((cx - grid.left) / grid.dx) + 0.5) * grid.dx;
  if (height === grid.dy)
    cy = grid.top + (Math.floor((cy - grid.top) / grid.dy) + 0.5) * grid.dy;
  const left = cx - width / 2;
  const top = cy - height / 2;
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
  };
}

export function imageSurround(s: Scene) {
  if (!s.image?.complete || !s.image.naturalWidth) return;
  const frame = imageFrame(s, s.image);
  const { grid } = s;
  const frameWidth = grid.cols * grid.dx;
  const frameHeight = grid.rows * grid.dy;
  if (
    frame.width >= frameWidth - grid.dx &&
    frame.height >= frameHeight - grid.dy
  )
    return;
  let pigment = mix(s.colors[1], s.colors[3], 0.48);
  const average = pixels(s.image)?.levels.at(-1)?.rgba;
  if (s.palette === 0 && average && average[3] > 20) {
    const gain = 255 / average[3];
    pigment = mix(pigment, rgb(average[0] * gain, average[1] * gain, average[2] * gain), 0.54);
  }
  const rim = light(mix(pigment, s.colors[4], 0.32), 0.71);
  const tide = 0.65 * Math.sin(s.time * 0.25 + s.seed);
  grid.each((x, y, col, row) => {
    const dx = Math.max(frame.left - x, x - frame.right, 0);
    const dy = Math.max(frame.top - y, y - frame.bottom, 0);
    const vertical = dx > dy, gap = vertical ? dx : dy;
    const unit = vertical ? grid.dx : grid.dy;
    if (gap < 1.6 * unit) return;
    if (gap < 2.55 * unit) {
      grid.cell(col, row, vertical ? "|" : "-", rim);
      return;
    }
    const along = vertical ? y - grid.top : x - grid.left;
    const ripple = 1.9 * Math.sin(along * 0.13 + gap * 0.17 + tide) +
      1.2 * Math.cos(along * 0.061 - gap * 0.18);
    const vein = (gap + ripple) / 6.8;
    const distance = Math.abs(vein - Math.round(vein));
    if (gap < 5 * unit || distance > 0.16) return;
    const ink = 0.30 + 0.26 * (1 - distance / 0.16) + 0.09 * Math.cos(along * 0.085 + tide);
    grid.cell(col, row, distance > 0.11 ? "." : vertical ? ":" : "~", light(pigment, ink));
  });
}

export function renderImage(s: Scene) {
  if (!s.image?.complete || !s.image.naturalWidth) return;
  const study = pixels(s.image);
  if (!study) return;
  const { levels } = study;
  const ramp = s.glyphRamp?.replace(/[^ -~]/g, "").slice(0, 128) || defaultRamp;
  const { grid } = s,
    src = levels[0],
    drift = s.value.drift / 100;
  const frame = imageFrame(s, s.image);
  const pixelsX = (grid.dx * src.width) / frame.width;
  const pixelsY = (grid.dy * src.height) / frame.height;
  const footprint = Math.max(
    1,
    Math.min(pixelsX, pixelsY),
    0.78 * Math.max(pixelsX, pixelsY),
  );
  const lod = clamp(Math.log2(footprint), 0, levels.length - 1);
  const index = Math.floor(lod),
    blend = lod - index;
  const pixel = new Float32Array(4),
    coarse = new Float32Array(4);
  const local = levels[Math.min(index + 2, levels.length - 1)];
  grid.region(
    frame.left,
    frame.top,
    frame.right,
    frame.bottom,
    (x, y, col, row) => {
      const left = Math.max(x - grid.dx / 2, frame.left);
      const right = Math.min(x + grid.dx / 2, frame.right);
      const top = Math.max(y - grid.dy / 2, frame.top);
      const bottom = Math.min(y + grid.dy / 2, frame.bottom);
      const area =
        clamp((right - left) / grid.dx) * clamp((bottom - top) / grid.dy);
      if (area < 0.004) return;
      const u = ((left + right) / 2 - frame.left) / frame.width;
      const v = ((top + bottom) / 2 - frame.top) / frame.height;
      sample(levels[index], u, v, pixel);
      if (blend > 0.001) {
        sample(levels[index + 1], u, v, coarse);
        for (let c = 0; c < 4; c++) pixel[c] += (coarse[c] - pixel[c]) * blend;
      }
      if (pixel[3] < 4) return;
      const opacity = pixel[3] / 255;
      const r = pixel[0] / opacity,
        g = pixel[1] / opacity,
        b = pixel[2] / opacity;
      const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      sample(local, u, v, coarse);
      const nearby =
        coarse[3] > 4
          ? (0.2126 * coarse[0] + 0.7152 * coarse[1] + 0.0722 * coarse[2]) /
            coarse[3]
          : luma;
      const detail = clamp((luma - nearby) * 0.42, -0.075, 0.075);
      const balanced = clamp(
        study.middle + (luma - study.middle) * study.gain + study.lift + detail,
      );
      const printable = balanced + study.inkFloor * (1 - balanced) ** 2;
      const tone = mapBrightness(printable, s.value.contrast, s.value.exposure);
      let ink: number;
      let chromaInk = 0;
      if (s.palette === 0 && !s.factoryColors) {
        const peak = Math.max(r, g, b);
        const saturation = 1 - Math.min(r, g, b) / Math.max(1, peak);
        ink = originalInk(r, g, b, luma, tone, peak ? saturation : 0);
        chromaInk = 0.32 * saturation * (peak / 255 - luma);
      } else {
        const position = tone * (s.colors.length - 1);
        const anchor = Math.min(Math.floor(position), s.colors.length - 2);
        ink = mix(s.colors[anchor], s.colors[anchor + 1], position - anchor);
      }
      const sweep = 0.5 + 0.5 * Math.sin(s.time * 0.71 + u * 5.8 - v * 4.6);
      const grain =
        ((bayer[(row % 4) * 4 + (col % 4)] / 15 - 0.5) * 0.68) / ramp.length;
      const density = 0.75 * Math.sqrt(tone) + 0.25 * tone;
      const difference = Math.abs(luma - nearby);
      const texture = clamp(difference * 26) * clamp(1 - difference / 0.18);
      const movement =
        ((sweep - 0.5) * drift * texture * (1 - Math.abs(2 * tone - 1))) /
        ramp.length;
      const glyph = mark(
        ramp,
        density + Math.min(1 - density, chromaInk) + grain + movement,
      );
      const sheen = 1 - drift * 0.075 * sweep + 0.025 * s.sound;
      grid.cell(
        col,
        row,
        glyph,
        mix(0x080a0b, light(ink, sheen), opacity * area),
      );
    },
  );
}
