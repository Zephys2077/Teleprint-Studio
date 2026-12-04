import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { createServer } from "vite";

let server, catalogue, source, presentation, project, backup;
const originalDocument = globalThis.document;

before(async () => {
  globalThis.document = { querySelector: () => null };
  server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  catalogue = await server.ssrLoadModule("/src/art/presets.ts");
  source = await server.ssrLoadModule("/src/art/source.ts");
  presentation = await server.ssrLoadModule(
    "/src/export/sourcePresentation.ts",
  );
  project = await server.ssrLoadModule("/src/project.ts");
  backup = await server.ssrLoadModule("/src/variations/backup.ts");
});

after(async () => {
  await server?.close();
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
});

const secondNames = [
  "Water Steps",
  "Kitchen Waltz",
  "First Pull",
  "Meteor Orchard",
  "Indigo Loom",
  "Starling Fold",
  "Second Cup",
  "Dune Lace",
  "Fox Tracks",
  "Rosin",
  "Glasshouse",
  "Silk Kite",
];
const thirdNames = [
  "Far Side", "Tower Clear", "Trojan Horse", "Oculus",
  "First Ferry", "Shared Shelter", "Summit Cairn", "Birthday Wish",
  "Bronze Noon", "Curtain Call", "Keepsake", "Velodrome",
];

const fourthNames = [
  "The Open Lantern", "Ink Swallow", "Acorn Eaves", "Rainkeeper",
  "Home Needle", "Tide Stair", "Pocket Duet", "Two Windows",
  "Glasswing", "One More Slice", "Borrowed Hour", "Her Own Hat",
];

const fifthNames = [
  "Side B", "Two Portraits", "Alongside", "Signal Delay", "Blue Hem", "Pearl Button",
  "Sun Patch", "Paper House", "Blue Spool", "Orange Court", "Snow Lace", "Moon Basin",
];

const marbleNames = [
  "Medusa", "Daphne", "Ariadne", "Psyche", "Eurydice", "Penelope",
  "Persephone", "Atalanta", "Selene", "Hebe", "Hestia", "Amphitrite",
];

test("all five twelve-study collections open their own formatted source and preserve fixed-pass indices", () => {
  const authored = catalogue.presets.filter((preset) => preset.id !== "image");
  assert.equal(authored.length, 76);
  assert.deepEqual(
    authored.slice(16).map((preset) => preset.name),
    [...secondNames, ...thirdNames, ...fourthNames, ...fifthNames, ...marbleNames],
  );
  assert.equal(
    new Set(authored.map((preset) => preset.id)).size,
    authored.length,
  );
  for (const preset of authored.slice(16)) {
    const current = source.getSourceBlocks(preset.id, 2);
    assert.equal(source.getSourceBlocks(preset.id, 1), current);
    assert.equal(project.freshScene(preset.id, 1).motionVersion, 2);
    assert.equal(current[0].file, preset.id + ".ts");
    const opening = marbleNames.includes(preset.name) ? "carveRelief" : "developStudy";
    assert.ok(current.some((block) => block.symbol === opening));
    const passages = current.filter((block) => block.file === preset.id + ".ts");
    assert.ok(passages.length >= 3, preset.name);
    for (const pass of passages) {
      const listing = source.getDrawingListing(pass.file);
      assert.equal(source.getDrawingListing(pass.file, 1), listing);
      const [start, end] = listing.functions[pass.symbol];
      assert.equal(
        pass.text,
        listing.code
          .split("\n")
          .slice(start - 1, end)
          .join("\n"),
      );
      assert.equal(presentation.sourceLabel(pass.file), preset.name);
      assert.notEqual(presentation.sourcePassTitle(pass.symbol), pass.symbol);
    }
  }
  assert.equal(project.freshScene("koi", 1).motionVersion, 1);
  assert.notEqual(
    source.getSourceBlocks("koi", 1),
    source.getSourceBlocks("koi", 2),
  );
});

test("a portable variation keeps its scene, source revision, edition and factory values", async () => {
  const variants = catalogue.presets
    .slice(16)
    .filter((preset) => preset.id !== "image")
    .map((preset) => {
      const edit = project.freshScene(preset.id);
      return {
        scene: preset.id,
        key: randomUUID(),
        name: preset.variation,
        edit: {
          ...edit,
          values: { ...edit.values, ...preset.variationValues },
          palette: 1,
        },
      };
    });
  const classic = {
    scene: "koi",
    key: randomUUID(),
    name: "Old koi",
    edit: project.freshScene("koi", 1),
  };
  const originals = [...variants, classic];
  for (const versionHint of [undefined, 1, 2]) {
    const variations = originals.map((v) => ({
      ...v,
      edit: { ...v.edit, motionVersion: v === classic ? 1 : versionHint },
    }));
    const file = new Blob([
      JSON.stringify({
        format: "glyph-studio/variation-library",
        version: 2,
        variations,
      }),
    ]);
    const imported = await backup.readBackup(file);
    assert.equal(imported.length, variants.length + 1);
    for (const [i, copy] of imported.entries()) {
      const original = originals[i];
      assert.equal(copy.scene, original.scene);
      assert.equal(copy.name, original.name);
      assert.equal(copy.key, original.key);
      assert.equal(copy.edit.motionVersion, original.edit.motionVersion);
      assert.equal(copy.edit.revision, original.edit.revision);
      assert.equal(copy.edit.palette, original.edit.palette);
      assert.deepEqual(copy.edit.values, original.edit.values);
    }
  }
});

test("each marble portrait opens at its first landmark and moves at its named gesture", async () => {
  const {marblePlates} = await server.ssrLoadModule("/src/art/livingMarble.ts");
  const {Grid, hex} = await server.ssrLoadModule("/src/art/grid.ts");
  const {carveRelief} = await server.ssrLoadModule("/src/art/marbleReveal.ts");
  for (const plate of marblePlates) {
    const preset = catalogue.getPreset(plate.id);
    const drawing = await server.ssrLoadModule("/src/art/scenes/" + plate.id + ".ts");
    const render = drawing["render" + plate.name];
    for (const [w, h] of [[270, 480], [480, 270]]) {
      const scene = time => {
        const grid = new Grid(w, h, preset.columns, 85, 105, 58);
        const pose = {id: plate.id, grid, time, value: {gesture: .7, lustre: .65},
          seed: 8, colors: plate.colors.map(hex), sound: 0};
        render(pose);
        return pose;
      };
      const pose = scene(9);
      const before = scene(7.5).grid.data;
      const [x, y] = plate.accent;
      let changedMarks = 0;
      pose.grid.region(x-8, y-8, x+8, y+8, (_x, _y, col, row) => {
        const k = 4 * (row * pose.grid.cols + col);
        if (pose.grid.data.subarray(k,k+4).some((channel,index) => channel !== before[k+index]))
          changedMarks++;
      });
      assert.ok(changedMarks > 0, plate.name + " gesture drifted away from its landmark");

      pose.formationTime = 0.58;
      carveRelief(pose, plate);
      const [eyeX, eyeY] = plate.focus;
      let firstCuts = 0;
      pose.grid.region(eyeX-10, eyeY-10, eyeX+10, eyeY+10, (_x, _y, col, row) => {
        if (pose.grid.data[4 * (row * pose.grid.cols + col) + 3] > 32) firstCuts++;
      });
      assert.ok(firstCuts > 2, plate.name + " opening misses its first landmark");
    }
  }
});

test("short films reach the same timed gesture and source passage as the twenty-second composition", async () => {
  const { timedStudies, collectionLeadIn } = await server.ssrLoadModule("/src/art/collections.ts");
  const { actionCue } = await server.ssrLoadModule("/src/actionCues.ts");
  const { resolveSourceBlock } = await server.ssrLoadModule("/src/export/index.ts");
  const { drawingDuration } = await server.ssrLoadModule("/src/art/timing.ts");
  for (const study of timedStudies) {
    const preset = catalogue.getPreset(study.id);
    assert.equal(preset.controls.length, 2);
    assert.ok(preset.palettes.length >= 3);
    assert.ok(preset.palettes.every(p => p.colors.length === 5));
    const blocks = source.getSourceBlocks(study.id);
    const gesture = blocks.find(block => block.at === study.action.cycle[0]);
    assert.ok(gesture, study.id);
    assert.equal(collectionLeadIn(study.id, 20), 0);
    for (const duration of [1, 3, 7.5]) {
      const offset = collectionLeadIn(study.id, duration);
      const eventTime = study.action.cycle[0] - offset;
      const opening = drawingDuration(duration, 0.5);
      const cue = actionCue(study.id, {}, 8, duration, opening, 30);
      assert.ok(cue.event >= opening && Math.abs(cue.event - eventTime) <= 1/30, study.id);
      assert.equal(resolveSourceBlock(study.id, cue.event, "follow", 0, blocks, duration, 0.5), gesture);
    }
  }
});

test("portrait and landscape prints preserve the source proportions around each sitter's eyes", async () => {
  const {marblePlates} = await server.ssrLoadModule("/src/art/livingMarble.ts");
  const {Grid} = await server.ssrLoadModule("/src/art/grid.ts");
  const {printPortrait} = await server.ssrLoadModule("/src/art/scenes/portraitPrint.ts");
  for (const study of marblePlates) {
    const {plate} = await server.ssrLoadModule("/src/art/plates/marble/" + study.id + ".ts");
    const tones = Buffer.from(plate.tones, "base64");
    assert.equal(tones.length, plate.width * plate.height, study.name);
    assert.ok(Math.abs(plate.width / plate.height - 4 / 5) < .006, study.name);
    assert.ok(study.after.artist && study.after.work && study.after.license, study.name);
    assert.equal(new URL(study.after.url).protocol, "https:");
    const [eyeX, eyeY] = study.focus;
    for (const [width, height] of [[270, 480], [480, 270]]) {
      const grid = new Grid(width, height, 200, 85, 105, 58);
      printPortrait({grid, time: 9, colors: [0x404040, 0x808080, 0xc0c0c0, 0xffffff, 0],
        value: {gesture: 0, lustre: .5}}, plate, [], 0);
      let error = 0, count = 0;
      grid.region(eyeX-9, eyeY-8, eyeX+9, eyeY+8, (x, y, col, row) => {
        const u = (x-6)/88, v = (y-3)/110;
        if (u < .05 || u > .95 || v < .05 || v > .93) return;
        const px = u*(plate.width-1), py = v*(plate.height-1);
        const x0 = Math.floor(px), y0 = Math.floor(py);
        let reference = 0;
        for (const j of [y0, y0+1]) for (const i of [x0, x0+1])
          reference += tones[j*plate.width+i]*(1-Math.abs(px-i))*(1-Math.abs(py-j));
        error += Math.abs(grid.data[(row*grid.cols+col)*4] - reference);
        count++;
      });
      assert.ok(count > 200 && error / count < 6, study.name + " lost its facial landmarks (mean tone error " + (error/count).toFixed(2) + ")");
    }
  }
});

test("a warm portrait follows palette, gesture and soundtrack changes exactly", async () => {
  const { Grid } = await server.ssrLoadModule("/src/art/grid.ts");
  const { printPortrait } = await server.ssrLoadModule("/src/art/scenes/portraitPrint.ts");
  const { plate } = await server.ssrLoadModule("/src/art/plates/marble/iris.ts");
  const motions = [{ at: [.43, .34], radius: [.17, .19], travel: [.04, -.06], tint: .7, light: .25 }];
  const palettes = [[0x453248, 0x757575, 0xc59a6c, 0xf8e1d7, 0x61aaba],
    [0x362522, 0x646265, 0xcaa982, 0xffeee1, 0xb67568]];
  for (const [i, width] of [270, 480, 270, 270, 480].entries()) {
    const draw = reference => {
      const grid = new Grid(width, 480, 150, 85, 105, 58);
      grid.data.fill(34);
      printPortrait({ grid, time: 2.18 * i, value: { gesture: i / 4, lustre: i / 4 },
        colors: palettes[i % 2] }, reference ? { ...plate } : plate, motions);
      return grid.data;
    };
    const cached = draw(false);
    assert.deepEqual(cached, draw(true));
  }
});

test("marble backgrounds develop after the face and stay clear of the expression in every frame shape", async () => {
  const {marblePlates} = await server.ssrLoadModule("/src/art/livingMarble.ts");
  const {Grid, hex} = await server.ssrLoadModule("/src/art/grid.ts");
  const {printMarbleGround} = await server.ssrLoadModule("/src/art/marbleGround.ts");
  const {carveRelief} = await server.ssrLoadModule("/src/art/marbleReveal.ts");
  for (const plate of marblePlates) {
    const draw = (await server.ssrLoadModule("/src/art/scenes/"+plate.id+".ts"))["render"+plate.name];
    for (const [w, h] of [[270, 480], [320, 320], [480, 270]]) {
      for (const columns of [90, 200]) {
        const grid = new Grid(w, h, columns, 85, 105, 58);
        const scene = {grid, id:plate.id, time:9, seed:8, sound:0, colors:plate.colors.map(hex),
          value:{gesture:1, lustre:.65}};
        draw(scene);
        const figure = grid.data.slice();
        const cells = printMarbleGround(scene, plate);
        assert.ok(cells.length >= 3 && cells.length < grid.cols * grid.rows * .03, plate.name+" margin density");
        for (const cell of cells) {
          const col = cell % grid.cols, row = Math.floor(cell / grid.cols);
          const x = grid.left + (col+.5)*grid.dx, y = grid.top + (row+.5)*grid.dy;
          assert.ok(Math.hypot((x-plate.focus[0])/22, (y-plate.focus[1])/23) > 1, plate.name+" eye clearance");
          assert.ok(!figure[cell*4+3] || ".,-:~;!=+rc".includes(String.fromCharCode(figure[cell*4+3])), plate.name+" silhouette");
        }
        const print = grid.data.slice();
        scene.formationTime=1.5;
        carveRelief(scene, plate, cells);
        assert.ok(cells.every(cell=>!grid.data[cell*4+3]), plate.name+" entered before the face");
        grid.data=print.slice();
        scene.formationTime=6;
        carveRelief(scene, plate, cells);
        assert.deepEqual(grid.data, print, plate.name+" changed its settled print");
      }
    }
  }
});

test("Fourth Look gestures repeat across the loop and scrubbing restores the same pose", async () => {
  const { fourthLook } = await server.ssrLoadModule("/src/art/fourthLook.ts");
  const { Grid, hex } = await server.ssrLoadModule("/src/art/grid.ts");
  for (const { id, action } of fourthLook) {
    const preset = catalogue.getPreset(id);
    const { values } = project.freshScene(id);
    const colors = preset.palettes[0].colors.map(hex);
    const drawing = await server.ssrLoadModule("/src/art/scenes/" + id + ".ts");
    const render = drawing["render" + id[0].toUpperCase() + id.slice(1)];
    const pose = (time) => {
      const grid = new Grid(480, 380, preset.columns, 100, 100, 50);
      render({ id, grid, time, value: values, colors, seed: 8, sound: 0, duration: 20, palette: 0 });
      return grid.data;
    };
    const [event, period] = action.cycle;
    const contact = pose(event);
    assert.notDeepEqual(pose(event - 1.5), contact, preset.name + " lead-in");
    assert.notDeepEqual(pose(event + 1.5), contact, preset.name + " follow-through");
    assert.deepEqual(pose(period), pose(0), preset.name + " loop seam");
    assert.deepEqual(pose(event), contact, preset.name + " backward seek");
  }
});

test("Far Side switches its source on frame 333 of a six-second 60 fps film", async () => {
  const { actionCue } = await server.ssrLoadModule("/src/actionCues.ts");
  const { resolveSourceBlock } = await server.ssrLoadModule("/src/export/index.ts");
  const { drawingDuration } = await server.ssrLoadModule("/src/art/timing.ts");
  const blocks = source.getSourceBlocks("farSide");
  for (const speed of [0.5, 1, 2]) {
    const cue = actionCue("farSide", {}, 8, 6, drawingDuration(6, speed), 60);
    assert.equal(cue.event, 333 / 60);
    const passage = (time) => resolveSourceBlock("farSide", time, "follow", 0, blocks, 6, speed).symbol;
    assert.equal(passage(332 / 60), "lensDisk");
    assert.equal(passage(cue.event), "orbitKnot");
  }
});
