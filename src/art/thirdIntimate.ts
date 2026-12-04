import type { Control, Preset } from "./model";

const dial = (
  key: string,
  label: string,
  min: number,
  max: number,
  initial: number,
  unit = "%",
): Control => ({ key, label, min, max, step: 1, default: initial, unit });

const inks = (name: string, ...colors: string[]) => ({ name, colors });

export const thirdIntimate: Preset[] = [
  {
    id: "firstFerry",
    name: "First Ferry",
    category: "Seascape",
    columns: 120,
    description:
      "A bicycle waits at the island landing. As the morning ferry comes alongside, its ramp makes a path from the pier to the lit cabin.",
    controls: [
      dial("approach", "Approach distance", 20, 100, 67),
      dial("water", "Water movement", 10, 100, 50),
    ],
    palettes: [
      inks(
        "Harbour Blue",
        "#68838F",
        "#69A5A5",
        "#BC926F",
        "#D9D9BB",
        "#FFE0A4",
      ),
      inks(
        "Fisherman's Red",
        "#757F8C",
        "#9B635D",
        "#CBC0A0",
        "#E6DEBC",
        "#FFD69A",
      ),
      inks(
        "Pearl Morning",
        "#787F94",
        "#93ABBB",
        "#A98C83",
        "#D4D4C5",
        "#FFEAC5",
      ),
    ],
    variation: "Early Crossing",
    variationValues: { approach: 86, water: 21 },
  },
  {
    id: "sharedShelter",
    name: "Shared Shelter",
    category: "Figure study",
    columns: 150,
    description:
      "An adult tips a red umbrella towards a child's schoolbag. The rain clears the bag and catches the adult's outside shoulder.",
    controls: [
      dial("tilt", "Canopy tilt", 6, 25, 15, "°"),
      dial("rainAngle", "Rain angle", 4, 38, 17, "°"),
    ],
    palettes: [
      inks(
        "Raincoat Red",
        "#688DA1",
        "#9CBBC0",
        "#DB745E",
        "#D1AE76",
        "#FFE3AD",
      ),
      inks("October", "#758A90", "#A6B4A8", "#D19151", "#C4A494", "#F1DEB9"),
      inks("Night Bus", "#697995", "#A3AFC2", "#C981A0", "#D1BE97", "#FFE3B7"),
    ],
    variation: "Long Way Home",
    variationValues: { tilt: 23, rainAngle: 29 },
  },
  {
    id: "summitCairn",
    name: "Summit Cairn",
    category: "Landscape",
    columns: 113,
    description:
      "Dawn picks out the top stone of a cairn. The same break in the cloud shows the next walker a bend in the path across the pass.",
    controls: [
      dial("opening", "Cloud opening", 15, 100, 55),
      dial("trail", "Trail contrast", 20, 100, 60),
    ],
    palettes: [
      inks(
        "Mountain Ochre",
        "#678190",
        "#93A8A5",
        "#B29F80",
        "#D9C697",
        "#FFE3AB",
      ),
      inks(
        "Blue Granite",
        "#6A7692",
        "#8DA2B6",
        "#A0AAA7",
        "#C3CBC3",
        "#EFDCC0",
      ),
      inks("September", "#806E76", "#949883", "#BE916E", "#D7B786", "#FFDE9F"),
    ],
    variation: "Clear Passage",
    variationValues: { opening: 86, trail: 78 },
  },
  {
    id: "birthdayWish",
    name: "Birthday Wish",
    category: "Still life",
    columns: 113,
    description:
      "One crooked candle still burns on a homemade layer cake. A breath takes the flame, leaving a fine thread of smoke above the wick.",
    controls: [
      dial("lean", "Flame lean", 15, 100, 57),
      dial("curl", "Smoke curl", 15, 100, 58),
    ],
    palettes: [
      inks(
        "Buttercream",
        "#809B9F",
        "#C28770",
        "#D59894",
        "#EACCA4",
        "#FFEBC2",
      ),
      inks("Pistachio", "#879F90", "#B68A6D", "#9EAF85", "#DDD3AC", "#FFE8B3"),
      inks("Blackberry", "#8588A0", "#A87984", "#CA98B1", "#E3C8B8", "#FFE5BA"),
    ],
    variation: "One More Wish",
    variationValues: { lean: 85, curl: 27 },
  },
];
