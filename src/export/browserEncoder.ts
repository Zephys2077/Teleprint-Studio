import {
  AudioBufferSource, BufferTarget, CanvasSource, EncodedAudioPacketSource, Mp4OutputFormat,
  NullTarget, Output, Quality, type EncodedPacket,
  canEncodeAudio, canEncodeVideo,
} from "mediabunny";
import { RATE } from "../audio/pcm";
import { composeFrame, exportFrameTime, getFrameSize, type Aspect, type FrameConfig } from "./index";
import { prepareBrowserSoundtrack } from "./browserSoundtrack";

type Capability = { supported: boolean; reason?: string };
const checked = new Map<string, Promise<Capability>>();
const soundQuality = new Quality({ bitrate: 192000 });
let prepareAac: Promise<void> | undefined;

function enableAac() {
  return prepareAac ??= (async () => {
    if (!await canEncodeAudio("aac", { sampleRate: RATE, numberOfChannels: 2, quality: soundQuality })) {
      const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
      registerAacEncoder();
    }
  })().catch(error => {
    prepareAac = undefined;
    throw error;
  });
}

function pictureOptions(width: number, height: number) {
  const quality = new Quality({ bitrate: Math.round(width * height * 8) });
  return { codec: "avc" as const, quality, latencyMode: "quality" as const, contentHint: "detail" };
}

async function writeAudio(
  buffer: AudioBuffer, track: EncodedAudioPacketSource, signal?: AbortSignal,
) {
  // AAC codes blocks of 1024 samples. Preserve its signed priming timestamps,
  // but tell the MP4 player to stop precisely at the selected frame boundary.
  const packets: { packet: EncodedPacket; meta?: EncodedAudioChunkMetadata }[] = [];
  const encoder = new Output({ format: new Mp4OutputFormat(), target: new NullTarget() });
  const source = new AudioBufferSource({
    codec: "aac", quality: soundQuality,
    onEncodedPacket: (packet, meta) => packets.push({ packet, meta }),
  });
  encoder.addAudioTrack(source);
  try {
    await encoder.start();
    await source.add(buffer);
    await encoder.finalize();
  } catch (error) {
    await encoder.cancel().catch(() => {});
    throw error;
  }
  if (!packets.length) throw new Error("The device returned no encoded sound. Please retry or choose a silent export.");
  for (const { packet, meta } of packets) {
    signal?.throwIfAborted();
    const remaining = buffer.duration - packet.timestamp;
    if (remaining > .5 / RATE) {
      const cut = remaining < packet.duration ? packet.clone({ duration: remaining }) : packet;
      await track.add(cut, meta);
    }
  }
  track.close();
}

async function writeFilm(
  canvas: HTMLCanvasElement,
  frameCount: number,
  fps: number,
  soundtrack: AudioBuffer | null,
  paint: (frame: number) => void,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
) {
  const target = new BufferTarget();
  const output = new Output({ target, format: new Mp4OutputFormat({ fastStart: "in-memory" }) });
  const video = new CanvasSource(canvas, pictureOptions(canvas.width, canvas.height));
  output.addVideoTrack(video, { frameRate: fps });
  const audio = soundtrack && new EncodedAudioPacketSource("aac");
  if (audio) output.addAudioTrack(audio);
  let complete = false;
  try {
    signal?.throwIfAborted();
    await output.start();
    if (audio && soundtrack) await writeAudio(soundtrack, audio, signal);
    let lastYield = performance.now();
    for (let i = 0; i < frameCount; i++) {
      signal?.throwIfAborted();
      paint(i);
      await video.add(i / fps, 1 / fps);
      onProgress(.95 * (i + 1) / frameCount);
      if (performance.now() - lastYield > 40) {
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        lastYield = performance.now();
      }
    }
    signal?.throwIfAborted();
    onProgress(.97);
    await output.finalize();
    complete = true;
    signal?.throwIfAborted();
    if (!target.buffer) throw new Error("The film could not be packaged. Please retry the export.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } finally {
    if (!complete) await output.cancel().catch(() => {});
  }
}

function decodesPicture(blob: Blob, width: number, height: number) {
  const video = document.createElement("video");
  const url = URL.createObjectURL(blob);
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  return new Promise<boolean>(resolve => {
    const finish = (ok: boolean) => {
      clearTimeout(timeout);
      video.onloadeddata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    const timeout = setTimeout(() => finish(false), 8000);
    video.onerror = () => finish(false);
    video.onloadeddata = () => finish(video.videoWidth === width && video.videoHeight === height);
    video.src = url;
    video.load();
  });
}

async function tryFormat(aspect: Aspect, fps: number, withAudio: boolean): Promise<Capability> {
  const [width, height] = getFrameSize(aspect);
  if (!window.isSecureContext || typeof VideoEncoder === "undefined") {
    return { supported: false, reason: "HD film encoding is unavailable in this browser. Try a recent browser over HTTPS, or continue in the local studio." };
  }
  const canvas = document.createElement("canvas");
  try {
    if (!await canEncodeVideo("avc", { ...pictureOptions(width, height), width, height, frameRate: fps })) {
      return { supported: false, reason: "This device cannot encode H.264 in this canvas size. Try another format or finish in the local studio." };
    }
    if (withAudio) await enableAac();
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return { supported: false, reason: "This browser cannot render an HD canvas." };
    const count = 3;
    const sound = withAudio ? new AudioBuffer({ length: RATE * count / fps, numberOfChannels: 2, sampleRate: RATE }) : null;
    const sample = await writeFilm(canvas, count, fps, sound, i => {
      context.fillStyle = i % 2 ? "#395247" : "#20342e";
      context.fillRect(0, 0, width, height);
    }, () => {});
    if (!await decodesPicture(sample, width, height)) throw new Error("playback");
    return { supported: true };
  } catch {
    return { supported: false, reason: withAudio
      ? "This browser could not make and play an HD MP4 with sound. Try switching off the exported soundtrack or use the local studio."
      : "This browser could not make and play an HD MP4. Save your variation or use the local studio." };
  } finally {
    canvas.width = canvas.height = 1;
  }
}

export async function probeBrowserMP4(
  aspect: Aspect, fps: number, duration: number, withAudio: boolean,
): Promise<Capability> {
  if (fps !== 30) return { supported: false, reason: "Choose 30 fps for browser video export." };
  if (!Number.isFinite(duration) || duration <= 0 || Math.round(duration * fps) > 20 * fps) {
    return { supported: false, reason: "Choose a range of up to 20 seconds for browser video export." };
  }
  const key = [aspect, fps, withAudio].join("/");
  let result = checked.get(key);
  if (!result) {
    result = tryFormat(aspect, fps, withAudio);
    checked.set(key, result);
    // Transient device or memory failures should be recoverable on the next attempt.
    void result.then(({ supported }) => { if (!supported) checked.delete(key); }, () => checked.delete(key));
  }
  return result;
}

export async function exportBrowserMP4(
  config: FrameConfig, onProgress: (fraction: number) => void, signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  onProgress(0);
  const support = await probeBrowserMP4(config.aspect, config.fps, config.duration, Boolean(config.soundtrack));
  if (!support.supported) throw new Error(support.reason);
  signal?.throwIfAborted();
  const frameCount = Math.max(1, Math.round(config.duration * config.fps));
  const start = Math.max(0, config.startTime ?? 0);
  const soundtrack = config.soundtrack
    ? await prepareBrowserSoundtrack(config.soundtrack, start, frameCount / config.fps, signal)
    : null;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = getFrameSize(config.aspect);
  try {
    const blob = await writeFilm(canvas, frameCount, config.fps, soundtrack, i => {
      composeFrame(canvas, config, exportFrameTime(config, i));
    }, onProgress, signal);
    onProgress(1);
    return blob;
  } finally {
    canvas.width = canvas.height = 1;
  }
}
