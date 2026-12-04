import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { createCanvas, loadImage, Path2D } from "@napi-rs/canvas";

function softwareCanvas(width, height) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  const context = {
    fillStyle: "",
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: ({ data }) => rgba.set(data),
    fillRect() {
      const ink = parseInt(this.fillStyle.slice(1), 16);
      for (let i = 0; i < rgba.length; i += 4) {
        rgba.set([ink >> 16, (ink >> 8) & 255, ink & 255, 255], i);
      }
    },
  };
  return { width, height, getContext: () => context, rgba };
}

test("drawing opens on bare paper and can be scrubbed back from a finished frame", async (t) => {
  const server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const { renderArt, presets } =
    await server.ssrLoadModule("/src/art/index.ts");
  const { koiOrbit } = await server.ssrLoadModule("/src/art/scenes/koi.ts");
  const { drawingDuration, drawingTime } = await server.ssrLoadModule("/src/art/timing.ts");
  const { collectionStudies, collectionLeadIn } = await server.ssrLoadModule("/src/art/collections.ts");
  const { fifthLook } = await server.ssrLoadModule("/src/art/fifthLook.ts");
  const { marbleStudies } = await server.ssrLoadModule("/src/art/livingMarble.ts");
  const source = new Uint8ClampedArray([
    255, 160, 80, 255, 110, 210, 235, 255, 110, 210, 235, 255, 255, 160, 80,
    255,
  ]);
  const image = createCanvas(2, 2);
  const imageContext = image.getContext("2d");
  const pixels = imageContext.createImageData(2, 2);
  pixels.data.set(source);
  imageContext.putImageData(pixels, 0, 0);
  Object.assign(image, {complete:true, naturalWidth:2, naturalHeight:2});
  const priorPath = globalThis.Path2D;
  globalThis.Path2D = Path2D;
  globalThis.document = {
    querySelector: () => null,
    createElement: () => {
      const canvas = createCanvas(1, 1);
      const get = canvas.getContext.bind(canvas);
      canvas.getContext = (type, options) => type === "2d" ? get(type, options) : null;
      return canvas;
    },
  };
  t.after(() => {
    delete globalThis.document;
    if (priorPath === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = priorPath;
  });

  await t.test("the software renderer reuses its frame until the output dimensions change", async () => {
    const { drawGrid } = await server.ssrLoadModule("/src/art/paint.ts");
    const canvas = createCanvas(80, 60);
    const context = canvas.getContext("2d");
    const create = context.createImageData.bind(context);
    let allocations = 0;
    context.createImageData = (w, h) => { allocations++; return create(w, h); };
    const grid = {cols: 1, rows: 1, data: new Uint8Array([255, 230, 150, 65])};
    drawGrid(canvas, grid, 0, 0, 0);
    assert.ok(canvas.data().some((value, i) => i % 4 !== 3 && value > 0));
    grid.data[3] = 32;
    drawGrid(canvas, grid, 0, 0, 0);
    assert.ok(canvas.data().every((value, i) => value === (i % 4 === 3 ? 255 : 0)));
    assert.equal(allocations, 1);
    canvas.width = 96;
    drawGrid(canvas, grid, 0, 0, 0);
    assert.equal(allocations, 2);
  });

  await t.test("sky scanlines blend exactly and refresh after the grid or atmosphere changes", async () => {
    const { drawGrid } = await server.ssrLoadModule("/src/art/paint.ts");
    const canvas = createCanvas(5, 3);
    const grid = { cols: 2, rows: 2, data: new Uint8Array(16),
      atmosphere: { width: 2, height: 2, pixels: Uint8Array.of(
        12, 40, 80, 255, 108, 60, 48, 255, 72, 120, 40, 255, 128, 180, 120, 255,
      ) } };
    const center = () => [...canvas.getContext("2d").getImageData(2, 1, 1, 1).data];
    drawGrid(canvas, grid, 0, .2, .1);
    assert.deepEqual(center(), [80, 100, 72, 255]);
    grid.cols = 8;
    grid.data = new Uint8Array(64);
    grid.atmosphere.pixels.fill(36);
    drawGrid(canvas, grid, 0, .2, .1);
    assert.deepEqual(center(), [36, 36, 36, 255]);
    delete grid.atmosphere;
    drawGrid(canvas, grid, 0x352031, .2, .1);
    assert.deepEqual(center(), [53, 32, 49, 255]);
  });

  await t.test("cuts match the original first and last frames of every scene and a custom image", async () => {
    const { composeFrame, exportFrameTime } = await server.ssrLoadModule("/src/export/index.ts");
    const full = createCanvas(192, 192);
    const cut = createCanvas(192, 192);
    for (const preset of presets) {
      const config = {
        id: preset.id, motionVersion: 2, values: {}, palette: 0, seed: 8, image,
        aspect: "square", fps: 30, duration: 20, includeCode: true, artworkFrame: "mount",
      };
      const selection = { ...config, projectDuration: 20, duration: 8, startTime: 6 };
      for (const frame of [0, 239]) {
        const sourceTime = (180 + frame) / 30;
        const cutTime = exportFrameTime(selection, frame);
        assert.equal(cutTime, sourceTime);
        composeFrame(full, config, sourceTime);
        composeFrame(cut, selection, cutTime);
        assert.ok(full.data().equals(cut.data()), preset.name + " at " + sourceTime);
      }
    }
  });

  await t.test("processing speed fits the full range into short and long clips", () => {
    for (const duration of [1, 3, 7.5, 10, 15, 60]) {
      let previous = Infinity;
      for (let tenth = 5; tenth <= 20; tenth++) {
        const speed = tenth / 10;
        const finish = drawingDuration(duration, speed);
        assert.ok(finish < previous && finish <= duration * 0.9);
        assert.equal(drawingTime(finish, duration, speed), 6);
        previous = finish;
      }
      assert.equal(drawingDuration(duration), Math.min(6, duration * 0.8));
    }
    assert.equal(drawingDuration(20, 2), 3);
    assert.equal(drawingDuration(20, 0.5), 12);
    assert.equal(drawingDuration(20, NaN), 6);
    assert.equal(drawingDuration(20, 100), 3);
  });

  await t.test("branded and compact frames preserve the native impression in all three formats", () => {
    const options = { id: "jellyfish", time: 2.9, motionVersion: 2, seed: 8, palette: 0, values: {}, revealStyle: "bloom" };
    for (const [width, height] of [[144, 256], [193, 193], [256, 144]]) {
      const mounted = createCanvas(width, height);
      const ctx = mounted.getContext("2d");
      const prints = [];
      for (const [frame, scale, anchor] of [["mount", .875, .43], ["etching", .86, .5], ["lunar", .84, .5], ["etching", .86, .5]]) {
        const printWidth = Math.round(width * scale), printHeight = Math.round(height * scale);
        const x = Math.round((width - printWidth) / 2), y = Math.round((height - printHeight) * anchor);
        const bottom = y + printHeight;
        const direct = createCanvas(printWidth, printHeight);
        renderArt(direct, { ...options, artworkFrame: "bleed" });
        const native = Buffer.from(direct.getContext("2d").getImageData(0, 0, printWidth, printHeight).data);
        const rails = [];
        for (const compactFrame of [false, true, false]) {
          renderArt(mounted, { ...options, artworkFrame: frame, compactFrame });
          const impression = Buffer.from(ctx.getImageData(x, y, printWidth, printHeight).data);
          assert.ok(native.equals(impression), frame + " must leave every artwork pixel intact");
          rails.push(Buffer.from(ctx.getImageData(0, bottom, width, height - bottom).data));
        }
        assert.ok(!rails[0].equals(rails[1]), frame + " must omit its maker mark on compact cards");
        assert.ok(rails[2].equals(rails[0]), frame + " must restore its original rail after a compact preview");
        prints.push(Buffer.from(ctx.getImageData(0, 0, width, height).data));
      }
      assert.ok(!prints[1].equals(prints[0]));
      assert.ok(!prints[1].equals(prints[2]));
      assert.ok(prints[3].equals(prints[1]), "switching between card finishes must restore the same frame");
    }
  });

  await t.test("static gallery and cartridge covers keep their frame when the scene starts moving", async () => {
    const { artworkBounds, frameCoverBackground } = await server.ssrLoadModule("/src/art/artworkFrame.ts");
    for (const format of ["gallery", "strip"]) {
      assert.equal(frameCoverBackground("bleed", format), undefined);
      for (const frame of ["mount", "etching", "lunar"]) {
        const css = frameCoverBackground(frame, format);
        const cover = await loadImage(css.slice(4, -1));
        const { width, height } = cover;
        const canvas = createCanvas(width, height);
        const ctx = canvas.getContext("2d");
        const opening = artworkBounds(width, height, frame);
        const shellPixels = () => {
          ctx.clearRect(opening.left, opening.top, opening.width, opening.height);
          return Buffer.from(ctx.getImageData(0, 0, width, height).data);
        };
        ctx.drawImage(cover, 0, 0);
        const staticPixels = shellPixels();
        renderArt(canvas, { id: "jellyfish", time: 8, values: {}, palette: 0, seed: 8, artworkFrame: frame, compactFrame: true });
        assert.ok(staticPixels.equals(shellPixels()), frame + " must retain the same shell in the " + format + " thumbnail");
      }
    }
  });

  await t.test("framing and film titles survive portable saves and pre-framing projects open full bleed", async () => {
    const { firstProject, freshScene, restoreProject } = await server.ssrLoadModule("/src/project.ts");
    const { readBackup } = await server.ssrLoadModule("/src/variations/backup.ts");
    const project = firstProject();
    assert.equal(project.artworkFrame, "mount", "a new project opens with the archive card");
    assert.equal(restoreProject({ ...project, artworkFrame: "bleed" }).artworkFrame, "bleed");
    delete project.artworkFrame;
    assert.equal(restoreProject(project).artworkFrame, "bleed");
    const entry = {
      key: "00000000-0000-4000-8000-000000000001", scene: "koi", name: "Copper edition",
      projectTitle: "Held light", edit: freshScene("koi"), composition: { artworkFrame: "mount" },
    };
    const backup = () => new Blob([JSON.stringify({ version: 2, format: "glyph-studio/variation-library", variations: [entry] })]);
    const [restored] = await readBackup(backup());
    assert.equal(restored.name, "Copper edition");
    assert.equal(restored.projectTitle, "Held light");
    assert.equal(restored.composition.artworkFrame, "mount");
    for (const artworkFrame of ["etching", "lunar"]) {
      for (const revealStyle of ["atlas", "loom"]) {
        entry.composition.artworkFrame = artworkFrame;
        entry.edit = { ...freshScene("koi", 2, revealStyle), revealReverse: true };
        const [saved] = await readBackup(backup());
        assert.equal(saved.composition.artworkFrame, artworkFrame);
        assert.equal(saved.edit.revealStyle, revealStyle);
        assert.equal(saved.edit.revealReverse, true);
        assert.equal(restoreProject({ ...project, artworkFrame }).artworkFrame, artworkFrame);
      }
    }
    delete entry.projectTitle;
    delete entry.composition.artworkFrame;
    const [legacy] = await readBackup(backup());
    assert.equal(legacy.name, "Copper edition");
    assert.equal(legacy.projectTitle, undefined);
    assert.equal(legacy.composition.artworkFrame, undefined);
  });

  for (const { id } of presets) {
    const canvas = softwareCanvas(112, 80);
    const options = {
      id,
      seed: 8,
      palette: 0,
      values: {},
      image,
    };
    const draw = (time, extra) => {
      renderArt(canvas, { ...options, time, ...extra });
      return Buffer.from(canvas.rgba);
    };
    const blank = draw(0);
    const words = new Uint32Array(
      blank.buffer,
      blank.byteOffset,
      blank.byteLength / 4,
    );
    assert.equal(new Set(words).size, 1, id + " must begin blank");
    const sketch = draw(1.6);
    const finished = draw(8);
    assert.ok(
      !sketch.equals(blank) && !finished.equals(sketch),
      id + " should have visible construction",
    );
    assert.ok(draw(1.6).equals(sketch), id + " should resolve a seek exactly");
    assert.ok(!draw(8.6).equals(finished), id + " must keep moving after formation");
    if (collectionStudies.some((study) => study.id === id)) {
      const held = { formationTime: 6 };
      assert.ok(
        !draw(8, held).equals(draw(8.6, held)),
        id + " must keep moving when the scroll study holds its completed drawing",
      );
    }
    const loopStudy = [...fifthLook, ...marbleStudies].find(study => study.id === id);
    if (loopStudy) {
      const held = { formationTime: 6 };
      const [cue, period] = loopStudy.action.cycle;
      assert.ok(draw(0, held).equals(draw(period, held)), id + " returns to its opening pose");
      assert.ok(draw(cue, held).equals(draw(cue + period, held)), id + " repeats its contact pose");
      for (const control of presets.find(p => p.id === id).controls) {
        const responds = [-3, -1, 0, 2, 4].some(offset => {
          const low = draw(cue + offset, { ...held, values: { [control.key]: control.min } });
          const high = draw(cue + offset, { ...held, values: { [control.key]: control.max } });
          return !low.equals(high);
        });
        assert.ok(responds, id + " responds to " + control.label);
      }
    }
    assert.ok(
      !draw(2.2, { processingSpeed: 0.5 }).equals(draw(2.2, { processingSpeed: 2 })),
      id + " should develop at the selected rate",
    );
    assert.ok(
      draw(13, { processingSpeed: 0.5 }).equals(draw(13, { processingSpeed: 2 })),
      id + " should keep its authored motion at the same playhead",
    );
    assert.ok(!draw(8, { palette: 1 }).equals(finished), id + " must render its alternate palette");
    assert.ok(
      draw(8, { formationTime: 0 }).equals(blank),
      id + " should reset the independent study",
    );
    assert.ok(
      draw(1.6, { duration: 2 }).equals(draw(1.6 + collectionLeadIn(id, 2), { formationTime: 6 })),
      id + " should finish a short film",
    );
  }

  await t.test("export and proof frames match the preview and sample audio in real time", async () => {
    const { composeFrame } = await server.ssrLoadModule("/src/export/index.ts");
    const panel = softwareCanvas(112, 80);
    const preview = softwareCanvas(112, 80);
    const options = { id: "jellyfish", palette: 0, seed: 8, values: {}, processingSpeed: 0.5,
      revealStyle: "roller", revealReverse: true };
    const time = 2.7;
    const samples = [];
    const config = {
      ...options, includeCode: false, aspect: "landscape", duration: 20, fps: 30,
      audioAt(t) { samples.push(t); return 0.35; },
    };
    const actual = [];
    const output = {
      width: 112, height: 80,
      getContext: () => ({ drawImage: (image) => actual.push(Buffer.from(image.rgba)) }),
    };
    renderArt(preview, { ...options, time, duration: 20, audio: 0.35 });
    const createElement = document.createElement;
    document.createElement = () => panel;
    try {
      composeFrame(output, config, time);
      composeFrame(output, { ...config, duration: 1, projectDuration: 20 }, time);
    } finally {
      document.createElement = createElement;
    }
    assert.deepEqual(samples, [time, time]);
    for (const frame of actual) assert.ok(frame.equals(Buffer.from(preview.rgba)));
  });

  await t.test("a trimmed Ink Score uses the original cue frames for the artwork, code and soundtrack", async () => {
    const { composeFrame, exportFrameTime } = await server.ssrLoadModule("/src/export/index.ts");
    const cue = { id: "water", x: .5, y: .45, radius: .23, time: 6.5, hold: .8 };
    for (const fps of [30, 60]) {
      for (const [width, height] of [[108, 192], [156, 156], [192, 108]]) {
        const config = {
          id: "koi", motionVersion: 2, values: {}, palette: 0, seed: 8,
          aspect: "portrait", fps, duration: 20, includeCode: true,
          inkScore: { enabled: true, cues: [cue] },
        };
        const first = Math.floor((cue.time + .2) * fps);
        const cut = { ...config, projectDuration: config.duration, duration: 1.5, startTime: first / fps };
        const artHeight = height - Math.round(height / 3);
        const preview = createCanvas(width, artHeight);
        const regular = createCanvas(width, artHeight);
        const fullOutput = createCanvas(width, height);
        const cutOutput = createCanvas(width, height);
        const frame = surface => Buffer.from(surface.getContext("2d").getImageData(0, 0, width, artHeight).data);
        for (const index of [0, 1, Math.round(cut.duration * fps) - 1]) {
          const time = (first + index) / fps;
          const samples = [];
          const cutTime = exportFrameTime(cut, index);
          assert.equal(cutTime, time);
          renderArt(preview, { ...config, time });
          composeFrame(fullOutput, config, time);
          composeFrame(cutOutput, { ...cut, audioAt(at) { samples.push(at); return 0; } }, cutTime);
          assert.deepEqual(samples, [time]);
          assert.ok(frame(cutOutput).equals(frame(preview)), "export aperture equals the untrimmed artwork preview");
          assert.ok(fullOutput.data().equals(cutOutput.data()), "artwork and code agree on the exact source frame");
          if (index === 0) {
            renderArt(regular, { ...config, time, inkScore: undefined });
            assert.ok(!frame(regular).equals(frame(preview)), "fixture exercises an active cue at the cut boundary");
          }
        }
      }
    }
  });

  await t.test("print techniques have distinct openings and directions and resolve to identical finished ink", async () => {
    const { getSourceBlocks } = await server.ssrLoadModule("/src/art/source.ts");
    const { resolveSourceBlock } = await server.ssrLoadModule("/src/export/index.ts");
    for (const [id, motionVersion] of [["image", 2], ["jellyfish", 1], ["aurora", 2], ["blueHem", 2]]) {
      const canvas = softwareCanvas(112, 80);
      const frame = (formationTime, extra) => {
        renderArt(canvas, { id, motionVersion, image, time: 9, formationTime, seed: 8, palette: 0, values: {}, ...extra });
        return Buffer.from(canvas.rgba);
      };
      const blank = frame(0);
      const finished = frame(6);
      const artist = frame(2.6);
      assert.ok(frame(2.6, {revealStyle: "authored", revealReverse: true}).equals(artist));
      const midpoints = [];
      for (const revealStyle of ["bloom", "roller", "darkroom", "atlas", "loom"]) {
        for (const revealReverse of [false, true]) {
          const edit = {revealStyle, revealReverse};
          assert.ok(frame(0, edit).equals(blank));
          const early = frame(.85, edit);
          assert.ok(!early.equals(blank), id + " starts " + revealStyle);
          const middle = frame(2.6, edit);
          assert.ok(!middle.equals(early) && !middle.equals(artist));
          assert.ok(frame(6, edit).equals(finished));
          assert.ok(frame(2.6, edit).equals(middle));
          assert.ok(midpoints.every(other => !other.equals(middle)), id + " responds to the chosen technique and order");
          midpoints.push(middle);
        }
        const cues = getSourceBlocks(id, motionVersion, revealStyle);
        const opening = resolveSourceBlock(id, 0, "follow", 0, cues);
        const passes = { atlas: "traceStarAtlas", loom: "weaveSilk" };
        assert.equal(opening.symbol, passes[revealStyle] ?? "developPrint");
        assert.match(opening.text, new RegExp("function " + opening.symbol + "\\("));
        assert.equal(cues[0].symbol, getSourceBlocks(id, motionVersion)[0].symbol);
      }
    }
  });

  await t.test("portable variations retain speed and legacy backups open at normal speed", async () => {
    const { freshScene } = await server.ssrLoadModule("/src/project.ts");
    const { readBackup } = await server.ssrLoadModule("/src/variations/backup.ts");
    const edit = freshScene("koi");
    const backup = () => new Blob([JSON.stringify({
      version: 1,
      format: "glyph-studio/variation-library",
      variations: [{
        scene: "koi", key: "00000000-0000-4000-8000-000000000001", name: "Copper", edit,
      }],
    })]);
    edit.processingSpeed = 1.7;
    edit.revealStyle = "darkroom";
    edit.revealReverse = true;
    const saved = (await readBackup(backup()))[0].edit;
    assert.equal(saved.revealStyle, "darkroom");
    assert.equal(saved.revealReverse, true);
    for (const style of ["atlas", "loom"]) {
      edit.revealStyle = style;
      const current = (await readBackup(backup()))[0].edit;
      assert.equal(current.revealStyle, style);
      assert.equal(current.revealReverse, true);
    }
    edit.revealStyle = "invalid";
    await assert.rejects(readBackup(backup()), /invalid variation/);
    delete edit.revealStyle;
    delete edit.revealReverse;
    const earlier = (await readBackup(backup()))[0].edit;
    assert.equal(earlier.revealStyle, "authored");
    assert.equal(earlier.revealReverse, false);
    assert.equal((await readBackup(backup()))[0].edit.processingSpeed, 1.7);
      assert.equal((await readBackup(backup()))[0].edit.motionVersion, 2);
      delete edit.motionVersion;
      assert.equal((await readBackup(backup()))[0].edit.motionVersion, 1);
    delete edit.processingSpeed;
    assert.equal((await readBackup(backup()))[0].edit.processingSpeed, 1);
    edit.processingSpeed = 99;
    await assert.rejects(readBackup(backup()), /invalid variation/);
  });

  await t.test("Hebe recalls old titles and ink edits without renaming a personal edition", async () => {
    const { firstProject, freshScene, restoreInks, restoreProject, restoreTitle } =
      await server.ssrLoadModule("/src/project.ts");
    const { readBackup } = await server.ssrLoadModule("/src/variations/backup.ts");
    const edit = freshScene("iris");
    const draft = { ...firstProject(), id: "iris", name: "Iris", presetTitle: undefined, scenes: { iris: edit } };
    assert.equal(restoreProject(draft).name, "Hebe");
    assert.deepEqual(restoreTitle("iris", "Iris", false), { name: "Iris", presetTitle: false });
    const invalid = { ...edit, palette: 99, colorOverrides: ["wrong"] };
    assert.equal(restoreInks("iris", invalid).palette, 0);
    assert.equal(restoreInks("iris", invalid).colorOverrides, undefined);
    const { colors } = presets.find(scene => scene.id === "iris").palettes.at(-1);
    const palette = presets.find(scene => scene.id === "iris").palettes.length - 1;
    const repaired = restoreInks("iris", { ...edit, palette, colorOverrides: ["#123456", null] });
    assert.deepEqual(repaired.colorOverrides, ["#123456", ...colors.slice(1)]);
    const saved = { key: "00000000-0000-4000-8000-000000000001", name: "My proof",
      projectTitle: "Iris", presetTitle: false, scene: "iris", edit: repaired };
    const backup = new Blob([JSON.stringify({ version: 2, format: "glyph-studio/variation-library", variations: [saved] })]);
    const [copy] = await readBackup(backup);
    assert.equal(copy.presetTitle, false);
    assert.equal(copy.edit.palette, palette);
    assert.deepEqual(copy.edit.colorOverrides, repaired.colorOverrides);
  });

  await t.test("highlighting stays opt-in across drafts and portable variations", async () => {
    const { firstProject, restoreProject } = await server.ssrLoadModule("/src/project.ts");
    const { readBackup } = await server.ssrLoadModule("/src/variations/backup.ts");
    const project = firstProject();
    assert.equal(project.codeHighlight, "off");
    assert.equal(project.codeScrollHighlight, "off");
    const singleLine = { lines: 1, treatment: "block", strength: 65, color: "#83d8a8", speed: 1 };
    assert.deepEqual(project.codeBand, singleLine);
    assert.notEqual(firstProject().codeBand, project.codeBand);
    const legacyProject = { ...project };
    delete legacyProject.codeHighlight;
    delete legacyProject.codeScrollHighlight;
    delete legacyProject.codeBand;
    assert.equal(restoreProject(legacyProject).codeHighlight, "off");
    assert.equal(restoreProject(legacyProject).codeScrollHighlight, "off");
    assert.deepEqual(restoreProject(legacyProject).codeBand, singleLine);
    assert.deepEqual(restoreProject({ ...project, codeBand: {
      lines: 17, strength: 0, treatment: "broken", color: null, speed: 4,
    } }).codeBand, { ...singleLine, lines: 5, strength: 20, speed: 2 });
    assert.equal(restoreProject({ ...project, codeBand: { speed: -1 } }).codeBand.speed, 0.5);
    assert.equal(restoreProject({ ...project, codeBand: { speed: 1.68 } }).codeBand.speed, 1.7);
    assert.equal(restoreProject({ ...project, codeHighlight: "scene", codeScrollHighlight: "unknown" }).codeScrollHighlight, "off");
    assert.equal(restoreProject({ ...project, codeHighlight: "unknown" }).codeHighlight, "off");

    const variation = {
      key: "00000000-0000-4000-8000-000000000001",
      scene: project.id,
      name: "Blue ink",
      edit: project.scenes[project.id],
    };
    const backup = (composition, version = 2) => {
      const data = {
        version,
        format: "glyph-studio/variation-library",
        variations: [{ ...variation, composition }],
      };
      return new Blob([JSON.stringify(data)]);
    };
    for (const preset of ["off", "scene", "phosphor", "letterpress"]) {
      const composition = { codeHighlight: preset, includeCode: false };
      assert.equal(restoreProject({ ...project, ...composition }).codeHighlight, preset);
      assert.deepEqual((await readBackup(backup(composition)))[0].composition, composition);
    }
    for (const motion of ["off", "glide", "step", "sweep"]) {
      const composition = { codeScrollHighlight: motion, codeHighlight: "letterpress", includeCode: false };
      const restored = restoreProject({ ...project, ...composition });
      assert.equal(restored.codeScrollHighlight, motion);
      assert.equal(restored.codeHighlight, "letterpress");
      assert.deepEqual((await readBackup(backup(composition)))[0].composition, composition);
    }
    for (const [index, treatment] of ["block", "trail", "outline"].entries()) {
      const codeBand = { lines: index + 3, treatment, strength: 100, color: "#cca348", speed: 0.6 };
      const composition = { codeScrollHighlight: index === 0 ? "off" : "glide", codeBand };
      assert.deepEqual(restoreProject({ ...project, ...composition }).codeBand, codeBand);
      assert.deepEqual((await readBackup(backup(composition)))[0].composition, composition);
    }
    const bandWithoutSpeed = { ...singleLine };
    delete bandWithoutSpeed.speed;
    assert.deepEqual((await readBackup(backup({ codeBand: bandWithoutSpeed })))[0].composition.codeBand, singleLine);
    assert.deepEqual(restoreProject({ ...project, codeBand: bandWithoutSpeed }).codeBand, singleLine);
    for (const damaged of [
      { lines: 1.5 }, { lines: 6 }, { strength: 19 }, { strength: "65" },
      { speed: 2.1 }, { speed: 1.25 }, { color: "#fff" }, { treatment: "glow" },
    ]) {
      await assert.rejects(readBackup(backup({ codeBand: { ...singleLine, ...damaged } })), /invalid variation/);
    }
    const older = await readBackup(backup({ codeMode: "fixed" }, 1));
    assert.deepEqual(older[0].composition, { codeMode: "fixed" });
    await assert.rejects(readBackup(backup({ codeHighlight: "unknown" })), /invalid variation/);
    await assert.rejects(readBackup(backup({ codeScrollHighlight: "unknown" })), /invalid variation/);
  });

  await t.test(
    "both koi swim nose-first around the counterclockwise orbit",
    () => {
      for (const speed of [12, 55, 110])
        for (const fish of [0, 1]) {
          const scene = { seed: 8, value: { speed, separate: 62 }, time: 7 };
          const pose = koiOrbit(scene, fish);
          const next = koiOrbit({ ...scene, time: scene.time + 0.01 }, fish);
          assert.ok(next.heading < pose.heading);
          const point = (angle) => [
            pose.rx * Math.cos(angle),
            pose.ry * Math.sin(angle),
          ];
          const head = point(pose.heading),
            neck = point(pose.heading + pose.arc * 0.02),
            future = point(next.heading);
          const dot =
            (future[0] - head[0]) * (head[0] - neck[0]) +
            (future[1] - head[1]) * (head[1] - neck[1]);
          assert.ok(dot > 0, "snout must lead the body through its turn");
        }
    },
  );
});
