import type { Scene } from "../grid";
import { renderFifthPlate } from "./fifthPlate";
import { breath, cycleTime, dial, hold, platePose, step } from "./felineTiming";

export function enterTheCarton(t: number, swing: number) {
  const headRise = hold(t, 2.6, 8.5, 16.2, 19.8);
  return headRise * (0.75 + 0.32 * swing);
}

export function raiseTheFlap(t: number, lift: number, swing: number) {
  const slip = hold(t, 8.56, 10.75, 16.15, 19.8);
  const afterContact = Math.max(0, t - 9.1);
  const hinge = Math.sin(afterContact * 3.7) * Math.exp(-afterContact * 1.5);
  return (
    lift - (0.25 + 0.24 * swing) * slip + hinge * slip * (0.1 + 0.14 * swing)
  );
}

export function restOnTheCrease(t: number) {
  const rest = hold(t, 9.15, 12.7, 16.1, 19.6);
  const breathing = breath(t) * (0.42 + 0.58 * rest);
  return { rest, breathing };
}

export function renderPaperHouse(scene: Scene) {
  const t = cycleTime(scene.time);
  const swing = dial(scene, "flapSwing");
  const floorLight = dial(scene, "floorLight");
  const lift = enterTheCarton(t, swing);
  const shutter = 0.92 + 0.08 * step(t, 1.5, 8) * (1 - step(t, 14.8, 19.7));
  renderFifthPlate(
    scene,
    "paper",
    platePose(t, 8.5, 0.59),
    0.46 + 0.24 * floorLight,
    {
      lift,
      flapLift: raiseTheFlap(t, lift, swing),
      ...restOnTheCrease(t),
      floorLight: floorLight * shutter,
    },
  );
}
