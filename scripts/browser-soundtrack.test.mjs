import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { createServer } from "vite";

let server, encodePCM, prepareBrowserSoundtrack;
const rate = 48000;
class TestBuffer {
  constructor({ length, sampleRate, numberOfChannels }) {
    this.length = length;
    this.sampleRate = sampleRate;
    this.numberOfChannels = numberOfChannels;
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(channel) { return this.channels[channel]; }
}

before(async () => {
  globalThis.AudioBuffer = TestBuffer;
  server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ encodePCM } = await server.ssrLoadModule("/src/audio/pcm.ts"));
  ({ prepareBrowserSoundtrack } = await server.ssrLoadModule("/src/export/browserSoundtrack.ts"));
});
after(async () => { delete globalThis.AudioBuffer; await server?.close(); });

test("the compact demo contains the original stereo samples and retains its saved fingerprint", async () => {
  const source = new URL("../public/audio/tidal-drift.wav", import.meta.url);
  const wav = await readFile(source);
  const { demoHash } = await server.ssrLoadModule("/src/audio/library.ts");
  assert.equal(createHash("sha256").update(wav).digest("hex"), demoHash);
  const decoded = file => {
    const result = spawnSync(ffmpeg.path, ["-v", "error", "-i", fileURLToPath(file),
      "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1"], { maxBuffer: 4 * 1024 * 1024, windowsHide: true });
    assert.equal(result.status, 0, result.stderr?.toString());
    return result.stdout;
  };
  assert.deepEqual(decoded(new URL("tidal-drift.flac", source)), decoded(source));
});

test("a browser cut preserves sample timing through lead-in silence, offsets and tight loops", async () => {
  const file = encodePCM({
    length: 40, numberOfChannels: 2,
    getChannelData: channel => Float32Array.from({ length: 40 }, (_, i) => (channel ? -1 : 1) * (i + 1) / 32768),
  });
  for (const offset of [-9, 0, 13]) {
    for (const span of [1, 7]) {
      for (const loop of [false, true]) {
        const track = { file, trimStart: 4/rate, trimEnd: (4+span)/rate, offset: offset/rate, loop };
        const audio = await prepareBrowserSoundtrack(track, 6/rate, 31/rate);
        assert.equal(audio.length, 31);
        for (let i = 0; i < 31; i++) {
          const elapsed = 6 + i - offset;
          const wanted = elapsed < 0 || (!loop && elapsed >= span) ? 0 : 5 + elapsed % span;
          assert.equal(Math.round(audio.getChannelData(0)[i] * 32768), wanted);
          assert.equal(Math.abs(audio.getChannelData(1)[i] * 32768 + wanted), 0);
        }
      }
    }
  }
});

test("a short cut reads only the WAV header and the selected PCM, and honours cancellation", async () => {
  const file = encodePCM(new TestBuffer({ length: 5*rate, sampleRate: rate, numberOfChannels: 2 }));
  const reads = [];
  const observed = {
    size: file.size,
    slice(start, end) { reads.push([start, end]); return file.slice(start, end); },
  };
  const track = { file: observed, trimStart: 0, trimEnd: 0, offset: 0, loop: false };
  await prepareBrowserSoundtrack(track, 4, 1/30);
  assert.deepEqual(reads, [[0,65536], [44+4*rate*4,44+4*rate*4+1600*4]]);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(prepareBrowserSoundtrack(track, 4, 1/30, controller.signal), { name: "AbortError" });
});
