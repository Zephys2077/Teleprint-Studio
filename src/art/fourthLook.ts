import type { TimedStudy } from "./thirdLook";

export const fourthLook: TimedStudy[] = [
  {
    id: "openLantern",
    cover: 10,
    paper: 0x171525,
    stages: [
      "The witch's brim",
      "Hair and lantern latch",
      "Light on her cheek",
      "Into the reeds",
    ],
    passages: [
      [1.9, "shapeBrim"],
      [4.2, "hingeDoor"],
      [9.5, "releaseFirefly"],
    ],
    action: {
      title: "The light leaves her cheek",
      cycle: [9.5, 20],
      sound: {
        target: "lanternWarmth",
        feature: "level",
        depth: 0.16,
        description:
          "Warm the brass and the firefly's reflection as the music rises.",
      },
    },
  },
  {
    id: "inkSwallow",
    cover: 8.9,
    paper: 0x121a2a,
    stages: [
      "Writing desk",
      "Ink on paper",
      "Folded wings",
      "The open casement",
    ],
    passages: [
      [1.9, "writeAddress"],
      [4.2, "foldLetter"],
      [8, "liftSwallow"],
    ],
    action: {
      title: "The address takes wing",
      cycle: [8, 20],
      sound: {
        target: "inkBlue",
        feature: "mid",
        depth: 0.16,
        description:
          "Deepen the blue carried across the swallow's wing with the midrange.",
      },
    },
  },
  {
    id: "acornEaves",
    cover: 9.8,
    paper: 0x141b20,
    stages: ["Oak branch", "Acorn scales", "Door and sill", "A dry perch"],
    passages: [
      [1.9, "branchAndRain"],
      [4.2, "unfoldEaves"],
      [10, "shelterWren"],
    ],
    action: {
      title: "The wren crosses the sill",
      cycle: [10, 20],
      sound: {
        target: "rainWeight",
        feature: "treble",
        depth: 0.16,
        description: "Let the higher notes bring out rain along the eaves.",
      },
    },
  },
  {
    id: "rainkeeper",
    cover: 11.2,
    paper: 0x132026,
    stages: [
      "Silver braid",
      "Sleeve and flask",
      "Cloud over the trough",
      "A seedling rises",
    ],
    passages: [
      [1.9, "braidSilver"],
      [4.2, "tipFlask"],
      [11, "liftSeedling"],
    ],
    action: {
      title: "The first seedling lifts",
      cycle: [11, 20],
      sound: {
        target: "showerWidth",
        feature: "level",
        depth: 0.16,
        description: "Broaden the little shower over the herbs with the music.",
      },
    },
  },
  {
    id: "homeNeedle",
    cover: 9,
    paper: 0x192123,
    stages: ["Cloth map", "Brass rim", "Stitched door", "A new bearing"],
    passages: [
      [1.9, "layMap"],
      [4.2, "engraveCompass"],
      [8.5, "findDoor"],
    ],
    action: {
      title: "The needle finds the door",
      cycle: [8.5, 20],
      sound: {
        target: "embroidery",
        feature: "mid",
        depth: 0.16,
        description: "Pick out the embroidered doorway in the midrange.",
      },
    },
  },
  {
    id: "tideStair",
    cover: 10.5,
    paper: 0x122029,
    stages: ["Two headlands", "Scarf and boots", "Steps of foam", "Dry ground"],
    passages: [
      [1.9, "cutHeadlands"],
      [4.2, "raiseTreads"],
      [10.5, "takeWeight"],
    ],
    action: {
      title: "The step takes the traveler's weight",
      cycle: [10.5, 20],
      sound: {
        target: "seaSwell",
        feature: "bass",
        depth: 0.16,
        description: "Raise the swell beneath the water stairs on low notes.",
      },
    },
  },
  {
    id: "pocketDuet",
    cover: 11.75,
    paper: 0x1d1724,
    stages: [
      "Walnut case",
      "Two sisters",
      "Pinned cylinder",
      "The mended note",
    ],
    passages: [
      [1.9, "openBox"],
      [4.2, "pinCylinder"],
      [11.5, "ringDuet"],
    ],
    action: {
      title: "The two teeth ring together",
      cycle: [11.5, 20],
      sound: {
        target: "resonance",
        feature: "onset",
        depth: 0.16,
        description:
          "Let each musical attack carry through the vibrating silver teeth.",
      },
    },
  },
  {
    id: "twoWindows",
    cover: 9.05,
    paper: 0x181724,
    stages: [
      "Two casements",
      "Dusk and lamplight",
      "The joining sills",
      "A familiar visits",
    ],
    passages: [
      [1.9, "setCasements"],
      [4.2, "joinSills"],
      [9, "crossThreshold"],
    ],
    action: {
      title: "One paw in each home",
      cycle: [9, 20],
      sound: {
        target: "lamplight",
        feature: "level",
        depth: 0.16,
        description: "Warm the neighbor's window with the level of the track.",
      },
    },
  },
  {
    id: "glasswing",
    cover: 10.4,
    paper: 0x141824,
    stages: [
      "Stone arch",
      "Leaded garden",
      "Sapphire wings",
      "The first shadow",
    ],
    passages: [
      [1.9, "traceLeadwork"],
      [4.2, "glazePetals"],
      [10, "releaseGlasswing"],
    ],
    action: {
      title: "The wing casts its first shadow",
      cycle: [10, 20],
      sound: {
        target: "shadowReach",
        feature: "mid",
        depth: 0.16,
        description:
          "Extend the wing's shadow across the rose pane with the midrange.",
      },
    },
  },
  {
    id: "oneMoreSlice",
    cover: 10.2,
    paper: 0x211822,
    stages: [
      "The oven arch",
      "Checked cloth",
      "Cinnamon spiral",
      "The waiting plate",
    ],
    passages: [
      [1.9, "warmOven"],
      [4.2, "windCrust"],
      [9.5, "tipSlice"],
    ],
    action: {
      title: "The extra slice tips free",
      cycle: [9.5, 20],
      sound: {
        target: "crustColor",
        feature: "bass",
        depth: 0.16,
        description: "Bring out the warm crust tones on the lower notes.",
      },
    },
  },
  {
    id: "borrowedHour",
    cover: 12.2,
    paper: 0x151a29,
    stages: [
      "Snowy roofs",
      "Clock and attic",
      "The open book",
      "A borrowed minute",
    ],
    passages: [
      [1.9, "layRoofline"],
      [4.2, "setClock"],
      [12, "turnLastPage"],
    ],
    action: {
      title: "The clock waits a page",
      cycle: [12, 20],
      sound: {
        target: "windowWarmth",
        feature: "level",
        depth: 0.16,
        description: "Brighten the light on the readers as the music rises.",
      },
    },
  },
  {
    id: "herOwnHat",
    cover: 11.3,
    paper: 0x201d25,
    stages: ["Two profiles", "Cuff and brim", "A leaf of gold", "Her own tilt"],
    passages: [
      [1.9, "faceTheApprentice"],
      [4.2, "stitchGold"],
      [11, "setHerTilt"],
    ],
    action: {
      title: "She sets her own tilt",
      cycle: [11, 20],
      sound: {
        target: "leafGold",
        feature: "treble",
        depth: 0.16,
        description: "Let the embroidered leaf catch the highest notes.",
      },
    },
  },
];

const spellIds = new Set(fourthLook.map((study) => study.id));
export function isFourthLook(id: string) {
  return spellIds.has(id);
}
