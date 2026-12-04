import { clamp, TAU } from "../grid";
import { easeBetween } from "./gesture";

export function roomTone(time: number, cycles: number, phase = 0) {
  return Math.sin(TAU * ((cycles * time) / 20 + phase));
}

export function reflectedLight(
  setting: number,
  movement: number,
  sound: number,
) {
  return clamp(0.17 + 0.72 * setting + 0.038 * movement + 0.035 * sound);
}

export function returnToOpening(time: number) {
  return easeBetween(18.15, 19.75, time);
}
