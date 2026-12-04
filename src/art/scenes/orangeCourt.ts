import type { Scene } from "../grid";
import { renderFifthPlate } from "./fifthPlate";
import { breath, cycleTime, dial, hold, platePose, step } from "./felineTiming";

export function rollAcrossTheTiles(t: number, distance: number) {
  const run = 54 + 117 * distance;
  const roll = hold(t, 2.35, 9, 16, 19.9);
  const chin = hold(t, 10.25, 13.8, 15.15, 17.7);
  const seconds = Math.max(0, t - 9);
  const recoil = 7 * Math.sin(seconds * 5.1) * Math.exp(-1.95 * seconds);
  const fruitX = 715 + run * (1 - roll) - 22 * chin + recoil * roll;
  const fruitAngle = 1.1 + (fruitX - 715 - run) / 31;
  return { fruitX, fruitAngle };
}

export function stopTheOrange(t: number) {
  const reach = hold(t, 4.6, 8.85, 16.1, 19.7);
  const contact = hold(t, 8.3, 9, 9.2, 10.55);
  return reach + contact * 0.045;
}

export function restAgainstTheRind(t: number) {
  const rest = hold(t, 10.25, 13.8, 15.15, 17.7);
  return { rest, breathing: breath(t) * (0.55 + 0.45 * rest) };
}

export function renderOrangeCourt(scene: Scene) {
  const t = cycleTime(scene.time);
  const leafShadow = dial(scene, "leafShadow");
  const canopy = breath(t, 2) + 0.45 * breath(t, 3);
  const dapple = 0.6 + 0.18 * step(t, 0, 6) * (1 - step(t, 13, 20));
  renderFifthPlate(
    scene,
    "orange",
    platePose(t, 9, 0.62),
    0.64 - 0.08 * leafShadow,
    {
      ...rollAcrossTheTiles(t, dial(scene, "rollDistance")),
      roll: stopTheOrange(t),
      ...restAgainstTheRind(t),
      leafShadow: leafShadow * dapple,
      canopy,
    },
  );
}
