import type { Control, Preset } from "./model";

function dial(key: string, label: string, min: number, value: number): Control {
  return { key, label, min, max: 100, default: value, step: 1, unit: "%" };
}

const inks = (name: string, ...colors: string[]) => ({ name, colors });

export const fourthGardens: Preset[] = [
  {
    id: "acornEaves",
    name: "Acorn Eaves",
    category: "Hedge magic",
    columns: 125,
    description:
      "An autumn acorn lifts its cap, making a doorstep for one rain-soaked wren. The little bird's tail stays in sight after it slips inside.",
    controls: [
      dial("eaveLift", "Eave lift", 15, 62),
      dial("rainWeight", "Rain weight", 8, 52),
    ],
    palettes: [
      inks("Oak Honey", "#739493", "#879c76", "#ac7861", "#e0a66e", "#ffe0a2"),
      inks(
        "Copper Beech",
        "#738797",
        "#a38f7f",
        "#b56f71",
        "#dda283",
        "#f5e2b4",
      ),
      inks(
        "Wood Sorrel",
        "#748b9e",
        "#96ba8e",
        "#997e68",
        "#ddb988",
        "#f7eaca",
      ),
    ],
    variation: "Under Copper Leaves",
    variationValues: { eaveLift: 85, rainWeight: 78 },
  },
  {
    id: "twoWindows",
    name: "Two Windows",
    category: "Familiar",
    columns: 123,
    description:
      "A black familiar steps between a violet evening and a lamplit room. For one stride the two homes share the same sill.",
    controls: [
      dial("sillDistance", "Sill distance", 10, 59),
      dial("lamplight", "Lamplight", 15, 69),
    ],
    palettes: [
      inks(
        "Visiting Hour",
        "#798aa3",
        "#ba9ac7",
        "#978579",
        "#e8ab73",
        "#ffdd9e",
      ),
      inks("Rose Lamp", "#8385b0", "#a095ce", "#9c7874", "#db8d97", "#ffe0b4"),
      inks("Milk Glass", "#7e9ba4", "#a4bec1", "#97877a", "#d4ba90", "#fff0bf"),
    ],
    variation: "Saffron Window",
    variationValues: { sillDistance: 83, lamplight: 91 },
  },
  {
    id: "glasswing",
    name: "Glasswing",
    category: "Glass magic",
    columns: 128,
    description:
      "A sapphire butterfly lifts a wing out of a leaded window. Its first shadow falls across the rose glass, and daylight shines through the shape it leaves.",
    controls: [
      dial("wingLift", "Wing lift", 20, 66),
      dial("shadowReach", "Shadow reach", 15, 60),
    ],
    palettes: [
      inks(
        "Sapphire Rose",
        "#667f9b",
        "#e195a7",
        "#6ba4d1",
        "#9cd6d6",
        "#ffdda0",
      ),
      inks(
        "Violet Chapel",
        "#758699",
        "#e3ad92",
        "#9d94d4",
        "#cfbded",
        "#f5e8ab",
      ),
      inks("Sea Glass", "#768793", "#d2a38f", "#72bba9", "#b6dfc0", "#fff0b7"),
    ],
    variation: "The Rose Pane",
    variationValues: { wingLift: 80, shadowReach: 85 },
  },
  {
    id: "borrowedHour",
    name: "Borrowed Hour",
    category: "Clock magic",
    columns: 128,
    description:
      "The minute hand waits in a sliver of violet dusk. Over the snowy roofs, a parent and child turn the last page of their book.",
    controls: [
      dial("borrowedTime", "Borrowed time", 20, 65),
      dial("windowWarmth", "Window warmth", 15, 69),
    ],
    palettes: [
      inks(
        "Violet Minute",
        "#697f9e",
        "#a28ac3",
        "#a08680",
        "#e7a77e",
        "#f7dfad",
      ),
      inks(
        "Winter Cider",
        "#80949f",
        "#bb9abc",
        "#967b71",
        "#d8ac75",
        "#fff1bc",
      ),
      inks(
        "Blue Parlour",
        "#788eb4",
        "#9dadd8",
        "#9486a1",
        "#dda3a0",
        "#fae3c3",
      ),
    ],
    variation: "Another Chapter",
    variationValues: { borrowedTime: 94, windowWarmth: 84 },
  },
];
