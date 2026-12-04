import type { Control, Preset } from "./model";

function dial(
  key: string,
  label: string,
  min: number,
  max: number,
  initial: number,
): Control {
  return { key, label, min, max, step: 1, default: initial, unit: "%" };
}

function inks(name: string, ...swatches: string[]) {
  return { name, colors: swatches.map((value) => "#" + value) };
}

export const secondLookMaterials: Preset[] = [
  {
    id: "firstPull",
    name: "First Pull",
    category: "Printmaking",
    columns: 140,
    description:
      "A corner of the first proof curls back. A hare appears twice, once in the carved block and once in reverse on the paper.",
    palettes: [
      inks("Linseed", "242726", "525450", "976544", "C4A376", "EADBB6"),
      inks("Carbon Proof", "262B32", "59636B", "787B80", "A9A8A2", "EAE9DE"),
      inks("Madder Ink", "47292E", "70464C", "AA6459", "BE9A80", "F2D9BC"),
    ],
    controls: [
      dial("peel", "Peel height", 32, 100, 70),
      dial("coverage", "Ink coverage", 28, 100, 77),
    ],
    variation: "Dry Proof",
    variationValues: { peel: 82, coverage: 41 },
  },
  {
    id: "indigoLoom",
    name: "Indigo Loom",
    category: "Textiles",
    columns: 132,
    description:
      "A wooden shuttle slips through the warp. The reed seats a single pale thread in a field of indigo chevrons.",
    palettes: [
      inks("Woad", "202735", "35466D", "657D9C", "B28468", "E5DCC4"),
      inks("Ecru Warp", "342E2A", "766353", "ADA28A", "BE865A", "F0E7CE"),
      inks("Night Indigo", "252335", "494670", "7791B2", "AA8073", "E9CCB6"),
    ],
    controls: [
      dial("pace", "Shuttle pace", 55, 150, 100),
      dial("spacing", "Weave spacing", 30, 100, 57),
    ],
    variation: "Sunday Weave",
    variationValues: { pace: 82, spacing: 83 },
  },
  {
    id: "glasshouse",
    name: "Glasshouse",
    category: "Botanical",
    columns: 136,
    description:
      "A pair of raindrops meet above a fern. For a moment the running drop bends a leaflet behind the glass.",
    palettes: [
      inks("Bottle Glass", "182A2B", "355755", "619589", "A5B5A1", "E0DFB8"),
      inks("Oxide Glass", "292D2A", "504840", "768B6F", "B78A6F", "E2D1A5"),
      inks("Fern Silver", "20282C", "41565D", "729487", "A0BDC0", "DCE6D5"),
    ],
    controls: [
      dial("rain", "Rain rate", 15, 100, 48),
      dial("droplet", "Droplet size", 36, 100, 72),
    ],
    variation: "After the Shower",
    variationValues: { rain: 24, droplet: 82 },
  },
  {
    id: "silkKite",
    name: "Silk Kite",
    category: "Landscape",
    columns: 130,
    description:
      "The reel pays out a length of line. A swallowtail banks in the wind and its last ribbon knot follows.",
    palettes: [
      inks("Festival Silk", "202D34", "566970", "AA5D4F", "D6A061", "ECDDB1"),
      inks("Cloud Silk", "222F3C", "677D90", "728DA5", "C3AA98", "F0E2C8"),
      inks("Saffron Tail", "2A2B34", "636879", "AA674A", "DEB34E", "F2DFAC"),
    ],
    controls: [
      dial("slack", "Line slack", 18, 100, 58),
      dial("drag", "Tail drag", 25, 100, 63),
    ],
    variation: "Long Ribbon",
    variationValues: { slack: 72, drag: 91 },
  },
];
