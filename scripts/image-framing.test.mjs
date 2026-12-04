import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

const formats = [
  [90, 160],
  [120, 120],
  [160, 90],
];
let server, Grid, renderImage, developStudy, matchImageAspect, preset;

before(async () => {
  server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ Grid } = await server.ssrLoadModule("/src/art/grid.ts"));
  ({ renderImage } = await server.ssrLoadModule("/src/art/scenes/image.ts"));
  ({ developStudy } = await server.ssrLoadModule("/src/art/motion.ts"));
  ({ matchImageAspect } = await server.ssrLoadModule("/src/export/index.ts"));
  const { getPreset } = await server.ssrLoadModule("/src/art/presets.ts");
  preset = getPreset("image");
  globalThis.document = {
    createElement() {
      let source;
      return {
        getContext: () => ({
          drawImage: (image) => {
            source = image;
          },
          getImageData: () => ({ data: source.rgba.slice() }),
        }),
      };
    },
  };
});
after(async () => {
  delete globalThis.document;
  await server?.close();
});

function fixture(width, height, pixel) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      rgba.set(
        pixel((x + 0.5) / width, (y + 0.5) / height),
        (y * width + x) * 4,
      );
  return { complete: true, naturalWidth: width, naturalHeight: height, rgba };
}

function draw(image, [width, height], time, values = {}, formationTime) {
  const grid = new Grid(width, height, 180);
  const scene = {
    id: "image",
    grid,
    time,
    formationTime,
    image,
    seed: 8,
    sound: 0,
    palette: 0,
    colors: preset.palettes[0].colors.map((c) => parseInt(c.slice(1), 16)),
    value: {
      ...Object.fromEntries(
        preset.controls.map(({ key, default: v }) => [key, v]),
      ),
      ...values,
    },
  };
  renderImage(scene);
  if (formationTime !== undefined) developStudy(scene, 0x080a0b);
  return grid;
}

test("the first impression follows off-centre detail or the selected point, including the centre", () => {
  function subject(center) {
    return fixture(96, 96, (x, y) => {
      const inFrame = Math.abs(x - center) < .13 && Math.abs(y - .5) < .15;
      return inFrame && Math.floor(35 * x) % 2 ? [218, 140, 85, 255] : [65, 68, 72, 255];
    });
  }
  function earlyInkX(grid) {
    let ink = 0, weightedX = 0;
    grid.each((_x, _y, col, row) => {
      const k = (row * grid.cols + col) * 4;
      const amount = grid.data[k + 3] > 32 ? Math.max(0, grid.data[k] - 8) : 0;
      ink += amount;
      weightedX += amount * (col + .5) / grid.cols;
    });
    assert.ok(ink > 0, "the opening leaves a visible impression");
    return weightedX / ink;
  }
  const left = subject(.21), right = subject(.79);
  const frame = image => draw(image, formats[1], 0, { cameraFixed: 1 }, .5);
  const opening = frame(left);
  assert.ok(earlyInkX(opening) < .38);
  assert.ok(earlyInkX(frame(right)) > .62);
  const manual = focusX => earlyInkX(draw(right, formats[1], 0,
    { cameraFixed: 1, focusPlaced: 1, focusX, focusY: 50 }, .5));
  assert.ok(manual(18) < .37);
  assert.ok(Math.abs(manual(50) - .5) < .09);
  draw(left, formats[1], 8, { cameraFixed: 1 }, 6);
  assert.deepEqual(frame(left).data, opening.data);
});

test("developing transparent artwork preserves holes, and opaque black paper takes ink", () => {
  const ring = fixture(96, 96, (x, y) => {
    const r = Math.hypot(x - .5, y - .5);
    return r > .18 && r < .34 ? [92, 154, 105, 255] : [250, 0, 255, 0];
  });
  for (const t of [.65, 1.5, 2.8, 4.7, 6]) {
    const g = draw(ring, formats[1], 0, { cameraFixed: 1 }, t);
    g.each((_x, _y, col, row) => {
      if (Math.hypot((col + .5) / g.cols - .5, (row + .5) / g.rows - .5) < .13)
        assert.equal(g.data[(row * g.cols + col) * 4 + 3], 0);
    });
  }
  const black = fixture(32, 32, () => [0, 0, 0, 255]);
  const fixed = { cameraFixed: 1 };
  const early = draw(black, formats[1], 0, fixed, .8);
  const finished = draw(black, formats[1], 0, fixed, 6);
  assert.ok(early.data.some((v, k) => k % 4 === 0 && v > 9));
  assert.ok(finished.data.some((v, k) => k % 4 === 0 && v >= 24));
});

test("the automatic frame uses the closest supported ratio and follows orientation at ties", () => {
  for (const [width, height, expected] of [
    [9, 16, "portrait"],
    [1, 1, "square"],
    [16, 9, "landscape"],
    [1, 300, "portrait"],
    [300, 1, "landscape"],
    [3, 4, "portrait"],
    [4, 3, "landscape"],
    [751, 1000, "square"],
    [1000, 751, "square"],
  ]) {
    assert.equal(
      matchImageAspect(width, height),
      expected,
      `${width}×${height}`,
    );
  }
});

function cornerChart(width, height) {
  return fixture(width, height, (x, y) => {
    if (x < 0.2 && y < 0.2) return [240, 45, 45, 255];
    if (x > 0.8 && y < 0.2) return [45, 240, 45, 255];
    if (x < 0.2 && y > 0.8) return [45, 45, 240, 255];
    if (x > 0.8 && y > 0.8) return [230, 230, 40, 255];
    return [110, 110, 110, 255];
  });
}

function cornerBounds(grid) {
  const corners = Array.from({ length: 4 }, () => ({
    left: Infinity,
    right: -Infinity,
    top: Infinity,
    bottom: -Infinity,
  }));
  grid.each((x, y, i, j) => {
    const k = (j * grid.cols + i) * 4;
    const [r, g, b, glyph] = grid.data.subarray(k, k + 4);
    if (glyph <= 32) return;
    let index;
    if (r > g + 50 && r > b + 50) index = 0;
    else if (g > r + 50 && g > b + 50) index = 1;
    else if (b > r + 50 && b > g + 50) index = 2;
    else if (Math.min(r, g) > b + 50) index = 3;
    else return;
    const corner = corners[index];
    corner.left = Math.min(corner.left, x);
    corner.right = Math.max(corner.right, x);
    corner.top = Math.min(corner.top, y);
    corner.bottom = Math.max(corner.bottom, y);
  });
  return corners;
}

test("a zoomed focal point keeps its chosen corner and a fixed camera holds the picture", () => {
  const image = cornerChart(80,80);
  const values = { zoom: 180, focusX: 0, focusY: 0, cameraFixed: 1, drift: 100 };
  const first = draw(image,[120,120],1,values);
  assert.deepEqual(first.data,draw(image,[120,120],8,values).data);
  assert.ok(Number.isFinite(cornerBounds(first)[0].left));
  assert.equal(cornerBounds(first)[3].left,Infinity);
  const opposite = draw(image,[120,120],1,{...values,focusX:100,focusY:100});
  assert.equal(cornerBounds(opposite)[0].left,Infinity);
  assert.ok(Number.isFinite(cornerBounds(opposite)[3].left));
  const fitted = draw(image,[120,120],4,{...values,zoom:100,focusX:50,focusY:50});
  assert.ok(cornerBounds(fitted).every(corner => Number.isFinite(corner.left)));
});

test("every frame keeps all four corners, orientation and proportions throughout camera drift", () => {
  for (const [width, height] of formats) {
    const image = cornerChart(width, height);
    for (const format of formats)
      for (const time of [0, 3.6, 8, 16.2]) {
        const grid = draw(image, format, time, { drift: 100 });
        const [tl, tr, bl, br] = cornerBounds(grid);
        const name = `${width}×${height} in ${format.join("×")} at ${time}s`;
        assert.ok(
          [tl, tr, bl, br].every((c) => Number.isFinite(c.left)),
          name,
        );
        // Use the inside edges at 20% and 80% to recover the *uncropped* frame.
        const leftMark = tl.right + grid.dx / 2,
          topMark = tl.bottom + grid.dy / 2;
        const w = (tr.left - grid.dx / 2 - leftMark) / 0.6;
        const h = (bl.top - grid.dy / 2 - topMark) / 0.6;
        const left = leftMark - w * 0.2,
          top = topMark - h * 0.2;
        assert.ok(
          w > 0 && h > 0 && br.left > tl.right && br.top > tl.bottom,
          name,
        );
        assert.ok(
          Math.abs(w - (h * width) / height) <
            2.5 * (grid.dx + (grid.dy * width) / height),
          `stretched: ${name}`,
        );
        assert.ok(
          left >= grid.left - 2 * grid.dx && top >= grid.top - 2 * grid.dy,
          `cropped left/top: ${name}`,
        );
        assert.ok(
          left + w <= grid.left + (grid.cols + 2) * grid.dx,
          `cropped right: ${name}`,
        );
        assert.ok(
          top + h <= grid.top + (grid.rows + 2) * grid.dy,
          `cropped bottom: ${name}`,
        );
        assert.ok(
          Math.max(w / (grid.cols * grid.dx), h / (grid.rows * grid.dy)) > 0.87,
          `undersized: ${name}`,
        );
      }
  }
});

test("manual zoom changes the composition, and returning to an earlier frame is exact", () => {
  const image = cornerChart(120, 120),
    frame = [120, 120];
  const original = draw(image, frame, 5).data;
  const smaller = cornerBounds(draw(image, frame, 5, { zoom: 60 }));
  const larger = cornerBounds(draw(image, frame, 5, { zoom: 110 }));
  const span = (corners) => corners[1].left - corners[0].right;
  assert.ok(span(larger) > span(smaller) * 1.5);
  draw(image, frame, 12);
  assert.deepEqual(draw(image, frame, 5).data, original);
});

test("transparent RGB cannot stain the image and opaque black ink remains visible", () => {
  const cutout = (hidden) =>
    fixture(120, 120, (x, y) => {
      if (Math.hypot(x - 0.5, y - 0.5) < 0.28) return [0, 0, 0, 255];
      return [...hidden, 0];
    });
  const clean = draw(cutout([0, 0, 0]), formats[1], 8);
  const poisoned = draw(cutout([255, 0, 255]), formats[1], 8);
  assert.deepEqual(clean.data, poisoned.data);
  const i =
    Math.floor(clean.rows / 2) * clean.cols + Math.floor(clean.cols / 2);
  const [r, g, b, glyph] = clean.data.subarray(i * 4, i * 4 + 4);
  assert.ok(
    glyph > 32 && Math.max(r, g, b) >= 24,
    "opaque black graphic disappeared",
  );
  assert.equal(clean.data[3], 0, "transparent corner covered the background");
});

test("subtle gray steps remain distinguishable and one-pixel images still produce marks", () => {
  const gradient = fixture(160, 90, (x) => {
    const gray = 94 + Math.floor(12 * x);
    return [gray, gray, gray, 255];
  });
  const grid = draw(gradient, formats[2], 8, { drift: 0 });
  const middle = Math.floor(grid.rows / 2);
  const glyphs = new Set();
  for (let i = Math.ceil(grid.cols * 0.15); i < grid.cols * 0.85; i++)
    glyphs.add(grid.data[(middle * grid.cols + i) * 4 + 3]);
  assert.ok(
    glyphs.size >= 3,
    "low-contrast subject collapsed into a flat glyph",
  );
  const toneAt = (x) =>
    grid.data[(middle * grid.cols + Math.floor(x * grid.cols)) * 4];
  assert.ok(
    toneAt(0.8) - toneAt(0.2) >= 10,
    "shadows and highlights lost separation",
  );
  for (const [width, height] of [
    [1, 159],
    [159, 1],
  ]) {
    const image = fixture(width, height, () => [240, 160, 80, 255]);
    const thin = draw(image, formats[1], 8, { drift: 0 });
    assert.ok(thin.data.some((v, i) => i % 4 === 3 && v > 32));
  }
});
