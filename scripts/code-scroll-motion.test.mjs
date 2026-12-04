import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, drawSourceBand, theme;
before(async () => {
  server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ drawSourceBand } = await server.ssrLoadModule("/src/export/sourceBand.ts"));
  const { resolveCodeHighlight } = await server.ssrLoadModule("/src/export/codeHighlight.ts");
  theme = resolveCodeHighlight("off");
  globalThis.document = { createElement: recordingSurface };
});
after(async () => {
  delete globalThis.document;
  await server.close();
});

function recordingSurface() {
  let window, leadingRule, clipped = false, gutter = [], strokes = [], headings = {};
  const context = {
    save() {}, restore() { clipped = false; }, beginPath() {}, clip() { clipped = true; },
    createLinearGradient() {
      return { stops: [], addColorStop(at, color) { this.stops.push({ at, color }); } };
    },
    measureText: (text) => ({ width: text.length * 15 }),
    rect(x, y, width, height) { window = { y, height }; },
    fillRect(x, y, width, height) {
      if (!clipped && this.fillStyle === "#151917") { leadingRule = undefined; gutter = []; strokes = []; headings = {}; }
      if (this.fillStyle === "#83d8a8") leadingRule = { y, height };
      if (clipped) strokes.push({ x, y, width, height, ink: this.fillStyle.stops ?? this.fillStyle });
    },
    fillText(text, x, y) {
      if (!clipped) headings[this.textAlign] = text;
      if (this.textAlign === "right" && /^\d+$/.test(text)) gutter.push([Number(text), y]);
    },
  };
  return { getContext: () => context, reading: () => ({ window, leadingRule, gutter, strokes, headings }) };
}

function panel(text, panelHeight = 300) {
  const output = { width: 1080, height: 1920 };
  const block = { text, file: "koi.ts", language: "TypeScript", startLine: 80, symbol: "turnFish", at: 0 };
  let reading;
  const target = { drawImage: (surface) => { reading = surface.reading(); } };
  return (style, time, follow = false, band, title) => {
    drawSourceBand(output, target, output.height - panelHeight, block, 28, follow, time, theme, style, band, title);
    return reading;
  };
}

test("renaming a paused film redraws its code caption and preserves the drawing pass", () => {
  const draw = panel("function turnFish() {}");
  const original = draw("off", 2).headings;
  const named = draw("off", 2, false, undefined, "Night index").headings;
  assert.equal(named.left, "Night index");
  assert.equal(named.right, original.left);
  assert.equal(draw("off", 2, false, undefined, "Proof two").headings.left, "Proof two");
  assert.match(draw("off", 2, false, undefined, "Long title ".repeat(15)).headings.left, /…$/);
  assert.deepEqual(draw("off", 2).headings, original);
});

test("moving bands share the drawing clock, occupy distinct positions, and restore the first-line treatment", () => {
  const draw = panel("function draw() {\n  first();\n  next();\n  finish();\n}");
  const original = draw("off", 0);
  assert.equal(original.leadingRule, undefined);
  const start = draw("step", 0).leadingRule;
  const stepped = draw("step", 0.96).leadingRule;
  assert.equal(stepped.y - start.y, start.height);
  const glide = draw("glide", 0.6).leadingRule.y;
  const sweep = draw("sweep", 0.6).leadingRule.y;
  assert.ok(start.y < glide && glide < sweep && sweep < stepped.y);
  draw("glide", 57.6);
  assert.equal(draw("glide", 0.6).leadingRule.y, glide);
  assert.deepEqual(draw("off", 0), original);
});

test("custom styles form a single bounded group on moving, reversing, and one-line pages", () => {
  const long = Array.from({ length: 48 }, (_, i) => "  row(" + i + ");").join("\n");
  for (const panelHeight of [116, 154, 330]) {
    const draw = panel(long, panelHeight);
    for (const treatment of ["block", "trail", "outline"]) {
      for (const follow of [false, true]) {
        for (const lines of [2, 3, 5]) {
          for (const time of [0, 0.73, 2.5, 7, 14.84, 25, 34, 34.93, 59.75]) {
            const frame = draw("sweep", time, follow, { lines, treatment });
            const group = frame.strokes[0];
            const rowHeight = frame.leadingRule.height;
            const capacity = Math.floor(frame.window.height / rowHeight);
            assert.equal(group.height, Math.min(lines, capacity) * rowHeight);
            assert.ok(group.y >= frame.window.y);
            assert.ok(group.y + group.height <= frame.window.y + frame.window.height);
            assert.ok(group.y <= frame.leadingRule.y);
            assert.ok(group.y + group.height >= frame.leadingRule.y + rowHeight);
          }
        }
      }
    }
  }
  const short = panel("first();\nlast();");
  const stationary = short("off", 0, true, { lines: 5 });
  assert.equal(stationary.strokes[0].height, 2 * stationary.leadingRule.height);
  assert.deepEqual(short("off", 9, true, { lines: 5, speed: 2 }), stationary);
});

test("band pace changes motion on the project clock and appearance changes repaint a paused frame", () => {
  const draw = panel(Array.from({ length: 15 }, (_, i) => "  plot(" + i + ");").join("\n"));
  for (const treatment of ["block", "trail", "outline"]) {
    const band = { lines: 3, treatment, color: "#a7a0ff", strength: 65, speed: 1 };
    assert.deepEqual(draw("glide", 0.95, true, { ...band, speed: 2 }), draw("glide", 1.9, true, band));
    const normal = draw("sweep", 7.4, false, band);
    assert.notDeepEqual(draw("sweep", 7.4, false, { ...band, color: "#dd8010" }).strokes, normal.strokes);
    assert.notDeepEqual(draw("sweep", 7.4, false, { ...band, strength: 20 }).strokes, normal.strokes);
    draw("step", 10, true, { ...band, lines: 5 });
    assert.deepEqual(draw("sweep", 7.4, false, band), normal);
  }
  const one = ["block", "trail", "outline"].map(treatment =>
    JSON.stringify(draw("glide", 1.3, false, { lines: 1, treatment }).strokes));
  assert.equal(new Set(one).size, 3);
  const legacy = draw("off", 3.4, true);
  assert.deepEqual(draw("off", 3.4, true, { speed: 2 }), legacy);
});

test("a bright or near-black custom color keeps the code legible with every finish", () => {
  function light(color) {
    const channels = color.slice(1).match(/../g).map(byte => Number.parseInt(byte, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  const draw = panel("function draw() {\n  shade(1);\n  mark(2);\n}");
  const text = ["#a0aaa1", theme.ink, theme.call, theme.keyword, theme.literal].map(light);
  for (const color of ["#ffffff", "#000000", "#00ff00", "#ffff00", "#83d8a8"]) {
    for (const treatment of ["block", "trail", "outline"]) {
      const { strokes } = draw("glide", 0.4, false, { color, treatment, lines: 3, strength: 100 });
      for (const stroke of strokes.filter(stroke => stroke.width === 1080)) {
        const colors = Array.isArray(stroke.ink) ? stroke.ink.map(stop => stop.color) : [stroke.ink];
        for (const ink of colors) assert.ok((Math.min(...text) + 0.05) / (light(ink) + 0.05) >= 4.5);
      }
      assert.ok((light(strokes.at(-1).ink) + 0.05) / (light("#151917") + 0.05) > 3);
    }
  }
});

test("the band keeps wrapped rows on screen while paper feeds, skips blank rests, and reverses on short excerpts", () => {
  const draw = panel(Array.from({ length: 36 }, (_, i) =>
    i % 5 === 4 ? "" : "  print(" + "character, ".repeat(12) + i + ");",
  ).join("\n"));
  for (const style of ["glide", "step", "sweep"]) {
    for (const follow of [false, true]) {
      let maxLine = 0;
      for (let i = 0; i < 480; i++) {
        const { window, leadingRule, gutter } = draw(style, i / 5, follow);
        assert.ok(leadingRule.y >= window.y);
        assert.ok(leadingRule.y + leadingRule.height <= window.y + window.height);
        maxLine = Math.max(maxLine, ...gutter.map(([line]) => line));
      }
      if (follow) assert.ok(maxLine >= 114);
      else assert.ok(maxLine < 90);
    }
  }

  const spaced = panel("first();\n\nthird();");
  const first = spaced("step", 0).leadingRule;
  assert.equal(spaced("step", 1).leadingRule.y, first.y + first.height * 2);
  assert.deepEqual(spaced("step", 1.7).leadingRule, first);
  const one = panel("first();");
  for (const mode of ["glide", "step", "sweep"]) {
    assert.deepEqual(one(mode, 0), one(mode, 119));
  }
});
