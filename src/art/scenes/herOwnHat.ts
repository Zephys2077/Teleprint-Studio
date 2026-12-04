import { TAU, light, type Scene } from "../grid";
import { portraitInks } from "../fourthPortraits";
import { gardenMargins } from "./portraitGarden";
import { herOwnHatPlate as plate } from "../plates/herOwnHatPlate";
import { between, ease, PortraitPaper, type InkPath } from "./portraitPaper";
import { bendJoint } from "./limbPose";

const upperSleeve: InkPath[] = [
  [
    "M -14 -18 Q 0 -29 22 -22 Q 56 -16 80 -14 Q 96 -8 90 10 Q 88 20 73 19 Q 37 27 2 22 Q -15 18 -14 -18 Z",
    0xaf7764,
  ],
  ["M 8 15 Q 41 21 72 12", 0, 0x946758, 3.5],
];
const lowerSleeve: InkPath[] = [
  [
    "M -10 -14 Q 3 -22 23 -17 L 83 -13 L 86 10 Q 46 20 10 20 Q -9 19 -12 8 Z",
    0xb8816c,
  ],
  ["M 71 -14 L 88 -16 L 90 10 L 74 15 Z", 0xd2a17e, 0xe7be92, 3],
];
const apprenticeHand: InkPath[] = [
  [
    "M 791 318 Q 779 303 780 285 L 784 255 Q 785 248 790 252 L 792 276 Q 799 260 801 249 Q 805 242 808 249 L 805 277 L 815 261 Q 821 254 822 261 Q 822 270 816 283 L 810 303 L 806 311 Z",
    0xd29b80,
  ],
  ["M 795 294 Q 801 289 805 279", 0, 0xa37365, 3],
];
const goldLeaf: InkPath[] = [
  ["M 0 0 Q -15 -12 -20 -32 Q 2 -28 7 -9 Z", 0xf9d78a, 0xffe8a8, 2.8],
  ["M 0 0 Q -7 -14 -14 -24", 0, 0xb47f51, 2.8],
];

export function faceTheApprentice(p: PortraitPaper) {
  const breath = Math.sin((TAU * p.t) / 5);
  p.paint(plate.elderCoat, {
    pivotX: 251,
    pivotY: 556,
    scaleY: 1 + 0.004 * breath,
  });
  p.paint(plate.elder, { pivotX: 251, pivotY: 420, degrees: 0.6 * breath });
  p.paint(plate.juniorCoat, {
    pivotX: 764,
    pivotY: 560,
    scaleY: 1 - 0.004 * breath,
  });
  p.paint(plate.apprentice, {
    pivotX: 716,
    pivotY: 441,
    degrees: -0.5 * breath,
  });
}

function elderHand(p: PortraitPaper) {
  const release = between(p.t, 9.55, 13.4, 16.8, 19.75);
  const wristX = 516 - 54 * release, wristY = 284 + 60 * release;
  const elbow = bendJoint(342, 411, wristX, wristY, 122, 110, 1);
  const degrees = 180 / Math.PI;
  p.paint(plate.upperArm, { x: 342, y: 411, degrees: elbow.angle * degrees });
  p.paint(plate.forearm, { x: elbow.x, y: elbow.y, degrees: elbow.nextAngle * degrees });
  p.paint(plate.hand, { x: wristX, y: wristY, degrees: 12 * release });
}

export function hatPlacement(time: number, tilt: number) {
  const settled = between(time, 4.2, 8.4, 17, 19.8);
  const choose = between(time, 9.5, 11, 16.7, 19.5);
  const degrees = -5 + (4.5 + 13 * tilt) * choose;
  return { degrees, y: -27 + 27 * settled };
}

export function setHerTilt(p: PortraitPaper, tilt: number) {
  const { degrees, y } = hatPlacement(p.t, tilt);
  p.paint(plate.hat, {
    y,
    pivotX: 711,
    pivotY: 245,
    degrees,
  });
  const touch = between(p.t, 7.2, 10.2, 11.4, 14.5);
  const radians = (degrees * Math.PI) / 180;
  const contactX = 711 + 87 * Math.cos(radians) + 5 * Math.sin(radians);
  const contactY = 245 + 87 * Math.sin(radians) - 5 * Math.cos(radians) + y;
  const wristX = 802 + (contactX - 5 - 802) * touch;
  const wristY = 474 + (contactY + 60 - 474) * touch;
  const shoulderX = 869,
    shoulderY = 449;
  const elbow = bendJoint(shoulderX, shoulderY, wristX, wristY, 84, 87, -1);
  p.paint(upperSleeve, {
    x: shoulderX,
    y: shoulderY,
    degrees: (elbow.angle * 180) / Math.PI,
  });
  p.paint(lowerSleeve, {
    x: elbow.x,
    y: elbow.y,
    degrees: (elbow.nextAngle * 180) / Math.PI,
  });
  p.paint(apprenticeHand, {
    x: wristX - 801,
    y: wristY - 307,
    pivotX: 801,
    pivotY: 307,
    degrees: -36 * (1 - touch),
  });
}

export function stitchGold(p: PortraitPaper, gold: number, tilt: number) {
  const arrival = ease(6.5, 9.4, p.t);
  const reveal = 1 - ease(17.1, 18.7, p.t);
  const returnStitch = ease(18.7, 19.9, p.t);
  const take = between(p.t, 9.5, 11, 16.7, 19.5);
  const a = ((-5 + (4.5 + 13 * tilt) * take) * Math.PI) / 180;
  const hx = 711 - 66 * Math.cos(a) + 9 * Math.sin(a),
    hy = 245 - 66 * Math.sin(a) - 9 * Math.cos(a);
  const fingerX = 579, fingerY = 247;
  const x = fingerX + (hx - fingerX) * arrival,
    y = fingerY + (hy - fingerY) * arrival - 34 * Math.sin(Math.PI * arrival);
  const tail = 11 + 19 * Math.sin(Math.PI * arrival);
  if (reveal > 0.025) {
    p.paint(goldLeaf, {
      x,
      y,
      pivotX: 0,
      pivotY: 0,
      degrees: -47 + 23 * arrival,
      shade: (0.72 + 0.48 * gold) * reveal,
    });
    p.line(
      x,
      y,
      x - tail,
      y + 5,
      2.1,
      light(p.scene.colors[4], reveal * (0.65 + 0.31 * gold)),
    );
  }
  if (returnStitch > 0.015)
    p.paint(goldLeaf, {
      x: fingerX,
      y: fingerY,
      degrees: -47,
      shade: returnStitch * (0.72 + 0.48 * gold),
    });
}

export function renderHerOwnHat(s: Scene) {
  const p = new PortraitPaper(s, portraitInks.herOwnHat);
  const tilt = s.value.brimTilt / 100;
  p.night(2, 0);
  p.horizon(0x343b3f, 0x343b3f);
  p.paint(plate.hill);
  gardenMargins(p);
  faceTheApprentice(p);
  elderHand(p);
  setHerTilt(p, tilt);
  stitchGold(p, s.value.leafGold / 100, tilt);
  p.hems();
  if (p.bottom > 633) {
    const y = p.bottom - 48;
    const rim = p.ink(0x8c7666),
      thread = p.ink(0xc7ac87);
    p.line(p.left, y + 12, p.right, y - 5, 6, rim);
    const x = p.right - (p.right - p.left) * 0.23;
    p.dot(x, y - 16, 25, 9, rim);
    p.line(x - 11, y - 16, x - 8, y - 53, 9, p.ink(0xb09a82));
    p.line(x + 5, y - 16, x + 8, y - 54, 9, p.ink(0x897569));
    p.dot(x + 1, y - 54, 24, 6, thread);
    for (let i = 0; i < 5; i++)
      p.line(x - 14, y - 21 - 5 * i, x + 14, y - 26 - 5 * i, 1.8, thread);
    for (let i = 0; i < 17; i++) {
      const a = i / 17,
        b = (i + 1) / 17;
      p.line(
        x - 8 - 115 * a,
        y - 8 + 7 * Math.sin(a * 7),
        x - 8 - 115 * b,
        y - 8 + 7 * Math.sin(b * 7),
        1.8,
        thread,
      );
    }
  }
  p.finish();
}
