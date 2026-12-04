import type { Control, Preset } from "./model";

function dial(key: string, label: string, initial: number): Control {
  return { key, label, min: 0, max: 100, step: 1, default: initial, unit: "%" };
}

function inks(name: string, ...colors: string[]) {
  return { name, colors };
}

export const fourthPortraits: Preset[] = [
  {
    id: "openLantern",
    name: "The Open Lantern",
    category: "Witch portrait",
    columns: 150,
    description:
      "A young witch opens a little brass door. The gold fades from her cheek as a firefly leaves the lantern to join a second light in the reeds.",
    controls: [
      dial("flightArc", "Flight arc", 55),
      dial("lanternWarmth", "Lantern warmth", 70),
    ],
    palettes: [
      inks(
        "Plum and Brass",
        "#54726b",
        "#93677e",
        "#b76e78",
        "#dfac88",
        "#ffe5a8",
      ),
      inks(
        "Blue Velvet",
        "#618983",
        "#566b9d",
        "#7591b2",
        "#d4a096",
        "#ffdb9f",
      ),
      inks(
        "Autumn Walk",
        "#687958",
        "#8d6257",
        "#b97e56",
        "#dca992",
        "#fff0b7",
      ),
    ],
    variation: "Summer Reeds",
    variationValues: { flightArc: 79, lanternWarmth: 91 },
  },
  {
    id: "rainkeeper",
    name: "Rainkeeper",
    category: "Garden magic",
    columns: 148,
    description:
      "A silver-haired witch tips a blue flask over parched herbs. A little cloud slips free and one bent seedling straightens beneath the shower.",
    controls: [
      dial("cloudDrift", "Cloud drift", 54),
      dial("showerWidth", "Shower width", 62),
    ],
    palettes: [
      inks(
        "Garden Rain",
        "#5f8179",
        "#6fa6a4",
        "#688ba3",
        "#cca790",
        "#e4e2c1",
      ),
      inks(
        "Cottage Sage",
        "#648170",
        "#8eaf8a",
        "#7ea5b3",
        "#d8b09c",
        "#ffedcd",
      ),
      inks("Blue Hour", "#687797", "#9687a8", "#7ba8c4", "#d0a6a6", "#ece8d8"),
    ],
    variation: "Spring Trough",
    variationValues: { cloudDrift: 77, showerWidth: 36 },
  },
  {
    id: "tideStair",
    name: "Tide Stair",
    category: "Sea magic",
    columns: 147,
    description:
      "The sea witch lifts flat steps from a channel of foam. Each one carries a boot, then spills back into the moving tide.",
    controls: [
      dial("treadRise", "Tread rise", 60),
      dial("seaSwell", "Sea swell", 56),
    ],
    palettes: [
      inks("Sea Glass", "#516579", "#68999a", "#a08798", "#c6a283", "#dedfc0"),
      inks("Rose Coast", "#605b78", "#719a99", "#b7828b", "#d7a889", "#ffe7be"),
      inks(
        "Northern Sound",
        "#586c87",
        "#7597ad",
        "#8296aa",
        "#be9d82",
        "#e6ede2",
      ),
    ],
    variation: "Low Water",
    variationValues: { treadRise: 84, seaSwell: 31 },
  },
  {
    id: "herOwnHat",
    name: "Her Own Hat",
    category: "Witch portrait",
    columns: 149,
    description:
      "A golden leaf unpicks itself from an elder's cuff and stitches itself to an apprentice's new brim. The younger witch chooses her own tilt.",
    controls: [
      dial("brimTilt", "Brim tilt", 54),
      dial("leafGold", "Leaf gold", 72),
    ],
    palettes: [
      inks(
        "Sage Heirloom",
        "#60786e",
        "#a1ad91",
        "#bc8170",
        "#e4b79a",
        "#f9da91",
      ),
      inks(
        "Mulberry Gold",
        "#646779",
        "#a091ab",
        "#b47886",
        "#e7b8a1",
        "#ffe39d",
      ),
      inks(
        "Winter Linen",
        "#5c7a88",
        "#a9b5b4",
        "#a08073",
        "#d8ae93",
        "#f4dcac",
      ),
    ],
    variation: "A Jaunty Angle",
    variationValues: { brimTilt: 89, leafGold: 82 },
  },
];

export const portraitInks = Object.fromEntries(
  fourthPortraits.map((p) => [
    p.id,
    p.palettes[0].colors.map((c) => parseInt(c.slice(1), 16)),
  ]),
);
