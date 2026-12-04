export const ANALYSIS_VERSION = 3;
export const ANALYSIS_HZ = 50;
export const features = ["bass", "mid", "treble", "onset", "level"] as const;
export type Feature = (typeof features)[number];
export type FeatureValues = Record<Feature, number>;
export const silence: FeatureValues = {
  bass: 0,
  mid: 0,
  treble: 0,
  onset: 0,
  level: 0,
};
export type Curves = Record<Feature, Float32Array>;
export interface AudioAnalysis {
  curves: Curves;
  waveform: number[];
  duration: number;
}
export interface AudioSettings {
  trimStart: number;
  trimEnd: number;
  offset: number;
  loop: boolean;
  includeSound: boolean;
  enabled: boolean;
  feature: Feature | "auto";
  target: string;
  depth: number;
  sensitivity: number;
  attack: number;
  release: number;
  threshold: number;
  invert: boolean;
}
export const initialSettings: AudioSettings = {
  trimStart: 0,
  trimEnd: 0,
  offset: 0,
  loop: false,
  includeSound: true,
  enabled: true,
  feature: "auto",
  target: "",
  depth: 0.28,
  sensitivity: 1,
  attack: 0.04,
  release: 0.24,
  threshold: 0.04,
  invert: false,
};
export interface TrackReference {
  id: string;
  name: string;
  hash: string;
}
export type AudioRoute = Pick<
  AudioSettings,
  | "enabled"
  | "feature"
  | "target"
  | "depth"
  | "sensitivity"
  | "attack"
  | "release"
  | "threshold"
  | "invert"
>;
export interface AudioSnapshot {
  settings: AudioSettings;
  markers: number[];
  track: TrackReference | null;
  routes?: Record<string, AudioRoute>;
}
export function routeOf(s: AudioSettings): AudioRoute {
  return {
    enabled: s.enabled,
    feature: s.feature,
    target: s.target,
    depth: s.depth,
    sensitivity: s.sensitivity,
    attack: s.attack,
    release: s.release,
    threshold: s.threshold,
    invert: s.invert,
  };
}
export interface StoredTrack extends AudioAnalysis {
  key: string;
  wav: Blob;
  hash: string;
  used: number;
}
export interface SceneControl {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
}
export interface LibraryTrack {
  id: string;
  name: string;
  file(): Promise<File>;
}
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
}
export function readSettings(value?: Partial<AudioSettings>): AudioSettings {
  const m = { ...initialSettings, ...value };
  return {
    trimStart: clamp(m.trimStart, 0, 86400),
    trimEnd: clamp(m.trimEnd, 0, 86400),
    offset: clamp(m.offset, -86400, 86400),
    loop: !!m.loop,
    includeSound: !!m.includeSound,
    enabled: !!m.enabled,
    feature:
      m.feature !== "auto" && features.includes(m.feature) ? m.feature : "auto",
    target: typeof m.target === "string" ? m.target : "",
    depth: clamp(m.depth, 0, 1),
    sensitivity: clamp(m.sensitivity, 0.1, 4),
    attack: clamp(m.attack, 0, 1),
    release: clamp(m.release, 0.01, 2),
    threshold: clamp(m.threshold, 0, 0.95),
    invert: !!m.invert,
  };
}
export function sourceAt(
  t: number,
  settings: AudioSettings,
  duration: number,
): number | null {
  const start = clamp(settings.trimStart, 0, duration);
  const end = clamp(settings.trimEnd || duration, start, duration);
  const span = end - start;
  const elapsed = t - settings.offset;
  if (elapsed < 0 || span <= 0 || (!settings.loop && elapsed >= span))
    return null;
  return start + (settings.loop ? elapsed % span : elapsed);
}
export function sampleCurve(curve: ArrayLike<number>, index: number) {
  if (!curve.length) return 0;
  const position = clamp(index, 0, curve.length - 1);
  const lo = Math.floor(position);
  const a = curve[lo];
  return a + (curve[Math.min(lo + 1, curve.length - 1)] - a) * (position - lo);
}
export function smoothedRoute(
  curve: Float32Array | undefined,
  settings: AudioSettings,
) {
  if (!curve) return new Float32Array();
  const output = new Float32Array(curve.length);
  const attack =
    settings.attack === 0
      ? 1
      : -Math.expm1(-1 / (ANALYSIS_HZ * settings.attack));
  const release = -Math.expm1(-1 / (ANALYSIS_HZ * settings.release));
  let level = 0;
  for (let i = 0; i < curve.length; i++) {
    const x = clamp(
      (curve[i] * settings.sensitivity - settings.threshold) /
        (1 - settings.threshold),
      0,
      1,
    );
    level += (x - level) * (x > level ? attack : release);
    output[i] = level;
  }
  return output;
}
