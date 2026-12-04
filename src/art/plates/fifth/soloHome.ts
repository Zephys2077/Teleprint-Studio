import type { Ink } from "./ink";
import { blend, ease, type PaintingOptions } from "./palette";

function flake(p: Ink, x: number, y: number, r: number, col: string) {
  for (let j = 0; j < 3; j++) {
    const a = 0.2 + (j * Math.PI) / 3;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    p.line(
      [
        [x - ux * r, y - uy * r],
        [x + ux * r, y + uy * r],
      ],
      col,
      Math.max(2, r * 0.19),
    );
    if (r > 6) {
      for (const sign of [-1, 1] as const) {
        const [ex, ey] = [x + sign * ux * r * 0.63, y + sign * uy * r * 0.63];
        for (const h of [-1, 1] as const) {
          p.line(
            [
              [ex, ey],
              [ex + sign * ux * r * 0.07 - uy * h * r * 0.25, ey + sign * uy * r * 0.07 + ux * h * r * 0.25],
            ],
            col,
            Math.max(2, r * 0.12),
          );
        }
      }
    }
  }
}

export function sunpatch(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#585565");
  p.poly(
    [
      [16, 0],
      [932, 0],
      [934, 302],
      [30, 315],
    ],
    "#a49c94",
  );
  p.poly(
    [
      [39, 0],
      [914, 0],
      [912, 277],
      [46, 294],
    ],
    "#96aaa4",
  );
  p.path("M 41 112 Q 140 55 215 103 Q 298 60 370 97 Q 467 60 557 99 L 642 72 Q 781 41 908 88 L 915 273 L 41 294 Z", "#85989a");
  for (let i = 0; i < 9; i++) {
    const x = 37 + i * 107;
    const y = 201 + ((i * 29) % 37);
    p.poly(
      [
        [x, y],
        [x + 38, y - 47 - (i % 4) * 7],
        [x + 105, y + 3],
        [x + 105, 290],
        [x, 297],
      ],
      ["#9c8d8d", "#897e85", "#9b8382"][i % 3],
    );
    p.line(
      [
        [x - 3, y],
        [x + 37, y - 48 - (i % 4) * 7],
        [x + 110, y + 3],
      ],
      "#d4b29b",
      4,
    );
    for (let k = 0; k < 2; k++) {
      p.rect(x + 15 + k * 44, y + 14, 14, 25, "#647478");
    }
  }
  p.poly(
    [
      [45, 0],
      [63, 0],
      [70, 287],
      [51, 295],
    ],
    "#d0b39a",
  );
  p.poly(
    [
      [360, 0],
      [374, 0],
      [382, 283],
      [366, 287],
    ],
    "#cbb29b",
  );
  p.poly(
    [
      [39, 97],
      [917, 79],
      [918, 89],
      [40, 110],
    ],
    "#cbb69e",
  );
  p.poly(
    [
      [0, 309],
      [960, 270],
      [960, 305],
      [0, 348],
    ],
    "#725c5b",
  );
  p.poly(
    [
      [0, 338],
      [960, 295],
      [960, 483],
      [0, 518],
    ],
    "#ad8a73",
  );
  p.poly(
    [
      [0, 481],
      [960, 447],
      [960, 470],
      [0, 507],
    ],
    "#c5a183",
  );
  p.poly(
    [
      [0, 505],
      [960, 470],
      [960, 540],
      [0, 540],
    ],
    "#604e52",
  );
  for (let j = 0; j < 7; j++) {
    const y = 333 + j * 23;
    p.path(`M 0 ${y + 17} Q 194 ${y - 4} 314 ${y + 2} Q 456 ${y + 8} 670 ${y - 19} L 960 ${y - 28}`, undefined, "#91765f", 2);
  }
  for (let i = 0; i < 3; i++) {
    const x = 47 + i * 382;
    const y = 426 - i * 8;
    p.path(`M ${x} ${y} Q ${x + 33} ${y - 10} ${x + 84} ${y - 3} Q ${x + 48} ${y + 3} ${x} ${y} Z`, undefined, "#977659", 3);
  }
  p.oval(434, 397, 272, 38, "#745757");
  p.path(
    "M 149 369 Q 141 307 178 261 Q 222 203 303 194 Q 375 181 443 205 Q 508 207 555 245 Q 592 270 613 321 L 630 358 Q 640 380 609 392 Q 536 417 468 404 Q 373 425 254 409 Q 169 403 149 369 Z",
    "#cb986d",
  );
  p.path(
    "M 151 355 Q 146 289 213 240 Q 255 208 304 204 Q 245 240 230 275 Q 216 297 221 332 Q 229 374 267 392 Q 186 400 151 355 Z",
    "#aa775e",
  );
  const stripes = [
    [229, 227, 176, 293, 187, 321],
    [280, 205, 210, 260, 208, 300],
    [341, 197, 272, 239, 263, 276],
    [405, 207, 342, 240, 333, 271],
    [461, 220, 414, 249, 406, 278],
    [505, 238, 466, 263, 458, 282],
  ] as const;
  for (const [x, y, cx, cy, ex, ey] of stripes) {
    p.path(`M ${x - 10} ${y + 1} Q ${cx} ${cy - 7} ${ex} ${ey} Q ${cx + 20} ${cy - 9} ${x + 15} ${y + 3} Z`, "#875f55");
  }
  p.path("M 321 299 Q 347 276 382 286 Q 432 301 438 347 Q 440 383 411 400 L 351 406 Q 397 388 395 355 Q 393 313 351 310 Z", "#b38164");
  p.path(
    "M 193 354 Q 220 337 240 351 Q 259 366 271 380 Q 301 397 360 385 Q 384 377 395 387 Q 405 402 373 412 Q 285 442 226 414 Q 176 388 193 354 Z",
    "#a77761",
  );
  for (let i = 0; i < 3; i++) {
    const x = 243 + i * 34;
    p.path(`M ${x} ${379 + i * 6} Q ${x - 3} ${393 + i * 6} ${x - 15} ${400 + i * 5}`, undefined, "#6f5451", 7);
  }
  const reach = options.reach ?? ease(t, 0.35, 0.68);
  const farPaw = (options.farReach ?? reach) * 35;
  p.path(
    `M 460 320 Q 499 322 523 339 L ${611 + farPaw} 365 Q ${641 + farPaw} 362 ${649 + farPaw} 378 Q ${652 + farPaw} 388 ${635 + farPaw} 396 L 537 390 Q 477 386 450 358 Z`,
    "#b78768",
  );
  p.path(`M ${630+farPaw} 373 Q ${638+farPaw} 374 ${641+farPaw} 382 M ${637+farPaw} 371 Q ${644+farPaw} 372 ${646+farPaw} 379`,undefined,"#98725e",2.2);
  p.path(
    `M 463 350 Q 504 339 548 363 Q ${579 + reach * 38} 377 ${620 + reach * 54} 376 Q ${659 + reach * 54} 373 ${660 + reach * 54} 391 Q ${661 + reach * 54} 405 ${639 + reach * 54} 408 L 554 401 Q 494 400 464 379 Z`,
    "#dbb489",
  );
  for (let i = 0; i < 3; i++) {
    const x = 636 + reach * 54 + i * 7;
    p.path(`M ${x} 390 Q ${x + 4} 397 ${x + 1} 402`, undefined, "#ad8a75", 2.7);
  }
  const chin = options.chin ?? reach;
  const q = p.at(551 + 4 * reach, 286 - 7 * chin + (options.breathing ?? 0) * 1.7, 1.04, 16 - 3 * chin);
  q.path(
    "M -89 2 Q -91 -24 -75 -41 L -79 -83 Q -79 -93 -66 -83 L -34 -62 Q -1 -70 16 -58 L 50 -80 Q 59 -87 60 -75 L 57 -37 Q 79 -24 82 -2 Q 86 19 103 25 Q 114 32 104 43 Q 91 54 64 55 Q 48 69 23 71 Q -28 79 -59 53 Q -81 37 -89 2 Z",
    "#d4a477",
  );
  q.path("M -71 -79 L -41 -59 L -63 -42 Z", "#b88879");
  q.path("M 30 -54 L 53 -73 L 51 -40 Z", "#b88879");
  q.path("M 50 10 Q 68 11 84 26 L 99 32 L 96 45 Q 82 54 59 52 Q 38 58 24 54 Z", "#f0cda1");
  q.path("M 87 29 Q 98 25 106 31 L 106 36 L 97 42 Z", "#936862");
  q.path("M -6 -45 Q 5 -41 12 -17 Q 0 -31 -16 -34 M 7 -49 Q 21 -46 24 -23", undefined, "#986951", 6);
  q.path("M 12 1 Q 28 15 43 6", undefined, "#614851", 4.5);
  const openEye = options.openEye ?? ease(t, 0.4, 0.49) * (1 - ease(t, 0.61, 0.7));
  if (openEye > 0.015) {
    q.path(`M 13 1 Q 26 ${12 - 9 * openEye} 43 6 Q 28 ${13 + 2 * openEye} 13 1 Z`, "#a9a273", "#674f50", 1.5);
    q.path(`M 30 ${8 - openEye * 4} L 30 ${9 + openEye * 2}`, undefined, "#59494a", 2.5);
  }
  q.path("M 67 43 Q 79 49 95 42", undefined, "#9f7769", 3);
  q.path("M 75 38 Q 105 34 126 21 M 74 42 Q 107 40 131 32 M 74 46 Q 105 50 127 46", undefined, "#f2d8ab", 2.1);
  const shift = options.rayOffset ?? 54 * ease(t, 0.13, 0.6) + 14 * ease(t, 0.65, 0.95);
  for (const [x, w] of [
    [471, 32],
    [608, 81],
    [844, 25],
  ] as const) {
    p.poly(
      [
        [x + 113 + shift, 0],
        [x + 113 + w + shift, 0],
        [x + w - 63 + shift, 540],
        [x - 63 + shift, 540],
      ],
      "rgba(255,214,148,0.345098)",
    );
  }
}

export function spool(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#342d40");
  p.rect(23, 15, 257, 218, "#514756");
  p.rect(34, 25, 235, 195, "#74616d");
  for (let x = 56; x < 257; x += 32) {
    p.line(
      [
        [x, 31],
        [x - 4, 206],
      ],
      "#825f6c",
      2,
    );
  }
  p.poly(
    [
      [53, 53],
      [122, 39],
      [155, 58],
      [148, 92],
      [173, 144],
      [76, 175],
    ],
    "#b4a291",
  );
  p.path("M 66 61 L 115 52 Q 104 83 131 103 L 149 135 L 81 158 Z", undefined, "#887c78", 3);
  for (const x of [78, 132] as const) {
    p.oval(x, 58, 4, 4, "#dbb895");
  }
  p.poly(
    [
      [176, 63],
      [246, 51],
      [254, 91],
      [225, 119],
      [235, 155],
      [190, 165],
    ],
    "#a99890",
  );
  p.rect(603, 40, 307, 19, "#936f61");
  p.rect(626, 58, 11, 52, "#7c665f");
  p.rect(880, 57, 10, 54, "#7c665f");
  for (const [x, co, h] of [
    [650, "#78918f", 35],
    [694, "#a57c82", 30],
    [739, "#8c777e", 32],
  ] as const) {
    p.rect(x, 38 - h, 32, h, co);
    p.oval(x + 16, 38 - h, 18, 5, "#c2a58e");
    for (const j of [0, 1, 2] as const) {
      p.line(
        [
          [x + 1, 14 + j * 7],
          [x + 30, 10 + j * 7],
        ],
        "#625561",
        2,
      );
    }
  }
  p.path("M 804 47 Q 846 80 834 135 Q 829 166 849 178 Q 864 184 872 166", undefined, "#a68f7a", 5);
  p.poly(
    [
      [0, 283],
      [960, 236],
      [960, 540],
      [0, 540],
    ],
    "#8f6665",
  );
  for (let j = 0; j < 6; j++) {
    const y = 308 + j * 44;
    p.line(
      [
        [0, y],
        [960, y - 50],
      ],
      "#a67d71",
      2.5,
    );
  }
  p.poly(
    [
      [223, 319],
      [646, 273],
      [850, 445],
      [369, 525],
    ],
    "#688583",
  );
  p.poly(
    [
      [369, 525],
      [850, 445],
      [842, 461],
      [371, 539],
    ],
    "#4b676a",
  );
  for (let i = 0; i < 9; i++) {
    const x = 231 + i * 42;
    p.line(
      [
        [x, 320 - i * 4],
        [x + 153, 514 - i * 7],
      ],
      "#819791",
      2,
    );
  }
  p.oval(285, 388, 218, 32, "#64525c");
  p.path(
    "M 57 342 Q 33 296 59 243 Q 85 205 146 203 Q 210 199 250 225 Q 279 239 299 211 Q 322 179 356 167 Q 387 161 410 190 Q 426 211 411 255 Q 400 277 374 295 Q 365 319 348 336 Q 297 372 218 381 Q 150 391 100 372 Z",
    "#514d5c",
    "#857785",
    3,
  );
  p.path("M 60 273 Q 72 229 115 216 Q 159 203 196 217 Q 156 211 116 231 Q 84 247 60 273 Z", "#696273");
  p.path("M 70 335 Q 62 284 95 260 Q 140 229 179 271 Q 206 300 181 332 Q 165 352 128 356", undefined, "#716776", 7);
  p.path("M 114 351 Q 168 327 225 345 L 250 354 Q 264 370 236 380 L 138 375 Z", "#e1cbb2");
  p.path("M 332 216 Q 316 259 340 294 Q 363 296 390 261 Q 421 231 406 204 Z", "#d7c8b5");
  p.path("M 58 305 C 33 303 20 288 24 271 Q 28 252 44 245 Q 50 241 45 237 Q 39 233 30 240 C 4 254 0 284 14 304 Q 29 326 56 330 Z", "#54505e");
  p.path("M 27 246 Q 35 236 43 236 Q 50 237 46 243 Q 39 249 33 253 Z", "#b9afab");
  const pull = options.pull ?? ease(t, 0.3, 0.62);
  const letGo = options.letgo ?? ease(t, 0.68, 0.91);
  const q = p.at(367, 177 + 1.8 * (options.breathing ?? 0), 0.95, 16 + 7 * pull - 4 * letGo);
  q.path(
    "M -51 -15 Q -54 -31 -55 -45 L -56 -72 Q -55 -81 -48 -76 L -21 -51 Q 1 -59 24 -53 L 50 -76 Q 57 -84 58 -75 L 55 -39 Q 67 -29 67 -16 Q 66 -6 70 0 L 79 10 Q 84 14 81 18 Q 81 26 74 30 Q 72 38 58 39 Q 46 48 32 51 Q 17 58 4 55 Q -31 54 -49 27 Z",
    "#464354",
    "#a0979f",
    3,
  );
  q.path("M -49 -66 L -24 -49 L -43 -35 Z", "#9f8182");
  q.path("M 38 -49 L 53 -69 L 51 -40 Z", "#a48785");
  q.path("M 40 -37 Q 45 -25 44 -16 Q 43 -4 51 2 Q 63 8 69 5 L 77 10 Q 82 13 79 19 Q 77 26 71 29 Q 68 37 57 38 Q 45 43 36 45 Q 20 45 14 35 Q 27 34 32 25 Q 37 17 34 8 Q 31 -5 37 -15 Q 40 -24 40 -37 Z", "#e7d3bb");
  q.path("M -4 -12 Q 11 -23 27 -16 Q 24 -6 12 -3 Q 1 -2 -4 -12 Z", "#b8c09a");
  q.path("M 14 -18 Q 20 -20 21 -15 Q 20 -6 17 -5 Q 12 -10 14 -18 Z", "#393440");
  q.oval(18,-16,1.5,1.4,"#e6e5bf");
  q.path("M -5 -12 Q 6 -23 27 -16 M -35 -24 Q -20 -27 -12 -23",undefined,"#353442",2.8);
  q.path("M -35 6 Q -22 13 -12 13 Q -18 18 -29 15 M -30 18 Q -17 25 -8 23",undefined,"#585362",2.8);
  q.path("M 69 10 Q 75 7 81 11 Q 83 14 79 16 L 76 19 Q 72 16 69 10 Z", "#ae8182");
  q.path("M 76 19 Q 75 23 70 24 Q 64 27 57 24 M 70 29 Q 63 34 55 33",undefined,"#a68e87",1.8);
  q.path("M 57 21 Q 81 14 99 4 M 56 25 Q 84 24 106 18 M 52 29 Q 79 33 103 31",undefined,"#ebd9c0",2);
  for (const [x,y] of [[54,18],[59,18],[51,22],[59,24]]) q.oval(x,y,1.1,1,"#9e8a80");
  const contactx = 510 - 57 * pull + 40 * letGo;
  const contacty = 357 - 7 * pull + 13 * letGo;
  p.path(
    `M 314 272 Q 339 270 352 297 Q 365 328 390 332 L ${contactx - 19} ${contacty - 13} L ${contactx - 12} ${contacty + 5} Q 413 367 380 366 Q 332 360 315 335 Q 304 311 314 272 Z`,
    "#5d5360",
  );
  p.path(
    `M ${contactx - 54} ${contacty - 14} Q ${contactx - 28} ${contacty - 13} ${contactx - 18} ${contacty - 10} Q ${contactx + 2} ${contacty - 9} ${contactx + 4} ${contacty + 2} Q ${contactx} ${contacty + 11} ${contactx - 29} ${contacty + 10} L ${contactx - 60} ${contacty + 5} Z`,
    "#f0d9bb",
  );
  p.path(`M ${contactx - 14} ${contacty - 6} Q ${contactx - 3} ${contacty - 5} ${contactx - 1} ${contacty + 2}`, undefined, "#ab9992", 2.8);
  p.path(`M ${contactx-21} ${contacty-4} Q ${contactx-12} ${contacty-2} ${contactx-11} ${contacty+5}`,undefined,"#c0ac9a",2.1);
  const sx = options.reelX ?? 755 - 72 * pull - 34 * letGo;
  const sy = 343 + 3 * pull;
  const r = p.at(sx, sy, 1, -13);
  r.oval(9, 38, 93, 22, "#5a5564");
  r.oval(-23, -2, 66, 65, "#cba483", "#755e62", 4);
  r.path("M -26 -57 Q 6 -55 59 -54 L 66 53 L -29 55 Q -63 21 -56 -14 Z", "#35598a");
  for (let j = 0; j < 11; j++) {
    const y = -49 + j * 9;
    r.path(`M -42 ${y} Q 3 ${y + 12} 52 ${y + 3}`, undefined, j % 2 ? "#7095bb" : "#547bac", 3.8);
  }
  r.oval(46, 0, 51, 63, "#c59b75", "#725a5e", 4);
  r.oval(47, 0, 41, 52, "#aa7e67", "#dfbd8e", 2.8);
  r.oval(47, 0, 12, 16, "#514754", "#dfba8b", 3);
  const angle = options.reelAngle ?? -1.45 + 2.9 * pull + 1.2 * letGo;
  r.line(
    [
      [47 + 22 * Math.cos(angle), 30 * Math.sin(angle)],
      [47 + 38 * Math.cos(angle), 49 * Math.sin(angle)],
    ],
    "#42768f",
    8,
  );
  const ax = contactx - 2 + 29 * letGo;
  const ay = contacty + 3 + 16 * letGo;
  const end = sx - 20;
  const sag = options.threadSag ?? 0;
  p.path(
    `M ${end} ${sy + 51} Q ${end - 63} ${sy + 69 + 24 * letGo + sag} ${ax + 88} ${ay + 21 + 28 * letGo + sag} Q ${ax + 39} ${ay + 8 + 27 * letGo + sag} ${ax} ${ay} Q ${ax - 19} ${ay - 9} ${ax - 29} ${ay + 8} Q ${ax - 37} ${ay + 19} ${ax - 46} ${ay + 13}`,
    undefined,
    "#324e82",
    8,
  );
  p.path(
    `M ${end} ${sy + 50} Q ${end - 63} ${sy + 68 + 24 * letGo + sag} ${ax + 88} ${ay + 20 + 28 * letGo + sag} Q ${ax + 39} ${ay + 7 + 27 * letGo + sag} ${ax} ${ay}`,
    undefined,
    "#a3c3de",
    3.6,
  );
}

export function snow(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#45516a");
  for (const [j, col] of (["#364558", "#3f4e64", "#48596e", "#526478", "#607185", "#6e8091"] as const).entries()) {
    p.rect(0, j * 43, 960, 44, col);
  }
  p.poly(
    [
      [0, 165],
      [96, 113],
      [217, 140],
      [283, 101],
      [401, 165],
      [513, 104],
      [628, 142],
      [733, 92],
      [836, 138],
      [960, 105],
      [960, 295],
      [0, 295],
    ],
    "#697384",
  );
  p.path("M 0 238 L 137 137 L 272 214 L 355 182 L 493 229 L 606 171 L 716 203 L 818 164 L 960 204 L 960 351 L 0 351 Z", "#505b70");
  p.path("M 0 241 L 137 137 L 272 214 L 355 182 L 493 229", undefined, "#bdbbbb", 7);
  p.path("M 617 171 L 716 203 L 818 164 L 960 204", undefined, "#c7c4c1", 5);
  for (const x of [84, 875] as const) {
    p.rect(x, 118, 29, 71, "#69717d");
    p.rect(x - 4, 116, 36, 9, "#c8c4bf");
    p.rect(x + 95, 243, 28, 30, "#a59b92");
    p.rect(x + 97, 248, 12, 20, "#e0c39c");
  }
  const fall = options.fall ?? t;
  const wind = 8 + 28 * (options.drift ?? 0.5);
  const season = Math.PI * 2 * fall;
  for (let j = 0; j < 40; j++) {
    const x = (j * 223 + 45 + wind * Math.sin(season + j)) % 960;
    const y = ((j * 127 + 49 + fall * 312) % 312) - 8;
    p.oval(x, y, 1.6 + (j % 3) * 0.6, 1.6 + (j % 3) * 0.6, "#b8bfc1");
  }
  p.poly(
    [
      [0, 315],
      [960, 248],
      [960, 281],
      [0, 356],
    ],
    "#647084",
  );
  p.poly(
    [
      [0, 307],
      [960, 241],
      [960, 251],
      [0, 327],
    ],
    "#d4d0c8",
  );
  p.poly(
    [
      [0, 355],
      [960, 280],
      [960, 540],
      [0, 540],
    ],
    "#a7acaf",
  );
  for (let j = 0; j < 9; j++) {
    const x = -117 + j * 147;
    p.line(
      [
        [x, 540],
        [x + 138, 349],
      ],
      "#8e97a1",
      3,
    );
  }
  for (let j = 0; j < 4; j++) {
    p.line(
      [
        [0, 382 + j * 51],
        [960, 309 + j * 52],
      ],
      "#c7c8c1",
      4,
    );
  }
  p.path("M 136 540 Q 186 442 272 402 Q 384 331 460 337 Q 575 309 643 364 Q 709 409 783 540 Z", "#424352");
  p.path("M 234 540 Q 279 452 355 411 Q 393 386 429 388 Q 399 435 389 470 Q 358 509 333 540 Z", "#5c6070");
  p.path("M 539 392 Q 626 382 678 441 L 691 475 Q 646 431 620 428 Q 655 470 675 501 Q 610 469 579 485 L 534 540 L 464 540 Z", "#60606e");
  const angle = -5 + 5 * ease(t, 0.3, 0.61);
  const q = p.at(488, 282 + 1.5 * (options.breathing ?? 0), 1.22, angle);
  q.path(
    "M -152 -23 Q -160 -78 -145 -130 L -153 -197 Q -157 -224 -148 -224 Q -134 -222 -109 -203 L -66 -164 Q -17 -183 37 -168 L 83 -173 L 140 -221 Q 151 -230 154 -215 Q 158 -182 142 -125 Q 165 -91 160 -48 Q 163 -30 175 -12 Q 166 -15 162 -21 Q 164 -2 170 7 Q 161 4 155 -2 Q 155 27 139 48 Q 140 40 140 36 Q 126 64 94 82 Q 66 102 26 109 Q -17 119 -64 98 Q -117 82 -137 45 L -148 48 Q -145 40 -146 34 Q -156 40 -164 36 Q -153 25 -150 13 Q -158 17 -164 15 Q -155 0 -152 -23 Z",
    "#474753",
    "#808494",
    4,
  );
  q.path("M -145 -212 Q -128 -206 -76 -156 Q -112 -147 -138 -120 Q -149 -151 -145 -212 Z", "#8a777f");
  q.path("M -137 -194 Q -112 -173 -97 -156 Q -130 -146 -135 -133 Z", "#574d61");
  q.path("M 93 -167 L 142 -209 Q 147 -171 130 -134 Q 112 -160 93 -167 Z", "#95858b");
  q.path("M 108 -162 L 135 -189 L 129 -143 Z", "#65596d");
  q.path("M -143 -117 Q -119 -149 -74 -156 Q -96 -129 -84 -109 Q -104 -92 -135 -65 Q -151 -68 -143 -117 Z", "#626675");
  q.path("M -90 -153 Q -54 -169 -17 -164 Q -12 -148 -18 -131 L -25 -98 Q -34 -136 -61 -141 Z", "#585b69");
  q.path("M 26 -162 Q 65 -172 87 -159 L 78 -125 L 51 -103 Q 51 -134 26 -162 Z", "#555565");
  q.path("M 97 -111 Q 135 -123 151 -89 L 154 -62 L 136 -51 Q 126 -88 97 -99 Z", "#686472");
  q.path("M -154 -17 Q -118 -40 -108 -63 L -70 -46 Q -104 -20 -122 -10 L -90 -19 Q -105 0 -130 11 Z", "#50535e");
  q.path("M 122 -56 Q 147 -43 163 -23 L 145 -28 L 159 -8 Q 142 -19 118 -20 L 93 -32 Z", "#53545f");
  const focus = options.focus ?? ease(t, 0.32, 0.62) - 0.8 * ease(t, 0.71, 0.92);
  const eyeOpen = 1-.96*(options.lid??0);
  const targetX = options.flakeX ?? 0;
  for (const side of [-1, 1] as const) {
    const e = q.at(58 * side, -49, 1, 0, side);
    const iris = e.at(0,4,eyeOpen,0,1/eyeOpen);
    iris.path("M -35 4 Q -12 -18 16 -14 Q 27 -12 32 -9 Q 25 8 6 14 Q -18 19 -35 4 Z", "#272834");
    iris.path("M -30 3 Q -8 -14 17 -11 L 27 -8 Q 21 6 5 11 Q -16 15 -30 3 Z","#bbb78a");
    const pos = 1 - 11*focus + side*Math.min(6,Math.max(-6,targetX/20))*(1-.7*focus);
    const lift = -1.5+2.7*focus;
    iris.path(`M ${pos-4} ${-9+lift} Q ${pos+4} ${-11+lift} ${pos+5} ${-4+lift} Q ${pos+4} ${6+lift} ${pos-1} ${10+lift} Q ${pos-6} ${5+lift} ${pos-6} ${-3+lift} Z`,"#343140");
    iris.oval(pos-1,-5+lift,2.7,2.4,"#e3ddbf");
    e.path("M -26 -9 Q -7 -24 12 -22",undefined,"#6c6f7b",3.1);
  }
  q.path("M -28 -32 Q -10 -47 9 -37 Q 18 -20 24 -3 Q 35 19 52 25 Q 27 36 10 25 L -18 26 Q -34 31 -52 26 Q -22 8 -28 -32 Z", "#50505b");
  q.path("M -63 10 Q -33 0 -8 18 L 1 33 Q -7 52 -27 55 Q -59 56 -78 39 Q -80 27 -63 10 Z", "#6b666c");
  q.path("M 6 16 Q 31 5 55 11 Q 83 18 88 35 Q 75 55 44 57 Q 21 55 9 41 Z", "#746c70");
  q.path("M -20 12 Q -1 5 16 11 L 21 17 Q 15 23 6 28 L -1 29 Q -13 25 -21 18 Z", "#9a8085");
  q.path("M -17 13 Q -8 9 0 11", undefined, "#c6a2a1", 3.4);
  q.path("M 0 28 L 1 38 Q -5 48 -23 48 M 1 38 Q 10 48 24 47", undefined, "#352f40", 3.3);
  q.path("M -20 54 Q -5 58 2 52 Q 12 57 24 52 Q 15 63 1 62 Q -10 63 -20 54 Z","#64616a");
  for (const sign of [-1, 1] as const) {
    const side = q.at(0, 0, 1, 0, sign);
    for (const [xx, yy] of [
      [25, 22],
      [34, 28],
      [25, 33],
      [44, 21],
      [49, 32],
    ] as const) {
      side.oval(xx, yy, 2, 1.5, "#4f4d59");
    }
    const whiskerLight = options.whiskerLight ?? 0.55;
    const silver = blend("#868898", "#f5ecdd", whiskerLight);
    side.path("M 34 25 Q 97 12 163 -2 M 40 31 Q 112 27 176 23 M 33 38 Q 106 49 156 66", undefined, silver, 1.8 + 0.8 * whiskerLight);
  }
  const touch = ease(t, 0.23, 0.6);
  const melt = ease(t, 0.66, 0.82);
  const radius = options.flakeSize ?? 14 * (1 - melt);
  if (radius > 0.6) {
    const x = options.flakeX ?? 94 * (1 - touch) + 3;
    const y = options.flakeY ?? 14 - 157 * (1 - touch);
    flake(q, x, y, radius, "#f5ead0");
  }
  const tongue = options.tongue ?? ease(t, 0.65, 0.8) * (1 - ease(t, 0.81, 0.97));
  if (tongue > 0.01) {
    q.path(
      `M 2 40 Q ${10 + 14 * tongue} ${35 - 43 * tongue} ${7 + 15 * tongue} ${28 - 36 * tongue} Q ${4 + 4 * tongue} ${20 - 33 * tongue} ${2 - 5 * tongue} ${33 - 38 * tongue} Q -2 39 2 40 Z`,
      "#cc9b9c",
    );
  }
  const bead = options.bead ?? ease(t, 0.75, 0.85);
  if (bead > 0.015) {
    q.oval(118, 21 + 3 * bead, 3.8 * bead, 5.3 * bead, "#d0dfe0");
  }
  for (const [i, [x, y]] of (
    [
      [78, 116],
      [107, 361],
      [185, 70],
      [849, 238],
      [869, 106],
      [900, 395],
      [259, 378],
      [710, 264],
    ] as const
  ).entries()) {
    const height = ((y + 570 * fall) % 570) - 15;
    flake(p, x + wind * Math.sin(i + season), height, 4 + (i % 3) * 2.2, "#e2e0da");
  }
}
