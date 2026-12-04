import { TAU, light, type Scene } from "../grid";
import { portraitInks } from "../fourthPortraits";
import { gardenMargins, gardenFloor } from "./portraitGarden";
import { openLanternPlate as plate } from "../plates/openLanternPlate";
import { between, ease, PortraitPaper } from "./portraitPaper";
import { bendJoint } from "./limbPose";

function lanternOffset(compact: number) {
  return -142 - 41 * compact;
}

function doorOpening(time: number) {
  return between(time, 5.1, 7.8, 14.2, 17.4);
}

export function lanternReach(time: number, compact: number) {
  const reach = between(time, 3.7, 5.1, 8.55, 11.4);
  const fingerAngle = -0.22 + 0.08 * doorOpening(time);
  const latchX =
    831 + lanternOffset(compact) + 24 * (-2.45 + 3.45 * doorOpening(time));
  const latchY = 366;
  const handX = 77 * Math.cos(fingerAngle) + 7 * Math.sin(fingerAngle);
  const handY = 77 * Math.sin(fingerAngle) - 7 * Math.cos(fingerAngle);
  const wristX = 553 + (latchX - handX - 553) * reach;
  const wristY = 420 + (latchY - handY - 420) * reach;
  return {
    wristX,
    wristY,
    fingerAngle,
    fingerX: wristX + handX,
    fingerY: wristY + handY,
  };
}

function reachForLatch(p: PortraitPaper) {
  const { wristX, wristY, fingerAngle } = lanternReach(p.t, p.compact);
  const shoulderX = 396,
    shoulderY = 426;
  const elbow = bendJoint(shoulderX, shoulderY, wristX, wristY, 132, 126, 1);
  const degrees = 180 / Math.PI;
  p.paint(plate.upperSleeve, {
    x: shoulderX,
    y: shoulderY,
    degrees: elbow.angle * degrees,
  });
  p.paint(plate.foreSleeve, {
    x: elbow.x,
    y: elbow.y,
    degrees: elbow.nextAngle * degrees,
  });
  p.paint(plate.fingers, {
    x: wristX,
    y: wristY,
    degrees: fingerAngle * degrees,
  });
}

export function shapeBrim(p: PortraitPaper, warmth: number) {
  const breath = Math.sin((TAU * p.t) / 5);
  p.paint(plate.tresses, { pivotX: 317, pivotY: 223, degrees: 0.85 * breath });
  p.paint(plate.coat, { pivotX: 282, pivotY: 559, scaleY: 1 + 0.004 * breath });
  reachForLatch(p);
  p.paint(plate.face);
  const watch = between(p.t, 7.7, 9.5, 14.6, 16.8);
  p.paint(plate.eye, { pivotX: 384, pivotY: 247, scaleY: 0.37 + 0.63 * watch });
  p.paint(plate.collar);
  p.paint(plate.fringe);
  p.paint(plate.brim, { pivotX: 314, pivotY: 211, degrees: 0.35 * breath });
  const glint = 1 - ease(8.4, 9.5, p.t) + ease(18.4, 20, p.t);
  if (glint > 0.025) {
    const ink = light(p.scene.colors[4], (0.7 + 0.46 * warmth) * glint);
    p.line(385, 279, 399, 272, 2 + 3.4 * warmth, ink);
    p.dot(400, 270, 4, 3, ink);
  }
}

export function hingeDoor(p: PortraitPaper, warmth: number) {
  const x = lanternOffset(p.compact);
  const open = doorOpening(p.t);
  p.paint(plate.wall, { x });
  p.paint(plate.lamp, { x, shade: 0.87 + 0.24 * warmth });
  const glass = 1 - ease(8.6, 9.5, p.t) + ease(18.8, 20, p.t);
  if (glass > 0.04) {
    const ink = light(p.scene.colors[4], glass * (0.34 + 0.48 * warmth));
    p.line(755 + x, 342, 759 + x, 414, 3.5, ink);
    p.line(795 + x, 337, 791 + x, 398, 2, ink);
  }
  p.paint(plate.door, {
    x,
    pivotX: 831,
    pivotY: 377,
    scaleX: -2.45 + 3.45 * open,
  });
}

function insect(
  p: PortraitPaper,
  x: number,
  y: number,
  strength: number,
  size: number,
  phase: number,
) {
  const gold = p.scene.colors[4],
    wing = 0.52 + 0.46 * Math.sin(TAU * p.t * 1.6 + phase);
  p.dot(x, y, size * 1.7, size * 1.5, light(gold, strength * 0.42));
  p.dot(x, y, size * 0.78, size * 0.78, light(gold, strength * 1.24));
  p.line(
    x - 1,
    y - 1,
    x - size * 1.4,
    y - size * (0.5 + wing),
    1.45,
    light(gold, strength * 0.94),
  );
  p.line(
    x + 1,
    y - 1,
    x + size * 1.4,
    y - size * (1.3 - wing * 0.5),
    1.45,
    light(gold, strength * 0.94),
  );
}

export function releaseFirefly(p: PortraitPaper, arc: number) {
  const inset = lanternOffset(p.compact);
  const gate = ease(8.25, 9.5, p.t),
    flight = ease(9.5, 15.9, p.t);
  const end = 910 - 113 * p.compact,
    start = 785 + inset;
  const oscillation = Math.sin((p.t * TAU) / 5);
  const x = start + 52 * gate + (end - start - 52) * flight + 6 * oscillation;
  const y =
    382 -
    28 * gate -
    109 * flight -
    (26 + 68 * arc) * Math.sin(Math.PI * flight) +
    5 * Math.sin((TAU * p.t) / 4);
  const visible = 1 - ease(15.9, 17.5, p.t);
  if (visible > 0.04) insect(p, x, y, visible, 11, 0);
  const incoming = ease(16, 19.3, p.t);
  if (incoming > 0)
    insect(
      p,
      start + 81 * (1 - incoming) + 6 * oscillation,
      382 + 49 * (1 - incoming) + 5 * Math.sin((TAU * p.t) / 4),
      incoming,
      11,
      0,
    );
  const answer = 0.32 + 0.68 * between(p.t, 9.6, 12, 15.7, 18.5);
  insect(
    p,
    end + 22 + 13 * Math.sin((TAU * p.t) / 5),
    234 + 14 * Math.cos((TAU * p.t) / 4),
    answer,
    5.2,
    2,
  );
}

export function renderOpenLantern(s: Scene) {
  const p = new PortraitPaper(s, portraitInks.openLantern);
  p.night(1, 0);
  p.horizon(0x27343a, 0x243037);
  p.paint(plate.hill);
  gardenMargins(p);
  p.paint(plate.reeds, {
    pivotX: 786,
    pivotY: 507,
    degrees: 1.1 * Math.sin((TAU * p.t) / 10),
  });
  hingeDoor(p, s.value.lanternWarmth / 100);
  shapeBrim(p, s.value.lanternWarmth / 100);
  p.paint(plate.rushes, {
    x: -118 * p.compact,
    pivotX: 829,
    pivotY: 557,
    degrees: 2.7 * Math.sin((TAU * p.t) / 5),
  });
  releaseFirefly(p, s.value.flightArc / 100);
  p.hems();
  gardenFloor(p);
  p.finish();
}
