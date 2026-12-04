import type { Scene } from "../grid";
import { renderFifthPlate } from "./fifthPlate";
import { breath, cycleTime, dial, hold, platePose, step } from "./felineTiming";

export function followWindowLight(t: number, travel: number) {
  const blind = hold(t, 1.1, 8.4, 14.8, 20);
  const lateSun = hold(t, 9.2, 14.1, 15.6, 20);
  return 7 + (28 + 49 * travel) * blind + 9 * lateSun + 1.8 * breath(t, 1);
}

export function stretchToSun(t: number, stretch: number) {
  const shoulders = hold(t, 5.3, 9, 15.8, 19.85);
  const secondPaw = hold(t, 5.95, 9, 15.2, 19.4);
  return {
    reach: (0.48 + 0.86 * stretch) * secondPaw,
    farReach: (0.52 + 0.54 * stretch) * shoulders,
  };
}

export function settleOnSill(t: number) {
  const openEye = hold(t, 4.8, 6.5, 9.4, 10.8);
  const chin = hold(t, 5.05, 8.3, 9.2, 12.1);
  const exhale = step(t, 9, 12.2);
  return { openEye, chin, breathing: breath(t) * (1 - 0.24 * exhale) };
}

export function renderSunPatch(scene: Scene) {
  const t = cycleTime(scene.time);
  const rayOffset = followWindowLight(t, dial(scene, "lightTravel"));
  const paws = stretchToSun(t, dial(scene, "stretchLength"));
  renderFifthPlate(scene, "sunpatch", platePose(t, 9, 0.68), 0.64, {
    rayOffset,
    ...paws,
    ...settleOnSill(t),
  });
}
