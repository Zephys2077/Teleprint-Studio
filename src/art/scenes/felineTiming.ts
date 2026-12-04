import { clamp, TAU, type Scene } from "../grid";

export function cycleTime(seconds: number) {
  return ((seconds % 20) + 20) % 20;
}

export function step(time: number, start: number, end: number) {
  const k = clamp((time - start) / (end - start));
  return k * k * (3 - 2 * k);
}

export function hold(
  time: number,
  start: number,
  peak: number,
  release: number,
  end: number,
) {
  return step(time, start, peak) * (1 - step(time, release, end));
}

export function breath(time: number, count = 4) {
  return Math.sin((TAU * count * time) / 20);
}

export function dial(scene: Scene, key: string) {
  return clamp((scene.value[key] ?? 50) / 100);
}

export function platePose(time: number, cue: number, contact: number) {
  const approach = (contact - 0.12) * step(time, 1, cue);
  const settle = (0.95 - contact) * step(time, cue, 15.4);
  return 0.12 + (approach + settle) * (1 - step(time, 16.2, 20));
}
