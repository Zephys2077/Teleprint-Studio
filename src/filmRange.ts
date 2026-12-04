export interface SavedFilmRange {
  fps: 30 | 60;
  startFrame: number;
  endFrame: number;
}

/** Index of the film frame visible at a playback timestamp, including the held end frame. */
export function playbackFrameAt(time: number, duration: number, fps: 30 | 60) {
  const last = Math.max(0, Math.round(duration * fps) - 1);
  const frame = Math.floor((Number.isFinite(time) ? time : 0) * fps + 1e-7);
  return Math.max(0, Math.min(last, frame));
}

export function isSavedFilmRange(input: unknown): input is SavedFilmRange {
  if (!input || typeof input !== "object") return false;
  const { fps, startFrame, endFrame } = input as Partial<SavedFilmRange>;
  return (fps === 30 || fps === 60)
    && typeof startFrame === "number" && Number.isInteger(startFrame) && startFrame >= 0
    && typeof endFrame === "number" && Number.isInteger(endFrame)
    && endFrame > startFrame && endFrame <= 120 * fps;
}

/** The end frame is the first frame after the cut. All times are on the original scene clock. */
export function getFilmRange(saved: SavedFilmRange | undefined, sceneDuration: number, fps: 30 | 60) {
  const totalFrames = Math.max(1, Math.round(sceneDuration * fps));
  let startFrame = 0;
  let endFrame = totalFrames;
  if (isSavedFilmRange(saved)) {
    startFrame = Math.min(totalFrames - 1, Math.round(saved.startFrame * fps / saved.fps));
    endFrame = Math.min(totalFrames, Math.max(startFrame + 1, Math.round(saved.endFrame * fps / saved.fps)));
  }
  return {
    startFrame, endFrame, totalFrames,
    start: startFrame / fps,
    end: endFrame / fps,
    duration: (endFrame - startFrame) / fps,
    isWhole: startFrame === 0 && endFrame === totalFrames,
  };
}
