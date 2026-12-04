import type { Control, Preset } from "./model";

function dial(key: string, label: string, value: number): Control {
  return { key, label, min: 0, max: 100, default: value, step: 1, unit: "%" };
}

function palette(name: string, ...colors: string[]) {
  return { name, colors };
}

export const fourthObjects: Preset[] = [
  {
    id: "inkSwallow",
    name: "Ink Swallow",
    category: "Paper magic",
    columns: 129,
    description:
      "A letter folds itself into a swallow. The blue downstroke of the address travels on its near wing, carrying one sister’s news to the other.",
    controls: [
      dial("foldPace", "Fold pace", 58),
      dial("inkBlue", "Ink blue", 68),
    ],
    palettes: [
      palette(
        "Blue Post",
        "#657586",
        "#B59086",
        "#6496C6",
        "#A8D1E3",
        "#FBE9BE",
      ),
      palette(
        "Mulberry Ink",
        "#796C85",
        "#AF8B78",
        "#B68AB1",
        "#E9C9DA",
        "#FFF0BD",
      ),
      palette(
        "River Letter",
        "#617B78",
        "#A29178",
        "#6DAEA7",
        "#B9DECC",
        "#F3E9C0",
      ),
    ],
    variation: "Sunday Post",
    variationValues: { foldPace: 32, inkBlue: 92 },
  },
  {
    id: "homeNeedle",
    name: "Home Needle",
    category: "Enchanted instrument",
    columns: 124,
    description:
      "A brass compass rests on a cloth map. Its needle turns away from north to a cottage sewn into the hem.",
    controls: [
      dial("needleSwing", "Needle swing", 60),
      dial("embroidery", "Embroidery contrast", 66),
    ],
    palettes: [
      palette(
        "Wayfarer",
        "#60797B",
        "#96A18B",
        "#C38A68",
        "#DFB476",
        "#FFF0BD",
      ),
      palette(
        "Rose Compass",
        "#786D80",
        "#A397AB",
        "#C88784",
        "#E7B898",
        "#FDE4CA",
      ),
      palette(
        "Salt Road",
        "#607B8B",
        "#8EADB8",
        "#B28F6F",
        "#D9BB85",
        "#F5ECCB",
      ),
    ],
    variation: "Homeward",
    variationValues: { needleSwing: 79, embroidery: 92 },
  },
  {
    id: "pocketDuet",
    name: "Pocket Duet",
    category: "Music box",
    columns: 134,
    description:
      "A silver thread mends the gap in two sisters’ music box. The new tooth and its neighbor catch the next pin and sing together.",
    controls: [
      dial("cylinderPace", "Cylinder pace", 58),
      dial("resonance", "Silver resonance", 67),
    ],
    palettes: [
      palette(
        "Walnut and Pearl",
        "#647588",
        "#A4756F",
        "#D39A74",
        "#EBC47F",
        "#EAF2DF",
      ),
      palette(
        "Violet Hour",
        "#747492",
        "#9B7393",
        "#B59097",
        "#DFC287",
        "#FAEADD",
      ),
      palette(
        "Lacquer Rose",
        "#687975",
        "#B66D69",
        "#DB9A7D",
        "#EAC181",
        "#FBEFCD",
      ),
    ],
    variation: "Sister Song",
    variationValues: { cylinderPace: 34, resonance: 91 },
  },
  {
    id: "oneMoreSlice",
    name: "One More Slice",
    category: "Hearth magic",
    columns: 125,
    description:
      "The oven witch draws one more turn from a cinnamon loaf. An extra slice slips onto the late guest’s plate.",
    controls: [
      dial("spiralTurn", "Spiral turn", 64),
      dial("crustColor", "Crust color", 58),
    ],
    palettes: [
      palette(
        "Cinnamon",
        "#897B80",
        "#AD6574",
        "#C68155",
        "#EDB97E",
        "#FFE6B4",
      ),
      palette(
        "Briar Honey",
        "#768278",
        "#A06D88",
        "#B38C57",
        "#E7BA78",
        "#FFEBBD",
      ),
      palette(
        "Copper Hearth",
        "#6F7E8A",
        "#AB797C",
        "#BF7965",
        "#DBA690",
        "#F9E2B8",
      ),
    ],
    variation: "Honey Crust",
    variationValues: { spiralTurn: 82, crustColor: 36 },
  },
];
