import type { Preset } from "./model";

export const secondLookLandscapes: Preset[] = [
  {
    id: "waterSteps",
    name: "Water Steps",
    category: "Landscape",
    columns: 114,
    description:
      "Water leaves a wooden gate, follows a rice terrace and spills through a notch into the field below.",
    controls: [
      {
        key: "sluice",
        label: "Sluice opening",
        min: 15,
        max: 100,
        step: 1,
        default: 62,
        unit: "%",
      },
      {
        key: "spacing",
        label: "Terrace spacing",
        min: 74,
        max: 126,
        step: 1,
        default: 100,
        unit: "%",
      },
    ],
    palettes: [
      {
        name: "Young Rice",
        colors: ["#627E72", "#88B092", "#B1C18B", "#ACD8CB", "#F3DEAC"],
      },
      {
        name: "Silt Gold",
        colors: ["#866C54", "#B29666", "#D9BC81", "#C5CEAF", "#FFE0A3"],
      },
      {
        name: "Rain Jade",
        colors: ["#566B79", "#72A19C", "#99BAAB", "#A3CDD6", "#DBE5C7"],
      },
    ],
    variation: "After Rain",
    variationValues: { sluice: 88, spacing: 94 },
  },
  {
    id: "meteorOrchard",
    name: "Meteor Orchard",
    category: "Celestial",
    columns: 122,
    description:
      "A meteor crosses above espalier pears. Its silver train drifts while a ladder rests against the branches.",
    controls: [
      {
        key: "persistence",
        label: "Train persistence",
        min: 0.7,
        max: 3.5,
        step: 0.1,
        default: 2.2,
        unit: "s",
      },
      {
        key: "sway",
        label: "Leaf sway",
        min: 10,
        max: 100,
        step: 1,
        default: 52,
        unit: "%",
      },
    ],
    palettes: [
      {
        name: "Pear Night",
        colors: ["#677585", "#A0B4A7", "#B4C9A5", "#D99A6D", "#F9DFA7"],
      },
      {
        name: "Harvest Blue",
        colors: ["#697D99", "#87ACB5", "#B0CBAA", "#D9A676", "#E4EECC"],
      },
      {
        name: "Frosted Pear",
        colors: ["#736B82", "#ABABBF", "#B4C2C2", "#CEAA9A", "#F0E4D3"],
      },
    ],
    variation: "Long Watch",
    variationValues: { persistence: 3.2, sway: 31 },
  },
  {
    id: "duneLace",
    name: "Dune Lace",
    category: "Landscape",
    columns: 112,
    description:
      "A gust carries sand over a sharp dune crest. Part of the lip breaks away and lays a fresh fan across the lee face.",
    controls: [
      {
        key: "gust",
        label: "Gust strength",
        min: 15,
        max: 100,
        step: 1,
        default: 62,
        unit: "%",
      },
      {
        key: "ribs",
        label: "Rib spacing",
        min: 70,
        max: 140,
        step: 1,
        default: 100,
        unit: "%",
      },
    ],
    palettes: [
      {
        name: "Slip Face",
        colors: ["#80656A", "#B37F64", "#D8A077", "#EABF91", "#FFE2A9"],
      },
      {
        name: "Chalk Dune",
        colors: ["#737E83", "#9B9C8E", "#BDBFA1", "#D1CFB0", "#F5E7C4"],
      },
      {
        name: "Rose Sand",
        colors: ["#86626D", "#AF7375", "#D99D8F", "#E9B89A", "#FFE0B8"],
      },
    ],
    variation: "Leeward",
    variationValues: { gust: 89, ribs: 108 },
  },
  {
    id: "starlingFold",
    name: "Starling Fold",
    category: "Cityscape",
    columns: 121,
    description:
      "One rank of starlings banks above slate roofs. A slender seam of sky travels through the flock and closes.",
    controls: [
      {
        key: "spread",
        label: "Flock spread",
        min: 48,
        max: 100,
        step: 1,
        default: 72,
        unit: "%",
      },
      {
        key: "delay",
        label: "Turn delay",
        min: 0.8,
        max: 2.8,
        step: 0.1,
        default: 1.7,
        unit: "s",
      },
    ],
    palettes: [
      {
        name: "Roof Slate",
        colors: ["#6A7E89", "#98ACAE", "#C0D0BC", "#D3B095", "#F4D6A8"],
      },
      {
        name: "Soot Blue",
        colors: ["#637489", "#8DA5B8", "#B5CFCC", "#AFA0A4", "#D9D9BE"],
      },
      {
        name: "Late Apricot",
        colors: ["#806B7A", "#A68D94", "#D3B6A6", "#DBA275", "#FFE0AC"],
      },
    ],
    variation: "Open Sky",
    variationValues: { spread: 91, delay: 2.1 },
  },
];
