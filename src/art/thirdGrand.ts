import type { Control, Preset } from "./model";

function dial(
  key: string,
  label: string,
  value: number,
  min = 0,
  max = 100,
): Control {
  return { key, label, min, max, step: 1, default: value, unit: "%" };
}

function inks(name: string, ...colors: string[]) {
  return { name, colors };
}

export const thirdGrand: Preset[] = [
  {
    id: "farSide",
    name: "Far Side",
    category: "Celestial",
    columns: 111,
    description:
      "A warm knot turns around a black hole. The distant side of the disk rises above the shadow and folds back into the near belt.",
    controls: [
      dial("diskTilt", "Disk tilt", 50, 12, 90),
      dial("knotLight", "Knot brightness", 65, 15),
    ],
    palettes: [
      inks("Pale Ember", "#637d89", "#9a665a", "#dd8a51", "#f5c782", "#fff1c7"),
      inks("Blue Shift", "#60789c", "#717fb3", "#9cb8e2", "#c3dbec", "#f5f6d9"),
      inks("Red Giant", "#796778", "#ac5862", "#d97b67", "#efad85", "#ffdbac"),
    ],
    variation: "Low Orbit",
    variationValues: { diskTilt: 18, knotLight: 76 },
  },
  {
    id: "towerClear",
    name: "Tower Clear",
    category: "Cityscape",
    columns: 110,
    description:
      "A pale rocket clears its service tower. The pad lights hold steady while warm exhaust rolls across the wet apron.",
    controls: [
      dial("climbDistance", "Climb distance", 65, 18),
      dial("exhaustSpread", "Exhaust spread", 55, 10),
    ],
    palettes: [
      inks("Pad Lights", "#5a7780", "#87aeb1", "#df986b", "#e6d6ac", "#fff1c3"),
      inks("Blue Hour", "#566b90", "#8ab1c7", "#cc8793", "#c5d7df", "#fff0d3"),
      inks("Launch Day", "#736e72", "#a5ada9", "#d8764d", "#ead2a0", "#fff3cc"),
    ],
    variation: "Blue Hour",
    variationValues: { climbDistance: 80, exhaustSpread: 83 },
  },
  {
    id: "trojanHorse",
    name: "Trojan Horse",
    category: "Legend",
    columns: 116,
    description:
      "A wooden horse rolls toward the gates of Troy. Its wheel climbs a paving joint and the garland below its cheek keeps swinging.",
    controls: [
      dial("jointHeight", "Joint height", 56, 15),
      dial("garlandSwing", "Garland swing", 55, 12),
    ],
    palettes: [
      inks(
        "Oiled Cedar",
        "#73888b",
        "#ab724b",
        "#d9a163",
        "#9fa98a",
        "#f4d49a",
      ),
      inks(
        "Burnished Oak",
        "#697f85",
        "#9a6350",
        "#c58c63",
        "#88a69e",
        "#f2c490",
      ),
      inks(
        "Dust of Troy",
        "#8a7881",
        "#ae785b",
        "#dca77f",
        "#a8a892",
        "#f5d9b4",
      ),
    ],
    variation: "Procession",
    variationValues: { jointHeight: 82, garlandSwing: 69 },
  },
  {
    id: "oculus",
    name: "Oculus",
    category: "Architecture",
    columns: 109,
    description:
      "An opening in the dome casts daylight into a rotunda. A visitor watches the sun divide a circle in the marble floor.",
    controls: [
      dial("sunPath", "Sun path", 58, 14),
      dial("lightSoftness", "Light softness", 44),
    ],
    palettes: [
      inks("Travertine", "#657978", "#978a76", "#c1ab85", "#d9c79f", "#ffedbb"),
      inks(
        "Rose Marble",
        "#787483",
        "#ac8885",
        "#c99c89",
        "#e1c1a6",
        "#ffe3bf",
      ),
      inks(
        "Morning Chalk",
        "#596f86",
        "#80939c",
        "#b0b6ad",
        "#d0d9c8",
        "#f5f1cc",
      ),
    ],
    variation: "Late Light",
    variationValues: { sunPath: 88, lightSoftness: 59 },
  },
];
