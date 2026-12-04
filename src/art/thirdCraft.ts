import type { Control, Preset } from "./model";

function percent(
  key: string,
  label: string,
  min: number,
  initial: number,
): Control {
  return { key, label, min, max: 100, step: 1, default: initial, unit: "%" };
}

export const thirdCraft: Preset[] = [
  {
    id: "bronzeNoon",
    name: "Bronze Noon",
    category: "Architecture",
    columns: 118,
    description:
      "A swinging bell catches a line of daylight. Below the raised bronze lettering, the clapper strikes the inner lip.",
    controls: [
      percent("swing", "Swing angle", 14, 64),
      percent("relief", "Relief brightness", 12, 71),
    ],
    palettes: [
      {
        name: "Bell Metal",
        colors: ["#657570", "#AA8160", "#CB9562", "#E1B471", "#FCE0A2"],
      },
      {
        name: "Verdigris",
        colors: ["#5E777C", "#76938A", "#B39366", "#D7BD86", "#EFE4AF"],
      },
      {
        name: "Vesper",
        colors: ["#645C73", "#95736A", "#BB8360", "#DCAD77", "#FFE1A6"],
      },
    ],
    variation: "Vespers",
    variationValues: { swing: 35, relief: 91 },
  },
  {
    id: "curtainCall",
    name: "Curtain Call",
    category: "Figure study",
    columns: 149,
    description:
      "The velvet parts again. A solitary performer bows, holds the pose, and stands in the warm circle of the footlights.",
    controls: [
      percent("opening", "Curtain opening", 32, 70),
      percent("bow", "Bow depth", 24, 77),
    ],
    palettes: [
      {
        name: "Footlight Amber",
        colors: ["#59696B", "#985466", "#C67575", "#D9A464", "#FEE1AD"],
      },
      {
        name: "Opera Blue",
        colors: ["#62626C", "#4F708A", "#8A9EC0", "#D5A178", "#FFF0BE"],
      },
      {
        name: "Plum Velvet",
        colors: ["#665C67", "#855B83", "#BE87A0", "#CFA86D", "#F6E4AD"],
      },
    ],
    variation: "Encore",
    variationValues: { opening: 93, bow: 90 },
  },
  {
    id: "keepsake",
    name: "Keepsake",
    category: "Still life",
    columns: 120,
    description:
      "A draft turns the page of a clothbound book. A golden maple leaf lies flat where it was left, beside a faded ribbon.",
    controls: [
      percent("lift", "Page lift", 14, 65),
      percent("ribbon", "Ribbon movement", 0, 46),
    ],
    palettes: [
      {
        name: "October Gold",
        colors: ["#63857F", "#99A494", "#D3C6A8", "#B47A42", "#F0BE62"],
      },
      {
        name: "Faded Blue",
        colors: ["#6F86A1", "#A7AFB4", "#D6D7C7", "#B88368", "#F0C59D"],
      },
      {
        name: "Red Maple",
        colors: ["#728778", "#94A092", "#D5C6A2", "#B76448", "#EE9B66"],
      },
    ],
    variation: "Still Afternoon",
    variationValues: { lift: 94, ribbon: 12 },
  },
  {
    id: "velodrome",
    name: "Velodrome",
    category: "Figure study",
    columns: 140,
    description:
      "Four riders share the painted racing line. One peels up the banking, letting the others come through before taking the last wheel.",
    controls: [
      percent("height", "Exchange height", 24, 66),
      percent("spacing", "Pack spacing", 12, 56),
    ],
    palettes: [
      {
        name: "Track Maple",
        colors: ["#637D79", "#998A72", "#D09173", "#C86550", "#E9DFBB"],
      },
      {
        name: "Velvet Track",
        colors: ["#737889", "#998693", "#D09B92", "#BA6B88", "#F1DEBF"],
      },
      {
        name: "Sea Green",
        colors: ["#688186", "#A3957E", "#E6B581", "#5EA393", "#F7E8BD"],
      },
    ],
    variation: "High Line",
    variationValues: { height: 98, spacing: 70 },
  },
];
