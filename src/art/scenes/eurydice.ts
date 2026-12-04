import type { Scene } from "../grid";
import { plate } from "../plates/marble/eurydice";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

export function gatherTheCurls(): PortraitMotion {
  return {
    at: [0.42, 0.245],
    radius: [0.23, 0.125],
    travel: [-0.004, 0.003],
    light: 0.045,
    phase: 0.14,
    tint: 0.04,
  };
}

export function drawBackTheMantle(): PortraitMotion {
  return {
    at: [0.18, 0.426],
    radius: [0.24, 0.125],
    travel: [-0.021, -0.015],
    light: 0.065,
    phase: -0.12,
    tint: 0.4,
  };
}

export function trembleAtTheCuff(): PortraitMotion {
  return {
    at: [0.785, 0.728],
    radius: [0.215, 0.165],
    travel: [0.007, -0.018],
    light: 0.08,
    phase: 0,
    tint: 0.09,
  };
}

const motions = [gatherTheCurls(), drawBackTheMantle(), trembleAtTheCuff()];

export function renderEurydice(scene: Scene) {
  printPortrait(scene, plate, motions, 0x0d111b);
}
