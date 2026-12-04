import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, highlight, presets;
before(async () => {
  server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  highlight = await server.ssrLoadModule("/src/export/codeHighlight.ts");
  ({ presets } = await server.ssrLoadModule("/src/art/presets.ts"));
});
after(() => server?.close());

test("adaptive colors follow edited swatches while fixed inks retain their original colors", () => {
  const { sceneHighlightColors, resolveCodeHighlight, normalizeCodeHighlight } = highlight;
  const palette = ["#112233", "#ff4455", "#cc8888", "#00ff99"];
  const overrides = sceneHighlightColors(palette, ["bad value", " #04F ", "#001"]);
  assert.deepEqual(overrides, ["#112233", "#0044ff", "#000011", "#00ff99"]);
  assert.notEqual(resolveCodeHighlight("scene", overrides).keyword, resolveCodeHighlight("scene", palette).keyword);
  assert.equal(resolveCodeHighlight("scene", overrides), resolveCodeHighlight("scene", [...overrides]));
  for (const name of ["off", "phosphor", "letterpress"]) {
    assert.equal(resolveCodeHighlight(name, overrides), resolveCodeHighlight(name, palette));
  }
  const off = resolveCodeHighlight("off");
  assert.equal(off.keyword, "#f3a791");
  assert.equal(off.accent, "#ee9b80");
  assert.equal(resolveCodeHighlight(undefined), off);
  for (const value of ["", null, 1, "toString", "ultraviolet"]) {
    assert.equal(normalizeCodeHighlight(value), "off");
  }
});

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255)
    .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

test("code inks stay readable against the monitor, reader and signature backgrounds", () => {
  const swatches = [
    ...presets.flatMap((preset) => preset.palettes.map((palette) => palette.colors)),
    [], ["#000"], ["#fff"], ["#00f", "#00f"], ["#888", "#888"], ["invalid", "#f0f"],
  ];
  for (const mode of highlight.codeHighlightOptions) {
    for (const swatch of swatches) {
      const theme = highlight.resolveCodeHighlight(mode.value, swatch);
      for (const bg of [theme.activeRow, "#151917", "#171d28", "#293643"]) {
        for (const tone of ["ink", "keyword", "call", "literal", "accent", "context"]) {
          const ratio = (luminance(theme[tone]) + 0.05) / (luminance(bg) + 0.05);
          assert.ok(ratio >= 4.5, [mode.value, swatch, tone, bg, ratio].join(" / "));
        }
      }
    }
  }
});

test("source tokens preserve the exact listing across templates, shader code and numeric notation", () => {
  const source = [
    '#version 300 es',
    'vec3 shade(vec3 source) {',
    '  return mix(source, vec3(.1E-2), 0xA0);',
    '}',
    'const paint = (n: number) => `line one',
    '    with \\` and ${brush({ count: 0b101n }, `smaller ${n}`)}`;',
    'const row = mark',
    '   (x / y, /[\\/\\w]+/u, "🐠/*");',
    '',
  ];
  const rows = highlight.tokenizeCodeLines(source);
  assert.deepEqual(rows.map((row) => row.map((token) => token.text).join("")), source);
  function colorOf(row, fragment) {
    return rows[row].find((token) => token.text.includes(fragment))?.tone;
  }
  assert.equal(colorOf(0, "#version"), "keyword");
  assert.equal(colorOf(1, "shade"), "call");
  assert.equal(colorOf(2, ".1E-2"), "literal");
  assert.equal(colorOf(4, "line one"), "literal");
  assert.equal(colorOf(5, "with"), "literal");
  assert.equal(colorOf(5, "brush"), "call");
  assert.equal(colorOf(5, "0b101n"), "literal");
  assert.equal(colorOf(6, "mark"), "call");
  assert.equal(colorOf(7, " / "), "ink");
  assert.equal(colorOf(7, "/[\\/\\w]+/u"), "literal");
  assert.equal(colorOf(7, "🐠/*"), "literal");
  assert.deepEqual(highlight.tokenizeCodeLines([]), []);
  const [methods] = highlight.tokenizeCodeLines(["return Array.from(values).map(read);"]);
  assert.equal(methods.find((token) => token.text === "from")?.tone, "call");
});
