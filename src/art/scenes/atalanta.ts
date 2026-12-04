import type { Scene } from "../grid";
import { plate } from "../plates/marble/atalanta";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

export function followTheBraid(): PortraitMotion {
  return {
    at: [0.266, 0.267],
    radius: [0.2, 0.175],
    travel: [-0.002, 0.002],
    light: 0.043,
    phase: 0.08,
    tint: 0.13,
  };
}

export function gatherTheHuntingDress(): PortraitMotion {
  return {
    at: [0.2, 0.805],
    radius: [0.18, 0.21],
    travel: [-0.008, -0.008],
    light: 0.05,
    phase: -0.08,
    tint: 0.17,
  };
}

export function raiseTheClasp(): PortraitMotion {
  return {
    at: [0.35, 0.778],
    radius: [0.215, 0.225],
    travel: [0.004, -0.017],
    light: 0.084,
    phase: 0,
    tint: 0.48,
  };
}

const motions = [followTheBraid(), gatherTheHuntingDress(), raiseTheClasp()];

export function renderAtalanta(scene: Scene) {
  printPortrait(scene, plate, motions, 0x171815);
}
