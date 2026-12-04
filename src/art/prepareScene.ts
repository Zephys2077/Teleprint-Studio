import { prepareArtwork } from "./portraitRenderers";
import { prepareDrawingSource } from "./source";

export function prepareScene(id: string, version: 1 | 2) {
  const drawing = prepareDrawingSource(id, version);
  const artwork = prepareArtwork(id);
  if (drawing && artwork) return Promise.all([drawing, artwork]);
  return drawing ?? artwork;
}

export class SceneLoadError extends Error {
  constructor() {
    super("This artwork could not be loaded. Check your connection and try again.");
  }
}
