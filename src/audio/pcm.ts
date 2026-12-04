import { getMediaService } from "../mediaService";

export const RATE = 48000;
export function readPCM(bytes: ArrayBuffer): {
  offset: number;
  frames: number;
  rate: number;
} {
  const data = new DataView(bytes);
  const tag = (p: number) =>
    String.fromCharCode(...new Uint8Array(bytes, p, 4));
  if (bytes.byteLength < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE")
    throw new Error("Invalid WAV returned by decoder.");
  let rate = 0;
  for (let p = 12; p + 8 <= data.byteLength; ) {
    const size = data.getUint32(p + 4, true);
    const body = p + 8;
    if (tag(p) === "fmt " && size >= 16 && body + 16 <= data.byteLength) {
      const format = data.getUint16(body, true);
      const codec =
        format === 0xfffe && size >= 40
          ? data.getUint16(body + 24, true)
          : format;
      if (
        codec !== 1 ||
        data.getUint16(body + 2, true) !== 2 ||
        data.getUint16(body + 14, true) !== 16
      )
        throw new Error("The track must decode to two channels of 16-bit PCM.");
      rate = data.getUint32(body + 4, true);
    }
    if (tag(p) === "data") {
      const frames = Math.floor(Math.min(size, data.byteLength - body) / 4);
      if (!frames || rate !== RATE)
        throw new Error("The track has no usable 48 kHz audio.");
      return { offset: body, rate, frames };
    }
    p = body + size + (size % 2);
  }
  throw new Error("The track contains no audio samples.");
}
export function encodePCM(buffer: AudioBuffer) {
  const size = buffer.length * 4;
  const out = new ArrayBuffer(44 + size);
  const view = new DataView(out);
  const tag = (p: number, v: string) =>
    [...v].forEach((c, i) => view.setUint8(p + i, c.charCodeAt(0)));
  tag(0, "RIFF");
  view.setUint32(4, size + 36, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, size, true);
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(Math.min(1, buffer.numberOfChannels - 1));
  const toInt = (x: number) =>
    Math.max(-32768, Math.min(32767, Math.round(x * 32768)));
  for (let i = 0; i < buffer.length; i++) {
    view.setInt16(44 + i * 4, toInt(left[i]), true);
    view.setInt16(46 + i * 4, toInt(right[i]), true);
  }
  return new Blob([out], { type: "audio/wav" });
}
export async function toAudioBuffer(wav: Blob) {
  const bytes = await wav.arrayBuffer();
  const { frames, offset, rate } = readPCM(bytes);
  const samples = new DataView(bytes, offset);
  const buffer = new AudioBuffer({
    length: frames,
    numberOfChannels: 2,
    sampleRate: rate,
  });
  for (let channel = 0; channel < 2; channel++) {
    const target = buffer.getChannelData(channel);
    for (let i = 0; i < frames; i++)
      target[i] = samples.getInt16(i * 4 + channel * 2, true) / 32768;
  }
  return buffer;
}
export async function decodeFile(
  file: File,
  signal: AbortSignal,
): Promise<Blob> {
  let serverReason = "";
  const { decode } = await getMediaService();
  signal.throwIfAborted();
  if (decode) {
    try {
      const response = await fetch("/api/decode", {
        method: "POST",
        body: file,
        headers: { "Content-Type": "application/octet-stream" },
        redirect: "error",
        signal,
      });
      if (response.ok) {
        const blob = await response.blob();
        const prefix = await blob.slice(0, 12).arrayBuffer();
        if (new TextDecoder().decode(prefix).startsWith("RIFF")) return blob;
      } else {
        const reason = await response.json().catch(() => null);
        serverReason = reason?.error || "";
      }
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  signal.throwIfAborted();
  try {
    const offline = new OfflineAudioContext(2, 1, RATE);
    let buffer = await offline.decodeAudioData(await file.arrayBuffer());
    signal.throwIfAborted();
    if (buffer.numberOfChannels > 2) {
      const mix = new OfflineAudioContext(2, buffer.length, RATE);
      const source = mix.createBufferSource();
      source.buffer = buffer;
      source.connect(mix.destination);
      source.start();
      buffer = await mix.startRendering();
    }
    return encodePCM(buffer);
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(
      serverReason ||
        "This audio file could not be decoded. Choose a playable MP3, FLAC or WAV file.",
    );
  }
}
