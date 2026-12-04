import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { prepareSoundtrack, SAMPLE_RATE } from './media.mjs';

function stereoWav(samples) {
  const bytes = Buffer.alloc(44 + samples.length * 4);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(SAMPLE_RATE, 24);
  bytes.writeUInt32LE(SAMPLE_RATE * 4, 28);
  bytes.writeUInt16LE(4, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(samples.length * 4, 40);
  samples.forEach((value, i) => {
    bytes.writeInt16LE(value, 44 + i * 4);
    bytes.writeInt16LE(-value, 46 + i * 4);
  });
  return bytes;
}

test('export soundtrack applies trim, delay, repeat and negative proof offsets at the sample boundary', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'glyph-studio-audio-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = join(dir, 'source.wav');
  await writeFile(source, stereoWav([11, 22, 33, 44, 55, 66]));

  for (const [name, first, last, delay, loop, expected] of [
    ['delayed selection', 1, 4, 2, false, [0, 0, 22, 33, 44, 0, 0]],
    ['proof starting inside a repeated selection', 1, 4, -2, true, [44, 22, 33, 44, 22, 33, 44]],
    ['one-sample loop', 4, 5, 0, true, [55, 55, 55, 55, 55, 55, 55]],
    ['proof beyond a non-repeating selection', 2, 5, -8, false, [0, 0, 0, 0, 0, 0, 0]],
  ]) {
    await t.test(name, async () => {
      const output = join(dir, 'aligned.pcm');
      await prepareSoundtrack(source, output, {
        trimStart: first / SAMPLE_RATE,
        trimEnd: last / SAMPLE_RATE,
        offset: delay / SAMPLE_RATE,
        loop,
      }, expected.length / SAMPLE_RATE, new AbortController().signal);
      const result = await readFile(output);
      assert.deepEqual(result, stereoWav(expected).subarray(44));
    });
  }
});

