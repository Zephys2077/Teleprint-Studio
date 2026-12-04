import type { Scene } from "../grid";
import { reflectedLight, returnToOpening, roomTone } from "./duetTiming";
import { renderFifthPlate } from "./fifthPlate";
import { easeBetween } from "./gesture";

function turnHisSketch(time: number) {
  const liftFromTable = easeBetween(1.9, 6.85, time);
  const faceHisSitter = easeBetween(5.9, 8.25, time);
  return 0.16 + 0.22 * liftFromTable + 0.1 * faceHisSitter;
}

function showForelock(time: number) {
  const firstStroke = easeBetween(6.4, 7.8, time);
  const curledTip = easeBetween(7.9, 8.85, time);
  return (0.64 * firstStroke + 0.36 * curledTip) * (1 - returnToOpening(time));
}

function turnHerSketch(time: number, pageTurn: number) {
  const turnBegins = 8.4 - 0.9 * pageTurn;
  const faceHim = easeBetween(turnBegins, 11.7 - 1.25 * pageTurn, time);
  const holdBothPages = easeBetween(11.6, 14.8, time);
  return turnHisSketch(time) + 0.27 * faceHim + 0.16 * holdBothPages;
}

export function renderTwoPortraits(scene: Scene) {
  const time = scene.time % 20;
  const light = reflectedLight(0.58, roomTone(time, 1, 0.21), scene.sound);
  const pencilReach =
    easeBetween(4.85, 6.4, time) * (1 - easeBetween(8.85, 9.5, time));
  renderFifthPlate(
    scene,
    "portraits",
    turnHerSketch(time, scene.value.pageTurn / 100),
    light,
    {
      pencilWeight: scene.value.pencilWeight / 100,
      pencilReach,
      paperBreath: roomTone(time, 4, 0.18),
      forelock: showForelock(time),
      resetMix: returnToOpening(time),
    },
  );
}
