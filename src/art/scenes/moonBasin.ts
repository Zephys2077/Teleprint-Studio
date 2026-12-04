import type { Scene } from "../grid";
import { renderFifthPlate } from "./fifthPlate";
import { breath, cycleTime, dial, hold, platePose, step } from "./felineTiming";

export function leanOverWater(t: number) {
  const lap = hold(t, 3.6, 8.75, 9.25, 12.9);
  const settle = hold(t, 10.3, 14.0, 16.9, 19.9);
  return { lap, settle, breathing: breath(t) * (1 - 0.64 * lap) };
}

export function breakTheReflection(t: number, reach: number) {
  const atMoon = 0.68 * step(t, 8.35, 10.5);
  const outward = (0.1 + 0.4 * reach) * step(t, 10.5, 14.8);
  const ringReach = (atMoon + outward) * (1 - step(t, 15.8, 19.8));
  const ringInk = hold(t, 8.35, 9.25, 12.1 + 1.7 * reach, 14.4 + 1.7 * reach);
  const wave =
    hold(t, 9.65, 10.5, 10.8, 13 + 0.95 * reach) * (0.72 + 0.42 * reach);
  return { ringReach, ringInk, wave };
}

export function gatherTheDrop(t: number) {
  const drop = hold(t, 11.85, 14.1, 16.15, 16.95);
  const dropFall = step(t, 15.8, 16.95) * (1 - step(t, 17.2, 19));
  return { drop, dropFall };
}

export function renderMoonBasin(scene: Scene) {
  const t = cycleTime(scene.time);
  const moonlight = dial(scene, "moonlight");
  renderFifthPlate(
    scene,
    "basin",
    platePose(t, 10.5, 0.62),
    0.43 + 0.22 * moonlight,
    {
      ...leanOverWater(t),
      ...breakTheReflection(t, dial(scene, "rippleReach")),
      ...gatherTheDrop(t),
      moonlight,
    },
  );
}
