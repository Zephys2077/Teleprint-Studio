import type { Feature } from "../audio/model";
import type { CollectionStudy } from "./secondLook";
import { gestureLeadIn } from "./timing";

export interface TimedStudy extends CollectionStudy {
  action: {
    title: string;
    cycle: [first: number, period: number];
    sound: {
      target: string;
      feature: Feature;
      depth: number;
      description: string;
    };
  };
}

export const thirdLook: TimedStudy[] = [
  {
    id: "farSide",
    cover: 9,
    paper: 0x101820,
    stages: ["Distant stars", "Near belt", "Bent light", "Orbiting knot"],
    passages: [
      [1.9, "seedSky"],
      [4.2, "lensDisk"],
      [9, "orbitKnot"],
    ],
    action: {
      title: "The knot rounds the shoulder",
      cycle: [9, 14],
      sound: {
        target: "knotLight",
        feature: "bass",
        depth: 0.16,
        description: "Bring out the bright knot in the disk on low notes.",
      },
    },
  },
  {
    id: "towerClear",
    cover: 12.6,
    paper: 0x101a20,
    stages: [
      "Gantry bays",
      "Rocket outline",
      "Pad lights",
      "Clearing the tower",
    ],
    passages: [
      [1.9, "serviceTower"],
      [4.2, "rollExhaust"],
      [10.5, "raiseRocket"],
    ],
    action: {
      title: "The nose clears the crossbeam",
      cycle: [10.5, 20],
      sound: {
        target: "exhaustSpread",
        feature: "bass",
        depth: 0.19,
        description: "Spread the low exhaust across the pad with the bass.",
      },
    },
  },
  {
    id: "trojanHorse",
    cover: 9.5,
    paper: 0x151a1c,
    stages: [
      "Paving and wheels",
      "Timber body",
      "Mane and garland",
      "The paving joint",
    ],
    passages: [
      [1.9, "paveStreet"],
      [4.3, "carveHorse"],
      [9.5, "crossJoint"],
    ],
    action: {
      title: "The wheel crosses the joint",
      cycle: [9.5, 12],
      sound: {
        target: "garlandSwing",
        feature: "mid",
        depth: 0.16,
        description: "Let the garland swing farther with the midrange.",
      },
    },
  },
  {
    id: "oculus",
    cover: 13,
    paper: 0x141a1d,
    stages: ["High opening", "Stone coffers", "Marble inlay", "The sun patch"],
    passages: [
      [1.9, "setCoffers"],
      [4.2, "inlayFloor"],
      [13, "trackSun"],
    ],
    action: {
      title: "Light bisects the inlay",
      cycle: [13, 20],
      sound: {
        target: "lightSoftness",
        feature: "level",
        depth: 0.13,
        description: "Soften the edge of the sunlight as the music rises.",
      },
    },
  },
  {
    id: "firstFerry",
    cover: 10.4,
    paper: 0x101b22,
    stages: [
      "Pier and bicycle",
      "Ferry hull",
      "Cabin light",
      "The landing ramp",
    ],
    passages: [
      [1.9, "markLanding"],
      [4.2, "glazeCabin"],
      [10, "lowerRamp"],
    ],
    action: {
      title: "The ramp meets the pier",
      cycle: [10, 20],
      sound: {
        target: "water",
        feature: "bass",
        depth: 0.16,
        description: "Lengthen the wake behind the hull on low notes.",
      },
    },
  },
  {
    id: "sharedShelter",
    cover: 9.8,
    paper: 0x111a21,
    stages: [
      "Two pairs of shoes",
      "Coats and satchel",
      "Red canopy",
      "The dry shoulder",
    ],
    passages: [
      [1.9, "drawWalkers"],
      [4.2, "sewCanopy"],
      [9.5, "shelterSatchel"],
    ],
    action: {
      title: "The drip clears the satchel",
      cycle: [9.5, 20],
      sound: {
        target: "rainAngle",
        feature: "mid",
        depth: 0.12,
        description: "Angle the rain across the lamplight with the midrange.",
      },
    },
  },
  {
    id: "summitCairn",
    cover: 12,
    paper: 0x121b22,
    stages: [
      "Mountain saddle",
      "Stacked stones",
      "Trail bend",
      "Light on the pass",
    ],
    passages: [
      [1.9, "foldRidges"],
      [4.2, "stackStones"],
      [12, "lightThePass"],
    ],
    action: {
      title: "The trail catches light",
      cycle: [12, 20],
      sound: {
        target: "opening",
        feature: "level",
        depth: 0.15,
        description:
          "Widen the break in the clouds with the level of the track.",
      },
    },
  },
  {
    id: "birthdayWish",
    cover: 8.8,
    paper: 0x191719,
    stages: [
      "Cake stand",
      "Icing and layers",
      "Crooked candles",
      "The last flame",
    ],
    passages: [
      [1.9, "frostLayers"],
      [4.2, "setCandles"],
      [11, "makeAWish"],
    ],
    action: {
      title: "The last flame goes out",
      cycle: [11, 20],
      sound: {
        target: "curl",
        feature: "treble",
        depth: 0.16,
        description: "Give the smoke a little extra curl on high notes.",
      },
    },
  },
  {
    id: "bronzeNoon",
    cover: 8.2,
    paper: 0x11191b,
    stages: ["Tower yoke", "Cast bronze", "Clapper and lip", "The noon stroke"],
    passages: [
      [1.9, "setYoke"],
      [4.2, "castBell"],
      [8.5, "strikeLip"],
    ],
    action: {
      title: "Clapper meets the lip",
      cycle: [8.5, 3],
      sound: {
        target: "relief",
        feature: "onset",
        depth: 0.15,
        description: "Catch each musical attack in the raised bronze band.",
      },
    },
  },
  {
    id: "curtainCall",
    cover: 12,
    paper: 0x151419,
    stages: ["Footlights", "Velvet folds", "The performer", "The last bow"],
    passages: [
      [1.9, "layFootlights"],
      [4.2, "partVelvet"],
      [12, "takeBow"],
    ],
    action: {
      title: "The last bow",
      cycle: [12, 16],
      sound: {
        target: "opening",
        feature: "level",
        depth: 0.16,
        description:
          "Part the velvet a little farther as the room grows louder.",
      },
    },
  },
  {
    id: "keepsake",
    cover: 11,
    paper: 0x131a1c,
    stages: [
      "Cloth binding",
      "Page edges",
      "Leaf and ribbon",
      "The turning page",
    ],
    passages: [
      [1.9, "bindBook"],
      [4.2, "pressMaple"],
      [10.5, "turnLeaf"],
    ],
    action: {
      title: "The leaf appears",
      cycle: [10.5, 16],
      sound: {
        target: "ribbon",
        feature: "mid",
        depth: 0.15,
        description: "Stir the book ribbon gently with the midrange.",
      },
    },
  },
  {
    id: "velodrome",
    cover: 9.2,
    paper: 0x11191b,
    stages: ["Banked boards", "Wheel pairs", "The pale sleeve", "The exchange"],
    passages: [
      [1.9, "bankBoards"],
      [4.2, "laceWheel"],
      [12.5, "exchangeLead"],
    ],
    action: {
      title: "The leader rejoins",
      cycle: [12.5, 10],
      sound: {
        target: "spacing",
        feature: "mid",
        depth: 0.12,
        description: "Give the group a little more space on the exchange.",
      },
    },
  },
];

const studiesById = new Map(thirdLook.map((study) => [study.id, study]));

export function isThirdLook(id: string) {
  return studiesById.has(id);
}

// Enter a short film closer to its central gesture. The performance keeps its
// authored pace; the drawing and soundtrack keep their own clocks.
export function thirdLookLeadIn(id: string, duration?: number) {
  const study = studiesById.get(id);
  return gestureLeadIn(study?.action.cycle[0], duration);
}
