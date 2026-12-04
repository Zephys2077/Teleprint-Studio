import { clamp, TAU, type Scene } from "../grid";
import { reflectedLight, returnToOpening, roomTone } from "./duetTiming";
import { renderFifthPlate } from "./fifthPlate";
import { easeBetween } from "./gesture";

function followRunout(time: number, discSpeed: number) {
  const radiansPerSecond = TAU * (0.22 + 0.46 * discSpeed);
  const braking = clamp((time - 5.5) / 1.5);
  const firstSide = Math.min(time, 5.5) + 1.5 * braking * (1 - braking / 2);
  const restart = clamp((time - 13) / 1.5);
  const secondSide = 0.75 * restart ** 2 + Math.max(0, time - 14.5);
  const remainingTurn = (6.25 - secondSide) * radiansPerSecond;
  return {
    labelAngle: time < 13 ? firstSide * radiansPerSecond : -remainingTurn,
    reverseLabelAngle: remainingTurn,
  };
}

function liftTheRim(time: number) {
  const reach = easeBetween(2.6, 7.5, time);
  const lift = easeBetween(6.9, 9.6, time);
  return 0.16 + 0.21 * reach + 0.13 * lift;
}

function turnRecord(time: number) {
  const turn = easeBetween(9.15, 10.55, time);
  const lower = easeBetween(11.05, 13.1, time);
  const releaseCoat = easeBetween(12.25, 15.85, time);
  return liftTheRim(time) + 0.14 * turn + 0.12 * lower + 0.18 * releaseCoat;
}

export function renderSideB(scene: Scene) {
  const time = scene.time % 20;
  const shopLight = scene.value.shopLight / 100;
  const needleLift =
    easeBetween(4.8, 6.65, time) * (1 - easeBetween(12.8, 14.4, time));
  const light = reflectedLight(shopLight, roomTone(time, 2, 0.15), scene.sound);
  renderFifthPlate(scene, "side", turnRecord(time), light, {
    ...followRunout(time, scene.value.discSpeed / 100),
    needleLift,
    shopLight,
    resetMix: returnToOpening(time),
  });
}
