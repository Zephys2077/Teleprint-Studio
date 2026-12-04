import {
  ANALYSIS_HZ,
  features,
  type AudioAnalysis,
  type Curves,
} from "./model";
import { readPCM } from "./pcm";

export function analysePCM(bytes: ArrayBuffer): AudioAnalysis {
  const { offset, frames, rate } = readPCM(bytes);
  const data = new DataView(bytes, offset);
  const hop = Math.round(rate / ANALYSIS_HZ);
  const count = Math.ceil(frames / hop);
  const curves = Object.fromEntries(
    features.map((key) => [key, new Float32Array(count)]),
  ) as Curves;
  const waveform = new Array<number>(Math.min(1024, count)).fill(0);
  const bassFilter = 1 - Math.exp((-2 * Math.PI * 180) / rate);
  const trebleFilter = 1 - Math.exp((-2 * Math.PI * 2400) / rate);
  let lowL = 0,
    lowR = 0,
    midL = 0,
    midR = 0,
    previous = 0;
  for (let h = 0; h < count; h++) {
    const start = h * hop,
      end = Math.min(frames, start + hop);
    let bass = 0,
      mid = 0,
      treble = 0,
      energy = 0,
      peak = 0;
    for (let i = start; i < end; i++) {
      const left = data.getInt16(i * 4, true) / 32768;
      const right = data.getInt16(i * 4 + 2, true) / 32768;
      lowL += bassFilter * (left - lowL);
      lowR += bassFilter * (right - lowR);
      midL += trebleFilter * (left - midL);
      midR += trebleFilter * (right - midR);
      bass += lowL * lowL + lowR * lowR;
      mid += (midL - lowL) ** 2 + (midR - lowR) ** 2;
      treble += (left - midL) ** 2 + (right - midR) ** 2;
      energy += left * left + right * right;
      peak = Math.max(peak, Math.abs(left), Math.abs(right));
    }
    const samples = 2 * (end - start);
    curves.bass[h] = Math.sqrt(bass / samples);
    curves.mid[h] = Math.sqrt(mid / samples);
    curves.treble[h] = Math.sqrt(treble / samples);
    curves.level[h] = Math.sqrt(energy / samples);
    const transient = curves.level[h] + curves.treble[h];
    curves.onset[h] = Math.max(0, transient - previous);
    previous = previous * 0.5 + transient * 0.5;
    const bucket = Math.floor((h / count) * waveform.length);
    waveform[bucket] = Math.max(waveform[bucket], peak);
  }
  for (const key of features) {
    const curve = curves[key];
    const sorted = curve.slice().sort();
    const floor = key === "onset" ? 0.025 : 0.035;
    const gain = 1 / Math.max(floor, sorted[Math.floor((count - 1) * 0.96)]);
    for (let i = 0; i < curve.length; i++)
      curve[i] = Math.min(1, curve[i] * gain);
  }
  const highest = Math.max(0.02, ...waveform);
  for (let i = 0; i < waveform.length; i++)
    waveform[i] = Math.sqrt(waveform[i] / highest);
  return { curves, waveform, duration: frames / rate };
}
