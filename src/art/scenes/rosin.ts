import { clamp, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";

function seatPlayer(
  p: FigurePress,
  bow: FigurePress,
  distance: number,
  sleeveLag: number,
) {
  const { left, right, top, bottom } = p.bounds();
  for (let x = Math.floor(left / 65) * 65 - 55; x < right; x += 65) {
    p.stroke(
      [
        [x - 22, top],
        [x + 18, bottom],
      ],
      p.ink(1, 0.34),
    );
    for (let y = top + 28; y < bottom; y += 56) {
      if (hash(Math.floor(x), Math.floor(y), p.scene.seed) < 0.53)
        p.stroke(
          [
            [x + 12, y],
            [x + 14, y + 16],
          ],
          p.ink(1, 0.44),
        );
    }
  }
  const jacket = p.blend(0, 1, 0.67);
  const shadow = p.blend(0, 1, 0.4);
  const face = p.pose(-80, 21, 0.115, 492, -155);
  p.stroke(
    [
      [left, 668],
      [right, 668],
    ],
    p.ink(1, 0.55),
  );
  p.path(
    "M 274 410 L 738 410 L 734 433 L 286 433 Z M 299 429 L 311 429 L 291 678 L 277 678 Z M 701 430 L 714 430 L 734 679 L 720 679 Z",
    p.blend(0, 2, 0.46),
    "wood",
  );
  p.path(
    "M 348 324 Q 310 342 254 385 Q 219 404 221 439 L 246 632 L 284 637 L 306 465 L 429 417 L 587 417 L 698 472 L 726 633 L 768 628 L 791 435 Q 796 411 765 388 L 646 324 Z",
    shadow,
    "cloth",
  );
  p.path(
    "M 242 623 L 286 623 Q 294 641 281 659 L 210 667 Q 195 665 197 655 L 237 637 Z M 723 625 L 769 621 L 779 642 Q 815 649 817 662 L 802 668 L 724 656 Z",
    p.blend(0, 1, 0.79),
    "glaze",
  );
  p.path(
    "M 456 -84 Q 425 -67 374 -52 Q 305 -36 284 12 Q 300 63 320 126 L 351 375 Q 502 428 657 359 L 721 94 Q 745 42 732 1 Q 720 -35 666 -51 L 547 -82 Z",
    jacket,
    "linen",
    0.38,
  );
  p.path(
    "M 400 -64 Q 411 -96 398 -147 L 456 -157 Q 453 -114 506 -79 L 478 -46 Q 441 -41 400 -64 Z",
    p.blend(2, 4, 0.38),
    "skin",
  );
  face.path(
    "M 430 -218 Q 427 -275 478 -295 Q 534 -323 557 -267 Q 573 -237 554 -197 L 546 -172 Q 534 -142 508 -135 Q 481 -130 454 -158 L 441 -175 L 430 -184 L 437 -201 Z",
    p.blend(2, 4, 0.42),
    "skin",
  );
  face.path(
    "M 429 -212 Q 412 -241 427 -270 Q 452 -315 505 -312 Q 560 -312 571 -267 Q 576 -235 554 -202 L 553 -231 Q 536 -234 530 -254 Q 499 -236 466 -242 Q 450 -231 445 -208 Z",
    shadow,
    "fur",
  );
  const sideLight = p.blend(3, 4, 0.48);
  face.path(
    "M 440 -219 Q 447 -236 466 -239 Q 488 -244 507 -236 L 488 -230 Q 474 -226 464 -211 Q 457 -217 440 -219 Z",
    sideLight,
    "skin",
    0.6,
  );
  face.path(
    "M 505 -216 Q 527 -225 545 -212 Q 539 -178 517 -157 Q 507 -151 493 -149 Q 513 -172 515 -194 Z",
    p.blend(1, 2, 0.66),
    "skin",
  );
  face.path(
    "M 443 -212 Q 452 -216 463 -211 L 464 -207 Q 454 -211 444 -207 Z M 476 -211 Q 491 -220 504 -215 L 503 -211 Q 490 -213 478 -206 Z",
    shadow,
    "fur",
  );
  face.trace(
    "M 444 -202 Q 454 -194 463 -201 M 476 -200 Q 489 -194 501 -204 M 469 -203 Q 467 -191 460 -181 Q 465 -178 472 -181",
    shadow,
  );
  face.path(
    "M 478 -186 Q 489 -196 505 -199 Q 506 -191 491 -184 Z",
    sideLight,
    "skin",
  );
  face.trace(
    "M 463 -164 Q 471 -166 478 -164 Q 484 -163 492 -169",
    p.blend(1, 2, 0.46),
  );
  p.trace(
    "M 396 -64 L 418 -42 L 450 -31 L 499 -74 M 399 -61 L 371 -29 L 401 -13 L 388 2 L 435 82 M 538 -64 L 566 -41 L 548 -22",
    p.blend(1, 2, 0.52),
  );
  p.path(
    "M 663 -49 Q 710 -54 741 -20 Q 774 17 780 53 Q 779 73 762 80 L 727 72 Q 699 49 680 26 L 647 5 Z",
    jacket,
    "linen",
  );
  p.path(
    "M 760 48 Q 770 63 761 80 Q 746 92 725 75 L 660 29 L 620 10 L 635 -18 Q 690 0 733 31 Z",
    p.blend(0, 1, 0.79),
    "linen",
  );
  const wrist = p.local(...bow.point(75 + distance, 301 - distance * 0.265));
  const dx = wrist[0] - 309,
    dy = wrist[1] - 14;
  const reach = Math.hypot(dx, dy);
  const along = Math.min(
    reach,
    (reach * reach + 246 ** 2 - 232 ** 2) / (2 * reach),
  );
  const side = Math.sqrt(Math.max(0, 246 ** 2 - along * along));
  const elbowX = 309 + (dx * along - dy * side) / reach + sleeveLag;
  const elbowY = 14 + (dy * along + dx * side) / reach + sleeveLag * 0.23;
  const limb = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    upper: number,
    lower: number,
  ) => {
    const span = Math.hypot(bx - ax, by - ay);
    const nx = (ay - by) / span,
      ny = (bx - ax) / span;
    p.polygon(
      [
        [ax + nx * upper, ay + ny * upper],
        [bx + nx * lower, by + ny * lower],
        [bx - nx * lower, by - ny * lower],
        [ax - nx * upper, ay - ny * upper],
      ],
      jacket,
      "linen",
      0.46,
    );
  };
  limb(309, 14, elbowX, elbowY, 38, 28);
  p.oval(elbowX, elbowY, 28, 28, jacket, "linen");
  limb(elbowX, elbowY, wrist[0], wrist[1], 28, 18);
  const cuff = bow.pose(distance, -distance * 0.265);
  cuff.stroke(
    [
      [80, 284],
      [63, 313],
    ],
    p.blend(1, 3, 0.42),
  );
}

function mapleBelly(p: FigurePress) {
  const dark = p.blend(0, 1, 0.42),
    maple = p.blend(2, 3, 0.48),
    edge = p.ink(3, 1.08);
  p.path(
    "M 510 -161 L 541 -123 L 531 120 L 477 120 L 479 -115 Z",
    p.blend(2, 3, 0.32),
    "wood",
  );
  p.path(
    "M 492 -173 Q 469 -200 483 -220 Q 503 -236 530 -218 Q 549 -197 533 -176 L 529 -123 L 490 -124 Z",
    edge,
    "wood",
  );
  for (const y of [-183, -154]) {
    p.oval(479, y, 13, 7, dark);
    p.oval(542, y + 7, 13, 7, dark);
  }
  p.path(
    "M 481 -51 C 459 7 432 13 395 19 C 327 23 272 59 258 111 Q 251 142 265 174 L 294 162 Q 345 221 288 284 L 249 275 C 214 320 184 393 207 464 C 223 521 294 555 377 571 Q 505 587 652 570 C 768 552 819 486 813 412 C 808 354 770 311 737 277 L 712 288 Q 661 245 685 180 L 716 173 Q 735 125 711 86 Q 681 32 596 23 Q 541 18 526 -51 Z",
    maple,
    "wood",
    0.62,
  );
  p.trace(
    "M 388 29 Q 290 46 271 116 Q 266 136 270 157 M 258 291 C 207 361 202 447 242 494 Q 294 548 381 556 M 741 298 Q 836 419 774 501 Q 747 536 684 552 M 711 151 Q 727 68 636 42",
    edge,
  );
  p.trace(
    "M 394 36 Q 302 56 282 124 M 270 304 Q 208 396 235 461 M 754 309 Q 801 390 785 452",
    p.blend(1, 2, 0.57),
  );
  p.path(
    "M 480 -133 L 535 -133 L 553 221 Q 512 242 453 221 Z",
    dark,
    "wood",
    0.48,
  );
  p.trace("M 485 -128 L 460 210 M 532 -127 L 543 213", p.ink(1, 1.19));
  const hole =
    "M 382 222 Q 383 204 396 207 Q 414 212 400 236 Q 381 262 372 304 Q 360 359 340 375 Q 325 384 326 366 Q 333 350 344 362 Q 354 346 359 311 L 356 302 L 369 296 Q 375 255 389 233 Q 398 216 392 219 Z";
  for (const sign of [1, -1]) {
    const f = p.pose(0, 0, 0, 508, 0, sign, 1);
    f.path(hole, dark, "wood", 0.17);
    f.oval(394, 217, 9, 8, dark);
    f.oval(332, 369, 8, 8, dark);
    f.trace(
      "M 381 226 Q 379 240 371 250 M 361 320 Q 352 349 342 354",
      p.ink(3, 1.14),
    );
  }
  p.path(
    "M 471 462 Q 508 440 552 459 L 529 553 L 513 574 L 494 553 Z",
    dark,
    "wood",
  );
  p.stroke(
    [
      [511, 572],
      [511, 665],
    ],
    p.ink(3, 0.71),
  );
  p.oval(511, 666, 8, 4, p.ink(1));
}

function setBridge(p: FigurePress, response: number) {
  const maple = p.blend(3, 4, 0.53),
    dark = p.ink(1, 0.67);
  p.path(
    "M 434 338 L 444 325 Q 462 309 454 295 L 444 277 Q 443 265 452 258 Q 511 236 574 257 Q 580 268 572 279 L 563 298 Q 555 311 570 328 L 585 335 L 582 345 L 550 344 L 545 329 Q 507 301 475 328 L 468 345 L 434 345 Z",
    maple,
    "wood",
  );
  p.oval(477, 281, 7, 8, dark);
  p.oval(549, 281, 7, 8, dark);
  p.path(
    "M 504 282 Q 496 270 505 268 L 512 272 Q 526 258 521 277 L 511 287 Z",
    dark,
  );
  for (let n = 0; n < 4; n++) {
    const x = 482 + n * 18,
      colour = n % 2 === 0 ? p.ink(4) : p.blend(3, 4, 0.48);
    const swing = n === 1 ? response : 0;
    p.stroke(
      [
        [491 + n * 10, -163],
        [x - 2 + swing, 128],
        [x, 250],
        [x + 2, 459],
      ],
      colour,
    );
    if (n === 1) {
      p.stroke(
        [
          [x - 2 + swing, 128],
          [x - 1 + swing * 0.6, 177],
          [x, 221],
        ],
        p.blend(3, 4, 0.48 + (0.46 * Math.abs(swing)) / 6),
      );
    }
    p.fleck(x + 2, 460, "o", p.ink(4));
  }
}

function playingHand(p: FigurePress, contact: number) {
  const hand = p.pose(0, contact),
    skin = p.blend(2, 4, 0.54),
    shade = p.ink(2, 0.9);
  hand.path(
    "M 642 -31 Q 615 -29 592 -28 Q 570 -38 547 -31 L 521 -23 Q 509 -20 504 -10 Q 502 -4 508 -3 Q 514 -3 521 -12 L 542 -17 Q 549 -17 547 -13 L 526 -7 Q 510 -2 504 8 Q 501 14 507 15 Q 512 17 521 7 L 540 2 Q 546 1 545 6 L 528 12 Q 515 17 511 25 Q 509 32 515 32 Q 521 33 528 24 L 544 19 Q 549 18 550 22 L 535 29 Q 525 34 522 40 Q 520 46 526 47 Q 532 47 539 39 L 566 31 Q 583 28 602 16 L 641 6 Z",
    skin,
    "skin",
  );
  hand.trace(
    "M 569 -25 Q 579 -17 588 -16 M 552 -7 Q 558 -10 566 -7 M 548 10 Q 555 7 561 10 M 577 14 Q 586 16 596 12",
    shade,
  );
  hand.path(
    "M 739 -60 L 654 -54 L 622 -26 L 641 14 Q 685 3 717 -16 Z",
    p.ink(1, 0.87),
    "linen",
  );
}

function reverseBow(p: FigurePress, distance: number) {
  const a = p.pose(distance, -distance * 0.265);
  const skin = p.blend(2, 4, 0.59),
    wood = p.blend(1, 2, 0.78);
  a.path(
    "M 138 326 L 848 139 L 866 138 L 865 144 L 846 146 L 141 336 Z",
    p.ink(4),
    "linen",
    0.79,
  );
  a.path(
    "M 117 331 Q 485 213 842 127 L 869 126 L 869 132 Q 475 233 125 342 Z",
    wood,
    "wood",
  );
  a.trace("M 128 331 Q 469 221 844 129", p.ink(3, 1.18));
  a.path("M 134 324 L 182 311 L 188 328 L 139 345 Z", p.ink(0, 1.15), "glaze");
  a.oval(157, 325, 5, 5, p.ink(4));
  a.path(
    "M 77 286 Q 101 286 112 294 L 134 310 Q 145 312 151 321 L 147 326 L 136 325 L 123 316 L 131 330 L 126 337 Q 117 339 107 324 L 94 315 Q 99 333 91 336 L 72 317 L 57 311 Z",
    skin,
    "skin",
  );
}

export function renderRosin(s: Scene) {
  const aspect = (s.grid.cols * s.grid.dx) / (s.grid.rows * s.grid.dy);
  const portrait = clamp((1.47 - aspect) / 0.89);
  const p = FigurePress.frame(s, 790, 1008, 442 + 30 * portrait, 172);
  const phase = (s.time * Math.PI * 2) / 3;
  const movement = Math.sin(phase);
  const response =
    Math.abs(movement) *
    Math.sin(phase * 6) *
    6 *
    clamp(s.value.stringResponse / 100);
  const bow = p.pose(
    0,
    0,
    -0.17 * portrait,
    508,
    235,
    1 - 0.55 * portrait,
    1 - 0.38 * portrait,
  );
  const extent = 66 + 114 * clamp(s.value.bowTravel / 100);
  // Leave room to reverse a down-bow before the shoulder, elbow and wrist line up.
  const [baseX, baseY] = p.local(...bow.point(75, 301));
  const [nextX, nextY] = p.local(...bow.point(76, 300.735));
  const dx = nextX - baseX,
    dy = nextY - baseY;
  const fromX = baseX - 309,
    fromY = baseY - 14;
  const along = fromX * dx + fromY * dy,
    span = dx * dx + dy * dy;
  const available = Math.sqrt(
    along * along + span * (451 ** 2 - fromX ** 2 - fromY ** 2),
  );
  const downBow = Math.min(extent, (available + along) / span);
  const upBow = Math.min(extent, (available - along) / span);
  const travel = (downBow + upBow) / 2;
  const stroke = Math.cos(phase);
  const distance = (upBow - downBow) / 2 + travel * stroke;
  const sleeveLag = (Math.cos(phase - 0.22) - stroke) * 0.22 * travel;
  seatPlayer(p, bow, distance, sleeveLag);
  const cello = p.pose(0, 0, 0, 508, 0, 0.71, 1);
  mapleBelly(cello);
  setBridge(cello, response);
  playingHand(p, 0.7 * Math.sin(phase));
  reverseBow(bow, distance);
}
