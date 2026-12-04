import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { once } from 'node:events';

const require = createRequire(import.meta.url);
export const SAMPLE_RATE = 48_000;
const FRAME_BYTES = 4;
export const MAX_TRACK_SECONDS = 3600;
export const MAX_TRACK_BYTES = 720 * 1024 * 1024;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function launch(bin, args, inputs = 'ignore') {
  const child = spawn(bin, args, { windowsHide: true, stdio: [inputs, 'ignore', 'pipe'] });
  let detail = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { detail = (detail + chunk).slice(-6000); });
  const completed = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(detail.trim().split(/\r?\n/).slice(-4).join(' ') || 'FFmpeg stopped before finishing.'));
    });
  });
  // A process can exit while its caller is still awaiting a request body.
  completed.catch(() => {});
  child.stdin?.on('error', () => {});
  return { child, completed };
}

const candidates = () => {
  const found = [process.env.FFMPEG_PATH];
  try { found.push(require('@ffmpeg-installer/ffmpeg').path); } catch { /* Optional for system installs. */ }
  try { found.push(require('ffmpeg-static')); } catch { /* Also support a separately installed static binary. */ }
  found.push('ffmpeg');
  if (process.platform === 'win32') found.push('D:/TouchDesigner/bin/ffmpeg.exe');
  return [...new Set(found.filter(Boolean))];
};

let discovery;
export function findMediaTools() {
  discovery ??= (async () => {
    let decoder;
    for (const bin of candidates()) {
      try {
        const child = spawn(bin, ['-hide_banner', '-encoders'], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
        child.stdout.setEncoding('utf8');
        let list = '';
        child.stdout.on('data', (chunk) => { list += chunk; });
        const [code] = await once(child, 'close');
        if (code !== 0) continue;
        decoder ??= bin;
        if (/\blibx264\s/.test(list) && /\baac\s/.test(list)) return { decoder: bin, encoder: bin };
      } catch { /* Read the next install location. */ }
    }
    return { decoder, encoder: undefined };
  })();
  return discovery;
}

export async function decodeTrack(input, output, signal) {
  const { decoder } = await findMediaTools();
  if (!decoder) throw new ApiError(503, 'Install FFmpeg or set FFMPEG_PATH, then restart the local service.');
  if (signal.aborted) throw new Error('Audio import cancelled.');
  const { child, completed } = launch(decoder, [
    '-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
    '-protocol_whitelist', 'file,pipe', '-format_whitelist', 'mp3,flac,wav,aac,mov,ogg,aiff,matroska,webm',
    '-i', input, '-map', '0:a:0', '-vn', '-sn', '-dn',
    '-t', String(MAX_TRACK_SECONDS + 1), '-ac', '2', '-ar', String(SAMPLE_RATE),
    '-c:a', 'pcm_s16le', '-map_metadata', '-1', '-f', 'wav', output,
  ]);
  const stop = () => child.kill();
  signal.addEventListener('abort', stop, { once: true });
  try {
    await completed;
  } catch {
    throw new ApiError(422, 'This file could not be decoded as audio. Choose a readable MP3, FLAC or WAV file.');
  } finally {
    signal.removeEventListener('abort', stop);
  }
  const info = await inspectWav(output);
  if (info.samples > MAX_TRACK_SECONDS * SAMPLE_RATE) throw new ApiError(413, 'Choose an audio track shorter than one hour.');
}

async function inspectWav(path) {
  const fd = await open(path);
  try {
    const { size } = await fd.stat();
    const head = Buffer.alloc(40);
    if ((await fd.read(head, 0, 12, 0)).bytesRead < 12 || head.toString('ascii', 0, 4) !== 'RIFF' || head.toString('ascii', 8, 12) !== 'WAVE') {
      throw new ApiError(422, 'The soundtrack must be a decoded PCM WAV.');
    }
    let valid = false;
    let offset = 12;
    while (offset + 8 <= size) {
      await fd.read(head, 0, 8, offset);
      const type = head.toString('ascii', 0, 4);
      const bytes = head.readUInt32LE(4);
      offset += 8;
      if (type === 'fmt ' && bytes >= 16 && offset + Math.min(bytes, 40) <= size) {
        await fd.read(head, 0, Math.min(bytes, 40), offset);
        const fmt = head.readUInt16LE(0);
        valid = (fmt === 1 || (fmt === 65534 && bytes >= 40 && head.readUInt32LE(24) === 1))
          && head.readUInt16LE(2) === 2 && head.readUInt32LE(4) === SAMPLE_RATE && head.readUInt16LE(14) === 16;
      }
      if (type === 'data') {
        if (!valid) throw new ApiError(422, 'The soundtrack must be stereo, 48 kHz, 16-bit PCM WAV.');
        const samples = Math.floor(Math.min(bytes, size - offset) / FRAME_BYTES);
        if (!samples) throw new ApiError(422, 'The soundtrack contains no samples.');
        return { offset, samples };
      }
      offset += bytes + (bytes % 2);
    }
    throw new ApiError(422, 'The WAV file has no audio samples.');
  } finally {
    await fd.close();
  }
}

// Copy only audio that lands inside the export window. Sample indexing also handles
// negative offsets and looping a trimmed section without AAC/MP3 seek rounding.
export async function prepareSoundtrack(path, destination, settings, duration, signal) {
  const { offset, samples } = await inspectWav(path);
  const start = Math.max(0, Math.round(settings.trimStart * SAMPLE_RATE));
  const end = Math.min(samples, Math.round(settings.trimEnd * SAMPLE_RATE));
  if (end <= start) throw new ApiError(422, 'Choose an audio range that contains samples.');
  const delay = Math.round(settings.offset * SAMPLE_RATE);
  const length = Math.round(duration * SAMPLE_RATE);
  const source = await open(path, 'r');
  let target;
  try {
    target = await open(destination, 'w');
    const block = Buffer.alloc(64 * 1024 * FRAME_BYTES);
    const span = end - start;
    // A one-sample trim can legally loop through a whole movie. Keep short
    // loops in memory and double filled segments instead of issuing tiny reads.
    const loopBytes = settings.loop && span * FRAME_BYTES <= block.length
      ? Buffer.alloc(span * FRAME_BYTES) : undefined;
    if (loopBytes) {
      const segment = await source.read(loopBytes, 0, loopBytes.length, offset + start * FRAME_BYTES);
      if (segment.bytesRead !== loopBytes.length) throw new ApiError(422, 'The trimmed soundtrack is incomplete.');
    }
    let tick = 0;
    while (tick < length) {
      if (signal.aborted) throw new Error('Export cancelled.');
      const local = tick - delay;
      let count = Math.min(block.length / FRAME_BYTES, length - tick);
      if (local < 0 || (!settings.loop && local >= span)) {
        if (local < 0) count = Math.min(count, -local);
        block.fill(0, 0, count * FRAME_BYTES);
      } else if (loopBytes) {
        const position = (local % span) * FRAME_BYTES;
        const wanted = count * FRAME_BYTES;
        let filled = loopBytes.copy(block, 0, position, position + wanted);
        if (filled < wanted) filled += loopBytes.copy(block, filled, 0, Math.min(position, wanted - filled));
        while (filled < wanted) filled += block.copy(block, filled, 0, Math.min(filled, wanted - filled));
      } else {
        const sample = start + (local % span);
        count = Math.min(count, end - sample);
        const wanted = count * FRAME_BYTES;
        const read = await source.read(block, 0, wanted, offset + sample * FRAME_BYTES);
        if (read.bytesRead !== wanted) throw new ApiError(422, 'The soundtrack ended while reading its samples.');
      }
      let bytesDone = 0;
      while (bytesDone < count * FRAME_BYTES) {
        const result = await target.write(block, bytesDone, count * FRAME_BYTES - bytesDone);
        bytesDone += result.bytesWritten;
      }
      tick += count;
    }
  } finally {
    await source.close();
    await target?.close();
  }
}

export async function createEncoder(job) {
  const { encoder } = await findMediaTools();
  if (!encoder) throw new ApiError(503, 'HD video requires FFmpeg with libx264 and AAC. Install the packaged dependencies or set FFMPEG_PATH, then restart the local service.');
  const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
    '-f', 'image2pipe', '-framerate', String(job.fps), '-probesize', '32', '-c:v', 'png', '-i', 'pipe:0'];
  if (job.audio) args.push('-f', 's16le', '-ar', String(SAMPLE_RATE), '-ac', '2', '-i', join(job.dir, 'timeline.pcm'));
  args.push('-map', '0:v:0');
  if (job.audio) args.push('-map', '1:a:0', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '256k');
  // Canvas PNG is sRGB. Convert its transfer curve as well as its RGB/YUV matrix.
  args.push('-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv444p,colorspace=ispace=bt709:iprimaries=bt709:itrc=srgb:irange=tv:all=bt709:range=tv:format=yuv420p,setsar=1',
    '-c:v', 'libx264', '-threads', '4', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart', '-f', 'mp4', join(job.dir, 'movie.mp4'));
  return launch(encoder, args, 'pipe');
}

