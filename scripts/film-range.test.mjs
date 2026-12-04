import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let vite, range, readBackup, freshScene, spans, transport;
before(async () => {
  globalThis.document = { querySelector: () => null };
  vite = await createServer({
    mode: "test", server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ getFilmRange: range } = await vite.ssrLoadModule("/src/filmRange.ts"));
  ({ readBackup } = await vite.ssrLoadModule("/src/variations/backup.ts"));
  ({ freshScene } = await vite.ssrLoadModule("/src/project.ts"));
  ({ forEachSoundSpan: spans } = await vite.ssrLoadModule("/src/audio/selection.ts"));
  ({ StudioTransport: transport } = await vite.ssrLoadModule("/src/audio/transport.ts"));
});
after(async () => {
  delete globalThis.document;
  await vite?.close();
});

test("cut boundaries use source frames, preserve wall time across fps changes and always leave a frame", () => {
  assert.equal(range(undefined, 20, 30).isWhole, true);
  const cut = { fps: 30, startFrame: 180, endFrame: 420 };
  for (const fps of [30, 60]) {
    const r = range(cut, 20, fps);
    assert.deepEqual([r.startFrame, r.endFrame, r.start, r.end, r.duration], [6*fps, 14*fps, 6, 14, 8]);
  }
  assert.equal(range(cut, 7, 30).duration, 1);
  const last = range(cut, 1, 60);
  assert.deepEqual([last.startFrame, last.endFrame], [59, 60]);
  const one = range({fps:60, startFrame:41, endFrame:42}, 1, 30);
  assert.equal(one.endFrame-one.startFrame, 1);
});

test("scored playback shows the frame covering the playhead, including floating-point boundaries and the end", async () => {
  const { playbackFrameAt } = await vite.ssrLoadModule("/src/filmRange.ts");
  for (const fps of [30, 60]) {
    const time = 37 / fps;
    assert.equal(playbackFrameAt(time - 1e-12, 20, fps), 37);
    assert.equal(playbackFrameAt(time - .001 / fps, 20, fps), 36);
    assert.equal(playbackFrameAt(time + .99 / fps, 20, fps), 37);
    assert.equal(playbackFrameAt(-3, 20, fps), 0);
    assert.equal(playbackFrameAt(20, 20, fps), 20*fps - 1);
    assert.equal(playbackFrameAt(45, 20, fps), 20*fps - 1);
  }
});

test("export proof finds settled frames, partial cues and the exact open boundaries of a still", async () => {
  const { getExportInkCues } = await vite.ssrLoadModule("/src/export/index.ts");
  const cue = (id, time) => ({ id, x: .5, y: .5, radius: .2, time, hold: .5 });
  const cues = [cue("later", 8), cue("earlier", 2)];
  for (const fps of [30, 60]) {
    const config = { ...freshScene("jellyfish"), id: "jellyfish", aspect: "portrait", fps, inkScore: { enabled: true, cues } };
    const whole = getExportInkCues(config, 0, 10 * fps);
    assert.deepEqual(whole.map(c => [c.id, c.number, c.frame, c.inFrame]), [
      ["earlier", 1, Math.round(2.3 * fps), true], ["later", 2, Math.round(8.3 * fps), true],
    ]);
    const tail = getExportInkCues(config, 3, fps);
    assert.equal(tail.length, 1);
    assert.deepEqual([tail[0].number, tail[0].frame, tail[0].underway], [1, 0, true]);
    const rise = getExportInkCues(config, 7.5, fps / 2 + 2);
    assert.equal(rise[0].frame, fps / 2 + 1);
    assert.deepEqual(getExportInkCues(config, 7.5, fps / 2 + 1), []);
    assert.equal(getExportInkCues(config, 3, 1)[0].number, 1);
    assert.deepEqual(getExportInkCues(config, 4, 1), []);
    assert.deepEqual(getExportInkCues({ ...config, inkScore: { enabled: false, cues } }, 0, 10 * fps), []);
    const longHold = { ...config, inkScore: { enabled: true, cues: [{ ...cues[1], hold: 6 }] } };
    const firstSettled = Math.ceil(2.36 * fps);
    assert.equal(getExportInkCues(longHold, 0, 10 * fps)[0].frame, firstSettled);
    assert.equal(getExportInkCues(longHold, 1, 9 * fps)[0].frame, firstSettled - fps);
  }
});

test("saved cuts round-trip through backups and old backups open on the full scene", async () => {
  const edit = freshScene("orangeCourt");
  const item = { key: "82b487a1-577d-4b7e-af78-c92e50662603", scene: "orangeCourt", edit, name: "Seville" };
  const read = version => readBackup(new File([JSON.stringify({
    format:"glyph-studio/variation-library", version, variations: [item],
  })], "cuts.json"));
  for (const version of [1, 2]) {
    assert.equal((await read(version))[0].edit.filmRange, undefined);
  }
  edit.filmRange = { startFrame: 180, endFrame: 420, fps: 30 };
  assert.deepEqual((await read(3))[0].edit.filmRange, edit.filmRange);
  edit.filmRange.endFrame = 180;
  await assert.rejects(read(3), /invalid variation/);
});

test("scores keep the original scene seconds in drafts, resets and portable cut variations", async (t) => {
  const { firstProject, restoreProject } = await vite.ssrLoadModule("/src/project.ts");
  const { downloadBackup } = await vite.ssrLoadModule("/src/variations/backup.ts");
  const project = firstProject();
  const cue = (id, time) => ({ id, x: .375, y: .6, radius: .2, aspect: 1.5, time, hold: .5 });
  const inkScore = { enabled: true, cues: [cue("shoulder", 6.5), cue("last", 117.25)] };
  const edit = { ...freshScene("koi"), inkScore, filmRange: { startFrame: 190, endFrame: 244, fps: 30 } };
  project.scenes.koi = edit;
  const restored = restoreProject(structuredClone(project));
  assert.deepEqual(restored.scenes.koi.inkScore, inkScore);
  assert.equal(restored.scenes.jellyfish.inkScore, undefined);
  assert.equal({ ...edit, ...freshScene("koi") }.inkScore, undefined);
  const entry = {
    key: "12800000-00ff-492a-8afe-000000000003", scene: "koi", name: "Ripples",
    composition: { duration: 120, fps: 60 }, edit,
  };
  const createElement = document.createElement;
  let savedUrl;
  document.createElement = () => ({ href: "", click() { savedUrl = this.href; } });
  try {
    t.mock.method(globalThis, "setTimeout", () => 0, { times: 1 });
    downloadBackup([entry]);
    const file = await (await fetch(savedUrl)).blob();
    assert.equal(JSON.parse(await file.text()).version, 4);
    const [saved] = await readBackup(file);
    assert.deepEqual(saved.edit.inkScore, inkScore);
    assert.deepEqual(saved.edit.filmRange, edit.filmRange);
  } finally {
    document.createElement = createElement;
    if (savedUrl) URL.revokeObjectURL(savedUrl);
  }
  const from = (version, patch) => readBackup(new Blob([JSON.stringify({
    format: "glyph-studio/variation-library", version, variations: [{ ...entry, edit: { ...edit, ...patch } }],
  })]));
  for (const version of [1, 2, 3]) {
    assert.equal((await from(version, { inkScore: undefined }))[0].edit.inkScore, undefined);
  }
  assert.deepEqual((await from(4, { inkScore: { ...inkScore, enabled: false } }))[0].edit.inkScore.cues, inkScore.cues);
  for (const bad of [{ ...inkScore, cues: [cue("duplicate", 1), cue("duplicate", 2)] },
    { ...inkScore, cues: [{ ...cue("outside", 2), x: 1.5 }] },
    { ...inkScore, cues: [1, 2, 3, 4].map(t => cue(String(t), t)) }]) {
    await assert.rejects(from(4, { inkScore: bad }), /invalid variation/);
  }
});

test("sound spans preserve leading silence, offset, partial loops, and sample-accurate block boundaries", () => {
  const source = Float32Array.from({length: 11}, (_, i) => i+1);
  const render = (start, count, settings) => {
    const out = new Float32Array(count);
    spans(start, count, source.length, 10, settings, (from, at, n) => {
      out.set(source.subarray(from, from+n), at);
    });
    return Array.from(out);
  };
  const s = {trimStart: .2, trimEnd: .5, offset: 1, loop: true};
  assert.deepEqual(render(8, 10, s), [0,0,3,4,5,3,4,5,3,4]);
  assert.deepEqual(render(8, 10, {...s, loop:false}), [0,0,3,4,5,0,0,0,0,0]);
  assert.deepEqual(render(0, 6, {...s, offset:-.2}), [5,3,4,5,3,4]);
  assert.deepEqual(render(1, 6, {...s, offset:0, trimEnd:.3}), [3,3,3,3,3,3]);
  assert.deepEqual([...render(8, 4, s), ...render(12, 6, s)], render(8, 10, s));
});

test("the preview loops the same audio samples on the audio clock even when rendering stalls", async t => {
  let context, active;
  function pcm(channels, length, sampleRate) {
    const data = Array.from({length:channels}, () => new Float32Array(length));
    return {numberOfChannels:channels, length, sampleRate, duration:length/sampleRate, getChannelData:i=>data[i]};
  }
  globalThis.AudioContext = class {
    currentTime=0; state="running"; destination={};
    constructor() { context=this; }
    createBuffer = pcm;
    createBufferSource() {
      active = {connect(){}, disconnect(){}, stop(){}, start(time, offset){this.offset=offset;}};
      return active;
    }
  };
  t.after(() => { delete globalThis.AudioContext; });
  const source=pcm(2, 100, 10);
  for (let channel=0; channel<2; channel++)
    source.getChannelData(channel).set(Array.from({length:100}, (_,i)=>10*channel+i+1));
  const player=new transport(12,0);
  player.configure(source,{trimStart:.2,trimEnd:.5,offset:3,loop:true});
  await player.mute(false);
  player.seek(2);
  player.loopStart=2;
  player.rangeEnd=5;
  await player.play();
  assert.equal(active.loop, true);
  assert.equal(active.buffer.duration,3);
  assert.deepEqual(Array.from(active.buffer.getChannelData(0).subarray(7,17)),[0,0,0,3,4,5,3,4,5,3]);
  assert.deepEqual(Array.from(active.buffer.getChannelData(1).subarray(12,16)),[15,13,14,15]);
  context.currentTime = 10.25;
  assert.equal(player.time(), 3.25);
  player.pause();
  assert.equal(player.time(),3.25);
  assert.equal(player.loopStart,null);
});
