type SoundTiming = { trimStart: number; trimEnd: number; offset: number; loop: boolean };

/** Visit the source intervals audible in a block of the project timeline. Unvisited samples are silence. */
export function forEachSoundSpan(
  startSample: number,
  sampleCount: number,
  sourceFrames: number,
  sampleRate: number,
  settings: SoundTiming,
  copy: (sourceStart: number, outputStart: number, length: number) => void,
) {
  const trimStart = Math.min(sourceFrames, Math.max(0, Math.round(settings.trimStart * sampleRate)));
  const trimEnd = settings.trimEnd > 0
    ? Math.min(sourceFrames, Math.round(settings.trimEnd * sampleRate))
    : sourceFrames;
  const period = trimEnd - trimStart;
  if (period <= 0 || sampleCount <= 0) return;

  const elapsed = startSample - Math.round(settings.offset * sampleRate);
  let output = Math.max(0, -elapsed);
  let source = Math.max(0, elapsed);
  if (settings.loop) source %= period;
  while (output < sampleCount && source < period) {
    const count = Math.min(period - source, sampleCount - output);
    copy(trimStart + source, output, count);
    output += count;
    if (!settings.loop) break;
    source = 0;
  }
}
