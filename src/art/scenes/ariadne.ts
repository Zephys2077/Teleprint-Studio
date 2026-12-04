import type { Scene } from "../grid";
import { plate } from "../plates/marble/ariadne";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function restHerEyelids(): PortraitMotion {
  return {
    at: [0.532, 0.474],
    radius: [0.139, 0.1],
    travel: [0, 0.001],
    light: 0.05,
    phase: -0.09,
    tint: 0.08,
  };
}

function loosenTheSleeve(): PortraitMotion {
  return {
    at: [0.52, 0.794],
    radius: [0.225, 0.175],
    travel: [-0.002, 0.009],
    light: 0.05,
    phase: 0.055,
    tint: 0.15,
  };
}

function breatheInSilk(): PortraitMotion {
  return {
    at: [0.285, 0.727],
    radius: [0.235, 0.245],
    travel: [0.001, -0.016],
    light: 0.135,
    tint: 0.3,
  };
}

const movement = [restHerEyelids(), loosenTheSleeve(), breatheInSilk()];

export function renderAriadne(scene: Scene) {
  printPortrait(scene, plate, movement, 0x17151b);
}
