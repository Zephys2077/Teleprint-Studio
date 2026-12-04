import assert from "node:assert/strict";
import test from "node:test";
import { parsers } from "prettier/plugins/typescript";
import { formatListing } from "../src/art/formatListing.mjs";

test("formatting removes comments and imports while preserving literal glyphs and regexes", async () => {
  const source = [
    'import { /* import comment */ type Scene } from "../internal";',
    "/** a multi-line",
    " * drawing note */",
    "export function shade(x:number){",
    'const glyphs="/*//"; // old phase',
    "const texture=/[/*]/.test(glyphs);",
    "const tag=`https://a//${x /* inside expression */}/b`;",
    "return/* keep the return newline",
    "*/texture ? tag : glyphs;",
    "}",
  ].join("\n");
  const { code, functions } = await formatListing(source, "TypeScript");
  const ast = await parsers.typescript.parse(code, { filepath: "study.ts" });
  assert.equal(ast.comments.length, 0);
  assert.deepEqual(
    ast.body.map((node) => node.type),
    ["ExportNamedDeclaration"],
  );
  assert.match(code, /function shade\(x: number\) \{\n {2}const glyphs =/);
  assert.ok(code.includes('"/*//"'));
  assert.ok(code.includes("/[/*]/.test(glyphs)"));
  assert.ok(code.includes("https://a//${x}/b"));
  const body = ast.body[0].declaration.body.body;
  assert.equal(
    body.find((node) => node.type === "ReturnStatement").argument,
    null,
  );
  assert.deepEqual(functions.shade, [1, code.split("\n").length]);
});

test("shader listings keep preprocessor directives and number the cleaned function", async () => {
  const source = [
    "#version 300 es",
    '/* note */ #define NAME "https://shader"',
    "// function vec3 wrong() {",
    "vec3 rim(vec3 light) {",
    "  return light; /* note in body */",
    "}",
  ].join("\n");
  const { code, functions } = await formatListing(source, "GLSL");
  assert.ok(code.includes('#define NAME "https://shader"'));
  assert.ok(code.startsWith("#version 300 es"));
  assert.doesNotMatch(code, /note|wrong/);
  const [start, end] = functions.rim;
  assert.deepEqual(code.split("\n").slice(start - 1, end), [
    "vec3 rim(vec3 light) {",
    "  return light;",
    "}",
  ]);
});

test("each film opens with the construction cue and retains its saved fixed excerpt", async (t) => {
  const { createServer } = await import("vite");
  const server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  await t.test("a gallery and editor share the same pending artwork and can retry a failed load", async () => {
    const { sceneResources } = await server.ssrLoadModule("/src/art/sceneResources.ts");
    let attempts = 0;
    const assets = sceneResources({
      portrait: async () => {
        if (++attempts === 1) throw new Error("Connection interrupted");
        return "plate";
      },
    });
    const requested = assets.prepare("portrait");
    assert.equal(assets.prepare("portrait"), requested);
    await assert.rejects(requested, /Connection interrupted/);
    assert.equal(assets.get("portrait"), undefined);
    await assets.prepare("portrait");
    assert.equal(assets.get("portrait"), "plate");
    assert.equal(assets.prepare("portrait"), undefined);
    assert.equal(attempts, 2);
  });
  const { getSourceBlocks, getDrawingListing } =
    await server.ssrLoadModule("/src/art/source.ts");
  const { sourceLabel } = await server.ssrLoadModule(
    "/src/export/sourcePresentation.ts",
  );
  const { getPreset } = await server.ssrLoadModule("/src/art/presets.ts");
  const { resolveSourceBlock } = await server.ssrLoadModule(
    "/src/export/index.ts",
  );
  const originalFirst = {
    capybara: "shadeCoat",
    jellyfish: "shadeBell",
    aurora: "folds",
    rose: "wrapStems",
    eclipse: "traceCorona",
    koi: "turnFish",
    moth: "fanWings",
    tram: "moveCar",
    castle: "traceRamparts",
    knight: "forgeVisor",
    whale: "bendSpine",
    orrery: "turnArmillary",
    heron: "mantleFeathers",
    kiln: "throwPorcelain",
    nautilus: "coilShell",
    sail: "laceRigging",
    image: "pixels",
  };
  for (const [id, symbol] of Object.entries(originalFirst)) {
    const blocks = getSourceBlocks(id);
    assert.equal(resolveSourceBlock(id, 0, "fixed", 0, blocks).symbol, symbol);
    for (const duration of [1, 3, 20]) {
      const boundary = duration < 7.5 ? (1.9 * duration * 0.8) / 6 : 1.9;
      assert.equal(
        resolveSourceBlock(id, boundary - 0.001, "follow", 0, blocks, duration)
          .symbol,
        "developStudy",
      );
      assert.equal(
        resolveSourceBlock(id, boundary + 0.001, "follow", 0, blocks, duration)
          .symbol,
        symbol,
      );
    }
    for (const speed of [0.5, 1.4, 2]) {
      const boundary = 1.9 / speed;
      assert.equal(resolveSourceBlock(id, boundary - 0.001, "follow", 0, blocks, 20, speed).symbol, "developStudy");
      assert.equal(resolveSourceBlock(id, boundary + 0.001, "follow", 0, blocks, 20, speed).symbol, symbol);
      assert.equal(resolveSourceBlock(id, 0, "fixed", 0, blocks, 20, speed).symbol, symbol);
      if (id === "image") {
        const origin = 2.3 / speed;
        assert.equal(resolveSourceBlock(id, origin - .001, "follow", 0, blocks, 20, speed).symbol, "pixels");
        assert.equal(resolveSourceBlock(id, origin + .001, "follow", 0, blocks, 20, speed).symbol, "imageDrawing");
      }
    }
    for (const cue of blocks) {
      const listing = getDrawingListing(cue.file);
      const expectedLabel =
        cue.file === "motion.ts"
          ? "Drawing sequence"
          : cue.language === "GLSL"
            ? "Rim shader"
            : getPreset(id).name;
      assert.equal(sourceLabel(cue.file), expectedLabel);
      assert.equal(sourceLabel("archive\\" + cue.file), expectedLabel);
      assert.equal(getDrawingListing("archive/" + cue.file), listing);
      const [start, end] = listing.functions[cue.symbol];
      assert.equal(cue.startLine, start);
      assert.equal(
        cue.text,
        listing.code
          .split("\n")
          .slice(start - 1, end)
          .join("\n"),
      );
    }
  }
});
