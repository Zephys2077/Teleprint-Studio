import { isThirdLook } from "./thirdLook";
import { isFourthLook } from "./fourthLook";
import { isFifthLook } from "./fifthLook";
import { marbleById } from "./livingMarble";

export interface CollectionStudy {
  id: string;
  cover: number;
  paper: number;
  stages: [string, string, string, string];
  passages: [seconds: number, symbol: string][];
}

export const secondLook: CollectionStudy[] = [
  {
    id: "waterSteps", cover: 9.3, paper: 0x0d1816,
    stages: ["Terrace banks", "Young rice", "Paddy reflections", "First spill"],
    passages: [[1.9, "traceBanks"], [4.2, "plantRice"], [8.65, "releaseSluice"]],
  },
  {
    id: "kitchenWaltz", cover: 7.95, paper: 0x151212,
    stages: ["Floor and feet", "Joined hands", "Apron folds", "The turn"],
    passages: [[1.9, "kitchenLight"], [4.3, "leadPartner"], [8, "turnAtHeel"]],
  },
  {
    id: "firstPull", cover: 10.6, paper: 0x141511,
    stages: ["Block outline", "Hare in relief", "Ink and paper", "The impression"],
    passages: [[1.9, "cutRelief"], [4.4, "renderFirstPull"], [8.3, "liftProof"]],
  },
  {
    id: "meteorOrchard", cover: 8.42, paper: 0x0d121d,
    stages: ["Ladder and wires", "Pear branches", "Orchard stars", "The meteor train"],
    passages: [[1.9, "leanLadder"], [4.6, "trainBranches"], [8.1, "crossNightSky"]],
  },
  {
    id: "indigoLoom", cover: 7.3, paper: 0x11151e,
    stages: ["Warp threads", "Chevron weave", "The pale pick", "Woven cloth"],
    passages: [[1.9, "dressWarp"], [4.4, "throwShuttle"], [8.8, "beatPick"]],
  },
  {
    id: "starlingFold", cover: 9.05, paper: 0x10191c,
    stages: ["Slate roofs", "Wing groups", "The near flock", "The fold"],
    passages: [[1.9, "slateRoofs"], [4.5, "foldWing"], [8.8, "turnFlock"]],
  },
  {
    id: "secondCup", cover: 7.85, paper: 0x151613,
    stages: ["Striped linen", "Porcelain rims", "The first pour", "Tea for two"],
    passages: [[1.9, "stripedLinen"], [4.2, "chinaCup"], [7.4, "liftTeapot"], [9.8, "drawSaucer"]],
  },
  {
    id: "duneLace", cover: 9.3, paper: 0x1d1719,
    stages: ["Dune ridge", "Windward ribs", "Lee face", "The sand fan"],
    passages: [[1.9, "engraveRibs"], [4.4, "liftCrestGrains"], [8.3, "releaseSlip"]],
  },
  {
    id: "foxTracks", cover: 8.35, paper: 0x12181d,
    stages: ["Hedge and track", "Muzzle and legs", "Winter coat", "The second print"],
    passages: [[1.9, "snowHedge"], [4.4, "crossHedgerow"], [8.35, "registeredPrint"]],
  },
  {
    id: "rosin", cover: 7.5, paper: 0x18120f,
    stages: ["Cello ribs", "Bridge and strings", "Flamed maple", "The return stroke"],
    passages: [[1.9, "mapleBelly"], [4.3, "setBridge"], [7.5, "reverseBow"]],
  },
  {
    id: "glasshouse", cover: 9.4, paper: 0x0d181a,
    stages: ["Iron arches", "Fern leaflets", "Pane reflections", "Gathering rain"],
    passages: [[1.9, "raiseArches"], [4.4, "unfoldFern"], [8.7, "gatherRain"]],
  },
  {
    id: "silkKite", cover: 9, paper: 0x10191d,
    stages: ["Reel and roofs", "Flying line", "Silk and spars", "The banking kite"],
    passages: [[1.9, "drawCourtyard"], [4.3, "payOutLine"], [8.6, "flySwallowtail"]],
  },
];

const newSceneIds = new Set(secondLook.map(study => study.id));
export function isSecondLook(id: string) {
  return newSceneIds.has(id);
}

export function sceneMotionVersion(id: string, requested: 1 | 2): 1 | 2 {
  return isSecondLook(id) || isThirdLook(id) || isFourthLook(id) || isFifthLook(id) || marbleById.has(id) ? 2 : requested;
}

