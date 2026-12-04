import assert from "node:assert/strict";
import test from "node:test";
import { createCanvas, Path2D } from "@napi-rs/canvas";
import { createServer } from "vite";

function surface(width, height) {
  const canvas = createCanvas(width, height);
  const getContext = canvas.getContext.bind(canvas);
  canvas.getContext = (kind, options) => kind === "2d" ? getContext(kind, options) : null;
  return canvas;
}

function greyWedge() {
  const image = surface(96, 72);
  const ctx = image.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 96, 0);
  gradient.addColorStop(0, "#111111");
  gradient.addColorStop(1, "#eeeeee");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 72);
  return Object.assign(image, { complete: true, naturalWidth: 96, naturalHeight: 72 });
}

function changedMarks(left, right) {
  let marks = 0, changed = 0;
  for (let i = 0; i < left.length; i += 4) {
    if (Math.max(left[i], left[i+1], left[i+2], right[i], right[i+1], right[i+2]) < 58) continue;
    marks++;
    if (Math.max(
      Math.abs(left[i] - right[i]),
      Math.abs(left[i+1] - right[i+1]),
      Math.abs(left[i+2] - right[i+2]),
    ) > 4) changed++;
  }
  return changed / marks;
}

test("every scene and imported image prints distinct editions at saved palette indices", async t => {
  const server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const previousDocument = globalThis.document, previousPath = globalThis.Path2D;
  globalThis.Path2D = Path2D;
  globalThis.document = { querySelector: () => null, createElement: () => surface(1, 1) };
  t.after(async () => {
    await server.close();
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousPath === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = previousPath;
  });
  const { getPreset, presets, renderArt } = await server.ssrLoadModule("/src/art/index.ts");
  const { collectionStudies } = await server.ssrLoadModule("/src/art/collections.ts");
  const canvas = surface(216, 152), ctx = canvas.getContext("2d"), image = greyWedge();
  for (const scene of presets) {
    const palettes = scene.palettes;
    assert.ok(palettes.length >= 6, scene.id);
    assert.deepEqual(getPreset(scene.id, 1).palettes, palettes, scene.id);
    assert.equal(new Set(palettes.map(palette => palette.name.toLowerCase())).size, palettes.length, scene.id);
    const frames = [];
    for (const [palette, {colors}] of palettes.entries()) {
      assert.equal(colors.length, 5);
      assert.ok(colors.every(color => /^#[\da-f]{6}$/i.test(color)));
      renderArt(canvas, {
        id: scene.id, time: collectionStudies.find(study => study.id === scene.id)?.cover ?? 9,
        formationTime: 15, palette, values: {}, seed: 8, artworkFrame: "bleed",
        image: scene.id === "image" ? image : undefined,
      });
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      if (palette >= 3) {
        for (const [other, previous] of frames.entries()) {
          assert.ok(changedMarks(previous, frame) > 0.20,
            scene.id + " prints alike in " + palettes[other].name + " and " + palettes[palette].name);
        }
      }
      frames.push(frame);
    }
  }
});
