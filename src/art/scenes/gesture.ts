import { clamp, type Scene } from "../grid";

export function easeBetween(start: number, end: number, time: number) {
  const t = clamp((time - start) / (end - start));
  return t * t * (3 - 2 * t);
}

/** Draw in a moving body's coordinates while keeping the output character grid fixed. */
export function actorSpace(scene: Scene, dx: number, dy: number): Scene {
  const grid = Object.create(scene.grid) as Scene["grid"];
  grid.left = scene.grid.left - dx;
  grid.top = scene.grid.top - dy;
  return { ...scene, grid };
}
