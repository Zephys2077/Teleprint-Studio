import { RATE, readPCM } from "../audio/pcm";
import { forEachSoundSpan } from "../audio/selection";
import type { Soundtrack } from "./index";

/** The studio normalizes imported audio to 48 kHz stereo PCM. Read only its
 * header and the parts used by this cut, even when the original is an hour long. */
async function pcmHeader(file: Blob) {
  const header = await file.slice(0, 65536).arrayBuffer();
  const { offset } = readPCM(header);
  const bytes = new DataView(header).getUint32(offset - 4, true);
  return { offset, frames: Math.floor(Math.min(bytes, file.size - offset) / 4) };
}

export async function prepareBrowserSoundtrack(
  track: Soundtrack,
  startTime: number,
  duration: number,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  const { offset, frames } = await pcmHeader(track.file);
  const count = Math.round(duration * RATE);
  const start = Math.round(startTime * RATE);
  // A looping selection can cross the trim boundary, then repeat an entire
  // segment. Read each segment once, including a one-sample loop.
  const regions = new Map<number, number>();
  forEachSoundSpan(start, count, frames, RATE, track, (source, _target, length) => {
    regions.set(source, Math.max(length, regions.get(source) ?? 0));
  });
  const pieces = new Map<number, DataView>();
  for (const [source, length] of regions) {
    signal?.throwIfAborted();
    const firstByte = offset + source * 4;
    const bytes = await track.file.slice(firstByte, firstByte + length * 4).arrayBuffer();
    pieces.set(source, new DataView(bytes));
  }
  signal?.throwIfAborted();
  const buffer = new AudioBuffer({ numberOfChannels: 2, length: count, sampleRate: RATE });
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  forEachSoundSpan(start, count, frames, RATE, track, (source, target, length) => {
    const view = pieces.get(source)!;
    for (let i = 0; i < length; i++) {
      left[target + i] = view.getInt16(i * 4, true) / 32768;
      right[target + i] = view.getInt16(i * 4 + 2, true) / 32768;
    }
  });
  return buffer;
}
