import type { Scene } from "../grid";
import { renderFifthPlate } from "./fifthPlate";
import { breath, cycleTime, dial, hold, platePose, step } from "./felineTiming";

export function suspendTheThread(t: number) {
  const hooked = hold(t, 5.7, 9.5, 15.1, 19.75);
  const released = hold(t, 9.55, 11.55, 15.3, 19.8);
  return { pull: hooked, letgo: released };
}

export function turnTheReel(t: number, travel: number) {
  const caught = hold(t, 7.8, 9.5, 15.9, 19.95);
  const coast = hold(t, 9.5, 11.45, 15.65, 19.75);
  const seconds = Math.max(0, t - 11.45);
  const rock = Math.sin(seconds * 3.75) * Math.exp(-1.6 * seconds);
  const offset = (38 + 72 * travel) * caught + (11 + 21 * travel) * coast;
  const reelX = 755 - offset - 2.5 * rock * coast;
  return { reelX, reelAngle: -1.45 + (755 - reelX) / 31 };
}

export function settleTheLoop(t: number, slack: number) {
  const taut = hold(t, 5.5, 9.5, 9.65, 11.4);
  const released = hold(t, 9.6, 12.1, 15.6, 19.95);
  const seconds = Math.max(0, t - 11.6);
  const quiver = Math.sin(seconds * 4.1) * Math.exp(-seconds * 1.2);
  const initialSag = -6 + 17 * slack;
  const threadSag =
    initialSag * (1 - taut) -
    13 * taut +
    released * (1 + 18 * slack + quiver * 6);
  return { threadSag, breathing: breath(t) * (1 - 0.5 * taut) };
}

export function renderBlueSpool(scene: Scene) {
  const t = cycleTime(scene.time);
  const release = step(t, 10.5, 12.7) * (1 - step(t, 16, 19.7));
  renderFifthPlate(
    scene,
    "spool",
    platePose(t, 9.5, 0.62),
    0.56 + 0.04 * release,
    {
      ...suspendTheThread(t),
      ...turnTheReel(t, dial(scene, "reelTravel")),
      ...settleTheLoop(t, dial(scene, "threadSlack")),
    },
  );
}
