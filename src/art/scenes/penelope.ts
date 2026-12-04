import type { Scene } from "../grid";
import { plate } from "../plates/marble/penelope";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

export function lightTheParting(): PortraitMotion {
  return {
    at: [0.595, 0.205],
    radius: [0.22, 0.115],
    travel: [0.001, -0.002],
    light: 0.035,
    phase: 0.17,
    tint: 0.02,
  };
}

export function keepThePalmStill(): PortraitMotion {
  return {
    at: [0.34, 0.49],
    radius: [0.117, 0.14],
    travel: [0, 0],
    light: 0.033,
    phase: -0.13,
    tint: 0.03,
  };
}

export function settleTheSleeve(): PortraitMotion {
  return {
    at: [0.22, 0.785],
    radius: [0.155, 0.21],
    travel: [-0.008, 0.017],
    light: 0.074,
    phase: 0,
    tint: 0.17,
  };
}

const motions = [lightTheParting(), keepThePalmStill(), settleTheSleeve()];

export function renderPenelope(scene: Scene) {
  printPortrait(scene, plate, motions, 0x18121a);
}
