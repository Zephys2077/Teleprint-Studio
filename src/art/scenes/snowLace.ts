import type { Scene } from "../grid";
import { renderFifthPlate } from "./fifthPlate";
import { breath, cycleTime, dial, hold, platePose, step } from "./felineTiming";

export function driftToTheNose(t: number, drift: number) {
  const landed = step(t, 2.3, 9.5);
  const airborne = 1 - landed;
  const breeze = 0.66 * breath(t, 2) + 0.34 * breath(t, 3);
  const replenished = step(t, 16.4, 19.9);
  const melt = 1 - step(t, 10.75, 11.65);
  const flakeSize = 13 * (melt + replenished);
  const nextCrystal = t > 16.4;
  const flakeX =
    3 + (nextCrystal ? 1 : airborne) * (58 + 67 * drift + 42 * drift * breeze);
  const flakeY = nextCrystal ? -241 + 88 * replenished : 14 - 167 * airborne;
  return { flakeX, flakeY, flakeSize, fall: t / 20, drift };
}

export function watchTheCrystal(t: number) {
  const track = hold(t, 4.45, 9.5, 11.15, 13.8);
  const inspect = hold(t, 7.2, 9.5, 11.1, 13.4);
  return {
    focus: 0.08 + 0.93 * track,
    lid: hold(t,10.92,11.20,11.29,11.71),
    breathing: breath(t) * (1 - 0.8 * inspect),
  };
}

export function lickTheSnow(t: number) {
  const tongue = hold(t, 10.55, 11.7, 11.85, 12.9);
  const bead = hold(t, 11.6, 13.1, 16.2, 17.45);
  return { tongue, bead };
}

export function renderSnowLace(scene: Scene) {
  const t = cycleTime(scene.time);
  const whiskerLight = dial(scene, "whiskerLight");
  renderFifthPlate(
    scene,
    "snow",
    platePose(t, 9.5, 0.6),
    0.5 + 0.13 * whiskerLight,
    {
      ...driftToTheNose(t, dial(scene, "flakeDrift")),
      ...watchTheCrystal(t),
      ...lickTheSnow(t),
      whiskerLight,
    },
  );
}
