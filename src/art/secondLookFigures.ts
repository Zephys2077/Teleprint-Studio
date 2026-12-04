import type { Control, Preset } from "./model";

function dial(key: string, label: string, initial: number): Control {
  return { key, label, min: 0, max: 100, step: 1, default: initial, unit: "%" };
}

function inks(name: string, colors: string) {
  return { name, colors: colors.split(" ").map((color) => "#" + color) };
}

export const secondLookFigures: Preset[] = [
  {
    id: "kitchenWaltz",
    name: "Kitchen Waltz",
    category: "Interior",
    columns: 152,
    description:
      "Two dancers turn between the stove and a bentwood chair. A planted heel holds their weight as the apron swings past their knees.",
    palettes: [
      inks("Supper Light", "292321 79584B B7614F D6AC86 F5E3C5"),
      inks("Blue Enamel", "1D2830 486674 588895 C69A78 E4DDC9"),
      inks("Sunday Linen", "292B29 6C7166 A48069 CDBFA3 F5E9CA"),
    ],
    controls: [
      dial("turnAngle", "Turn angle", 63),
      dial("apronSwing", "Apron swing", 62),
    ],
    variation: "Last Song",
    variationValues: { turnAngle: 39, apronSwing: 77 },
  },
  {
    id: "secondCup",
    name: "Second Cup",
    category: "Still life",
    columns: 120,
    description:
      "A narrow pour rises in the first cup. Across the striped linen, a second hand draws a waiting saucer into the light.",
    palettes: [
      inks("Milk China", "2A2927 666257 8E684D C5A27A F0E2C7"),
      inks("Willow Blue", "1D2D39 506E86 97704D BAAC8C E4E8D9"),
      inks("Rose China", "32282A 796664 A56568 C4A18C F5DED1"),
    ],
    controls: [
      dial("pourStrength", "Pour strength", 62),
      dial("saucerTravel", "Saucer travel", 54),
    ],
    variation: "Set for Two",
    variationValues: { pourStrength: 47, saucerTravel: 88 },
  },
  {
    id: "foxTracks",
    name: "Fox Tracks",
    category: "Wildlife",
    columns: 145,
    description:
      "A fox passes a snowy hedgerow. Its hind paw finds the front paw’s print and crumbs of snow fall from the rim.",
    palettes: [
      inks("Briar Snow", "242C31 58636A A85134 C78958 E7E7DB"),
      inks("Blue Hour", "202936 54677C A05F4D C99273 E5DBD2"),
      inks("Frost Reed", "252C29 647168 96613F C49A66 E9E7CF"),
    ],
    controls: [
      dial("strideLength", "Stride length", 54),
      dial("snowSoftness", "Snow softness", 62),
    ],
    variation: "Soft Thaw",
    variationValues: { strideLength: 48, snowSoftness: 91 },
  },
  {
    id: "rosin",
    name: "Rosin",
    category: "Music",
    columns: 160,
    description:
      "A bow reverses over four cello strings. The sleeve follows the hand a fraction later while the maple bridge holds still.",
    palettes: [
      inks("Amber Maple", "292321 5E3B32 965D3F C18A55 E5C997"),
      inks("Smoke Maple", "232828 525754 79776B B29C7D E0D3AA"),
      inks("Old Varnish", "2A2021 673833 975244 B97F50 F2CF97"),
    ],
    controls: [
      dial("bowTravel", "Bow travel", 60),
      dial("stringResponse", "String response", 57),
    ],
    variation: "Long Bow",
    variationValues: { bowTravel: 88, stringResponse: 70 },
  },
];
