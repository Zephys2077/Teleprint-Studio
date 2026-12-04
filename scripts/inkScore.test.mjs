import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { createCanvas, Path2D } from "@napi-rs/canvas";

const cue = { id: "detail", x: 0.56, y: 0.42, radius: 0.18, time: 0.9, hold: 1.0 };
const score = { enabled: true, cues: [cue] };

function canvas(width, height) {
  const result = createCanvas(width, height);
  const get = result.getContext.bind(result);
  result.getContext = (kind, options) => kind === "2d" ? get(kind, options) : null;
  return result;
}

function photo(width, height) {
  const image = canvas(width, height);
  const ctx = image.getContext("2d");
  ctx.fillStyle = "#eaa964";
  ctx.fillRect(width * .46, height * .33, width * .29, height * .24);
  ctx.fillStyle = "#6fd5ac";
  ctx.fillRect(width * .3, height * .61, width * .14, height * .12);
  return Object.assign(image, {complete: true, naturalWidth: width, naturalHeight: height});
}

test("Ink Score uses scene time and existing marks throughout the catalogue", async t => {
  const server = await createServer({ mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] } });
  const oldPath = globalThis.Path2D, oldDocument = globalThis.document;
  globalThis.Path2D = Path2D;
  globalThis.document = { querySelector: () => null, createElement: () => canvas(1, 1) };
  t.after(async () => {
    await server.close();
    if (oldPath === undefined) delete globalThis.Path2D; else globalThis.Path2D = oldPath;
    if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
  });
  const {presets, renderArt, renderInkReference, inspectInkPoint, projectInkCue} = await server.ssrLoadModule("/src/art/index.ts");
  const {normalizeInkScore, isInkScore, inkRelease, activeInkCues, applyInkScore} =
    await server.ssrLoadModule("/src/art/inkScore.ts");
  const {composeFrame, exportFrameTime} = await server.ssrLoadModule("/src/export/index.ts");
  const options = {motionVersion: 2, time: 0, duration: 20, seed: 8, palette: 0, values: {}};
  const sizes = [[117, 208], [156, 156], [208, 117]];

  await t.test("scores stay bounded and malformed or duplicate cues cannot enter a backup", () => {
    const invalid = {id:"bad", x: NaN, y: .5, time:1};
    assert.deepEqual(normalizeInkScore(null), {enabled:false, cues:[]});
    const cleaned = normalizeInkScore({enabled:true, cues:[null, invalid, cue, cue,
      {...cue,id:"second",radius:3,hold:-2}, {...cue,id:"third",x:2}, {...cue,id:"fourth"}]});
    assert.equal(cleaned.cues.length, 3);
    assert.equal(cleaned.cues[1].radius, .5);
    assert.equal(cleaned.cues[1].hold, .2);
    assert.equal(cleaned.cues[2].x, 1);
    assert.ok(isInkScore(cleaned));
    assert.ok(!isInkScore({enabled:true,cues:[cue,cue]}));
    assert.ok(!isInkScore({enabled:true,cues:[{...cue, time:Infinity}]}));
  });

  await t.test("all 76 presets and a photo emphasize early strokes and return to the exact ordinary frame", () => {
    assert.equal(presets.filter(p => p.id !== "image").length, 76);
    for (const [i, preset] of presets.entries()) {
      const [w,h] = sizes[i % sizes.length], reference = canvas(w,h), directed = canvas(w,h);
      const art = {...options, id:preset.id, ...(preset.id === "image" ? {image:photo(w,h)} : {})};
      const point = inspectInkPoint(w,h,{...art,time:cue.time},cue);
      assert.ok(point.nearest, preset.name+" must have a printable mark");
      const selected = {enabled:true,cues:[{...cue,...point.nearest,aspect:w/h}]};
      const drawAt = time => {
        renderArt(reference,{...art,time});
        renderArt(directed,{...art,time,inkScore:selected});
        return reference.data().equals(directed.data());
      };
      assert.ok(drawAt(.6), preset.name+" before cue");
      assert.ok(!drawAt(1.45), preset.name+" early cue");
      assert.ok(drawAt(cue.time+cue.hold+inkRelease+.04), preset.name+" release");
      assert.ok(drawAt(11), preset.name+" completed film");
      assert.ok(!drawAt(1.45), preset.name+" backward seek");
    }
  });

  await t.test("a late cue keeps exact source time on a trimmed export, including art, frame and code", () => {
    const active = {enabled:true,cues:[{...cue,time:8.3,hold:1.8}]};
    const full = { ...options,id:"orangeCourt",aspect:"portrait",artworkFrame:"mount",fps:30,
      includeCode:true, inkScore:active };
    const cut = {...full, duration:2.5, projectDuration:20, startTime:8.5};
    const w=162,h=288, first=canvas(w,h), second=canvas(w,h), native=canvas(w,h);
    for (const frame of [0,15,50,74]) {
      const time = exportFrameTime(cut,frame);
      composeFrame(first,full,(255+frame)/30);
      composeFrame(second,cut,time);
      composeFrame(native,{...cut,inkScore:undefined},time);
      assert.ok(first.data().equals(second.data()), "cut frame "+frame);
      assert.equal(native.data().equals(second.data()),time>=8.3+1.8+inkRelease);
    }
  });

  await t.test("the placement proof shows the current pose on a blank opening and ignores transparent gaps", () => {
    for (const [w,h] of sizes) {
      const art = {...options,id:"image",image:photo(w,h)};
      const blank = canvas(w,h), ready = canvas(w,h);
      renderArt(blank,art);
      renderInkReference(ready,art);
      assert.ok(!blank.data().equals(ready.data()));
      const tap = inspectInkPoint(w,h,art,{x:.08,y:.08,radius:.05});
      assert.equal(tap.count,0);
      assert.ok(tap.nearest);
      assert.ok(inspectInkPoint(w,h,art,{...tap.nearest,radius:.05}).count > 0);
      const image = photo(w,h);
      image.getContext("2d").clearRect(0,0,w,h);
      assert.deepEqual(inspectInkPoint(w,h,{...art,image},cue),{count:0,nearest:null});
    }
  });

  await t.test("a score can be scrubbed independently from the live formation-study pose", () => {
    const art = {...options,id:"koi",time:8.7,formationTime:1.4};
    const native = canvas(160,160), scored = canvas(160,160);
    renderArt(native,art);
    renderArt(scored,{...art,inkScore:score,inkScoreTime:0});
    assert.ok(native.data().equals(scored.data()));
    renderArt(scored,{...art,inkScore:score,inkScoreTime:1.4});
    assert.ok(!native.data().equals(scored.data()));
  });

  await t.test("a printed detail keeps its original color as a cue rises, overlaps, and releases", () => {
    const center = {...cue, x:.5, y:.5};
    const delayed = {...center, id:"repeat", time:center.time + .11};
    const tested = {enabled:true, cues:[center, delayed]};
    const original = Uint8Array.from([189, 131, 83, 64]);
    for (const atmosphere of [false, true]) {
      for (const elapsed of [.075, .18, .36, .72, 1.35, 1.58]) {
        const pixels = new Uint8Array(9 * 9 * 4);
        const middle = 4 * (4 * 9 + 4);
        pixels.set(original, middle);
        pixels.set(original, 0);
        const grid = {cols:9, rows:9, data:atmosphere ? new Uint8Array(pixels.length) : pixels,
          atmosphere:atmosphere ? {pixels, width:9, height:9} : undefined};
        const exposures = activeInkCues(tested, center.time + elapsed, c => c);
        applyInkScore(grid, grid.data, undefined, 1, exposures, 0);
        assert.deepEqual(pixels.slice(middle, middle + 4), original);
        assert.ok(pixels[0] < original[0], "surrounding marks ease toward paper");
      }
    }
  });

  await t.test("a cue on clear paper leaves a custom image and its other cues undisturbed", () => {
    const image = photo(160, 160);
    const art = {...options, id:"image", image, time:8.62, values:{cameraFixed:1}};
    const empty = {...cue, x:.08, y:.08, time:8, radius:.05};
    const printed = {...cue, id:"printed", x:.58, y:.42, time:8.46};
    const frame = cues => {
      const result = canvas(160, 160);
      renderArt(result, {...art, inkScore:{enabled:true, cues}});
      return result.data();
    };
    const base = frame([]), visible = frame([printed]);
    assert.ok(!base.equals(visible));
    assert.ok(base.equals(frame([empty])));
    assert.ok(visible.equals(frame([empty, printed])));
  });

  await t.test("photo anchors follow portrait and landscape fitting; numeric placement round-trips", () => {
    const subject = {...options,id:"image",image:photo(160,90),values:{cameraFixed:1}};
    const from = {...cue,x:.75,y:.5,aspect:16/9};
    const at = projectInkCue(from,90,160,subject);
    assert.ok(Math.abs(at.x-.75)<.001 && Math.abs(at.y-.5)<.001);
    const back = projectInkCue({...from,...at,aspect:9/16},160,90,subject);
    assert.ok(Math.abs(back.x-from.x)<.001 && Math.abs(back.radius-from.radius)<.001);
  });

  await t.test("a cropped cat detail cannot dim a portrait, and a visible detail stays on its painted panel", () => {
    const art = {...options, id:"orangeCourt", time:8.7};
    const source = {...cue, x:.01, y:.02, time:8, aspect:16/9};
    const native = canvas(117, 208), scored = canvas(117, 208);
    renderArt(native, art);
    renderArt(scored, {...art, inkScore:{enabled:true, cues:[source]}});
    assert.ok(native.data().equals(scored.data()));
    const visible = {...source, x:.5, y:.5};
    const projected = projectInkCue(visible, 117, 208, art);
    assert.ok(projected.y > 0 && projected.y < .4, "maps to the establishing panel");
    const back = projectInkCue({...visible, ...projected, aspect:9/16}, 208, 117, art);
    for (const axis of ["x", "y", "radius"]) assert.ok(Math.abs(back[axis] - visible[axis]) < .001);
    renderArt(scored, {...art, inkScore:{enabled:true, cues:[visible]}});
    assert.ok(!native.data().equals(scored.data()));
  });
});
