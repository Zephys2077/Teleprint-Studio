export const drawingSeconds = 6;
export const blankHold = 0.12;

/** Enter a short film closer to its gesture while the drawing and audio clocks start at zero. */
export function gestureLeadIn(first: number | undefined, duration?: number) {
  if (first === undefined || !duration || duration <= 0) return 0;
  return Math.max(0, first - 0.925 * duration);
}

export const processingSpeedRange = {
  min: 0.5,
  max: 2,
  step: 0.1,
  default: 1,
} as const;

export function normalizeProcessingSpeed(value?: number) {
  const { min, max } = processingSpeedRange;
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : processingSpeedRange.default;
}

export function drawingDuration(duration?: number, processingSpeed?: number) {
  const speed = normalizeProcessingSpeed(processingSpeed);
  if (!duration || duration <= 0) return drawingSeconds / speed;
  const normal = Math.min(drawingSeconds, duration * 0.8);
  if (speed >= 1) return normal / speed;

  // Preserve the distinction between slow settings even on a one-second film.
  // The slowest setting leaves at least a tenth of the clip fully developed.
  const slowest = Math.min(
    drawingSeconds / processingSpeedRange.min,
    duration * 0.9,
  );
  return normal + (slowest - normal) * (1 / speed - 1);
}

export function drawingTime(
  time: number,
  duration?: number,
  processingSpeed?: number,
) {
  const finish = drawingDuration(duration, processingSpeed);
  return finish === drawingSeconds ? time : (time / finish) * drawingSeconds;
}

export function drawingPass(clock: number, printLabels?: readonly string[]) {
  if (clock <= blankHold) return "Blank frame";
  if (clock < 1.6) return printLabels?.[1] ?? "Tracing contours";
  if (clock < 3.15) return printLabels?.[2] ?? "Hatching";
  if (clock < drawingSeconds) return printLabels?.[3] ?? "Setting color";
  return "Live preview";
}
